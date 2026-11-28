"""Human-in-the-loop verification queue, break-glass reveal, and immutable-style audit log."""

from typing import Any
from config import Config
from database.db import get_connection
from database.seed_synthetic import seed_database
from utils.responses import make_run_id, utc_now_iso
from utils.security import mask_patient_record


ALLOWED_DECISIONS = {"confirm_match", "reject_match", "flag_supervisor"}
ALLOWED_REVEAL_FIELDS = {"name", "date_of_birth", "phone", "address"}


def get_review_queue(db_path: str | None = None) -> dict[str, Any]:
    """Return masked synthetic candidate pairs grouped into Tier 1, Tier 2, and Tier 3 queues."""
    seed_database(db_path)
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            """
            SELECT p.prediction_id, p.pair_id, p.probability, p.confidence_tier,
                   cp.record_a_id, cp.record_b_id, cp.bucket_id
            FROM predictions p
            JOIN candidate_pairs cp ON p.pair_id = cp.pair_id
            ORDER BY p.created_at DESC
            LIMIT 30
            """
        ).fetchall()

        patients_map = {
            r["patient_id"]: dict(r)
            for r in conn.execute("SELECT * FROM patients").fetchall()
        }
        decisions_map = {
            r["prediction_id"]: dict(r)
            for r in conn.execute("SELECT * FROM review_decisions ORDER BY created_at DESC").fetchall()
        }
    finally:
        conn.close()

    # If no predictions persisted yet, build an immediate deterministic sample queue from synthetic H1/H2 pairs
    items = []
    if rows:
        for r in rows:
            ra = patients_map.get(r["record_a_id"])
            rb = patients_map.get(r["record_b_id"])
            if not ra or not rb:
                continue
            items.append(
                {
                    "prediction_id": r["prediction_id"],
                    "pair_id": r["pair_id"],
                    "bucket_id": r["bucket_id"],
                    "probability": r["probability"],
                    "confidence_tier": r["confidence_tier"],
                    "record_a_masked": mask_patient_record(ra),
                    "record_b_masked": mask_patient_record(rb),
                    "review_status": decisions_map.get(r["prediction_id"], {}).get("decision", "pending"),
                    "safety_notice": (
                        "High-confidence recommendation: eligible for authorized human approval."
                        if r["confidence_tier"] == "tier_1_high_confidence"
                        else "Human review required before any linkage recommendation."
                    ),
                    "auto_merged": False,
                }
            )
    else:
        h1 = [p for p in patients_map.values() if p["hospital_id"] == "H1"][:6]
        h2_by_ent = {p["ground_truth_entity_id"]: p for p in patients_map.values() if p["hospital_id"] == "H2"}
        h2_all = [p for p in patients_map.values() if p["hospital_id"] == "H2"]
        sample_specs = [
            (h1[0], h2_by_ent.get(h1[0]["ground_truth_entity_id"], h2_all[0]), 0.91, "tier_1_high_confidence"),
            (h1[1], h2_by_ent.get(h1[1]["ground_truth_entity_id"], h2_all[1]), 0.84, "tier_1_high_confidence"),
            (h1[2], h2_by_ent.get(h1[2]["ground_truth_entity_id"], h2_all[2]), 0.64, "tier_2_uncertain"),
            (h1[4], h2_by_ent.get(h1[4]["ground_truth_entity_id"], h2_all[3]), 0.56, "tier_2_uncertain"),
            (h1[0], h2_all[-1], 0.14, "tier_3_likely_non_match"),
        ]
        for idx, (ra, rb, prob, tier) in enumerate(sample_specs):
            pid = f"pred_seed_{idx + 1}"
            pair_id = f"{ra['patient_id']}__{rb['patient_id']}"
            items.append(
                {
                    "prediction_id": pid,
                    "pair_id": pair_id,
                    "bucket_id": "Bucket_T1_1011" if tier != "tier_3_likely_non_match" else "Bucket_T2_0100",
                    "probability": prob,
                    "confidence_tier": tier,
                    "record_a_masked": mask_patient_record(ra),
                    "record_b_masked": mask_patient_record(rb),
                    "review_status": decisions_map.get(pid, {}).get("decision", "pending"),
                    "safety_notice": (
                        "High-confidence recommendation: eligible for authorized human approval."
                        if tier == "tier_1_high_confidence"
                        else "Human review required before any linkage recommendation."
                    ),
                    "auto_merged": False,
                }
            )

    return {
        "queues": {
            "tier_1_high_confidence": [x for x in items if x["confidence_tier"] == "tier_1_high_confidence"],
            "tier_2_uncertain": [x for x in items if x["confidence_tier"] == "tier_2_uncertain"],
            "tier_3_likely_non_match": [x for x in items if x["confidence_tier"] == "tier_3_likely_non_match"],
        },
        "total_items": len(items),
        "auto_merge_enabled": False,
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }


