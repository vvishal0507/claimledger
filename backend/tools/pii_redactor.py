"""Server-side PII redactor and programmatic Critic citation verifier."""

from __future__ import annotations

import json
from pathlib import Path
import re
from typing import Any

REDACTION_RULES: list[tuple[str, re.Pattern[str], str]] = [
    ("AADHAAR", re.compile(r"\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b"), "[REDACTED-AADHAAR]"),
    ("PAN", re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"), "[REDACTED-PAN]"),
    (
        "EMAIL",
        re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
        "[REDACTED-EMAIL]",
    ),
    ("PHONE", re.compile(r"(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b"), "[REDACTED-PHONE]"),
    (
        "POLICY_ID",
        re.compile(
            r"\b(?:POL|POLICY|CLM|CLAIM|TPA|UHID)[-/:\s#]*[A-Z0-9]{2,6}[-/]?[0-9]{4,10}\b",
            re.IGNORECASE,
        ),
        "[REDACTED-POLICY-ID]",
    ),
]


def redact_pii(raw_text: str) -> dict[str, Any]:
    """Mask Indian PII identifiers before any LLM invocation."""
    redacted = raw_text
    total_count = 0
    types_masked: list[str] = []

    for pii_type, pattern, replacement in REDACTION_RULES:
        redacted, count = pattern.subn(replacement, redacted)
        if count > 0:
            total_count += count
            types_masked.append(pii_type)

    return {
        "redacted_text": redacted,
        "redactions_count": total_count,
        "types_masked": types_masked,
    }


def verify_citations(
    cited_ids: list[str],
    valid_bill_line_ids: list[str],
    irdai_rules_path: Path | None = None,
) -> dict[str, Any]:
    """Programmatically verify every cited source_id against the authoritative registry."""
    rules_file = irdai_rules_path or (
        Path(__file__).resolve().parent.parent / "data" / "irdai_rules.json"
    )
    kb = json.loads(rules_file.read_text(encoding="utf-8"))
    registry = {rule["source_id"] for rule in kb["rules"]}
    registry.update(valid_bill_line_ids)
    registry.add("POLICY-SCHEDULE")

    unique_cited = list(dict.fromkeys(cid.strip() for cid in cited_ids if cid.strip()))
    verified = [cid for cid in unique_cited if cid in registry]
    unverified = [cid for cid in unique_cited if cid not in registry]

    return {
        "verified_citations_count": len(verified),
        "total_citations_count": len(unique_cited),
        "verified_ids": verified,
        "unverified_flags": unverified,
    }
