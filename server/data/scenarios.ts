import type { ScenarioPreset } from '../../src/types/audit';

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'cardiac-angioplasty-prop-deduction',
    title: 'Cardiac Angioplasty — ₹64,200 Illegal Proportionate Deduction on Stent & Pharmacy',
    short_title: 'Cardiac Angioplasty Stent & Pharmacy',
    category_tag: 'Proportionate Deduction',
    recoverable_inr: 64200,
    total_billed_inr: 318000,
    disallowed_inr: 121000,
    insurer_name: 'StarShield Health Insurance Co. Ltd.',
    hospital_name: 'Apollo Heart & Vascular Institute, Bengaluru',
    highlight_clause: 'IRDAI-2024-3.2',
    summary:
      'Insurer applied a 37.5% room-rent proportionate cut to an NPPA MRP coronary stent (₹42,000) and inpatient pharmacy medicines (₹22,200), violating IRDAI 2024 Clause 3.2.',
    raw_document_text: `HOSPITAL FINAL BILL & TPA CASHLESS SETTLEMENT LETTER
Patient Name: Rajeshwar Rao | Mobile: +91 98450 22194 | Email: rajeshwar.rao@example.in
Aadhaar: 4829 6103 7742 | PAN: ABCDE1234F
Policy Number: POL-2021-8849201 | Claim ID: CLM-2026-441908
Insurer: StarShield Health Insurance Co. Ltd. (MediAssist TPA)
Hospital: Apollo Heart & Vascular Institute, Bengaluru
Admission: 04-Dec-2026 to 07-Dec-2026 (3 Days) | Procedure: Primary PTCA + Drug-Eluting Stent (LAD)

POLICY SCHEDULE EXCERPT:
- Policy Type: Family Floater Comprehensive (Sum Insured ₹10,00,000)
- Room Rent Eligibility: Single Private AC Room capped at ₹5,000/day
- Continuous Coverage: 54 months (Renewed without break since June 2022)
- Actual Room Occupied: Deluxe Suite at ₹8,000/day (3 days) due to non-availability of Single Private Room

ITEMIZED BILL & TPA SETTLEMENT BREAKDOWN:
[BILL-L01] Room Rent — Deluxe Suite (3 days @ ₹8,000/day) | Billed: ₹24,000 | Approved: ₹15,000 | Disallowed: ₹9,000 | TPA Remark: Room cap ₹5,000/day applied.
[BILL-L02] Cardiologist & Cath Lab Procedure Fee (Associate Charge) | Billed: ₹1,20,000 | Approved: ₹75,000 | Disallowed: ₹45,000 | TPA Remark: 37.5% proportionate deduction applied (5000/8000 = 62.5% payable).
[BILL-L03] Drug-Eluting Coronary Stent (NPPA MRP Ceiling Implant, Invoice Attached) | Billed: ₹1,12,000 | Approved: ₹70,000 | Disallowed: ₹42,000 | TPA Remark: 37.5% proportionate deduction applied due to Deluxe Room upgrade.
[BILL-L04] Inpatient Cardiac Pharmacy & Anti-Platelet Medicines (Billed at MRP) | Billed: ₹59,200 | Approved: ₹37,000 | Disallowed: ₹22,200 | TPA Remark: 37.5% proportionate deduction applied due to Deluxe Room upgrade.
[BILL-L05] Non-Payable Admission Kit & Visitor Attendant Slippers | Billed: ₹2,800 | Approved: ₹0 | Disallowed: ₹2,800 | TPA Remark: IRDAI List-I non-medical exclusion.

TOTAL BILLED: ₹3,18,000 | TOTAL APPROVED: ₹1,97,000 | TOTAL DISALLOWED: ₹1,21,000`,
    structured_seed: {
      policy_parameters: {
        policy_room_rent_cap_per_day: 5000,
        actual_room_rent_per_day: 8000,
        room_days: 3,
        continuous_coverage_months: 54,
        discharge_delay_hours: 1.5,
        fraud_proven: false,
        insurer_name: 'StarShield Health Insurance Co. Ltd.',
        hospital_name: 'Apollo Heart & Vascular Institute, Bengaluru',
        policy_type: 'Family Floater Comprehensive (₹10L SI)',
        claim_number_masked: '[REDACTED-CLM-ID]',
      },
      line_items: [
        {
          line_id: 'BILL-L01',
          description: 'Room Rent — Deluxe Suite (3 days @ ₹8,000/day)',
          category: 'room_rent',
          billed_inr: 24000,
          approved_inr: 15000,
          insurer_reason: 'Room rent cap ₹5,000/day applied under Policy Clause 2.1.',
          proportionate_deduction_applied: true,
        },
        {
          line_id: 'BILL-L02',
          description: 'Cardiologist & Cath Lab Procedure Fee (Associate Charge)',
          category: 'associate_medical',
          billed_inr: 120000,
          approved_inr: 75000,
          insurer_reason: '37.5% proportionate deduction applied (5000/8000 ratio).',
          proportionate_deduction_applied: true,
        },
        {
          line_id: 'BILL-L03',
          description: 'Drug-Eluting Coronary Stent (NPPA MRP Ceiling Implant)',
          category: 'implant_mrp',
          billed_inr: 112000,
          approved_inr: 70000,
          insurer_reason: '37.5% proportionate deduction applied due to Deluxe Room upgrade.',
          proportionate_deduction_applied: true,
        },
        {
          line_id: 'BILL-L04',
          description: 'Inpatient Cardiac Pharmacy & Anti-Platelet Medicines (at MRP)',
          category: 'pharmacy_mrp',
          billed_inr: 59200,
          approved_inr: 37000,
          insurer_reason: '37.5% proportionate deduction applied due to Deluxe Room upgrade.',
          proportionate_deduction_applied: true,
        },
        {
          line_id: 'BILL-L05',
          description: 'Non-Payable Admission Kit & Visitor Attendant Slippers',
          category: 'non_payable_consumable',
          billed_inr: 2800,
          approved_inr: 0,
          insurer_reason: 'IRDAI List-I non-medical exclusion.',
          proportionate_deduction_applied: false,
        },
      ],
    },
  },
  {
    id: 'dengue-consumables-discharge-sla',
    title: 'Dengue Hospitalization — ₹38,500 Misclassified Consumables & 7-Hour Discharge Delay',
    short_title: 'Dengue Consumables & 7-Hr Delay',
    category_tag: 'Consumables & 3-Hr SLA',
    recoverable_inr: 38500,
    total_billed_inr: 94500,
    disallowed_inr: 40700,
    insurer_name: 'NivaCare General Insurance Ltd.',
    hospital_name: 'Fortis Memorial Medical Centre, Gurugram',
    highlight_clause: 'IRDAI-2024-2.2',
    summary:
      'TPA misclassified Single Donor Platelet transfusion (₹24,000) and sterile infusion sets (₹9,500) as non-payable consumables, and delayed discharge approval by 7h 10m forcing an extra ₹5,000 room charge.',
    raw_document_text: `HOSPITAL FINAL BILL & CASHLESS DISCHARGE AUTHORIZATION LOG
Patient Name: Meenakshi Deshmukh | Mobile: +91 98112 76409 | Email: meenakshi.d@example.in
Aadhaar: 6391 8402 5518 | PAN: KLMNP9087Q
Policy Number: POL-2023-5190342 | Claim ID: CLM-2026-778231
Insurer: NivaCare General Insurance Ltd.
Hospital: Fortis Memorial Medical Centre, Gurugram
Diagnosis: Severe Dengue Hemorrhagic Fever with Thrombocytopenia (Platelet Count 16,000/µL)
Admission: 12-Nov-2026 to 17-Nov-2026 (5 Days + 1 Delay Day)

POLICY & SLA LOG EXCERPT:
- Room Rent Eligibility: Up to ₹6,000/day | Actual Room: General Private Ward ₹5,000/day (within cap)
- Discharge Summary & Final Bill Uploaded to TPA Portal: 17-Nov-2026 at 10:15 AM
- Final Cashless Authorization Received from TPA: 17-Nov-2026 at 5:25 PM (Elapsed Delay: 7.17 Hours)
- Hospital billed ₹5,000 extra stay & monitoring charge because patient could not be discharged until evening.

ITEMIZED BILL & TPA SETTLEMENT BREAKDOWN:
[BILL-L01] General Private Ward Room Rent (5 days @ ₹5,000/day) | Billed: ₹25,000 | Approved: ₹25,000 | Disallowed: ₹0 | TPA Remark: Approved in full.
[BILL-L02] Single Donor Platelet (SDP) Apheresis Transfusion (2 Units) | Billed: ₹24,000 | Approved: ₹0 | Disallowed: ₹24,000 | TPA Remark: Disallowed under blanket consumables / non-payable items.
[BILL-L03] IV Cannula, Infusion Pump Tubing & Sterile Platelet Administration Sets | Billed: ₹9,500 | Approved: ₹0 | Disallowed: ₹9,500 | TPA Remark: Disallowed as general non-payable consumables without clause breakdown.
[BILL-L04] Extra 1-Day Room Stay & Monitoring (Due to 7h 10m TPA Discharge Delay) | Billed: ₹5,000 | Approved: ₹0 | Disallowed: ₹5,000 | TPA Remark: Additional day stay not medically necessary; patient to pay.
[BILL-L05] Dietician Consultation & Patient Toiletries Kit (Annexure-I) | Billed: ₹2,200 | Approved: ₹0 | Disallowed: ₹2,200 | TPA Remark: IRDAI List-I non-medical exclusion.
[BILL-L06] Pathology (NS1 Antigen, Daily CBC, LFT) & Physician Visits | Billed: ₹28,800 | Approved: ₹28,800 | Disallowed: ₹0 | TPA Remark: Approved in full.

TOTAL BILLED: ₹94,500 | TOTAL APPROVED: ₹53,800 | TOTAL DISALLOWED: ₹40,700`,
    structured_seed: {
      policy_parameters: {
        policy_room_rent_cap_per_day: 6000,
        actual_room_rent_per_day: 5000,
        room_days: 5,
        continuous_coverage_months: 38,
        discharge_delay_hours: 7.17,
        fraud_proven: false,
        insurer_name: 'NivaCare General Insurance Ltd.',
        hospital_name: 'Fortis Memorial Medical Centre, Gurugram',
        policy_type: 'Individual Health Optima (₹7.5L SI)',
        claim_number_masked: '[REDACTED-CLM-ID]',
      },
      line_items: [
        {
          line_id: 'BILL-L01',
          description: 'General Private Ward Room Rent (5 days @ ₹5,000/day)',
          category: 'room_rent',
          billed_inr: 25000,
          approved_inr: 25000,
          insurer_reason: 'Approved in full within ₹6,000/day cap.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L02',
          description: 'Single Donor Platelet (SDP) Apheresis Transfusion (2 Units)',
          category: 'clinical_procedure',
          billed_inr: 24000,
          approved_inr: 0,
          insurer_reason: 'Disallowed under blanket consumables / non-payable items.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L03',
          description: 'IV Cannula, Infusion Pump Tubing & Sterile Platelet Administration Sets',
          category: 'medical_consumable_payable',
          billed_inr: 9500,
          approved_inr: 0,
          insurer_reason: 'Disallowed as general non-payable consumables without clause breakdown.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L04',
          description: 'Extra 1-Day Room Stay & Monitoring (Due to 7h 10m TPA Discharge Delay)',
          category: 'sla_delay_charge',
          billed_inr: 5000,
          approved_inr: 0,
          insurer_reason: 'Additional stay beyond clinical discharge rejected; patient to pay.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L05',
          description: 'Dietician Consultation & Patient Toiletries Kit (Annexure-I)',
          category: 'non_payable_consumable',
          billed_inr: 2200,
          approved_inr: 0,
          insurer_reason: 'IRDAI List-I non-medical exclusion.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L06',
          description: 'Pathology (NS1 Antigen, Daily CBC, LFT) & Physician Visits',
          category: 'diagnostics_mrp',
          billed_inr: 28800,
          approved_inr: 28800,
          insurer_reason: 'Approved in full.',
          proportionate_deduction_applied: false,
        },
      ],
    },
  },
  {
    id: 'orthopedic-moratorium-repudiation',
    title: 'Orthopedic Surgery — ₹1,12,000 Wrongful Pre-Existing Moratorium Repudiation',
    short_title: 'Orthopedic 60-Mo Moratorium Denial',
    category_tag: '60-Month Moratorium',
    recoverable_inr: 112000,
    total_billed_inr: 115000,
    disallowed_inr: 115000,
    insurer_name: 'Aegis Bharat Health Assurance Ltd.',
    hospital_name: 'Kokilaben Dhirubhai Ambani Hospital, Mumbai',
    highlight_clause: 'IRDAI-2024-6.1',
    summary:
      'Insurer repudiated a ₹1,12,000 knee arthroscopy claim citing "undisclosed pre-existing osteoarthritis" despite 68 continuous months of policy coverage and zero allegation of fraud, violating IRDAI 2024 Clause 6.1.',
    raw_document_text: `REIMBURSEMENT CLAIM REPUDIATION LETTER & HOSPITAL BILL SUMMARY
Patient Name: Sureshchandra Kulkarni | Mobile: +91 98201 55312 | Email: s.kulkarni@example.in
Aadhaar: 7914 2208 3391 | PAN: DFGHT4421K
Policy Number: POL-2020-1194028 | Claim ID: CLM-2026-990142
Insurer: Aegis Bharat Health Assurance Ltd.
Hospital: Kokilaben Dhirubhai Ambani Hospital, Mumbai
Procedure: Left Knee Arthroscopy & Medial Meniscal Tear Repair (Post-Fall Injury)
Admission: 19-Nov-2026 to 22-Nov-2026 (3 Days)

POLICY TENURE & REPUDIATION GROUNDS:
- First Policy Inception Date: 15-Mar-2021 (Continuous Renewal for 68 Consecutive Months without break)
- Room Rent Eligibility: Single Standard Room ₹5,000/day | Actual Room: ₹4,500/day
- Insurer Repudiation Letter (dated 05-Dec-2026): "Claim repudiated in full under Pre-Existing Disease (PED) Non-Disclosure clause because MRI notes mild age-related Grade-I osteoarthritis. No fraud is alleged; no Claims Review Committee (CRC) approval certificate enclosed."

ITEMIZED HOSPITAL BILL:
[BILL-L01] Orthopedic Operation Theatre & Arthroscopy Package | Billed: ₹52,000 | Approved: ₹0 | Disallowed: ₹52,000 | Remark: Claim repudiated citing PED non-disclosure (mild osteoarthritis).
[BILL-L02] Bio-Absorbable Meniscal Anchors & Titanium Interference Screws (MRP) | Billed: ₹34,000 | Approved: ₹0 | Disallowed: ₹34,000 | Remark: Claim repudiated citing PED non-disclosure.
[BILL-L03] Inpatient Hospitalization Room (3 Days @ ₹4,500/day) & Nursing | Billed: ₹13,500 | Approved: ₹0 | Disallowed: ₹13,500 | Remark: Claim repudiated citing PED non-disclosure.
[BILL-L04] Post-Op Inpatient Pharmacy, Antibiotics & MRI Diagnostics | Billed: ₹12,500 | Approved: ₹0 | Disallowed: ₹12,500 | Remark: Claim repudiated citing PED non-disclosure.
[BILL-L05] Admission File Charges & Non-Medical Attendant Meals | Billed: ₹3,000 | Approved: ₹0 | Disallowed: ₹3,000 | Remark: Non-payable IRDAI List-I exclusion.

TOTAL BILLED: ₹1,15,000 | TOTAL APPROVED: ₹0 | TOTAL DISALLOWED: ₹1,15,000`,
    structured_seed: {
      policy_parameters: {
        policy_room_rent_cap_per_day: 5000,
        actual_room_rent_per_day: 4500,
        room_days: 3,
        continuous_coverage_months: 68,
        discharge_delay_hours: 1.0,
        fraud_proven: false,
        insurer_name: 'Aegis Bharat Health Assurance Ltd.',
        hospital_name: 'Kokilaben Dhirubhai Ambani Hospital, Mumbai',
        policy_type: 'Senior Care Shield Indemnity (₹15L SI)',
        claim_number_masked: '[REDACTED-CLM-ID]',
      },
      line_items: [
        {
          line_id: 'BILL-L01',
          description: 'Orthopedic Operation Theatre & Arthroscopy Package',
          category: 'clinical_procedure',
          billed_inr: 52000,
          approved_inr: 0,
          insurer_reason: 'Claim repudiated citing PED non-disclosure (mild osteoarthritis).',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L02',
          description: 'Bio-Absorbable Meniscal Anchors & Titanium Interference Screws (MRP)',
          category: 'implant_mrp',
          billed_inr: 34000,
          approved_inr: 0,
          insurer_reason: 'Claim repudiated citing PED non-disclosure.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L03',
          description: 'Inpatient Hospitalization Room (3 Days @ ₹4,500/day) & Nursing',
          category: 'room_rent',
          billed_inr: 13500,
          approved_inr: 0,
          insurer_reason: 'Claim repudiated citing PED non-disclosure.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L04',
          description: 'Post-Op Inpatient Pharmacy, Antibiotics & MRI Diagnostics',
          category: 'pharmacy_mrp',
          billed_inr: 12500,
          approved_inr: 0,
          insurer_reason: 'Claim repudiated citing PED non-disclosure.',
          proportionate_deduction_applied: false,
        },
        {
          line_id: 'BILL-L05',
          description: 'Admission File Charges & Non-Medical Attendant Meals',
          category: 'non_payable_consumable',
          billed_inr: 3000,
          approved_inr: 0,
          insurer_reason: 'Non-payable IRDAI List-I exclusion.',
          proportionate_deduction_applied: false,
        },
      ],
    },
  },
];

export function getScenarioById(id: string): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find((s) => s.id === id);
}
