import type {
  AuditedLineItem,
  BillLineItemInput,
  FinancialAuditResult,
  LineItemCategory,
  PolicyParameters,
} from '../../src/types/audit';

const PROPORTIONATE_EXEMPT_CATEGORIES: ReadonlySet<LineItemCategory> = new Set([
  'implant_mrp',
  'pharmacy_mrp',
  'diagnostics_mrp',
]);

function roundInr(value: number): number {
  return Math.round(Number.isFinite(value) ? value : 0);
}

/**
 * Deterministic financial verification engine.
 * Computes exact line-item disallowances, checks IRDAI 2024 exemptions on
 * proportionate room-rent deductions, validates 60-month moratorium coverage,
 * enforces 3-hour discharge SLA liability, and separates Annexure-I consumables.
 * Never delegates final rupee arithmetic to an LLM.
 */
export function runDeterministicBillAudit(
  policy: PolicyParameters,
  rawLineItems: BillLineItemInput[],
): FinancialAuditResult {
  const roomCap = policy.policy_room_rent_cap_per_day;
  const actualRoom = policy.actual_room_rent_per_day;

  const hasRoomUpgrade =
    typeof roomCap === 'number' &&
    roomCap > 0 &&
    typeof actualRoom === 'number' &&
    actualRoom > roomCap;

  const proportionateRatio = hasRoomUpgrade ? roomCap / actualRoom : 1;
  const proportionateDeductionPct = hasRoomUpgrade
    ? Number(((1 - proportionateRatio) * 100).toFixed(2))
    : 0;

  const moratoriumTriggered =
    typeof policy.continuous_coverage_months === 'number' &&
    policy.continuous_coverage_months >= 60 &&
    !policy.fraud_proven;

  const slaDelayTriggered =
    typeof policy.discharge_delay_hours === 'number' && policy.discharge_delay_hours > 3;

  let totalBilled = 0;
  let totalApproved = 0;
  let totalDisallowed = 0;
  let validDisallowanceTotal = 0;
  let recoverableTotal = 0;

  const auditedItems: AuditedLineItem[] = rawLineItems.map((item, idx) => {
    const lineId = item.line_id || `BILL-L${String(idx + 1).padStart(2, '0')}`;
    const billed = Math.max(0, roundInr(item.billed_inr));
    const approved = Math.min(billed, Math.max(0, roundInr(item.approved_inr)));
    const disallowed = roundInr(billed - approved);

    totalBilled += billed;
    totalApproved += approved;
    totalDisallowed += disallowed;

    let expectedValidDisallowance = 0;
    let recoverable = 0;
    let verdict: AuditedLineItem['audit_verdict'] = 'FULLY_APPROVED';
    let explanation = 'Approved in full by insurer.';
    const citations: string[] = [lineId];

    if (disallowed === 0) {
      verdict = 'FULLY_APPROVED';
      explanation = 'No deduction applied; approved in full.';
    } else if (item.category === 'non_payable_consumable') {
      expectedValidDisallowance = disallowed;
      recoverable = 0;
      verdict = 'VALID_DEDUCTION';
      explanation =
        'Valid exclusion under IRDAI Master Circular 2024 List I (non-medical toiletries/admission kit).';
      citations.push('IRDAI-2024-4.1');
    } else if (
      moratoriumTriggered &&
      /pre-existing|ped|non-disclosure|moratorium|osteoarthritis|repudiat/i.test(item.insurer_reason)
    ) {
      expectedValidDisallowance = 0;
      recoverable = disallowed;
      verdict = 'VIOLATION';
      explanation = `Policy has ${policy.continuous_coverage_months} continuous months of coverage (>= 60-month IRDAI moratorium) with no proven fraud. Repudiation of ₹${disallowed.toLocaleString('en-IN')} is invalid.`;
      citations.push('IRDAI-2024-6.1', 'IRDAI-2024-5.1');
    } else if (item.category === 'sla_delay_charge' && slaDelayTriggered) {
      expectedValidDisallowance = 0;
      recoverable = disallowed;
      verdict = 'VIOLATION';
      explanation = `Discharge authorization took ${policy.discharge_delay_hours} hours (> 3-hour IRDAI SLA). Additional hospital charges of ₹${disallowed.toLocaleString('en-IN')} must be borne by the insurer.`;
      citations.push('IRDAI-2024-2.2');
    } else if (PROPORTIONATE_EXEMPT_CATEGORIES.has(item.category)) {
      const mentionsProp =
        Boolean(item.proportionate_deduction_applied) ||
        /proportionate|room.?rent/i.test(item.insurer_reason);
      if (mentionsProp || hasRoomUpgrade) {
        expectedValidDisallowance = 0;
        recoverable = disallowed;
        verdict = 'VIOLATION';
        explanation = `Illegal proportionate deduction on MRP/uniform-rate ${item.category.replace('_mrp', '')}. Under IRDAI 2024 Clause 3.2, implants, pharmacy medicines, and MRP diagnostics are strictly exempt from proportionate deductions.`;
        citations.push('IRDAI-2024-3.2');
      } else if (moratoriumTriggered) {
        expectedValidDisallowance = 0;
        recoverable = disallowed;
        verdict = 'VIOLATION';
        explanation = `Protected under 60-month moratorium (${policy.continuous_coverage_months} months continuous coverage).`;
        citations.push('IRDAI-2024-6.1');
      } else {
        expectedValidDisallowance = 0;
        recoverable = disallowed;
        verdict = 'VIOLATION';
        explanation = `Disallowance of ₹${disallowed.toLocaleString('en-IN')} on payable ${item.category.replace('_mrp', '')} lacks valid IRDAI List-I exclusion.`;
        citations.push('IRDAI-2024-5.1');
      }
    } else if (item.category === 'room_rent') {
      if (hasRoomUpgrade && roomCap && actualRoom) {
        const expectedPayable = roundInr(billed * proportionateRatio);
        expectedValidDisallowance = Math.max(0, roundInr(billed - expectedPayable));
        const overDeduction = Math.max(0, roundInr(disallowed - expectedValidDisallowance));
        recoverable = overDeduction;
        if (overDeduction > 0) {
          verdict = 'VIOLATION';
          explanation = `Insurer deducted ₹${disallowed.toLocaleString('en-IN')}, exceeding the contractual room-rent cap difference of ₹${expectedValidDisallowance.toLocaleString('en-IN')} (cap ₹${roomCap.toLocaleString('en-IN')}/day vs billed ₹${actualRoom.toLocaleString('en-IN')}/day).`;
          citations.push('IRDAI-2024-5.1');
        } else {
          verdict = 'VALID_DEDUCTION';
          explanation = `Valid room-rent cap deduction (eligible ₹${roomCap.toLocaleString('en-IN')}/day vs actual ₹${actualRoom.toLocaleString('en-IN')}/day).`;
          citations.push('IRDAI-2024-3.2');
        }
      } else {
        expectedValidDisallowance = 0;
        recoverable = disallowed;
        verdict = 'VIOLATION';
        explanation = `Room rent was within policy cap; disallowance of ₹${disallowed.toLocaleString('en-IN')} is unsupported.`;
        citations.push('IRDAI-2024-5.1');
      }
    } else if (item.category === 'associate_medical') {
      if (hasRoomUpgrade) {
        const expectedPayable = roundInr(billed * proportionateRatio);
        expectedValidDisallowance = Math.max(0, roundInr(billed - expectedPayable));
        const overDeduction = Math.max(0, roundInr(disallowed - expectedValidDisallowance));
        recoverable = overDeduction;
        if (overDeduction > 0) {
          verdict = 'VIOLATION';
          explanation = `Proportionate deduction exceeded the allowed ${proportionateDeductionPct}% ratio (max valid ₹${expectedValidDisallowance.toLocaleString('en-IN')}, deducted ₹${disallowed.toLocaleString('en-IN')}).`;
          citations.push('IRDAI-2024-3.2');
        } else {
          verdict = 'VALID_DEDUCTION';
          explanation = `Permissible ${proportionateDeductionPct}% proportionate deduction on room-linked associate medical fee (₹${expectedValidDisallowance.toLocaleString('en-IN')}).`;
          citations.push('IRDAI-2024-3.2');
        }
      } else {
        expectedValidDisallowance = 0;
        recoverable = disallowed;
        verdict = 'VIOLATION';
        explanation = `No room-rent cap breach exists; disallowance of ₹${disallowed.toLocaleString('en-IN')} on associate medical fee is invalid.`;
        citations.push('IRDAI-2024-5.1');
      }
    } else if (
      item.category === 'clinical_procedure' ||
      item.category === 'medical_consumable_payable'
    ) {
      expectedValidDisallowance = 0;
      recoverable = disallowed;
      verdict = 'VIOLATION';
      explanation =
        item.category === 'clinical_procedure'
          ? `Core therapeutic procedure/transfusion wrongly disallowed (₹${disallowed.toLocaleString('en-IN')}). Excluded from IRDAI List-I non-payables.`
          : `Essential clinical treatment consumables wrongly classified as non-payable toiletries (₹${disallowed.toLocaleString('en-IN')}).`;
      citations.push('IRDAI-2024-4.1', 'IRDAI-2024-5.1');
    } else {
      expectedValidDisallowance = 0;
      recoverable = disallowed;
      verdict = 'VIOLATION';
      explanation = `Unjustified disallowance of ₹${disallowed.toLocaleString('en-IN')} without valid itemized policy exclusion.`;
      citations.push('IRDAI-2024-5.1');
    }

    validDisallowanceTotal += expectedValidDisallowance;
    recoverableTotal += recoverable;

    return {
      ...item,
      line_id: lineId,
      billed_inr: billed,
      approved_inr: approved,
      disallowed_inr: disallowed,
      expected_valid_disallowance_inr: expectedValidDisallowance,
      recoverable_inr: recoverable,
      audit_verdict: verdict,
      audit_explanation: explanation,
      citation_ids: Array.from(new Set(citations)),
    };
  });

  const formulaSummary = hasRoomUpgrade
    ? `Room Cap ₹${roomCap?.toLocaleString('en-IN')}/day ÷ Actual ₹${actualRoom?.toLocaleString('en-IN')}/day = ${(proportionateRatio * 100).toFixed(1)}% payable (${proportionateDeductionPct}% deduction on associate charges ONLY; 0% on MRP implants/pharmacy/diagnostics).`
    : moratoriumTriggered
      ? `Continuous coverage ${policy.continuous_coverage_months} months >= 60-month IRDAI Moratorium threshold; PED non-disclosure repudiation barred absent proven fraud.`
      : slaDelayTriggered
        ? `Discharge authorization delay ${policy.discharge_delay_hours}h > 3.0h IRDAI SLA; insurer liable for delay-induced stay charges plus misclassified clinical items.`
        : `Exact line-item reconciliation: Total Billed (₹${totalBilled.toLocaleString('en-IN')}) - Approved (₹${totalApproved.toLocaleString('en-IN')}) = Disallowed (₹${totalDisallowed.toLocaleString('en-IN')}).`;

  return {
    policy_parameters: policy,
    proportionate_ratio: hasRoomUpgrade ? Number(proportionateRatio.toFixed(4)) : null,
    proportionate_deduction_pct: hasRoomUpgrade ? proportionateDeductionPct : null,
    total_billed_inr: totalBilled,
    total_approved_inr: totalApproved,
    total_disallowed_inr: totalDisallowed,
    valid_disallowance_inr: validDisallowanceTotal,
    recoverable_amount_inr: recoverableTotal,
    line_items: auditedItems,
    calculator_trace: {
      formula_summary: formulaSummary,
      moratorium_triggered: moratoriumTriggered,
      sla_delay_triggered: slaDelayTriggered,
      exempt_categories_protected: ['implant_mrp', 'pharmacy_mrp', 'diagnostics_mrp'],
      math_verified_deterministically: true,
    },
  };
}
