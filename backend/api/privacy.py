"""Differential privacy randomized response API routes."""

from flask import Blueprint, request
from services.encoding_service import encode_field_bloom_filter
from services.privacy_service import apply_randomized_response
from services.similarity_service import compute_field_metrics
from utils.responses import error_response, success_response
from utils.validation import validate_epsilon


privacy_bp = Blueprint("privacy", __name__)


@privacy_bp.post("/privacy/randomized-response")
def perturb_vector():
    """Apply randomized response DP bit-flipping to a Bloom filter bit vector."""
    payload = request.get_json(silent=True) or {}
    ok, err = validate_epsilon(payload.get("epsilon", 2.0))
    if not ok:
        return error_response(err or "Invalid epsilon", status_code=400)

    epsilon = float(payload.get("epsilon", 2.0))
    seed = payload.get("seed", 42)
    bit_vector = payload.get("bit_vector")

    if not isinstance(bit_vector, list) or not bit_vector:
        field_name = str(payload.get("field_name", "name"))
        raw_value = str(payload.get("value", "Anitha Kumar"))
        enc = encode_field_bloom_filter(field_name, raw_value)
        bit_vector = enc["bit_vector"]

    result = apply_randomized_response(
        bit_vector,
        epsilon=epsilon,
        seed=seed,
        persist=bool(payload.get("persist", False)),
    )

    if payload.get("compare_vector") and isinstance(payload["compare_vector"], list):
        comp_dp = apply_randomized_response(
            payload["compare_vector"],
            epsilon=epsilon,
            seed=(int(seed) + 99) if seed is not None else None,
        )
        result["compare_perturbed_vector"] = comp_dp["perturbed_vector"]
        result["post_noise_similarity"] = compute_field_metrics(
            result["perturbed_vector"], comp_dp["perturbed_vector"]
        )
        result["pre_noise_similarity"] = compute_field_metrics(
            bit_vector, [int(x) for x in payload["compare_vector"]]
        )

    return success_response(result, run_id=result["run_id"])
