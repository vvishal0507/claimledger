import { callGeminiStructuredJson } from '../geminiClient';
import type {
  AppealBundle,
  ComplianceResult,
  FinancialAuditResult,
  VerificationResult,
} from '../../src/types/audit';

export interface AppealOutput {
  appealBundle: AppealBundle;
  modelUsed: string;
  latencyMs: number;
  downgraded: boolean;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
}

const APPEAL_DISCLAIMER =
  'Documentation & Billing-Audit Notice: ClaimLedger is an automated billing-audit and regulatory documentation assistant, not a law firm or medical advisor. Verify all claim figures, dates, and policy attachments before submitting to your insurer GRO, IRDAI Bima Bharosa, or the Office of the Insurance Ombudsman.';

const APPEAL_SCHEMA = {
  type: 'object',
  properties: {
    gro_letter: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        recipient: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['subject', 'recipient', 'body'],
    },
    bima_bharosa: {
      type: 'object',
      properties: {
        complainant_category: { type: 'string' },
        policy_type: { type: 'string' },
        complaint_type: { type: 'string' },
        complaint_description_type: { type: 'string' },
        irdai_clauses_cited: { type: 'array', items: { type: 'string' } },
        portal_summary: { type: 'string' },
        relief_sought: { type: 'string' },
      },
      required: [
        'complainant_category',
        'policy_type',
        'complaint_type',
        'complaint_description_type',
        'irdai_clauses_cited',
        'portal_summary',
        'relief_sought',
      ],
    },
    ombudsman_brief: {
      type: 'object',
      properties: {
        annexure_ref: { type: 'string' },
        jurisdiction_note: { type: 'string' },
        chronology: { type: 'array', items: { type: 'string' } },
        grounds_of_complaint: { type: 'string' },
        statutory_penalty_notice: { type: 'string' },
        prayer_for_relief: { type: 'string' },
      },
      required: [
        'annexure_ref',
        'jurisdiction_note',
        'chronology',
        'grounds_of_complaint',
        'statutory_penalty_notice',
        'prayer_for_relief',
      ],
    },
  },
  required: ['gro_letter', 'bima_bharosa', 'ombudsman_brief'],
};

export async function runAppealAgent(
  financialAudit: FinancialAuditResult,
  compliance: ComplianceResult,
  verification: VerificationResult,
  userNotes: string,
  selectedStages: string[],
): Promise<AppealOutput> {
  const verifiedClauses = Object.values(verification.citation_registry)
    .filter((c) => c.status === 'VERIFIED' && c.source_type === 'IRDAI_RULE')
    .map((c) => `${c.source_id}: ${c.title} (${c.clause_or_ref})`);

  const systemInstruction = `You are Agent 5 (Appeal & Escalation Packet Generator) of ClaimLedger.
IMPORTANT FRAMING: ClaimLedger is a documentation & billing-audit assistant, NOT a lawyer or medical advisor. Write formal, factual, respectful, evidence-backed policyholder correspondence.
STRICT GROUNDING RULE:
- Every rupee amount MUST match the deterministic FinancialAudit exactly:
  * Total Billed: ₹${financialAudit.total_billed_inr.toLocaleString('en-IN')}
  * Insurer Approved: ₹${financialAudit.total_approved_inr.toLocaleString('en-IN')}
  * Total Disallowed: ₹${financialAudit.total_disallowed_inr.toLocaleString('en-IN')}
  * Verified Recoverable Claim Demand: ₹${financialAudit.recoverable_amount_inr.toLocaleString('en-IN')}
- Only cite verified IRDAI Master Circular 2024 clauses from the provided verified registry.
- Preserve masked PII placeholders ([REDACTED-...]) cleanly so the policyholder can fill their private details before dispatching.
- Incorporate any Human-in-the-Loop reviewer notes provided by the user.
- Generate all 3 structured escalation packets:
  1) Stage 1: Formal Insurer Grievance Redressal Officer (GRO) Reconsideration Letter (with itemized table summary in clean plain text, 15-day statutory resolution notice)
  2) Stage 2: IRDAI Bima Bharosa Portal Complaint Summary (structured portal submission fields)
  3) Stage 3: Insurance Ombudsman Escalation Brief (Annexure VI-A under Insurance Ombudsman Rules, 2017, citing ₹5,000/day award delay penalty under IRDAI-2024-7.1).`;

  const input = JSON.stringify(
    {
      insurer: financialAudit.policy_parameters.insurer_name,
      hospital: financialAudit.policy_parameters.hospital_name,
      policy_type: financialAudit.policy_parameters.policy_type,
      claim_ref: financialAudit.policy_parameters.claim_number_masked,
      verified_totals: {
        total_billed_inr: financialAudit.total_billed_inr,
        total_approved_inr: financialAudit.total_approved_inr,
        total_disallowed_inr: financialAudit.total_disallowed_inr,
        valid_disallowance_inr: financialAudit.valid_disallowance_inr,
        recoverable_amount_inr: financialAudit.recoverable_amount_inr,
      },
      violated_line_items: financialAudit.line_items.filter(
        (l) => l.audit_verdict === 'VIOLATION',
      ),
      verified_irdai_clauses: verifiedClauses,
      compliance_findings: compliance.findings,
      human_reviewer_notes: userNotes?.trim() || 'No additional reviewer notes.',
      requested_stages: selectedStages,
    },
    null,
    2,
  );

  const response = await callGeminiStructuredJson<{
    gro_letter: AppealBundle['gro_letter'];
    bima_bharosa: Omit<AppealBundle['bima_bharosa'], 'disputed_amount_inr'>;
    ombudsman_brief: AppealBundle['ombudsman_brief'];
  }>({
    tier: 'primary',
    systemInstruction,
    input,
    schema: APPEAL_SCHEMA,
  });

  const appealBundle: AppealBundle = {
    generated_at: new Date().toISOString(),
    disclaimer: APPEAL_DISCLAIMER,
    verified_recoverable_inr: financialAudit.recoverable_amount_inr,
    gro_letter: response.data.gro_letter,
    bima_bharosa: {
      ...response.data.bima_bharosa,
      disputed_amount_inr: financialAudit.recoverable_amount_inr,
    },
    ombudsman_brief: response.data.ombudsman_brief,
  };

  return {
    appealBundle,
    modelUsed: response.modelUsed,
    latencyMs: response.latencyMs,
    downgraded: response.downgraded,
    toolInput: {
      human_approved: true,
      selected_stages: selectedStages,
      verified_recoverable_inr: financialAudit.recoverable_amount_inr,
      user_notes_included: Boolean(userNotes?.trim()),
    },
    toolOutput: {
      packets_generated: ['GRO_LETTER', 'BIMA_BHAROSA', 'OMBUDSMAN_ANNEXURE_VI_A'],
      verified_recoverable_inr: appealBundle.verified_recoverable_inr,
      irdai_clauses_cited: appealBundle.bima_bharosa.irdai_clauses_cited,
    },
  };
}
