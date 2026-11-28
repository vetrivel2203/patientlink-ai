"""Dataset management, CSV ingestion, data-quality profiling, and preprocessing service."""

import csv
import io
import re
from typing import Any
from database.db import get_connection
from database.seed_synthetic import seed_database
from utils.responses import make_run_id, utc_now_iso
from utils.validation import validate_csv_columns


def normalize_date(dob: str) -> str:
    """Normalize heterogeneous DOB formats (DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD) to YYYY-MM-DD."""
    raw = str(dob or "").strip()
    if not raw:
        return ""
    clean = raw.replace("/", "-")
    parts = clean.split("-")
    if len(parts) == 3:
        if len(parts[0]) == 4:
            return f"{parts[0]}-{parts[1].zfill(2)}-{parts[2].zfill(2)}"
        if len(parts[2]) == 4:
            return f"{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
    return clean


def normalize_phone(phone: str) -> str:
    """Strip formatting punctuation from synthetic phone numbers."""
    return re.sub(r"\D", "", str(phone or ""))


def normalize_text(value: str) -> str:
    """Lowercase, trim, expand common street abbreviations, and collapse whitespace."""
    text = str(value or "").strip().lower()
    replacements = {
        " rd": " road",
        " st": " street",
        " ave": " avenue",
        " ln": " lane",
        " pk": " park",
        " ngr": " nagar",
    }
    padded = f" {text} "
    for short, full in replacements.items():
        padded = padded.replace(f"{short} ", f"{full} ")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", padded)).strip()


def preprocess_record(record: dict[str, Any]) -> dict[str, Any]:
    """Return a preprocessed copy of a synthetic patient record."""
    return {
        "patient_id": str(record.get("patient_id", "")).strip(),
        "hospital_id": str(record.get("hospital_id", "")).strip(),
        "name": normalize_text(record.get("name", "")),
        "date_of_birth": normalize_date(record.get("date_of_birth", "")),
        "phone": normalize_phone(record.get("phone", "")),
        "address": normalize_text(record.get("address", "")),
        "is_synthetic": True,
        "ground_truth_entity_id": record.get("ground_truth_entity_id"),
    }


def get_sample_datasets(db_path: str | None = None) -> dict[str, Any]:
    """Fetch synthetic Hospital A, B, and C datasets with quality metrics and exact-match demo."""
    seed_database(db_path)
    conn = get_connection(db_path)
    try:
        hospitals = [dict(r) for r in conn.execute("SELECT * FROM hospitals ORDER BY hospital_id").fetchall()]
        patients = [dict(r) for r in conn.execute("SELECT * FROM patients ORDER BY hospital_id, patient_id").fetchall()]
    finally:
        conn.close()

    by_hospital: dict[str, list[dict[str, Any]]] = {}
    for p in patients:
        p["is_synthetic"] = bool(p.get("is_synthetic", 1))
        by_hospital.setdefault(p["hospital_id"], []).append(p)

    quality_profile = profile_dataset_quality(patients)
    exact_match_demo = run_exact_match_check(
        by_hospital.get("H1", []), by_hospital.get("H2", [])
    )

    return {
        "hospitals": hospitals,
        "datasets": by_hospital,
        "total_records": len(patients),
        "quality_profile": quality_profile,
        "exact_match_failure_demo": exact_match_demo,
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }


