import fs from 'node:fs';
import path from 'node:path';
import type {
  CitationAuditEntry,
  ComplianceResult,
  FinancialAuditResult,
  MissingEvidenceItem,
  VerificationResult,
} from '../../src/types/audit';

export interface IrdaiRule {
  source_id: string;
  clause_number: string;
  title: string;
  category: string;
  summary: string;
  exact_excerpt: string;
  remedy: string;
}

export interface IrdaiKnowledgeBase {
  regulation_name: string;
  effective_date: string;
  circular_ref: string;
  rules: IrdaiRule[];
}

let cachedKb: IrdaiKnowledgeBase | null = null;

export function loadIrdaiKnowledgeBase(): IrdaiKnowledgeBase {
  if (cachedKb) return cachedKb;
  const kbPath = path.resolve(process.cwd(), 'backend', 'data', 'irdai_rules.json');
  const raw = fs.readFileSync(kbPath, 'utf-8');
  cachedKb = JSON.parse(raw) as IrdaiKnowledgeBase;
  return cachedKb;
}

export function buildSourceRegistry(
  financialAudit: FinancialAuditResult,
  compliance: ComplianceResult,
): Record<string, CitationAuditEntry> {
  const registry: Record<string, CitationAuditEntry> = {};
  const kb = loadIrdaiKnowledgeBase();

  for (const rule of kb.rules) {
    registry[rule.source_id] = {
      source_id: rule.source_id,
      status: 'VERIFIED',
      source_type: 'IRDAI_RULE',
      title: rule.title,
      clause_or_ref: `${kb.circular_ref} · ${rule.clause_number}`,
      excerpt: rule.exact_excerpt,
      remedy: rule.remedy,
    };
  }

  for (const item of financialAudit.line_items) {
    registry[item.line_id] = {
      source_id: item.line_id,
      status: 'VERIFIED',
      source_type: 'BILL_LINE_ITEM',
      title: item.description,
      clause_or_ref: `Hospital Bill Line ${item.line_id} · Category: ${item.category}`,
      excerpt: `Billed: ₹${item.billed_inr.toLocaleString('en-IN')} | Approved: ₹${item.approved_inr.toLocaleString('en-IN')} | Disallowed: ₹${item.disallowed_inr.toLocaleString('en-IN')}. Insurer Note: "${item.insurer_reason}". Deterministic Audit: ${item.audit_explanation}`,
    };
  }

  // Register policy-level reference
  const p = financialAudit.policy_parameters;
  registry['POLICY-SCHEDULE'] = {
    source_id: 'POLICY-SCHEDULE',
    status: 'VERIFIED',
    source_type: 'POLICY_CLAUSE',
    title: `${p.insurer_name} — ${p.policy_type}`,
    clause_or_ref: `Claim Ref: ${p.claim_number_masked}`,
    excerpt: [
      p.policy_room_rent_cap_per_day
        ? `Room Rent Cap: ₹${p.policy_room_rent_cap_per_day.toLocaleString('en-IN')}/day`
        : 'Room Rent Cap: Not capped / Not triggered',
      p.continuous_coverage_months
        ? `Continuous Coverage: ${p.continuous_coverage_months} months`
        : null,
      p.discharge_delay_hours
        ? `Recorded Discharge Delay: ${p.discharge_delay_hours} hours`
        : null,
    ]
      .filter(Boolean)
      .join(' · '),
  };

  // Register any verified web grounding sources
  compliance.grounding_sources.forEach((src, index) => {
    const id = `WEB-REF-${index + 1}`;
    registry[id] = {
      source_id: id,
      status: 'VERIFIED',
      source_type: 'WEB_GROUNDING',
      title: src.title || 'Verified Regulatory Web Source',
      clause_or_ref: src.url,
      excerpt: `Live Google Search grounded citation: ${src.url}`,
    };
  });

  return registry;
}

/**
 * Programmatically audits every source_id referenced by Agent 2 (Forensic Math)
 * and Agent 3 (Regulatory Compliance) against the authoritative server registry.
 */
export function verifyCitationsProgrammatically(
  financialAudit: FinancialAuditResult,
  compliance: ComplianceResult,
  missingEvidenceChecklist: MissingEvidenceItem[],
  criticSummary: string,
): VerificationResult {
  const registry = buildSourceRegistry(financialAudit, compliance);
  const citedIds = new Set<string>();

  for (const item of financialAudit.line_items) {
    for (const id of item.citation_ids) {
      if (id.trim()) citedIds.add(id.trim());
    }
  }

  for (const finding of compliance.findings) {
    for (const id of finding.source_ids) {
      if (id.trim()) citedIds.add(id.trim());
    }
  }

  let verifiedCount = 0;
  const unverifiedFlags: string[] = [];
  const auditedRegistry: Record<string, CitationAuditEntry> = {};

  for (const id of citedIds) {
    if (registry[id]) {
      verifiedCount += 1;
      auditedRegistry[id] = registry[id];
    } else {
      unverifiedFlags.push(id);
      auditedRegistry[id] = {
        source_id: id,
        status: 'UNVERIFIED',
        source_type: 'UNKNOWN',
        title: `Unverified Citation (${id})`,
        clause_or_ref: 'Not present in verified IRDAI 2024 or bill registry',
        excerpt:
          'Flagged by Critic Agent: this citation identifier was not found in the authoritative IRDAI Master Circular 2024 knowledge base or extracted hospital bill lines.',
      };
    }
  }

  // Also include base IRDAI rules referenced in case user inspects them
  for (const [key, entry] of Object.entries(registry)) {
    if (!auditedRegistry[key] && entry.source_type === 'BILL_LINE_ITEM') {
      auditedRegistry[key] = entry;
    }
  }

  return {
    verified_citations_count: verifiedCount,
    total_citations_count: citedIds.size,
    unverified_flags: unverifiedFlags,
    citation_registry: auditedRegistry,
    missing_evidence_checklist: missingEvidenceChecklist,
    critic_summary: criticSummary,
    ready_for_human_approval: true,
  };
}
