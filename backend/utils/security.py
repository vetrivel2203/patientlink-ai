"""Security, masking, HMAC hashing, and break-glass helpers for synthetic data."""

import hmac
import hashlib
from typing import Any


def salted_hmac_digest(token: str, secret_key: str, hash_index: int) -> int:
    """Compute a deterministic salted HMAC-SHA256 integer digest for Bloom-filter indexing."""
    msg = f"{hash_index}:{token}".encode("utf-8")
    key = secret_key.encode("utf-8")
    digest = hmac.new(key, msg, hashlib.sha256).digest()
    return int.from_bytes(digest[:8], byteorder="big", signed=False)


def mask_name(name: str) -> str:
    """Mask synthetic name while keeping first character per token for human verification."""
    if not name or not name.strip():
        return "[MISSING]"
    parts = name.strip().split()
    masked = []
    for part in parts:
        if len(part) <= 1:
            masked.append("*")
        else:
            masked.append(part[0] + "*" * (len(part) - 1))
    return " ".join(masked)


def mask_phone(phone: str) -> str:
    """Mask synthetic phone number keeping only last 2 digits."""
    digits = "".join(ch for ch in str(phone or "") if ch.isdigit())
    if not digits:
        return "[MISSING]"
    if len(digits) <= 2:
        return "*" * len(digits)
    return "*" * (len(digits) - 2) + digits[-2:]


def mask_dob_year_only(dob: str) -> str:
    """Extract only birth year from DOB string so day/month stay masked."""
    if not dob or not str(dob).strip():
        return "[MISSING]"
    raw = str(dob).strip()
    for sep in ("-", "/"):
        parts = raw.split(sep)
        for p in parts:
            if len(p) == 4 and p.isdigit():
                return f"**-**-{p}"
    return "****"


def mask_address(address: str) -> str:
    """Mask street number and preserve coarse locality cue only."""
    if not address or not str(address).strip():
        return "[MISSING]"
    tokens = str(address).strip().split()
    if len(tokens) <= 1:
        return "****"
    return "*** " + " ".join(t[0] + "***" for t in tokens[1:])


def mask_patient_record(record: dict[str, Any]) -> dict[str, Any]:
    """Return a masked projection of a synthetic patient record for Tier 1-2 review."""
    return {
        "patient_id": record.get("patient_id", ""),
        "hospital_id": record.get("hospital_id", ""),
        "masked_name": mask_name(record.get("name", "")),
        "masked_phone": mask_phone(record.get("phone", "")),
        "year_of_birth": mask_dob_year_only(record.get("date_of_birth", "")),
        "masked_address": mask_address(record.get("address", "")),
        "is_synthetic": bool(record.get("is_synthetic", True)),
    }
