import { callGeminiStructuredJson } from '../geminiClient';
import { verifyCitationsProgrammatically } from '../tools/citationVerifier';
import type {
  ComplianceResult,
  FinancialAuditResult,
  MissingEvidenceItem,
  VerificationResult,
} from '../../src/types/audit';

export interface CriticOutput {
  verification: VerificationResult;
  modelUsed: string;
  latencyMs: number;
  downgraded: boolean;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
}

const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    critic_summary: { type: 'string' },
    missing_evidence_checklist: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          document_name: { type: 'string' },
          why_required: { type: 'string' },
          priority: { type: 'string', enum: ['ESSENTIAL', 'RECOMMENDED'] },
          where_to_obtain: { type: 'string' },
        },
        required: ['id', 'document_name', 'why_required', 'priority', 'where_to_obtain'],
      },
    },
  },
  required: ['critic_summary', 'missing_evidence_checklist'],
};

export async function runCriticAgent(
  financialAudit: FinancialAuditResult,
  compliance: ComplianceResult,
): Promise<CriticOutput> {
  const systemInstruction = `You are Agent 4 (Verification & Critic Agent) of ClaimLedger.
Review the deterministic financial audit and compliance findings to build a concise, practical MissingEvidenceChecklist (4 to 5 specific supporting documents the policyholder should attach before submitting their GRO/Ombudsman escalation — e.g., itemized MRP pharmacy invoices, NPPA stent/implant sticker & invoice, indoor case papers, treating doctor's clinical justification letter, TPA portal timestamp screenshot, or 5-year continuous renewal policy schedules).
Provide a 2-sentence critic_summary confirming whether the mathematical reconciliation and IRDAI citations are audit-ready for Human-in-the-Loop approval.`;

  const input = JSON.stringify(
    {
      policy: financialAudit.policy_parameters,
      recoverable_amount_inr: financialAudit.recoverable_amount_inr,
      violated_items: financialAudit.line_items
        .filter((l) => l.audit_verdict === 'VIOLATION')
        .map((l) => ({
          line_id: l.line_id,
          description: l.description,
          category: l.category,
          recoverable_inr: l.recoverable_inr,
        })),
      compliance_findings: compliance.findings.map((f) => ({
        title: f.issue_title,
        source_ids: f.source_ids,
        amount: f.applicable_amount_inr,
      })),
    },
    null,
    2,
  );

  const response = await callGeminiStructuredJson<{
    critic_summary: string;
    missing_evidence_checklist: MissingEvidenceItem[];
  }>({
    tier: 'fast',
    systemInstruction,
    input,
    schema: CRITIC_SCHEMA,
  });

  // Programmatic citation verification against authoritative server source_registry
  const verification = verifyCitationsProgrammatically(
    financialAudit,
    compliance,
    response.data.missing_evidence_checklist,
    response.data.critic_summary,
  );

  return {
    verification,
    modelUsed: response.modelUsed,
    latencyMs: response.latencyMs,
    downgraded: response.downgraded,
    toolInput: {
      tool: 'verifyCitationsProgrammatically (citationVerifier.ts)',
      line_items_audited: financialAudit.line_items.length,
      findings_audited: compliance.findings.length,
    },
    toolOutput: {
      verified_citations_count: verification.verified_citations_count,
      total_citations_count: verification.total_citations_count,
      unverified_flags: verification.unverified_flags,
      checklist_items_count: verification.missing_evidence_checklist.length,
      gate_status: 'PAUSED_FOR_HUMAN_APPROVAL',
    },
  };
}
