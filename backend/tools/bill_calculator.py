"""Deterministic hospital bill & IRDAI 2024 proportionate deduction calculator.

All final rupee arithmetic is computed deterministically in Python/TypeScript
and never delegated to an LLM.
"""

from __future__ import annotations

from dataclasses import dataclass, field
import re
from typing import Any

PROPORTIONATE_EXEMPT_CATEGORIES = frozenset(
    {"implant_mrp", "pharmacy_mrp", "diagnostics_mrp"}
)


@dataclass
class PolicyParameters:
    policy_room_rent_cap_per_day: float | None = None
    actual_room_rent_per_day: float | None = None
    room_days: int | None = None
    continuous_coverage_months: int | None = None
    discharge_delay_hours: float | None = None
    fraud_proven: bool = False
    insurer_name: str = "Health Insurer"
    hospital_name: str = "Hospital Provider"
    policy_type: str = "Health Indemnity Policy"
    claim_number_masked: str = "[REDACTED-CLM-ID]"


@dataclass
class BillLineItem:
    line_id: str
    description: str
    category: str
    billed_inr: int
    approved_inr: int
    insurer_reason: str
    proportionate_deduction_applied: bool = False


@dataclass
class AuditedLineItem:
    line_id: str
    description: str
    category: str
    billed_inr: int
    approved_inr: int
    disallowed_inr: int
    expected_valid_disallowance_inr: int
    recoverable_inr: int
    audit_verdict: str
    audit_explanation: str
    citation_ids: list[str] = field(default_factory=list)


def run_deterministic_bill_audit(
    policy: PolicyParameters,
    line_items: list[BillLineItem],
) -> dict[str, Any]:
    """Compute exact line-item discrepancies and IRDAI 2024 recoverable INR."""
    room_cap = policy.policy_room_rent_cap_per_day
    actual_room = policy.actual_room_rent_per_day

    has_room_upgrade = (
        room_cap is not None
        and room_cap > 0
        and actual_room is not None
        and actual_room > room_cap
    )

    proportionate_ratio = (room_cap / actual_room) if has_room_upgrade else 1.0
    proportionate_deduction_pct = (
        round((1.0 - proportionate_ratio) * 100.0, 2) if has_room_upgrade else 0.0
    )

    moratorium_triggered = (
        policy.continuous_coverage_months is not None
        and policy.continuous_coverage_months >= 60
        and not policy.fraud_proven
    )
    sla_delay_triggered = (
        policy.discharge_delay_hours is not None and policy.discharge_delay_hours > 3.0
    )

    total_billed = 0
    total_approved = 0
    total_disallowed = 0
    valid_disallowance_total = 0
    recoverable_total = 0
    audited: list[AuditedLineItem] = []

    for idx, item in enumerate(line_items):
        line_id = item.line_id or f"BILL-L{idx + 1:02d}"
        billed = max(0, int(round(item.billed_inr)))
        approved = min(billed, max(0, int(round(item.approved_inr))))
        disallowed = billed - approved

        total_billed += billed
        total_approved += approved
        total_disallowed += disallowed

        expected_valid = 0
        recoverable = 0
        verdict = "FULLY_APPROVED"
        explanation = "Approved in full by insurer."
        citations = [line_id]

        if disallowed == 0:
            pass
        elif item.category == "non_payable_consumable":
            expected_valid = disallowed
            recoverable = 0
            verdict = "VALID_DEDUCTION"
            explanation = "Valid exclusion under IRDAI Master Circular 2024 List I."
            citations.append("IRDAI-2024-4.1")
        elif moratorium_triggered and re.search(
            r"pre-existing|ped|non-disclosure|moratorium|osteoarthritis|repudiat",
            item.insurer_reason,
            re.IGNORECASE,
        ):
            expected_valid = 0
            recoverable = disallowed
            verdict = "VIOLATION"
            explanation = (
                f"Protected under 60-month IRDAI moratorium "
                f"({policy.continuous_coverage_months} continuous months, no proven fraud)."
            )
            citations.extend(["IRDAI-2024-6.1", "IRDAI-2024-5.1"])
        elif item.category == "sla_delay_charge" and sla_delay_triggered:
            expected_valid = 0
            recoverable = disallowed
            verdict = "VIOLATION"
            explanation = (
                f"Discharge delay ({policy.discharge_delay_hours}h) breached 3-hour IRDAI SLA."
            )
            citations.append("IRDAI-2024-2.2")
        elif item.category in PROPORTIONATE_EXEMPT_CATEGORIES:
            expected_valid = 0
            recoverable = disallowed
            verdict = "VIOLATION"
            explanation = (
                "Exempt from proportionate deductions under IRDAI 2024 Clause 3.2 "
                "(MRP pharmacy, implants, diagnostics)."
            )
            citations.append("IRDAI-2024-3.2")
        elif item.category in {"room_rent", "associate_medical"} and has_room_upgrade:
            expected_payable = int(round(billed * proportionate_ratio))
            expected_valid = max(0, billed - expected_payable)
            over_deduction = max(0, disallowed - expected_valid)
            recoverable = over_deduction
            verdict = "VIOLATION" if over_deduction > 0 else "VALID_DEDUCTION"
            explanation = (
                f"Contractual proportionate ratio {proportionate_deduction_pct}% applied."
            )
            citations.append("IRDAI-2024-3.2")
        elif item.category in {"clinical_procedure", "medical_consumable_payable"}:
            expected_valid = 0
            recoverable = disallowed
            verdict = "VIOLATION"
            explanation = "Payable therapeutic treatment or clinical consumable wrongly disallowed."
            citations.extend(["IRDAI-2024-4.1", "IRDAI-2024-5.1"])
        else:
            expected_valid = 0
            recoverable = disallowed
            verdict = "VIOLATION"
            explanation = "Unjustified disallowance without itemized policy exclusion."
            citations.append("IRDAI-2024-5.1")

        valid_disallowance_total += expected_valid
        recoverable_total += recoverable
        audited.append(
            AuditedLineItem(
                line_id=line_id,
                description=item.description,
                category=item.category,
                billed_inr=billed,
                approved_inr=approved,
                disallowed_inr=disallowed,
                expected_valid_disallowance_inr=expected_valid,
                recoverable_inr=recoverable,
                audit_verdict=verdict,
                audit_explanation=explanation,
                citation_ids=list(dict.fromkeys(citations)),
            )
        )

    return {
        "proportionate_ratio": round(proportionate_ratio, 4) if has_room_upgrade else None,
        "proportionate_deduction_pct": proportionate_deduction_pct if has_room_upgrade else None,
        "total_billed_inr": total_billed,
        "total_approved_inr": total_approved,
        "total_disallowed_inr": total_disallowed,
        "valid_disallowance_inr": valid_disallowance_total,
        "recoverable_amount_inr": recoverable_total,
        "moratorium_triggered": moratorium_triggered,
        "sla_delay_triggered": sla_delay_triggered,
        "line_items": audited,
    }
