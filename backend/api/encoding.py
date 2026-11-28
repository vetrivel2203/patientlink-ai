"""Bloom filter encoding API routes."""

from flask import Blueprint, request
from services.encoding_service import encode_field_bloom_filter, encode_patient_fields
from utils.responses import error_response, success_response
from utils.validation import validate_bloom_params


encoding_bp = Blueprint("encoding", __name__)


@encoding_bp.post("/encoding/bloom-filter")
def build_bloom_filter():
    """Encode a synthetic field value or full synthetic patient record into Bloom filters."""
    payload = request.get_json(silent=True) or {}
    ok, errs = validate_bloom_params(payload)
    if not ok:
        return error_response(errs, status_code=400)

    qgram_size = int(payload.get("qgram_size", 2))
    bf_size = int(payload.get("bloom_filter_size", 64))
    hash_count = int(payload.get("hash_count", 3))

    if "patient" in payload and isinstance(payload["patient"], dict):
        result = encode_patient_fields(
            payload["patient"],
            qgram_size=qgram_size,
            bloom_filter_size=bf_size,
            hash_count=hash_count,
            persist=bool(payload.get("persist", False)),
        )
        return success_response(result, run_id=result["run_id"])

    field_name = str(payload.get("field_name", "name"))
    raw_value = str(payload.get("value", "Anitha Kumar"))
    compare_value = payload.get("compare_value")

    primary = encode_field_bloom_filter(
        field_name,
        raw_value,
        qgram_size=qgram_size,
        bloom_filter_size=bf_size,
        hash_count=hash_count,
    )
    response_data = {"primary": primary}

    if compare_value is not None:
        from services.similarity_service import compute_field_metrics

        secondary = encode_field_bloom_filter(
            field_name,
            str(compare_value),
            qgram_size=qgram_size,
            bloom_filter_size=bf_size,
            hash_count=hash_count,
        )
        response_data["comparison"] = secondary
        response_data["similarity"] = compute_field_metrics(
            primary["bit_vector"], secondary["bit_vector"]
        )

    return success_response(response_data)