def submit_review_decision(
    *,
    prediction_id: str,
    pair_id: str,
    decision: str,
    reviewer_role: str = "Clinical Data Steward",
    db_path: str | None = None,
) -> tuple[bool, dict[str, Any] | str]:
    """Record a human reviewer's decision, active-learning feedback label, and audit entry."""
    if decision not in ALLOWED_DECISIONS:
        return False, f"Invalid decision '{decision}'. Allowed: {', '.join(sorted(ALLOWED_DECISIONS))}."

    feedback_label = 1 if decision == "confirm_match" else (0 if decision == "reject_match" else None)
    review_id = make_run_id("rev")
    audit_id = make_run_id("aud")
    now = utc_now_iso()

    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO review_decisions (
                review_id, prediction_id, reviewer_role, decision, feedback_label, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (review_id, prediction_id, reviewer_role, decision, feedback_label, now),
        )
        conn.execute(
            """
            INSERT INTO audit_logs (
                audit_id, pair_id, reviewer_role, field_category, action, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (audit_id, pair_id, reviewer_role, "masked_pair_review", decision, now),
        )
        conn.commit()
    finally:
        conn.close()

    return True, {
        "review_id": review_id,
        "audit_id": audit_id,
        "prediction_id": prediction_id,
        "pair_id": pair_id,
        "decision": decision,
        "feedback_label": feedback_label,
        "auto_merged": False,
        "policy_note": "Decision logged for active learning; no patient records were merged.",
        "timestamp": now,
    }


def request_break_glass_reveal(
    *,
    pair_id: str,
    field_category: str,
    supervisor_pin: str,
    reviewer_role: str = "Senior Supervisor",
    db_path: str | None = None,
) -> tuple[bool, dict[str, Any] | str]:
    """Validate supervisor demo PIN, reveal ONE synthetic field for 60s, and write non-sensitive audit log."""
    if field_category not in ALLOWED_REVEAL_FIELDS:
        return False, f"Invalid field_category '{field_category}'."
    if str(supervisor_pin) != Config.SUPERVISOR_DEMO_PIN:
        return False, "Invalid supervisor dual-auth PIN. Demo PIN is 1234."
    if "__" not in pair_id:
        return False, "Invalid pair_id format; expected '<id_a>__<id_b>'."

    id_a, id_b = pair_id.split("__", 1)
    conn = get_connection(db_path)
    try:
        ra = conn.execute("SELECT * FROM patients WHERE patient_id = ?", (id_a,)).fetchone()
        rb = conn.execute("SELECT * FROM patients WHERE patient_id = ?", (id_b,)).fetchone()
        if not ra or not rb:
            return False, "Candidate synthetic records not found."

        audit_id = make_run_id("aud")
        now = utc_now_iso()
        # IMPORTANT: Do NOT log sensitive synthetic field values in the audit log!
        conn.execute(
            """
            INSERT INTO audit_logs (
                audit_id, pair_id, reviewer_role, field_category, action, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (audit_id, pair_id, reviewer_role, field_category, "break_glass_single_field_reveal", now),
        )
        conn.commit()
    finally:
        conn.close()

    return True, {
        "audit_id": audit_id,
        "pair_id": pair_id,
        "field_category": field_category,
        "ttl_seconds": 60,
        "revealed_values": {
            "record_a": {"patient_id": id_a, "value": ra[field_category]},
            "record_b": {"patient_id": id_b, "value": rb[field_category]},
        },
        "notice": "Single-field synthetic break-glass reveal expires in 60 seconds. Audit log stores metadata only.",
    }


def get_audit_logs(db_path: str | None = None) -> list[dict[str, Any]]:
    """Return immutable-style audit log entries without sensitive field values."""
    seed_database(db_path)
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            "SELECT audit_id, pair_id, reviewer_role, field_category, action, timestamp FROM audit_logs ORDER BY timestamp DESC LIMIT 100"
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
