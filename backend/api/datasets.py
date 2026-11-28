"""Dataset and preprocessing API routes."""

from flask import Blueprint, request
from services.dataset_service import (
    get_sample_datasets,
    ingest_synthetic_csv,
    preprocess_record,
    run_exact_match_check,
)
from utils.responses import error_response, success_response


datasets_bp = Blueprint("datasets", __name__)


@datasets_bp.get("/datasets/samples")
def fetch_samples():
    """Return synthetic Hospital A, B, C datasets, quality profile, and exact-match demo."""
    data = get_sample_datasets()
    return success_response(data, mode="live_synthetic_computation")


@datasets_bp.post("/datasets/upload")
def upload_csv():
    """Ingest and validate an uploaded synthetic CSV file or CSV text payload."""
    csv_text = ""
    file_name = "uploaded_synthetic.csv"
    if "file" in request.files:
        f = request.files["file"]
        file_name = f.filename or file_name
        csv_text = f.read().decode("utf-8", errors="replace")
    else:
        payload = request.get_json(silent=True) or {}
        csv_text = str(payload.get("csv_text", ""))
        file_name = str(payload.get("file_name", file_name))

    if not csv_text.strip():
        return error_response("No CSV content provided.", status_code=400)

    ok, result = ingest_synthetic_csv(csv_text, file_name=file_name)
    if not ok:
        return error_response(result, status_code=400)
    return success_response(result, run_id=result["run_id"], status_code=201)


@datasets_bp.post("/pipeline/preprocess")
def preprocess_records():
    """Preprocess provided synthetic records or check exact-match failure."""
    payload = request.get_json(silent=True) or {}
    records = payload.get("records")
    if not isinstance(records, list):
        samples = get_sample_datasets()
        h1 = samples["datasets"].get("H1", [])
        h2 = samples["datasets"].get("H2", [])
        records = h1 + h2
        exact_check = run_exact_match_check(h1, h2)
    else:
        exact_check = None

    cleaned = [preprocess_record(r) for r in records]
    return success_response(
        {
            "preprocessed_count": len(cleaned),
            "records": cleaned,
            "exact_match_check": exact_check,
            "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
        }
    )
