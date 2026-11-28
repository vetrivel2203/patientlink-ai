"""Field-isolated Bloom Filter encoding with q-grams, phonetic coding, and salted HMAC."""

from typing import Any
from config import Config
from database.db import get_connection
from services.dataset_service import normalize_date, normalize_phone, normalize_text
from utils.responses import make_run_id, utc_now_iso
from utils.security import salted_hmac_digest


def soundex(text: str) -> str:
    """Compute a 4-character Soundex phonetic code for the primary alphabetical token."""
    cleaned = "".join(ch for ch in str(text or "").upper() if ch.isalpha())
    if not cleaned:
        return "0000"
    first_letter = cleaned[0]
    mapping = {
        "B": "1", "F": "1", "P": "1", "V": "1",
        "C": "2", "G": "2", "J": "2", "K": "2", "Q": "2", "S": "2", "X": "2", "Z": "2",
        "D": "3", "T": "3",
        "L": "4",
        "M": "5", "N": "5",
        "R": "6",
    }
    encoded = [first_letter]
    prev_digit = mapping.get(first_letter, "")
    for ch in cleaned[1:]:
        digit = mapping.get(ch, "")
        if digit and digit != prev_digit:
            encoded.append(digit)
        if digit or ch in "HW":
            if digit:
                prev_digit = digit
        else:
            prev_digit = ""
        if len(encoded) == 4:
            break
    while len(encoded) < 4:
        encoded.append("0")
    return "".join(encoded)


def generate_qgrams(value: str, q: int = 2) -> list[str]:
    """Generate padded character q-grams from a normalized string."""
    norm = str(value or "").strip()
    if not norm:
        return []
    if len(norm) < q:
        return [norm.ljust(q, "_")]
    return [norm[i : i + q] for i in range(len(norm) - q + 1)]


def normalize_field_value(field_name: str, raw_value: str) -> str:
    """Normalize a single field according to its schema role."""
    fname = field_name.lower()
    if fname in ("dob", "date_of_birth"):
        return normalize_date(raw_value)
    if fname == "phone":
        return normalize_phone(raw_value)
    return normalize_text(raw_value)


def encode_field_bloom_filter(
    field_name: str,
    raw_value: str,
    *,
    qgram_size: int = 2,
    bloom_filter_size: int = 64,
    hash_count: int = 3,
    secret_key: str | None = None,
) -> dict[str, Any]:
    """Encode a single isolated field into a binary Bloom filter with trace metadata."""
    key = secret_key or Config.HMAC_SECRET_KEY
    normalized = normalize_field_value(field_name, raw_value)
    qgrams = generate_qgrams(normalized, q=qgram_size)
    phonetic_code = soundex(normalized) if field_name.lower() in ("name", "address") else None

    tokens = list(qgrams)
    if phonetic_code and phonetic_code != "0000":
        tokens.append(f"ph:{phonetic_code}")

    bits = [0] * bloom_filter_size
    hmac_mappings = []

    for token in tokens:
        indices = []
        for h_idx in range(hash_count):
            digest_int = salted_hmac_digest(f"{field_name}:{token}", key, h_idx)
            bit_pos = digest_int % bloom_filter_size
            bits[bit_pos] = 1
            indices.append(bit_pos)
        hmac_mappings.append({"token": token, "bit_positions": indices})

    ones_count = sum(bits)
    return {
        "field_name": field_name,
        "original_value": raw_value,
        "normalized_value": normalized,
        "qgram_size": qgram_size,
        "qgrams": qgrams,
        "phonetic_code": phonetic_code,
        "tokens_encoded": tokens,
        "bloom_filter_size": bloom_filter_size,
        "hash_count": hash_count,
        "bit_vector": bits,
        "bit_string": "".join(str(b) for b in bits),
        "ones_count": ones_count,
        "fill_ratio": round(ones_count / bloom_filter_size, 4) if bloom_filter_size else 0.0,
        "hmac_mappings": hmac_mappings[:15],
        "security_notice": (
            "Bloom filters are irreversible encodings for linkage, NOT cryptographic encryption. "
            "Frequency and pattern analysis remain possible without additional safeguards."
        ),
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }


def encode_patient_fields(
    patient: dict[str, Any],
    *,
    qgram_size: int = 2,
    bloom_filter_size: int = 64,
    hash_count: int = 3,
    persist: bool = False,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Encode Name, DOB, Phone, and Address into separate field-isolated Bloom filters."""
    fields = {
        "name": patient.get("name", ""),
        "date_of_birth": patient.get("date_of_birth", ""),
        "phone": patient.get("phone", ""),
        "address": patient.get("address", ""),
    }
    encoded = {}
    run_id = make_run_id("enc")
    now = utc_now_iso()

    for fname, val in fields.items():
        encoded[fname] = encode_field_bloom_filter(
            fname,
            val,
            qgram_size=qgram_size,
            bloom_filter_size=bloom_filter_size,
            hash_count=hash_count,
        )

    if persist:
        conn = get_connection(db_path)
        try:
            for fname, res in encoded.items():
                conn.execute(
                    """
                    INSERT OR REPLACE INTO encoding_runs (
                        run_id, patient_id, field_name, qgram_size, bloom_filter_size,
                        hash_count, bit_vector, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        f"{run_id}_{fname}",
                        patient.get("patient_id", "demo"),
                        fname,
                        qgram_size,
                        bloom_filter_size,
                        hash_count,
                        res["bit_string"],
                        now,
                    ),
                )
            conn.commit()
        finally:
            conn.close()

    return {
        "run_id": run_id,
        "patient_id": patient.get("patient_id", "demo"),
        "fields": encoded,
        "computation_label": "LIVE_SYNTHETIC_COMPUTATION",
    }
