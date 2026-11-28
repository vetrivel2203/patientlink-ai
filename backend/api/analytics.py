"""Analytics and CSV/PDF export API routes."""

from flask import Blueprint, Response, request
from services.analytics_service import compute_analytics_summary
from services.export_service import generate_summary_csv, generate_summary_pdf
from utils.responses import success_response


analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.post("/analytics/aggregate")
def aggregate_analytics():
    """Compute privacy-aware aggregate public-health analytics on synthetic data."""
    payload = request.get_json(silent=True) or {}
    epsilon = float(payload.get("epsilon", 2.0))
    predicted_pairs = payload.get("predicted_pairs")
    result = compute_analytics_summary(epsilon=epsilon, predicted_pairs=predicted_pairs)
    return success_response(result, run_id=result["run_id"])


@analytics_bp.get("/export/csv")
def export_csv():
    """Download privacy-aware synthetic deduplication summary as CSV."""
    epsilon = float(request.args.get("epsilon", 2.0))
    csv_text = generate_summary_csv(epsilon=epsilon)
    return Response(
        csv_text,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=patientlink_synthetic_summary.csv"},
    )


@analytics_bp.get("/export/pdf")
def export_pdf():
    """Download privacy-aware synthetic deduplication summary as PDF."""
    epsilon = float(request.args.get("epsilon", 2.0))
    pdf_bytes = generate_summary_pdf(epsilon=epsilon)
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={"Content-Disposition": "attachment; filename=patientlink_synthetic_summary.pdf"},
    )
