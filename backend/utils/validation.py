"""Input validation helpers for synthetic datasets and pipeline parameters."""

from typing import Any


REQUIRED_COLUMNS = {"patient_id", "hospital_id", "name", "date_of_birth", "phone", "address"}


def validate_csv_columns(columns: list[str]) -> tuple[bool, list[str]]:
    """Validate that an uploaded synthetic CSV contains all required columns."""
    normalized = {c.strip().lower() for c in columns if isinstance(c, str)}
    missing = sorted(REQUIRED_COLUMNS - normalized)
    if missing:
        return False, [f"Missing required columns: {', '.join(missing)}"]
    return True, []


def validate_bloom_params(payload: dict[str, Any]) -> tuple[bool, list[str]]:
    """Validate Bloom filter configuration parameters."""
    errors: list[str] = []
    qgram_size = payload.get("qgram_size", 2)
    bf_size = payload.get("bloom_filter_size", 64)
    hash_count = payload.get("hash_count", 3)

    if not isinstance(qgram_size, int) or not (1 <= qgram_size <= 5):
        errors.append("qgram_size must be an integer between 1 and 5.")
    if not isinstance(bf_size, int) or not (16 <= bf_size <= 512):
        errors.append("bloom_filter_size must be an integer between 16 and 512.")
    if not isinstance(hash_count, int) or not (1 <= hash_count <= 10):
        errors.append("hash_count must be an integer between 1 and 10.")
    return len(errors) == 0, errors


def validate_epsilon(epsilon: Any) -> tuple[bool, str | None]:
    """Validate differential privacy epsilon parameter."""
    try:
        val = float(epsilon)
    except (TypeError, ValueError):
        return False, "epsilon must be a numeric value."
    if not (0.1 <= val <= 10.0):
        return False, "epsilon must be between 0.1 and 10.0."
    return True, None
