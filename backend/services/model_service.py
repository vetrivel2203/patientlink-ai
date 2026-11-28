"""ML classification service: trains and evaluates linkage models on synthetic Bloom pairs."""

import json
from pathlib import Path
from typing import Any
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_curve,
    auc,
)
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

from config import Config
from database.db import get_connection
from database.seed_synthetic import seed_database
from services.encoding_service import encode_patient_fields
from services.privacy_service import apply_randomized_response
from services.similarity_service import FEATURE_NAMES, extract_pair_features
from utils.responses import make_run_id, utc_now_iso


SUPPORTED_MODELS = ("threshold_baseline", "logistic_regression", "random_forest", "mlp")


def build_labeled_pair_dataset(
    *,
    epsilon: float = 2.0,
    qgram_size: int = 2,
    bloom_filter_size: int = 64,
    hash_count: int = 3,
    seed: int = Config.RANDOM_SEED,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Generate labeled synthetic candidate pairs from Hospital A vs Hospital B."""
    seed_database(db_path)
    conn = get_connection(db_path)
    try:
        h1_rows = [dict(r) for r in conn.execute("SELECT * FROM patients WHERE hospital_id = 'H1' ORDER BY patient_id").fetchall()]
        h2_rows = [dict(r) for r in conn.execute("SELECT * FROM patients WHERE hospital_id = 'H2' ORDER BY patient_id").fetchall()]
    finally:
        conn.close()

    def encode_and_perturb(rows: list[dict[str, Any]], offset: int) -> dict[str, dict[str, list[int]]]:
        out: dict[str, dict[str, list[int]]] = {}
        for idx, rec in enumerate(rows):
            enc = encode_patient_fields(
                rec,
                qgram_size=qgram_size,
                bloom_filter_size=bloom_filter_size,
                hash_count=hash_count,
            )
            perturbed_fields: dict[str, list[int]] = {}
            for f_idx, (fname, fdata) in enumerate(enc["fields"].items()):
                dp = apply_randomized_response(
                    fdata["bit_vector"],
                    epsilon=epsilon,
                    seed=seed + offset + idx * 17 + f_idx,
                )
                perturbed_fields[fname] = dp["perturbed_vector"]
            out[rec["patient_id"]] = perturbed_fields
        return out

    vec_h1 = encode_and_perturb(h1_rows, 100)
    vec_h2 = encode_and_perturb(h2_rows, 5000)

    X_rows: list[list[float]] = []
    y_rows: list[int] = []
    pair_records: list[dict[str, Any]] = []

    rng = np.random.default_rng(seed)

    # All true matches + controlled sample of non-matches for balanced ML training
    positives = []
    negatives = []
    for ra in h1_rows:
        for rb in h2_rows:
            is_match = (
                1
                if (
                    ra.get("ground_truth_entity_id")
                    and ra.get("ground_truth_entity_id") == rb.get("ground_truth_entity_id")
                )
                else 0
            )
            if is_match == 1:
                positives.append((ra, rb, 1))
            else:
                negatives.append((ra, rb, 0))

    # Keep up to 3x negatives for informative training/testing without overwhelming positives
    neg_count = min(len(negatives), max(len(positives) * 3, 40))
    chosen_neg_indices = rng.choice(len(negatives), size=neg_count, replace=False)
    selected_pairs = positives + [negatives[int(i)] for i in chosen_neg_indices]

    for ra, rb, label in selected_pairs:
        pair_id = f"{ra['patient_id']}__{rb['patient_id']}"
        sim = extract_pair_features(vec_h1[ra["patient_id"]], vec_h2[rb["patient_id"]], pair_id=pair_id)
        X_rows.append(sim["feature_vector"])
        y_rows.append(label)
        pair_records.append(
            {
                "pair_id": pair_id,
                "record_a": ra,
                "record_b": rb,
                "label": label,
                "features": sim["flat_features"],
                "feature_vector": sim["feature_vector"],
                "by_field": sim["by_field"],
            }
        )

    return {
        "X": np.array(X_rows, dtype=float),
        "y": np.array(y_rows, dtype=int),
        "pairs": pair_records,
        "positive_count": len(positives),
        "negative_count": len(selected_pairs) - len(positives),
    }


def _evaluate_predictions(y_true: np.ndarray, y_prob: np.ndarray, threshold: float = 0.5) -> dict[str, Any]:
    """Compute classification metrics, confusion matrix, and ROC curve points."""
    y_pred = (y_prob >= threshold).astype(int)
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    roc_auc = auc(fpr, tpr) if len(np.unique(y_true)) > 1 else 0.5
    roc_points = [
        {"fpr": round(float(x), 4), "tpr": round(float(y), 4)}
        for x, y in zip(fpr, tpr)
    ]

    return {
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "roc_auc": round(float(roc_auc), 4),
        "confusion_matrix": {
            "tn": int(cm[0][0]),
            "fp": int(cm[0][1]),
            "fn": int(cm[1][0]),
            "tp": int(cm[1][1]),
        },
        "roc_curve": roc_points,
    }


def _train_single_model(model_type: str, X_train: np.ndarray, y_train: np.ndarray, seed: int) -> Any:
    """Instantiate and fit a scikit-learn pipeline or threshold baseline."""
    if model_type == "threshold_baseline":
        return {"type": "threshold_baseline", "threshold": 0.52, "feature_index": FEATURE_NAMES.index("weighted_similarity")}
    if model_type == "logistic_regression":
        pipe = Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(random_state=seed, max_iter=1000, class_weight="balanced")),
        ])
        pipe.fit(X_train, y_train)
        return pipe
    if model_type == "random_forest":
        clf = RandomForestClassifier(
            n_estimators=120,
            max_depth=6,
            random_state=seed,
            class_weight="balanced",
        )
        clf.fit(X_train, y_train)
        return clf
    if model_type == "mlp":
        pipe = Pipeline([
            ("scaler", StandardScaler()),
            ("clf", MLPClassifier(hidden_layer_sizes=(24, 12), max_iter=600, random_state=seed)),
        ])
        pipe.fit(X_train, y_train)
        return pipe
    raise ValueError(f"Unsupported model_type: {model_type}")


def predict_probabilities(model_obj: Any, X: np.ndarray) -> np.ndarray:
    """Generate match probabilities in [0, 1] from a trained model or threshold baseline."""
    if isinstance(model_obj, dict) and model_obj.get("type") == "threshold_baseline":
        idx = model_obj["feature_index"]
        return np.clip(X[:, idx], 0.0, 1.0)
    return model_obj.predict_proba(X)[:, 1]


def train_and_evaluate_models(
    *,
    model_types: list[str] | None = None,
    epsilon: float = 2.0,
    test_size: float = 0.3,
    seed: int = Config.RANDOM_SEED,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Train requested linkage models with fixed seed and persist metrics + artifacts."""
    selected_models = model_types or list(SUPPORTED_MODELS)
    invalid = [m for m in selected_models if m not in SUPPORTED_MODELS]
    if invalid:
        raise ValueError(f"Unsupported model types: {', '.join(invalid)}")

    dataset = build_labeled_pair_dataset(epsilon=epsilon, seed=seed, db_path=db_path)
    X, y = dataset["X"], dataset["y"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=seed, stratify=y
    )

    model_dir = Path(Config.MODEL_DIR)
    model_dir.mkdir(parents=True, exist_ok=True)

    results = []
    now = utc_now_iso()
    conn = get_connection(db_path)
    try:
        for mtype in selected_models:
            model_run_id = make_run_id(mtype[:4])
            model_obj = _train_single_model(mtype, X_train, y_train, seed)
            threshold = 0.52 if mtype == "threshold_baseline" else 0.5
            y_prob = predict_probabilities(model_obj, X_test)
            eval_res = _evaluate_predictions(y_test, y_prob, threshold=threshold)

            artifact_path = model_dir / f"{model_run_id}.joblib"
            joblib.dump(
                {
                    "model_run_id": model_run_id,
                    "model_type": mtype,
                    "model": model_obj,
                    "feature_names": FEATURE_NAMES,
                    "epsilon": epsilon,
                    "seed": seed,
                    "X_background": X_train[:40],
                },
                artifact_path,
            )

            training_cfg = {
                "random_seed": seed,
                "epsilon": epsilon,
                "test_size": test_size,
                "train_samples": int(len(X_train)),
                "test_samples": int(len(X_test)),
                "artifact_path": str(artifact_path),
            }

            conn.execute(
                """
                INSERT INTO model_runs (
                    model_run_id, model_type, training_config, metrics, confusion_matrix, created_at
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    model_run_id,
                    mtype,
                    json.dumps(training_cfg),
                    json.dumps({k: v for k, v in eval_res.items() if k not in ("confusion_matrix", "roc_curve")}),
                    json.dumps(eval_res["confusion_matrix"]),
                    now,
                ),
            )

            results.append(
                {
                    "model_run_id": model_run_id,
                    "model_type": mtype,
                    "metrics": {
                        "precision": eval_res["precision"],
                        "recall": eval_res["recall"],
                        "f1_score": eval_res["f1_score"],
                        "accuracy": eval_res["accuracy"],
                        "roc_auc": eval_res["roc_auc"],
                    },
                    "confusion_matrix": eval_res["confusion_matrix"],
                    "roc_curve": eval_res["roc_curve"],
                    "training_config": training_cfg,
                    "computation_label": "TRAINED_EXPERIMENT",
                }
            )
        conn.commit()
    finally:
        conn.close()

    return {
        "models": results,
        "dataset_summary": {
            "total_pairs": int(len(X)),
            "train_pairs": int(len(X_train)),
            "test_pairs": int(len(X_test)),
            "positive_pairs": dataset["positive_count"],
            "negative_pairs": dataset["negative_count"],
            "epsilon": epsilon,
            "random_seed": seed,
        },
        "computation_label": "TRAINED_EXPERIMENT",
    }


def load_model_artifact(model_run_id: str) -> dict[str, Any] | None:
    """Load a previously saved model artifact by ID, or latest if 'latest'."""
    model_dir = Path(Config.MODEL_DIR)
    if not model_dir.exists():
        return None
    if model_run_id == "latest":
        files = sorted(model_dir.glob("*.joblib"), key=lambda p: p.stat().st_mtime, reverse=True)
        return joblib.load(files[0]) if files else None
    target = model_dir / f"{model_run_id}.joblib"
    if not target.exists():
        return None
    return joblib.load(target)


def get_model_metrics(model_id: str, db_path: str | None = None) -> dict[str, Any] | None:
    """Retrieve stored metrics for a model run ID from SQLite."""
    conn = get_connection(db_path)
    try:
        row = conn.execute("SELECT * FROM model_runs WHERE model_run_id = ?", (model_id,)).fetchone()
        if not row:
            return None
        return {
            "model_run_id": row["model_run_id"],
            "model_type": row["model_type"],
            "training_config": json.loads(row["training_config"]),
            "metrics": json.loads(row["metrics"]),
            "confusion_matrix": json.loads(row["confusion_matrix"]),
            "created_at": row["created_at"],
            "computation_label": "TRAINED_EXPERIMENT",
        }
    finally:
        conn.close()


def classify_confidence_tier(probability: float) -> tuple[str, str]:
    """Route match probability into human-review confidence tiers (never auto-merge)."""
    if probability >= 0.78:
        return (
            "tier_1_high_confidence",
            "High-confidence recommendation: eligible for authorized human approval.",
        )
    if probability >= 0.42:
        return (
            "tier_2_uncertain",
            "Uncertain recommendation: routed to human reviewer verification queue.",
        )
    return (
        "tier_3_likely_non_match",
        "Low-confidence likely non-match: no linkage recommended.",
    )


def predict_candidate_pairs(
    pairs_features: list[dict[str, Any]],
    *,
    model_run_id: str | None = None,
    model_type: str = "random_forest",
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Run predictions on candidate pairs using a trained model artifact (training on demand if none)."""
    artifact = load_model_artifact(model_run_id) if model_run_id else None
    if artifact is None:
        trained = train_and_evaluate_models(model_types=[model_type], db_path=db_path)
        active_id = trained["models"][0]["model_run_id"]
        artifact = load_model_artifact(active_id)

    X = np.array([p["feature_vector"] for p in pairs_features], dtype=float)
    probs = predict_probabilities(artifact["model"], X) if len(X) > 0 else np.array([])

    predictions = []
    now = utc_now_iso()
    conn = get_connection(db_path) if persist else None
    try:
        for pair, prob in zip(pairs_features, probs):
            p_val = round(float(prob), 4)
            tier, policy_label = classify_confidence_tier(p_val)
            pred_id = make_run_id("pred")
            pred_obj = {
                "prediction_id": pred_id,
                "pair_id": pair["pair_id"],
                "model_run_id": artifact["model_run_id"],
                "model_type": artifact["model_type"],
                "probability": p_val,
                "predicted_label": int(p_val >= 0.5),
                "confidence_tier": tier,
                "safety_policy_label": policy_label,
                "auto_merged": False,
            }
            predictions.append(pred_obj)
            if conn is not None:
                conn.execute(
                    """
                    INSERT INTO predictions (
                        prediction_id, pair_id, model_run_id, probability, predicted_label, confidence_tier, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (pred_id, pair["pair_id"], artifact["model_run_id"], p_val, int(p_val >= 0.5), tier, now),
                )
        if conn is not None:
            conn.commit()
    finally:
        if conn is not None:
            conn.close()

    return {
        "model_run_id": artifact["model_run_id"],
        "model_type": artifact["model_type"],
        "predictions": predictions,
        "computation_label": "TRAINED_EXPERIMENT",
    }
