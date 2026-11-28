"""CSV and ReportLab PDF export service for PatientLink AI synthetic summaries."""

import csv
import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from services.analytics_service import compute_analytics_summary
from utils.responses import utc_now_iso


def generate_summary_csv(epsilon: float = 2.0, db_path: str | None = None) -> str:
    """Generate a CSV summary of privacy-aware synthetic analytics."""
    summary = compute_analytics_summary(epsilon=epsilon, db_path=db_path)
    kpis = summary["kpis"]
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["PatientLink AI — Privacy-Aware Deduplication Summary (Synthetic Demo)"])
    writer.writerow(["Generated At (UTC)", utc_now_iso()])
    writer.writerow(["Policy Notice", "Academic prototype only; synthetic data; no records automatically merged."])
    writer.writerow([])
    writer.writerow(["KPI Metric", "Value", "Classification"])
    writer.writerow(["Total Raw Records", kpis["total_raw_records"], "LIVE_SYNTHETIC_COMPUTATION"])
    writer.writerow(["Potential Duplicate Pairs", kpis["potential_duplicate_pairs"], "LIVE_SYNTHETIC_COMPUTATION"])
    writer.writerow(["Unique Record Estimate", kpis["unique_record_estimate"], "LIVE_SYNTHETIC_COMPUTATION"])
    writer.writerow(["Duplicate Percentage (%)", kpis["duplicate_percentage"], "LIVE_SYNTHETIC_COMPUTATION"])
    writer.writerow(["Privacy Budget Epsilon", kpis["privacy_budget_epsilon"], "LIVE_SYNTHETIC_COMPUTATION"])
    writer.writerow(["Privacy Budget Utility Impact (%)", kpis["privacy_budget_impact_pct"], "PROJECTED_ESTIMATE"])
    writer.writerow([])
    writer.writerow(["Hospital ID", "Hospital Name", "Raw Records", "Cross-Hospital Overlap", "Unique to Hospital"])
    for h in summary["hospital_wise_stats"]:
        writer.writerow([h["hospital_id"], h["hospital_name"], h["raw_records"], h["cross_hospital_overlap"], h["unique_to_hospital"]])
    return buf.getvalue()


def generate_summary_pdf(epsilon: float = 2.0, db_path: str | None = None) -> bytes:
    """Generate a clean ReportLab PDF report of privacy-aware synthetic analytics."""
    summary = compute_analytics_summary(epsilon=epsilon, db_path=db_path)
    kpis = summary["kpis"]
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, title="PatientLink AI Deduplication Summary")
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("PatientLink AI — Privacy-Aware Public Health Summary", styles["Title"]))
    elements.append(Spacer(1, 8))
    elements.append(
        Paragraph(
            f"Generated UTC: {utc_now_iso()} | Mode: Synthetic Academic Demonstration (No Auto-Merge)",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 14))

    kpi_data = [
        ["Metric", "Value", "Result Classification"],
        ["Total Raw Synthetic Records", str(kpis["total_raw_records"]), "LIVE SYNTHETIC COMPUTATION"],
        ["Potential Duplicate Pairs", str(kpis["potential_duplicate_pairs"]), "LIVE SYNTHETIC COMPUTATION"],
        ["Unique Record Estimate", str(kpis["unique_record_estimate"]), "LIVE SYNTHETIC COMPUTATION"],
        ["Duplicate Percentage", f"{kpis['duplicate_percentage']}%", "LIVE SYNTHETIC COMPUTATION"],
        ["Epsilon Privacy Budget", str(kpis["privacy_budget_epsilon"]), "LIVE SYNTHETIC COMPUTATION"],
    ]
    t1 = Table(kpi_data, colWidths=[210, 110, 170])
    t1.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(t1)
    elements.append(Spacer(1, 16))

    hosp_data = [["Hospital", "Raw Records", "Overlap", "Unique"]]
    for h in summary["hospital_wise_stats"]:
        hosp_data.append(
            [h["hospital_name"], str(h["raw_records"]), str(h["cross_hospital_overlap"]), str(h["unique_to_hospital"])]
        )
    t2 = Table(hosp_data, colWidths=[250, 80, 80, 80])
    t2.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E7490")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(t2)
    elements.append(Spacer(1, 16))
    elements.append(
        Paragraph(
            "Disclaimer: Academic prototype using 100% synthetic records. "
            "Differential privacy and Bloom filters mitigate exposure risk but do not provide complete security. "
            "PatientLink AI never automatically merges patient records.",
            styles["Italic"],
        )
    )

    doc.build(elements)
    return buf.getvalue()
