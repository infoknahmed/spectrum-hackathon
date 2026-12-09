"""PII masking for LLM traffic.

Masks 10-digit Indian mobile numbers and 15-character GSTINs before any text
leaves the process, and restores them in the response. Mapping values are never
logged.
"""

from __future__ import annotations

import re

GSTIN_PATTERN = re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b")
PHONE_PATTERN = re.compile(r"(?<!\d)(?:\+91[\s-]?|0)?[6-9]\d{9}(?!\d)")

Mapping = dict[str, str]


def mask_pii(text: str) -> tuple[str, Mapping]:
    """Replace phone numbers and GSTINs with stable tokens.

    Returns:
        ``(masked_text, mapping)`` where ``mapping`` maps token to original.
    """
    mapping: Mapping = {}
    counters = {"GSTIN": 0, "PHONE": 0}

    def _replace_gstin(match: re.Match[str]) -> str:
        counters["GSTIN"] += 1
        token = f"[GSTIN_{counters['GSTIN']}]"
        mapping[token] = match.group(0)
        return token

    def _replace_phone(match: re.Match[str]) -> str:
        counters["PHONE"] += 1
        token = f"[PHONE_{counters['PHONE']}]"
        mapping[token] = match.group(0)
        return token

    masked = GSTIN_PATTERN.sub(_replace_gstin, text)
    masked = PHONE_PATTERN.sub(_replace_phone, masked)
    return masked, mapping


def restore_pii(text: str, mapping: Mapping) -> str:
    """Replace tokens produced by :func:`mask_pii` with their originals."""
    restored = text
    for token, original in mapping.items():
        restored = restored.replace(token, original)
    return restored
