"""SHAP explainability service producing real model attributions plus English & Tanglish explanations."""

from typing import Any
import numpy as np
import shap

from database.db import get_connection
from services.model_service import load_model_artifact, predict_probabilities, train_and_evaluate_models
from services.similarity_service import FEATURE_NAMES
from utils.responses import make_run_id, utc_now_iso


FIELD_GROUPS = {
    "Name": ["dice_name", "jaccard_name", "cosine_name", "hamming_name"],
    "DOB": ["dice_dob", "jaccard_dob", "cosine_dob", "hamming_dob"],
    "Phone": ["dice_phone", "jaccard_phone", "cosine_phone", "hamming_phone"],
    "Address": ["dice_address", "jaccard_address", "cosine_address", "hamming_address"],
}


def compute_shap_explanation(
    feature_vector: list[float],
    *,
    model_run_id: str | None = None,
    model_type: str = "random_forest",
    prediction_id: str | None = None,
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Compute real SHAP feature attributions for a candidate pair using the `shap` library."""
    artifact = load_model_artifact(model_run_id) if model_run_id else None
    if artifact is None:
        trained = train_and_evaluate_models(model_types=[model_type], db_path=db_path)
        artifact = load_model_artifact(trained["models"][0]["model_run_id"])

    model_obj = artifact["model"]
    mtype = artifact["model_type"]
    X_bg = np.array(artifact["X_background"], dtype=float)
    x_row = np.array([feature_vector], dtype=float)
    prob = float(predict_probabilities(model_obj, x_row)[0])

    # Compute real SHAP values according to model family
    base_value = 0.5
    if mtype == "random_forest":
        explainer = shap.TreeExplainer(model_obj)
        raw_shap = explainer.shap_values(x_row)
        if isinstance(raw_shap, list):
            shap_vals = np.array(raw_shap[1][0], dtype=float)
            ev = explainer.expected_value
            base_value = float(ev[1]) if isinstance(ev, (list, np.ndarray)) else float(ev)
        elif raw_shap.ndim == 3:
            shap_vals = np.array(raw_shap[0, :, 1], dtype=float)
            ev = explainer.expected_value
            base_value = float(ev[1]) if isinstance(ev, (list, np.ndarray)) and len(ev) > 1 else float(np.ravel(ev)[0])
        else:
            shap_vals = np.array(raw_shap[0], dtype=float)
            base_value = float(np.ravel(explainer.expected_value)[0])
    elif mtype == "logistic_regression":
        scaler = model_obj.named_steps["scaler"]
        clf = model_obj.named_steps["clf"]
        X_bg_scaled = scaler.transform(X_bg)
        x_scaled = scaler.transform(x_row)
        explainer = shap.LinearExplainer(clf, X_bg_scaled)
        shap_vals = np.array(explainer.shap_values(x_scaled)[0], dtype=float)
        base_value = float(np.ravel(explainer.expected_value)[0])
    else:
        # MLP or threshold baseline via KernelExplainer on small background sample
        bg_small = shap.kmeans(X_bg, min(10, len(X_bg)))
        explainer = shap.KernelExplainer(lambda d: predict_probabilities(model_obj, d), bg_small)
        shap_vals = np.array(explainer.shap_values(x_row, nsamples=80)[0], dtype=float)
        base_value = float(np.ravel(explainer.expected_value)[0])

    feature_contributions = []
    for fname, sval, fval in zip(FEATURE_NAMES, shap_vals, feature_vector):
        feature_contributions.append(
            {
                "feature": fname,
                "feature_value": round(float(fval), 4),
                "shap_value": round(float(sval), 5),
                "direction": "positive" if sval >= 0 else "negative",
            }
        )

    # Aggregate contributions by patient field (Name, DOB, Phone, Address)
    field_contributions = []
    idx_map = {name: i for i, name in enumerate(FEATURE_NAMES)}
    for label, cols in FIELD_GROUPS.items():
        total_shap = sum(float(shap_vals[idx_map[c]]) for c in cols)
        avg_dice = float(feature_vector[idx_map[cols[0]]])
        field_contributions.append(
            {
                "field": label,
                "shap_contribution": round(total_shap, 5),
                "dice_similarity": round(avg_dice, 4),
                "direction": "positive" if total_shap >= 0 else "negative",
            }
        )

    sorted_fields = sorted(field_contributions, key=lambda d: abs(d["shap_contribution"]), reverse=True)
    top_pos = [f["field"] for f in sorted_fields if f["shap_contribution"] > 0]
    top_neg = [f["field"] for f in sorted_fields if f["shap_contribution"] < 0]

    verdict = "likely duplicate match" if prob >= 0.5 else "likely non-match"
    pos_str = ", ".join(top_pos) if top_pos else "none"
    neg_str = ", ".join(top_neg) if top_neg else "none"

    english_summary = (
        f"The {mtype.replace('_', ' ')} model predicts a {prob * 100:.1f}% match probability ({verdict}). "
        f"Positive evidence came mainly from encrypted Bloom-filter similarity in: {pos_str}. "
        f"Negative or dampening signals came from: {neg_str}."
    )
    tanglish_summary = (
        f"Indha {mtype.replace('_', ' ')} model {prob * 100:.1f}% match probability ({verdict}) solludhu. "
        f"Match-ku positive support kodutha fields: {pos_str}. "
        f"Confidence koracha fields: {neg_str}. Idhu model reasoning dhaan, final decision human reviewer dhaan edukka num."
    )

    if persist and prediction_id:
        conn = get_connection(db_path)
        try:
            now = utc_now_iso()
            for fc in feature_contributions:
                conn.execute(
                    """
                    INSERT INTO shap_explanations (
                        explanation_id, prediction_id, feature_name, shap_value, contribution_direction, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        make_run_id("shap"),
                        prediction_id,
                        fc["feature"],
                        fc["shap_value"],
                        fc["direction"],
                        now,
                    ),
                )
            conn.commit()
        finally:
            conn.close()

    return {
        "model_run_id": artifact["model_run_id"],
        "model_type": mtype,
        "prediction_probability": round(prob, 4),
        "base_value": round(base_value, 4),
        "feature_contributions": sorted(
            feature_contributions, key=lambda x: abs(x["shap_value"]), reverse=True
        ),
        "field_contributions": field_contributions,
        "plain_english_explanation": english_summary,
        "tanglish_explanation": tanglish_summary,
        "disclaimer": (
            "SHAP explains how the trained ML model weighed similarity features on noisy Bloom filters; "
            "it does NOT establish real-world identity truth."
        ),
        "computation_label": "TRAINED_EXPERIMENT",
    }
