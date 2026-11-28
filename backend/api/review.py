"""Human-in-the-loop verification, break-glass reveal, and audit log API routes."""

from flask import Blueprint, request
from services.review_service import (
    get_audit_logs,
    get_review_queue,
    request_break_glass_reveal,
    submit_review_decision,
)
from utils.responses import error_response, success_response


review_bp = Blueprint("review", __name__)


@review_bp.get("/review/queue")
def review_queue():
    """Return masked synthetic candidate pairs grouped by confidence lane."""
    return success_response(get_review_queue())


@review_bp.post("/review/decision")
def review_decision():
    """Submit a human reviewer decision and active-learning feedback label."""
    payload = request.get_json(silent=True) or {}
    prediction_id = str(payload.get("prediction_id", "")).strip()
    pair_id = str(payload.get("pair_id", "")).strip()
    decision = str(payload.get("decision", "")).strip()
    reviewer_role = str(payload.get("reviewer_role", "Clinical Data Steward")).strip()

    if not prediction_id or not pair_id or not decision:
        return error_response("prediction_id, pair_id, and decision are required.", status_code=400)

    ok, result = submit_review_decision(
        prediction_id=prediction_id,
        pair_id=pair_id,
        decision=decision,
        reviewer_role=reviewer_role,
    )
    if not ok:
        return error_response(str(result), status_code=400)
    return success_response(result, status_code=201)


@review_bp.post("/review/break-glass")
def break_glass_reveal():
    """Reveal a single synthetic field for 60 seconds after supervisor PIN validation."""
    payload = request.get_json(silent=True) or {}
    pair_id = str(payload.get("pair_id", "")).strip()
    field_category = str(payload.get("field_category", "name")).strip()
    supervisor_pin = str(payload.get("supervisor_pin", "")).strip()
    reviewer_role = str(payload.get("reviewer_role", "Senior Supervisor")).strip()

    ok, result = request_break_glass_reveal(
        pair_id=pair_id,
        field_category=field_category,
        supervisor_pin=supervisor_pin,
        reviewer_role=reviewer_role,
    )
    if not ok:
        return error_response(str(result), status_code=403 if "PIN" in str(result) else 400)
    return success_response(result)


@review_bp.get("/review/audit")
def fetch_audit_log():
    """Return non-sensitive audit log entries."""
    logs = get_audit_logs()
    return success_response({"logs": logs, "count": len(logs)})
