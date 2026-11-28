"""Private Locality-Sensitive Hashing (LSH) blocking for O(N^2) reduction."""

from typing import Any
from database.db import get_connection
from utils.responses import make_run_id, utc_now_iso


def compute_lsh_signature(bit_vector: list[int], bit_positions: list[int]) -> str:
    """Construct a binary LSH bucket signature from chosen Bloom filter bit indices."""
    n = len(bit_vector)
    if n == 0:
        return "0"
    sig_bits = [str(bit_vector[pos % n]) for pos in bit_positions]
    return "".join(sig_bits)


def run_lsh_blocking(
    encoded_records_a: list[dict[str, Any]],
    encoded_records_b: list[dict[str, Any]],
    *,
    num_tables: int = 2,
    signature_bits: int = 4,
    field_for_blocking: str = "phone",
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Group records from Hospital A and B into LSH buckets and emit candidate pairs.

    Uses multi-table bit-sampling LSH on the perturbed Bloom filter of the selected
    field plus a fallback name phonetic signature table when phone is missing.
    """
    run_id = make_run_id("lsh")
    now = utc_now_iso()

    # Deterministic bit sampling tables per LSH table
    sample_positions = [
        [(t * 11 + k * 7) % 64 for k in range(signature_bits)]
        for t in range(num_tables)
    ]

    buckets: dict[str, dict[str, list[dict[str, Any]]]] = {}

    def assign_record(rec: dict[str, Any], side: str) -> list[str]:
        assigned = []
        vec = rec["vectors"].get(field_for_blocking) or rec["vectors"].get("name", [])
        # Also include a secondary table on name so missing phone doesn't lose matches
        name_vec = rec["vectors"].get("name", vec)
        for t_idx, positions in enumerate(sample_positions):
            target_vec = vec if (t_idx == 0 and sum(vec) > 0) else name_vec
            sig = compute_lsh_signature(target_vec, positions)
            bkey = f"Bucket_T{t_idx + 1}_{sig}"
            buckets.setdefault(bkey, {"A": [], "B": []})
            buckets[bkey][side].append(rec)
            assigned.append(bkey)
        return assigned

    for ra in encoded_records_a:
        assign_record(ra, "A")
    for rb in encoded_records_b:
        assign_record(rb, "B")

    candidate_pairs: list[dict[str, Any]] = []
    seen_pairs: set[tuple[str, str]] = set()
    bucket_summaries: list[dict[str, Any]] = []

    for bkey, groups in sorted(buckets.items()):
        a_list = groups["A"]
        b_list = groups["B"]
        bucket_summaries.append(
            {
                "bucket_id": bkey,
                "hospital_a_count": len(a_list),
                "hospital_b_count": len(b_list),
                "total_members": len(a_list) + len(b_list),
                "sample_records_a": [r["patient_id"] for r in a_list[:4]],
                "sample_records_b": [r["patient_id"] for r in b_list[:4]],
            }
        )
        for ra in a_list:
            for rb in b_list:
                key = (ra["patient_id"], rb["patient_id"])
                if key not in seen_pairs:
                    seen_pairs.add(key)
                    candidate_pairs.append(
                        {
                            "pair_id": f"{ra['patient_id']}__{rb['patient_id']}",
                            "bucket_id": bkey,
                            "record_a": ra,
                            "record_b": rb,
                        }
                    )

    naive_comparisons = len(encoded_records_a) * len(encoded_records_b)
    candidate_count = len(candidate_pairs)
    reduction_pct = (
        ((naive_comparisons - candidate_count) / naive_comparisons) * 100.0
        if naive_comparisons > 0
        else 0.0
    )

    if persist:
        conn = get_connection(db_path)
        try:
            for b in bucket_summaries:
                conn.execute(
                    "INSERT OR REPLACE INTO lsh_buckets (bucket_id, run_id, signature, member_count, created_at) VALUES (?, ?, ?, ?, ?)",
                    (f"{run_id}_{b['bucket_id']}", run_id, b["bucket_id"], b["total_members"], now),
                )
            for cp in candidate_pairs:
                conn.execute(
                    "INSERT OR REPLACE INTO candidate_pairs (pair_id, run_id, record_a_id, record_b_id, bucket_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (cp["pair_id"], run_id, cp["record_a"]["patient_id"], cp["record_b"]["patient_id"], cp["bucket_id"], now),
                )
            conn.commit()
        finally:
            conn.close()

    return {
        "run_id": run_id,
        "num_tables": num_tables,
        "signature_bits": signature_bits,
        "blocking_field": field_for_blocking,
        "naive_cartesian_comparisons": naive_comparisons,
        "candidate_pair_count": candidate_count,
        "reduction_percentage": round(reduction_pct, 2),
        "bucket_count": len(bucket_summaries),
        "buckets": bucket_summaries,
        "candidate_pairs": candidate_pairs,
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }
