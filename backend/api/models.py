"""ML model training, evaluation, and prediction API routes."""

from flask import Blueprint, request
from services.encoding_service import encode_patient_fields
from services.model_service import (
    get_model_metrics,
    predict_candidate_pairs,
    train_and_evaluate_models,
)
from services.privacy_service import apply_randomized_response
from services.similarity_service import extract_pair_features
from utils.responses import error_response, success_response


models_bp = Blueprint("models", __name__)


@models_bp.post("/models/train")
def train_models():
    """Train selected ML linkage models on synthetic Bloom-filter candidate pairs."""
    payload = request.get_json(silent=True) or {}
    model_types = payload.get("model_types")
    epsilon = float(payload.get("epsilon", 2.0))
    test_size = float(payload.get("test_size", 0.3))
    seed = int(payload.get("seed", 42))

    try:
        result = train_and_evaluate_models(
            model_types=model_types,
            epsilon=epsilon,
            test_size=test_size,
            seed=seed,
        )
    except ValueError as exc:
        return error_response(str(exc), status_code=400)

    return success_response(result, mode="trained_experiment")


@models_bp.get("/models/<model_id>/metrics")
def fetch_model_metrics(model_id: str):
    """Retrieve stored metrics and confusion matrix for a trained model run ID."""
    result = get_model_metrics(model_id)
    if result is None:
        return error_response(f"Model run '{model_id}' not found.", status_code=404)
    return success_response(result, run_id=model_id, mode="trained_experiment")


@models_bp.post("/models/predict")
def predict_pairs():
    """Predict duplicate probability and human-review confidence tier for pair(s)."""
    payload = request.get_json(silent=True) or {}
    model_run_id = payload.get("model_run_id")
    model_type = str(payload.get("model_type", "random_forest"))
    epsilon = float(payload.get("epsilon", 2.0))

    pairs_input = payload.get("pairs")
    if not pairs_input:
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
        pairs_input = [{"record_a": rec_a, "record_b": rec_b}]

    prepared_pairs = []
    for idx, item in enumerate(pairs_input):
        if "feature_vector" in item:
            prepared_pairs.append(item)
        else:
            ra = item["record_a"]
            rb = item["record_b"]
            enc_a = encode_patient_fields(ra)
            enc_b = encode_patient_fields(rb)
            va = {
                k: apply_randomized_response(v["bit_vector"], epsilon=epsilon, seed=101 + idx + i)["perturbed_vector"]
                for i, (k, v) in enumerate(enc_a["fields"].items())
            }
            vb = {
                k: apply_randomized_response(v["bit_vector"], epsilon=epsilon, seed=303 + idx + i)["perturbed_vector"]
                for i, (k, v) in enumerate(enc_b["fields"].items())
            }
            pid = f"{ra.get('patient_id', 'A')}__{rb.get('patient_id', 'B')}"
            sim = extract_pair_features(va, vb, pair_id=pid)
            prepared_pairs.append({"pair_id": pid, "feature_vector": sim["feature_vector"], "similarity": sim["by_field"]})

    res = predict_candidate_pairs(
        prepared_pairs,
        model_run_id=model_run_id,
        model_type=model_type,
        persist=bool(payload.get("persist", False)),
    )
    for pred, prep in zip(res["predictions"], prepared_pairs):
        pred["feature_vector"] = prep["feature_vector"]
        if "similarity" in prep:
            pred["similarity"] = prep["similarity"]
    return success_response(res, mode="trained_experiment")
