"""Standardized JSON response helpers for PatientLink AI API."""

from datetime import datetime, timezone
import uuid
from flask import jsonify


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).isoformat()


def make_run_id(prefix: str = "run") -> str:
    """Generate a short traceable run identifier."""
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def success_response(
    data: dict | list,
    *,
    run_id: str | None = None,
    mode: str = "live_synthetic_computation",
    warnings: list[str] | None = None,
    status_code: int = 200,
):
    """Build a standardized success response envelope."""
    payload = {
        "success": True,
        "data": data,
        "metadata": {
            "run_id": run_id or make_run_id(),
            "mode": mode,
            "generated_at": utc_now_iso(),
            "warnings": warnings or [],
        },
        "errors": [],
    }
    return jsonify(payload), status_code


def error_response(
    errors: list[str] | str,
    *,
    status_code: int = 400,
    run_id: str | None = None,
    mode: str = "live_synthetic_computation",
):
    """Build a standardized error response envelope."""
    err_list = [errors] if isinstance(errors, str) else list(errors)
    payload = {
        "success": False,
        "data": {},
        "metadata": {
            "run_id": run_id or make_run_id("err"),
            "mode": mode,
            "generated_at": utc_now_iso(),
            "warnings": [],
        },
        "errors": err_list,
    }
    return jsonify(payload), status_code
