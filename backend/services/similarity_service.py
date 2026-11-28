"""Multi-metric Bloom-filter similarity feature extraction service."""

import json
import math
from typing import Any
from database.db import get_connection
from utils.responses import utc_now_iso


FIELDS = ("name", "date_of_birth", "phone", "address")

FEATURE_NAMES = [
    "dice_name", "jaccard_name", "cosine_name", "hamming_name",
    "dice_dob", "jaccard_dob", "cosine_dob", "hamming_dob",
    "dice_phone", "jaccard_phone", "cosine_phone", "hamming_phone",
    "dice_address", "jaccard_address", "cosine_address", "hamming_address",
    "mean_dice", "weighted_similarity",
]


def dice_similarity(vec_a: list[int], vec_b: list[int]) -> float:
    """Compute Sorensen-Dice coefficient for two binary vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    a_sum = sum(1 for x in vec_a if x == 1)
    b_sum = sum(1 for x in vec_b if x == 1)
    if a_sum + b_sum == 0:
        return 0.0
    inter = sum(1 for x, y in zip(vec_a, vec_b) if x == 1 and y == 1)
    return (2.0 * inter) / (a_sum + b_sum)


def jaccard_similarity(vec_a: list[int], vec_b: list[int]) -> float:
    """Compute Jaccard index for two binary vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    inter = sum(1 for x, y in zip(vec_a, vec_b) if x == 1 and y == 1)
    union = sum(1 for x, y in zip(vec_a, vec_b) if x == 1 or y == 1)
    return (inter / union) if union > 0 else 0.0


def cosine_similarity(vec_a: list[int], vec_b: list[int]) -> float:
    """Compute Cosine similarity for two binary vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    a_sum = sum(1 for x in vec_a if x == 1)
    b_sum = sum(1 for x in vec_b if x == 1)
    if a_sum == 0 or b_sum == 0:
        return 0.0
    inter = sum(1 for x, y in zip(vec_a, vec_b) if x == 1 and y == 1)
    return inter / math.sqrt(a_sum * b_sum)


def hamming_distance_ratio(vec_a: list[int], vec_b: list[int]) -> float:
    """Compute normalized Hamming distance (fraction of differing bits in [0, 1])."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 1.0
    diff = sum(1 for x, y in zip(vec_a, vec_b) if int(x) != int(y))
    return diff / len(vec_a)


def compute_field_metrics(vec_a: list[int], vec_b: list[int]) -> dict[str, float]:
    """Compute Dice, Jaccard, Cosine, and normalized Hamming distance for one field."""
    return {
        "dice": round(dice_similarity(vec_a, vec_b), 4),
        "jaccard": round(jaccard_similarity(vec_a, vec_b), 4),
        "cosine": round(cosine_similarity(vec_a, vec_b), 4),
        "hamming": round(hamming_distance_ratio(vec_a, vec_b), 4),
    }


def extract_pair_features(
    vectors_a: dict[str, list[int]],
    vectors_b: dict[str, list[int]],
    *,
    pair_id: str | None = None,
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Compute all 4 metrics across all 4 isolated fields plus aggregate features."""
    by_field: dict[str, dict[str, float]] = {}
    for field in FIELDS:
        va = vectors_a.get(field, [])
        vb = vectors_b.get(field, [])
        by_field[field] = compute_field_metrics(va, vb)

    mean_dice = round(
        sum(by_field[f]["dice"] for f in FIELDS) / len(FIELDS), 4
    )
    # Domain-weighted aggregate emphasizing DOB and Phone alongside Name and Address
    weighted_sim = round(
        0.30 * by_field["name"]["dice"]
        + 0.30 * by_field["date_of_birth"]["dice"]
        + 0.25 * by_field["phone"]["dice"]
        + 0.15 * by_field["address"]["dice"],
        4,
    )

    flat_features = {
        "dice_name": by_field["name"]["dice"],
        "jaccard_name": by_field["name"]["jaccard"],
        "cosine_name": by_field["name"]["cosine"],
        "hamming_name": by_field["name"]["hamming"],
        "dice_dob": by_field["date_of_birth"]["dice"],
        "jaccard_dob": by_field["date_of_birth"]["jaccard"],
        "cosine_dob": by_field["date_of_birth"]["cosine"],
        "hamming_dob": by_field["date_of_birth"]["hamming"],
        "dice_phone": by_field["phone"]["dice"],
        "jaccard_phone": by_field["phone"]["jaccard"],
        "cosine_phone": by_field["phone"]["cosine"],
        "hamming_phone": by_field["phone"]["hamming"],
        "dice_address": by_field["address"]["dice"],
        "jaccard_address": by_field["address"]["jaccard"],
        "cosine_address": by_field["address"]["cosine"],
        "hamming_address": by_field["address"]["hamming"],
        "mean_dice": mean_dice,
        "weighted_similarity": weighted_sim,
    }

    if persist and pair_id:
        conn = get_connection(db_path)
        try:
            conn.execute(
                """
                INSERT OR REPLACE INTO similarity_features (
                    pair_id, dice_name, jaccard_name, cosine_name, hamming_name,
                    dice_dob, jaccard_dob, cosine_dob, hamming_dob,
                    dice_phone, jaccard_phone, cosine_phone, hamming_phone,
                    dice_address, jaccard_address, cosine_address, hamming_address,
                    aggregate_features, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pair_id,
                    flat_features["dice_name"], flat_features["jaccard_name"], flat_features["cosine_name"], flat_features["hamming_name"],
                    flat_features["dice_dob"], flat_features["jaccard_dob"], flat_features["cosine_dob"], flat_features["hamming_dob"],
                    flat_features["dice_phone"], flat_features["jaccard_phone"], flat_features["cosine_phone"], flat_features["hamming_phone"],
                    flat_features["dice_address"], flat_features["jaccard_address"], flat_features["cosine_address"], flat_features["hamming_address"],
                    json.dumps({"mean_dice": mean_dice, "weighted_similarity": weighted_sim}),
                    utc_now_iso(),
                ),
            )
            conn.commit()
        finally:
            conn.close()

    return {
        "pair_id": pair_id,
        "by_field": by_field,
        "flat_features": flat_features,
        "feature_vector": [flat_features[k] for k in FEATURE_NAMES],
        "aggregate": {
            "mean_dice": mean_dice,
            "weighted_similarity": weighted_sim,
        },
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }
