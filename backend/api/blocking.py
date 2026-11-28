"""LSH blocking and similarity calculation API routes."""

from flask import Blueprint, request
from services.blocking_service import run_lsh_blocking
from services.dataset_service import get_sample_datasets
from services.encoding_service import encode_patient_fields
from services.privacy_service import apply_randomized_response
from services.similarity_service import extract_pair_features
from utils.responses import error_response, success_response


blocking_bp = Blueprint("blocking", __name__)


@blocking_bp.post("/blocking/lsh")
def lsh_blocking():
    """Run private LSH blocking on Hospital A and B synthetic records."""
    payload = request.get_json(silent=True) or {}
    num_tables = int(payload.get("num_tables", 2))
    signature_bits = int(payload.get("signature_bits", 4))
    epsilon = float(payload.get("epsilon", 2.0))
    blocking_field = str(payload.get("blocking_field", "phone"))

    if not (1 <= num_tables <= 6) or not (2 <= signature_bits <= 12):
        return error_response("num_tables must be 1-6 and signature_bits must be 2-12.")

    samples = get_sample_datasets()
    h1 = samples["datasets"].get("H1", [])
    h2 = samples["datasets"].get("H2", [])

    def prepare(rows, offset):
        out = []
        for idx, rec in enumerate(rows):
            enc = encode_patient_fields(rec)
            vectors = {}
            for f_idx, (fname, fdata) in enumerate(enc["fields"].items()):
                dp = apply_randomized_response(
                    fdata["bit_vector"], epsilon=epsilon, seed=42 + offset + idx * 17 + f_idx
                )
                vectors[fname] = dp["perturbed_vector"]
            out.append(
                {
                    "patient_id": rec["patient_id"],
                    "hospital_id": rec["hospital_id"],
                    "ground_truth_entity_id": rec.get("ground_truth_entity_id"),
                    "vectors": vectors,
                }
            )
        return out

    enc_a = prepare(h1, 100)
    enc_b = prepare(h2, 5000)
    res = run_lsh_blocking(
        enc_a,
        enc_b,
        num_tables=num_tables,
        signature_bits=signature_bits,
        field_for_blocking=blocking_field,
        persist=bool(payload.get("persist", False)),
    )

    # Return slim candidate summary so response stays fast and readable
    slim_candidates = []
    for cp in res["candidate_pairs"][:50]:
        sim = extract_pair_features(cp["record_a"]["vectors"], cp["record_b"]["vectors"], pair_id=cp["pair_id"])
        slim_candidates.append(
            {
                "pair_id": cp["pair_id"],
                "bucket_id": cp["bucket_id"],
                "record_a_id": cp["record_a"]["patient_id"],
                "record_b_id": cp["record_b"]["patient_id"],
                "is_synthetic_true_match": (
                    cp["record_a"].get("ground_truth_entity_id") is not None
                    and cp["record_a"].get("ground_truth_entity_id")
                    == cp["record_b"].get("ground_truth_entity_id")
                ),
                "similarity": sim["by_field"],
                "aggregate": sim["aggregate"],
            }
        )

    return success_response(
        {
            "run_id": res["run_id"],
            "num_tables": res["num_tables"],
            "signature_bits": res["signature_bits"],
            "blocking_field": res["blocking_field"],
            "naive_cartesian_comparisons": res["naive_cartesian_comparisons"],
            "candidate_pair_count": res["candidate_pair_count"],
            "reduction_percentage": res["reduction_percentage"],
            "bucket_count": res["bucket_count"],
            "buckets": res["buckets"][:32],
            "candidate_pairs": slim_candidates,
            "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
        },
        run_id=res["run_id"],
    )


@blocking_bp.post("/similarity/calculate")
def calculate_similarity():
    """Calculate Dice, Jaccard, Cosine, and Hamming metrics for two synthetic records."""
    payload = request.get_json(silent=True) or {}
    rec_a = payload.get("record_a") or {
        "patient_id": "H1-104",
        "name": "Anitha Kumar",
        "date_of_birth": "12-05-1991",
        "phone": "9876543210",
        "address": "12 Sample Rd",
    }
    rec_b = payload.get("record_b") or {
        "patient_id": "H2-892",
        "name": "Anita Kumar",
        "date_of_birth": "12-05-1991",
        "phone": "9876543210",
        "address": "12 Sample Road",
    }
    epsilon = payload.get("epsilon")

    enc_a = encode_patient_fields(rec_a)
    enc_b = encode_patient_fields(rec_b)
    vecs_a = {k: v["bit_vector"] for k, v in enc_a["fields"].items()}
    vecs_b = {k: v["bit_vector"] for k, v in enc_b["fields"].items()}

    if epsilon is not None:
        eps = float(epsilon)
        vecs_a = {k: apply_randomized_response(v, epsilon=eps, seed=101 + i)["perturbed_vector"] for i, (k, v) in enumerate(vecs_a.items())}
        vecs_b = {k: apply_randomized_response(v, epsilon=eps, seed=202 + i)["perturbed_vector"] for i, (k, v) in enumerate(vecs_b.items())}

    pair_id = f"{rec_a.get('patient_id', 'A')}__{rec_b.get('patient_id', 'B')}"
    features = extract_pair_features(vecs_a, vecs_b, pair_id=pair_id)
    return success_response(features)
