"""Unit tests for ClaimLedger deterministic calculator, PII redactor, and Critic verifier."""

import unittest

from backend.tools.bill_calculator import (
    BillLineItem,
    PolicyParameters,
    run_deterministic_bill_audit,
)
from backend.tools.pii_redactor import redact_pii, verify_citations


class TestClaimLedgerDeterministicTools(unittest.TestCase):
    def test_cardiac_proportionate_deduction_exempts_stent_and_pharmacy(self) -> None:
        policy = PolicyParameters(
            policy_room_rent_cap_per_day=5000,
            actual_room_rent_per_day=8000,
            room_days=3,
            continuous_coverage_months=54,
        )
        items = [
            BillLineItem("BILL-L01", "Room Rent Deluxe", "room_rent", 24000, 15000, "Cap applied", True),
            BillLineItem("BILL-L02", "Cardiologist Fee", "associate_medical", 120000, 75000, "37.5% prop", True),
            BillLineItem("BILL-L03", "Drug-Eluting Stent (MRP)", "implant_mrp", 112000, 70000, "37.5% prop", True),
            BillLineItem("BILL-L04", "Cardiac Pharmacy (MRP)", "pharmacy_mrp", 59200, 37000, "37.5% prop", True),
            BillLineItem("BILL-L05", "Admission Kit", "non_payable_consumable", 2800, 0, "List I", False),
        ]

        result = run_deterministic_bill_audit(policy, items)
        self.assertEqual(result["total_billed_inr"], 318000)
        self.assertEqual(result["total_approved_inr"], 197000)
        self.assertEqual(result["total_disallowed_inr"], 121000)
        self.assertEqual(result["valid_disallowance_inr"], 56800)
        self.assertEqual(result["recoverable_amount_inr"], 64200)
        self.assertEqual(result["proportionate_deduction_pct"], 37.5)

    def test_dengue_misclassified_consumables_and_discharge_sla(self) -> None:
        policy = PolicyParameters(
            policy_room_rent_cap_per_day=6000,
            actual_room_rent_per_day=5000,
            room_days=5,
            discharge_delay_hours=7.17,
        )
        items = [
            BillLineItem("BILL-L01", "Ward Room Rent", "room_rent", 25000, 25000, "Approved"),
            BillLineItem("BILL-L02", "SDP Platelet Transfusion", "clinical_procedure", 24000, 0, "Consumables"),
            BillLineItem("BILL-L03", "IV & Infusion Sets", "medical_consumable_payable", 9500, 0, "Consumables"),
            BillLineItem("BILL-L04", "Extra Stay Due to 7h Delay", "sla_delay_charge", 5000, 0, "Extra stay"),
            BillLineItem("BILL-L05", "Toiletries Kit", "non_payable_consumable", 2200, 0, "List I"),
            BillLineItem("BILL-L06", "Pathology & Visits", "diagnostics_mrp", 28800, 28800, "Approved"),
        ]

        result = run_deterministic_bill_audit(policy, items)
        self.assertEqual(result["recoverable_amount_inr"], 38500)
        self.assertTrue(result["sla_delay_triggered"])

    def test_orthopedic_60_month_moratorium_bars_ped_repudiation(self) -> None:
        policy = PolicyParameters(
            policy_room_rent_cap_per_day=5000,
            actual_room_rent_per_day=4500,
            continuous_coverage_months=68,
            fraud_proven=False,
        )
        items = [
            BillLineItem("BILL-L01", "OT Arthroscopy", "clinical_procedure", 52000, 0, "PED non-disclosure"),
            BillLineItem("BILL-L02", "Meniscal Anchors", "implant_mrp", 34000, 0, "PED non-disclosure"),
            BillLineItem("BILL-L03", "Room & Nursing", "room_rent", 13500, 0, "PED non-disclosure"),
            BillLineItem("BILL-L04", "Pharmacy & MRI", "pharmacy_mrp", 12500, 0, "PED non-disclosure"),
            BillLineItem("BILL-L05", "Attendant Meals", "non_payable_consumable", 3000, 0, "List I"),
        ]

        result = run_deterministic_bill_audit(policy, items)
        self.assertEqual(result["recoverable_amount_inr"], 112000)
        self.assertTrue(result["moratorium_triggered"])

    def test_pii_redactor_masks_sensitive_fields(self) -> None:
        raw = "Aadhaar 4829 6103 7742 PAN ABCDE1234F Phone +91 98450 22194 Email a@b.in Policy POL-2021-8849201"
        report = redact_pii(raw)
        self.assertNotIn("4829 6103 7742", report["redacted_text"])
        self.assertNotIn("ABCDE1234F", report["redacted_text"])
        self.assertNotIn("98450 22194", report["redacted_text"])
        self.assertNotIn("a@b.in", report["redacted_text"])
        self.assertNotIn("POL-2021-8849201", report["redacted_text"])
        self.assertEqual(report["redactions_count"], 5)

    def test_critic_citation_verifier_flags_hallucinated_ids(self) -> None:
        result = verify_citations(
            ["IRDAI-2024-3.2", "BILL-L03", "IRDAI-FAKE-999"],
            ["BILL-L01", "BILL-L02", "BILL-L03"],
        )
        self.assertEqual(result["verified_citations_count"], 2)
        self.assertEqual(result["total_citations_count"], 3)
        self.assertEqual(result["unverified_flags"], ["IRDAI-FAKE-999"])


if __name__ == "__main__":
    unittest.main()
