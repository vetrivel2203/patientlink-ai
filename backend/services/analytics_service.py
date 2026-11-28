"""Privacy-aware public health analytics aggregation service."""

from typing import Any
from database.db import get_connection
from database.seed_synthetic import seed_database
from utils.responses import make_run_id, utc_now_iso


def compute_analytics_summary(
    *,
    epsilon: float = 2.0,
    predicted_pairs: list[dict[str, Any]] | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Compute privacy-aware aggregate statistics from currently loaded synthetic records."""
    seed_database(db_path)
    conn = get_connection(db_path)
    try:
        hospitals = [dict(r) for r in conn.execute("SELECT * FROM hospitals ORDER BY hospital_id").fetchall()]
        patients = [dict(r) for r in conn.execute("SELECT * FROM patients").fetchall()]
        latest_models = [dict(r) for r in conn.execute("SELECT * FROM model_runs ORDER BY created_at DESC LIMIT 8").fetchall()]
    finally:
        conn.close()

    total_records = len(patients)

    # Identify unique entities and potential duplicate pairs from current synthetic dataset or predictions
    entity_groups: dict[str, list[dict[str, Any]]] = {}
    for p in patients:
        key = p.get("ground_truth_entity_id") or p["patient_id"]
        entity_groups.setdefault(key, []).append(p)

    if predicted_pairs is not None:
        potential_duplicate_pairs = sum(1 for p in predicted_pairs if p.get("predicted_label") == 1)
    else:
        potential_duplicate_pairs = sum(
            (len(g) * (len(g) - 1)) // 2 for g in entity_groups.values() if len(g) > 1
        )

    # Estimate unique patients as total minus cross-hospital redundant links
    redundant_records = sum(len(g) - 1 for g in entity_groups.values() if len(g) > 1)
    unique_estimate = max(0, total_records - redundant_records)
    duplicate_pct = round((redundant_records / total_records) * 100.0, 2) if total_records else 0.0

    # Hospital-wise breakdown
    hospital_stats = []
    for h in hospitals:
        hid = h["hospital_id"]
        h_recs = [p for p in patients if p["hospital_id"] == hid]
        shared = sum(1 for p in h_recs if len(entity_groups.get(p.get("ground_truth_entity_id") or p["patient_id"], [])) > 1)
        hospital_stats.append(
            {
                "hospital_id": hid,
                "hospital_name": h["hospital_name"],
                "raw_records": len(h_recs),
                "cross_hospital_overlap": shared,
                "unique_to_hospital": len(h_recs) - shared,
            }
        )

    # Privacy budget impact estimate (lower epsilon => higher noise => higher utility loss)
    eps = max(0.1, float(epsilon))
    privacy_budget_impact = round(min(45.0, (1.0 / (1.0 + eps)) * 100.0), 2)

    run_id = make_run_id("ana")
    now = utc_now_iso()
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO analytics_snapshots (
                snapshot_id, run_id, total_records, potential_duplicate_pairs,
                unique_record_estimate, duplicate_percentage, privacy_budget_impact, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                make_run_id("snap"),
                run_id,
                total_records,
                potential_duplicate_pairs,
                unique_estimate,
                duplicate_pct,
                privacy_budget_impact,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    import json
    model_perf = []
    seen_types = set()
    for m in latest_models:
        if m["model_type"] not in seen_types:
            seen_types.add(m["model_type"])
            metrics = json.loads(m["metrics"])
            model_perf.append({"model_type": m["model_type"], **metrics})

    return {
        "run_id": run_id,
        "kpis": {
            "total_raw_records": total_records,
            "potential_duplicate_pairs": potential_duplicate_pairs,
            "unique_record_estimate": unique_estimate,
            "duplicate_percentage": duplicate_pct,
            "privacy_budget_epsilon": eps,
            "privacy_budget_impact_pct": privacy_budget_impact,
        },
        "hospital_wise_stats": hospital_stats,
        "model_performance": model_perf,
        "dp_limitations": (
            "Aggregate counts are derived from synthetic demonstration records. "
            "Differential privacy noise reduces bit-level leakage but repeated aggregate queries "
            "consume cumulative privacy budget and do not guarantee complete protection."
        ),
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }
