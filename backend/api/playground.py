"""End-to-end Demo Playground orchestrator API route."""

from flask import Blueprint, request
from services.analytics_service import compute_analytics_summary
from services.blocking_service import run_lsh_blocking
from services.dataset_service import get_sample_datasets, preprocess_record
from services.encoding_service import encode_patient_fields
from services.explainability_service import compute_shap_explanation
from services.model_service import predict_candidate_pairs, train_and_evaluate_models
from services.privacy_service import apply_randomized_response
from services.similarity_service import extract_pair_features
from utils.responses import make_run_id, success_response
from utils.security import mask_patient_record


playground_bp = Blueprint("playground", __name__)


@playground_bp.post("/playground/run")
def run_full_pipeline():
    """Execute every stage of the PatientLink AI synthetic pipeline end-to-end."""
    payload = request.get_json(silent=True) or {}
    epsilon = float(payload.get("epsilon", 2.0))
    qgram_size = int(payload.get("qgram_size", 2))
    bf_size = int(payload.get("bloom_filter_size", 64))
    hash_count = int(payload.get("hash_count", 3))
    model_type = str(payload.get("model_type", "random_forest"))
    num_tables = int(payload.get("num_tables", 2))
    signature_bits = int(payload.get("signature_bits", 4))

    run_id = make_run_id("play")

    # Stage 1: Raw Synthetic Dataset
    samples = get_sample_datasets()
    h1_raw = samples["datasets"].get("H1", [])
    h2_raw = samples["datasets"].get("H2", [])

    # Stage 2: Preprocessing & Field Isolation
    h1_prep = [preprocess_record(r) for r in h1_raw]
    h2_prep = [preprocess_record(r) for r in h2_raw]

    # Stage 3-5: Field-isolated Q-Gram + Phonetic + Salted HMAC Bloom Filter + DP Noise
    def encode_and_noise(records, offset):
        encoded_items = []
        for idx, rec in enumerate(records):
            enc = encode_patient_fields(
                rec, qgram_size=qgram_size, bloom_filter_size=bf_size, hash_count=hash_count
            )
            noisy_vecs = {}
            for f_idx, (fname, fdata) in enumerate(enc["fields"].items()):
                dp = apply_randomized_response(
                    fdata["bit_vector"], epsilon=epsilon, seed=42 + offset + idx * 17 + f_idx
                )
                noisy_vecs[fname] = dp["perturbed_vector"]
            encoded_items.append(
                {
                    "patient_id": rec["patient_id"],
                    "hospital_id": rec["hospital_id"],
                    "ground_truth_entity_id": rec.get("ground_truth_entity_id"),
                    "raw": rec,
                    "encoding": enc,
                    "vectors": noisy_vecs,
                }
            )
        return encoded_items

    h1_proc = encode_and_noise(h1_raw, 100)
    h2_proc = encode_and_noise(h2_raw, 5000)

    # Stage 6-7: Private LSH Blocking -> Candidate Pairs
    lsh_res = run_lsh_blocking(
        h1_proc,
        h2_proc,
        num_tables=num_tables,
        signature_bits=signature_bits,
        field_for_blocking="phone",
        persist=True,
    )

    # Stage 8: Similarity Feature Extraction
    pair_features = []
    for cp in lsh_res["candidate_pairs"][:40]:
        sim = extract_pair_features(
            cp["record_a"]["vectors"], cp["record_b"]["vectors"], pair_id=cp["pair_id"]
        )
        pair_features.append(
            {
                "pair_id": cp["pair_id"],
                "bucket_id": cp["bucket_id"],
                "record_a": cp["record_a"]["raw"],
                "record_b": cp["record_b"]["raw"],
                "feature_vector": sim["feature_vector"],
                "similarity": sim["by_field"],
                "aggregate": sim["aggregate"],
            }
        )

    # Stage 9: Train & Predict ML Model
    train_res = train_and_evaluate_models(model_types=[model_type], epsilon=epsilon)
    trained_model = train_res["models"][0]
    pred_res = predict_candidate_pairs(
        pair_features, model_run_id=trained_model["model_run_id"], persist=True
    )

    # Stage 10-12: SHAP Explanation + Confidence Routing + Masked Human Review Cards
    featured_pair_idx = 0
    if pair_features:
        best_idx = max(
            range(len(pred_res["predictions"])),
            key=lambda i: pred_res["predictions"][i]["probability"],
        )
        featured_pair_idx = best_idx

    shap_res = (
        compute_shap_explanation(
            pair_features[featured_pair_idx]["feature_vector"],
            model_run_id=trained_model["model_run_id"],
            prediction_id=pred_res["predictions"][featured_pair_idx]["prediction_id"],
            persist=False,
        )
        if pair_features
        else None
    )

    human_recommendations = []
    for pf, pred in zip(pair_features[:12], pred_res["predictions"][:12]):
        human_recommendations.append(
            {
                "prediction_id": pred["prediction_id"],
                "pair_id": pred["pair_id"],
                "bucket_id": pf["bucket_id"],
                "probability": pred["probability"],
                "confidence_tier": pred["confidence_tier"],
                "safety_policy_label": pred["safety_policy_label"],
                "auto_merged": False,
                "record_a_masked": mask_patient_record(pf["record_a"]),
                "record_b_masked": mask_patient_record(pf["record_b"]),
                "aggregate_similarity": pf["aggregate"],
            }
        )

    # Stage 13: Privacy-Aware Analytics
    analytics_res = compute_analytics_summary(
        epsilon=epsilon, predicted_pairs=pred_res["predictions"]
    )

    spotlight_a = h1_proc[0] if h1_proc else None
    spotlight_b = h2_proc[0] if h2_proc else None

    return success_response(
        {
            "run_id": run_id,
            "config": {
                "epsilon": epsilon,
                "qgram_size": qgram_size,
                "bloom_filter_size": bf_size,
                "hash_count": hash_count,
                "model_type": model_type,
                "num_tables": num_tables,
                "signature_bits": signature_bits,
            },
            "stages": {
                "1_raw_dataset": {
                    "hospital_a_count": len(h1_raw),
                    "hospital_b_count": len(h2_raw),
                    "sample_a": h1_raw[0] if h1_raw else None,
                    "sample_b": h2_raw[0] if h2_raw else None,
                    "exact_match_failure": samples["exact_match_failure_demo"],
                },
                "2_preprocessing": {
                    "preprocessed_a": h1_prep[0] if h1_prep else None,
                    "preprocessed_b": h2_prep[0] if h2_prep else None,
                },
                "3_4_encoding_bloom": {
                    "sample_name_qgrams": spotlight_a["encoding"]["fields"]["name"]["qgrams"] if spotlight_a else [],
                    "sample_phonetic": spotlight_a["encoding"]["fields"]["name"]["phonetic_code"] if spotlight_a else None,
                    "sample_original_bits": spotlight_a["encoding"]["fields"]["name"]["bit_vector"] if spotlight_a else [],
                },
                "5_differential_privacy": {
                    "epsilon": epsilon,
                    "sample_perturbed_bits": spotlight_a["vectors"]["name"] if spotlight_a else [],
                    "sample_b_perturbed_bits": spotlight_b["vectors"]["name"] if spotlight_b else [],
                },
                "6_7_lsh_blocking": {
                    "naive_comparisons": lsh_res["naive_cartesian_comparisons"],
                    "candidate_pairs": lsh_res["candidate_pair_count"],
                    "reduction_percentage": lsh_res["reduction_percentage"],
                    "bucket_count": lsh_res["bucket_count"],
                    "top_buckets": lsh_res["buckets"][:8],
                },
                "8_similarity_features": {
                    "sample_pair_id": pair_features[featured_pair_idx]["pair_id"] if pair_features else None,
                    "sample_similarity": pair_features[featured_pair_idx]["similarity"] if pair_features else None,
                    "sample_aggregate": pair_features[featured_pair_idx]["aggregate"] if pair_features else None,
                },
                "9_ml_prediction": {
                    "model_run_id": trained_model["model_run_id"],
                    "model_type": trained_model["model_type"],
                    "metrics": trained_model["metrics"],
                    "confusion_matrix": trained_model["confusion_matrix"],
                    "tier_counts": {
                        "tier_1_high_confidence": sum(1 for p in pred_res["predictions"] if p["confidence_tier"] == "tier_1_high_confidence"),
                        "tier_2_uncertain": sum(1 for p in pred_res["predictions"] if p["confidence_tier"] == "tier_2_uncertain"),
                        "tier_3_likely_non_match": sum(1 for p in pred_res["predictions"] if p["confidence_tier"] == "tier_3_likely_non_match"),
                    },
                },
                "10_shap_explainability": shap_res,
                "11_12_human_review": {
                    "auto_merged_count": 0,
                    "policy_notice": "No patient records are ever merged automatically.",
                    "recommendations": human_recommendations,
                },
                "13_privacy_analytics": analytics_res,
            },
            "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
        },
        run_id=run_id,
    )
