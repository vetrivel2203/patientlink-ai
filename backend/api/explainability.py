"""SHAP explainability API routes."""

from flask import Blueprint, request
from services.encoding_service import encode_patient_fields
from services.explainability_service import compute_shap_explanation
from services.privacy_service import apply_randomized_response
from services.similarity_service import extract_pair_features
from utils.responses import success_response


explain_bp = Blueprint("explain", __name__)


@explain_bp.post("/explain/shap")
def explain_prediction():
    """Compute real SHAP explanations for a candidate pair or provided feature vector."""
    payload = request.get_json(silent=True) or {}
    model_run_id = payload.get("model_run_id")
    model_type = str(payload.get("model_type", "random_forest"))
    feature_vector = payload.get("feature_vector")

    if not isinstance(feature_vector, list) or len(feature_vector) != 18:
        epsilon = float(payload.get("epsilon", 2.0))
        rec_a = payload.get("record_a") or {
            "patient_id": "H1-104",
            "name": "Anitha Kumar",
            "date_of_birth": "12-05-1991",
            "phone": "9876543210",
            "address": "12 Sample Rd",
        }
        rec_b = payload.get("record_b") or {
            "patient_id": "H2-892",
            "name": "Anita Kumar",
            "date_of_birth": "12-05-1991",
            "phone": "9876543210",
            "address": "12 Sample Road",
        }
        enc_a = encode_patient_fields(rec_a)
        enc_b = encode_patient_fields(rec_b)
        va = {k: apply_randomized_response(v["bit_vector"], epsilon=epsilon, seed=101 + i)["perturbed_vector"] for i, (k, v) in enumerate(enc_a["fields"].items())}
        vb = {k: apply_randomized_response(v["bit_vector"], epsilon=epsilon, seed=303 + i)["perturbed_vector"] for i, (k, v) in enumerate(enc_b["fields"].items())}
        sim = extract_pair_features(va, vb)
        feature_vector = sim["feature_vector"]

    explanation = compute_shap_explanation(
        feature_vector,
        model_run_id=model_run_id,
        model_type=model_type,
        prediction_id=payload.get("prediction_id"),
        persist=bool(payload.get("persist", False)),
    )
    return success_response(explanation, mode="trained_experiment")
