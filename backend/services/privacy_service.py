"""Differential privacy randomized response perturbation for Bloom filter vectors."""

import math
import random
from typing import Any
from database.db import get_connection
from services.similarity_service import dice_similarity
from utils.responses import make_run_id, utc_now_iso


def flip_probability_from_epsilon(epsilon: float) -> float:
    """Compute randomized response bit-flip probability p = 1 / (1 + exp(epsilon / 2)).

    Using local DP per bit with calibrated probability bounded in (0, 0.5).
    """
    eps = max(0.1, min(10.0, float(epsilon)))
    return 1.0 / (1.0 + math.exp(eps / 2.0))


def apply_randomized_response(
    bit_vector: list[int],
    epsilon: float = 2.0,
    *,
    seed: int | None = 42,
    encoding_run_id: str = "adhoc",
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Perturb a binary Bloom filter vector using randomized response bit-flipping."""
    rng = random.Random(seed) if seed is not None else random.Random()
    flip_prob = flip_probability_from_epsilon(epsilon)

    perturbed: list[int] = []
    flipped_indices: list[int] = []
    for idx, bit in enumerate(bit_vector):
        b = 1 if int(bit) == 1 else 0
        if rng.random() < flip_prob:
            perturbed.append(1 - b)
            flipped_indices.append(idx)
        else:
            perturbed.append(b)

    total_bits = len(bit_vector)
    actual_flip_rate = (len(flipped_indices) / total_bits) if total_bits else 0.0
    retained_similarity = dice_similarity(bit_vector, perturbed)
    run_id = make_run_id("dp")

    if persist:
        conn = get_connection(db_path)
        try:
            conn.execute(
                """
                INSERT INTO privacy_runs (
                    run_id, encoding_run_id, epsilon, flip_probability,
                    original_vector, perturbed_vector, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run_id,
                    encoding_run_id,
                    float(epsilon),
                    round(flip_prob, 6),
                    "".join(str(x) for x in bit_vector),
                    "".join(str(x) for x in perturbed),
                    utc_now_iso(),
                ),
            )
            conn.commit()
        finally:
            conn.close()

    return {
        "run_id": run_id,
        "epsilon": round(float(epsilon), 2),
        "theoretical_flip_probability": round(flip_prob, 4),
        "observed_flip_rate": round(actual_flip_rate, 4),
        "flipped_bit_count": len(flipped_indices),
        "flipped_indices": flipped_indices,
        "total_bits": total_bits,
        "original_vector": [int(x) for x in bit_vector],
        "perturbed_vector": perturbed,
        "self_dice_similarity_after_noise": round(retained_similarity, 4),
        "privacy_utility_curve": compute_privacy_utility_curve(bit_vector),
        "warning": (
            "Differential privacy reduces individual bit certainty mathematically, but does NOT "
            "guarantee complete security under high epsilon, repeated queries, or correlated fields."
        ),
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }


def compute_privacy_utility_curve(bit_vector: list[int]) -> list[dict[str, float]]:
    """Compute empirical bit-retention and flip-rate across standard epsilon budgets."""
    epsilons = [0.5, 1.0, 1.5, 2.0, 3.0, 5.0, 8.0]
    curve = []
    for eps in epsilons:
        p = flip_probability_from_epsilon(eps)
        rng = random.Random(int(eps * 100) + 42)
        pert = [1 - b if rng.random() < p else b for b in bit_vector]
        curve.append(
            {
                "epsilon": eps,
                "flip_probability": round(p, 4),
                "retained_dice": round(dice_similarity(bit_vector, pert), 4),
            }
        )
    return curve
