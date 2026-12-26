import {
  callGeminiStructuredJson,
  fetchGroundedIrdaiReferences,
} from '../geminiClient';
import { loadIrdaiKnowledgeBase } from '../tools/citationVerifier';
import type {
  ComplianceFinding,
  ComplianceResult,
  FinancialAuditResult,
} from '../../src/types/audit';

export interface RegulatoryOutput {
  compliance: ComplianceResult;
  modelUsed: string;
  latencyMs: number;
  downgraded: boolean;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
}

const COMPLIANCE_SCHEMA = {
  type: 'object',
  properties: {
    overall_compliance_verdict: { type: 'string' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          finding_id: { type: 'string' },
          issue_title: { type: 'string' },
          severity: { type: 'string', enum: ['CRITICAL', 'HIGH', 'MODERATE'] },
          insurer_action: { type: 'string' },
          regulatory_analysis: { type: 'string' },
          applicable_amount_inr: { type: 'number' },
          source_ids: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'finding_id',
          'issue_title',
          'severity',
          'insurer_action',
          'regulatory_analysis',
          'applicable_amount_inr',
          'source_ids',
        ],
      },
    },
  },
  required: ['overall_compliance_verdict', 'findings'],
};

export async function runRegulatoryAgent(
  financialAudit: FinancialAuditResult,
): Promise<RegulatoryOutput> {
  const kb = loadIrdaiKnowledgeBase();
  const violatedLines = financialAudit.line_items.filter(
    (item) => item.audit_verdict === 'VIOLATION',
  );

  // Attempt Google Search Grounding (auto-falls back cleanly to local irdai_rules.json within 2.5s)
  const searchQuery = `IRDAI Master Circular on Health Insurance Business 2024 ${violatedLines
    .map((v) => v.category)
    .slice(0, 2)
    .join(' ')} rules India`;
  const grounding = await fetchGroundedIrdaiReferences(searchQuery);

  const validSourceIds = [
    ...kb.rules.map((r) => r.source_id),
    ...financialAudit.line_items.map((l) => l.line_id),
    'POLICY-SCHEDULE',
    ...grounding.sources.map((_, idx) => `WEB-REF-${idx + 1}`),
  ];

  const compactRules = kb.rules.map((r) => ({
    source_id: r.source_id,
    clause: r.clause_number,
    title: r.title,
    summary: r.summary,
  }));

  const systemInstruction = `You are Agent 3 (Policy & IRDAI Regulatory Compliance Agent) of ClaimLedger (billing-audit & documentation assistant, NOT legal/medical advice).
Cross-check every flagged violation against the IRDAI 2024 rules below. Keep each finding crisp (2 concise sentences).
CRITICAL CITATION RULE: Every finding's source_ids MUST ONLY use exact IDs from: ${validSourceIds.join(', ')}.
Preserve exact applicable_amount_inr from the deterministic FinancialAudit.`;

  const input = `IRDAI 2024 RULES (${kb.circular_ref}):
${JSON.stringify(compactRules)}
${grounding.used ? `WEB GROUNDING: ${grounding.snippet} (${grounding.sources.map((s, i) => `WEB-REF-${i + 1}`).join(', ')})` : ''}
VIOLATIONS:
${JSON.stringify({
  insurer: financialAudit.policy_parameters.insurer_name,
  recoverable_amount_inr: financialAudit.recoverable_amount_inr,
  trace: financialAudit.calculator_trace.formula_summary,
  flagged: violatedLines.map((v) => ({
    line_id: v.line_id,
    description: v.description,
    category: v.category,
    disallowed_inr: v.disallowed_inr,
    recoverable_inr: v.recoverable_inr,
    insurer_reason: v.insurer_reason,
    citations: v.citation_ids,
  })),
})}
Return concise ComplianceFindings for each distinct violation (and cite IRDAI-2024-7.1 Ombudsman ₹5,000/day penalty where relevant).`;

  const response = await callGeminiStructuredJson<{
    overall_compliance_verdict: string;
    findings: ComplianceFinding[];
  }>({
    tier: 'primary',
    systemInstruction,
    input,
    schema: COMPLIANCE_SCHEMA,
  });

  const compliance: ComplianceResult = {
    findings: response.data.findings.map((f) => ({
      ...f,
      grounding_urls: grounding.used ? grounding.sources : undefined,
    })),
    grounding_used: grounding.used,
    grounding_sources: grounding.sources,
    overall_compliance_verdict: response.data.overall_compliance_verdict,
  };

  return {
    compliance,
    modelUsed: response.modelUsed,
    latencyMs: response.latencyMs,
    downgraded: response.downgraded,
    toolInput: {
      knowledge_base: kb.circular_ref,
      rules_loaded: kb.rules.length,
      search_grounding_attempted: true,
      violations_to_check: violatedLines.length,
    },
    toolOutput: {
      findings_count: compliance.findings.length,
      grounding_used: compliance.grounding_used,
      grounding_sources_count: compliance.grounding_sources.length,
      cited_clauses: Array.from(new Set(compliance.findings.flatMap((f) => f.source_ids))),
    },
  };
}