def profile_dataset_quality(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute missingness, formatting inconsistencies, and duplicate indicators."""
    total = len(records)
    missing_counts = {"name": 0, "date_of_birth": 0, "phone": 0, "address": 0}
    inconsistent_dob_formats = 0
    inconsistent_phone_formats = 0
    entity_counts: dict[str, int] = {}

    for r in records:
        for field in missing_counts:
            if not str(r.get(field, "") or "").strip():
                missing_counts[field] += 1
        dob = str(r.get("date_of_birth", "") or "").strip()
        if dob and ("/" in dob or (len(dob.split("-")[0]) == 4)):
            inconsistent_dob_formats += 1
        phone = str(r.get("phone", "") or "").strip()
        if phone and not phone.isdigit():
            inconsistent_phone_formats += 1
        eid = r.get("ground_truth_entity_id")
        if eid:
            entity_counts[eid] = entity_counts.get(eid, 0) + 1

    duplicate_entities = sum(1 for c in entity_counts.values() if c > 1)
    return {
        "total_records": total,
        "missing_values": missing_counts,
        "inconsistent_dob_formats": inconsistent_dob_formats,
        "inconsistent_phone_formats": inconsistent_phone_formats,
        "known_duplicate_entities": duplicate_entities,
        "spelling_variation_examples": [
            {"hospital_a": "Anitha Kumar", "hospital_b": "Anita Kumar", "issue": "Phonetic / spelling variation"},
            {"hospital_a": "12 Sample Rd", "hospital_b": "12 Sample Road", "issue": "Address abbreviation mismatch"},
            {"hospital_a": "1987-08-23", "hospital_b": "23/08/1987", "issue": "Date format inconsistency"},
        ],
    }


def run_exact_match_check(
    records_a: list[dict[str, Any]], records_b: list[dict[str, Any]]
) -> dict[str, Any]:
    """Demonstrate why naive exact matching fails across Hospital A and Hospital B."""
    exact_matches = []
    missed_true_duplicates = []

    index_b_exact = {}
    for rb in records_b:
        key = (
            str(rb.get("name", "")).strip().lower(),
            str(rb.get("date_of_birth", "")).strip(),
            str(rb.get("phone", "")).strip(),
        )
        index_b_exact.setdefault(key, []).append(rb)

    by_entity_b = {}
    for rb in records_b:
        if rb.get("ground_truth_entity_id"):
            by_entity_b[rb["ground_truth_entity_id"]] = rb

    for ra in records_a:
        key = (
            str(ra.get("name", "")).strip().lower(),
            str(ra.get("date_of_birth", "")).strip(),
            str(ra.get("phone", "")).strip(),
        )
        matched = index_b_exact.get(key, [])
        if matched:
            exact_matches.append({"record_a": ra["patient_id"], "record_b": matched[0]["patient_id"]})
        else:
            eid = ra.get("ground_truth_entity_id")
            if eid and eid in by_entity_b:
                rb = by_entity_b[eid]
                missed_true_duplicates.append(
                    {
                        "entity_id": eid,
                        "record_a": {"patient_id": ra["patient_id"], "name": ra["name"], "dob": ra["date_of_birth"], "phone": ra["phone"], "address": ra["address"]},
                        "record_b": {"patient_id": rb["patient_id"], "name": rb["name"], "dob": rb["date_of_birth"], "phone": rb["phone"], "address": rb["address"]},
                        "reason": "Spelling, abbreviation, punctuation, or missing field prevented exact match",
                    }
                )

    total_true_pairs = len(exact_matches) + len(missed_true_duplicates)
    recall = (len(exact_matches) / total_true_pairs) if total_true_pairs else 0.0
    return {
        "exact_matches_found": len(exact_matches),
        "missed_true_duplicates": len(missed_true_duplicates),
        "exact_match_recall": round(recall, 4),
        "missed_examples": missed_true_duplicates[:6],
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }


def ingest_synthetic_csv(
    csv_text: str, file_name: str = "uploaded_synthetic.csv", db_path: str | None = None
) -> tuple[bool, dict[str, Any] | list[str]]:
    """Parse, validate, and store an uploaded synthetic CSV dataset."""
    seed_database(db_path)
    reader = csv.DictReader(io.StringIO(csv_text))
    if not reader.fieldnames:
        return False, ["CSV file appears empty or missing header row."]

    ok, errs = validate_csv_columns(reader.fieldnames)
    if not ok:
        return False, errs

    rows = []
    now = utc_now_iso()
    for idx, raw_row in enumerate(reader):
        row = {k.strip().lower(): (v or "").strip() for k, v in raw_row.items() if k}
        if not row.get("patient_id") or not row.get("hospital_id"):
            return False, [f"Row {idx + 2} is missing patient_id or hospital_id."]
        rows.append(
            {
                "patient_id": row["patient_id"],
                "hospital_id": row["hospital_id"],
                "name": row.get("name", ""),
                "date_of_birth": row.get("date_of_birth", ""),
                "phone": row.get("phone", ""),
                "address": row.get("address", ""),
                "is_synthetic": 1,
                "ground_truth_entity_id": row.get("ground_truth_entity_id") or None,
                "created_at": now,
            }
        )

    if not rows:
        return False, ["CSV contains zero data rows."]

    run_id = make_run_id("ds")
    conn = get_connection(db_path)
    try:
        for hid in {r["hospital_id"] for r in rows}:
            conn.execute(
                "INSERT OR IGNORE INTO hospitals (hospital_id, hospital_name, created_at) VALUES (?, ?, ?)",
                (hid, f"{hid} (Uploaded Synthetic)", now),
            )
        conn.executemany(
            """
            INSERT OR REPLACE INTO patients (
                patient_id, hospital_id, name, date_of_birth, phone, address,
                is_synthetic, ground_truth_entity_id, created_at
            ) VALUES (:patient_id, :hospital_id, :name, :date_of_birth, :phone, :address, :is_synthetic, :ground_truth_entity_id, :created_at)
            """,
            rows,
        )
        conn.execute(
            "INSERT INTO dataset_runs (run_id, source_type, file_name, record_count, created_at, status) VALUES (?, ?, ?, ?, ?, ?)",
            (run_id, "uploaded_synthetic_csv", file_name, len(rows), now, "ingested"),
        )
        conn.commit()
    finally:
        conn.close()

    return True, {
        "run_id": run_id,
        "file_name": file_name,
        "ingested_count": len(rows),
        "quality_profile": profile_dataset_quality(rows),
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }
