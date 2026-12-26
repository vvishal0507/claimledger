import type { AuditRunRecord } from '../types/audit';

export function formatINR(amount: number | null | undefined): string {
  const safe = typeof amount === 'number' && Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatLatency(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function buildPrintableMarkdownReport(run: AuditRunRecord): string {
  const lines: string[] = [];
  const audit = run.financial_audit;
  const appeals = run.appeal_bundle;

  lines.push(`# ClaimLedger Audit & Escalation Packet`);
  lines.push(`**Case:** ${run.scenario_title}`);
  lines.push(`**Run ID:** ${run.id}`);
  lines.push(`**Generated:** ${new Date(run.created_at).toLocaleString('en-IN')}`);
  lines.push('');
  lines.push(
    `> **Disclaimer:** ClaimLedger is a billing-audit and regulatory documentation assistant, not a law firm or medical advisor. Verify all figures, dates, and supporting hospital documents before formal submission.`,
  );
  lines.push('');

  if (audit) {
    lines.push(`## 1. Deterministic Financial Reconciliation`);
    lines.push(`- **Insurer:** ${audit.policy_parameters.insurer_name}`);
    lines.push(`- **Hospital:** ${audit.policy_parameters.hospital_name}`);
    lines.push(`- **Policy Type:** ${audit.policy_parameters.policy_type}`);
    lines.push(`- **Total Billed:** ${formatINR(audit.total_billed_inr)}`);
    lines.push(`- **Insurer Approved:** ${formatINR(audit.total_approved_inr)}`);
    lines.push(`- **Total Disallowed:** ${formatINR(audit.total_disallowed_inr)}`);
    lines.push(`- **Valid Disallowances:** ${formatINR(audit.valid_disallowance_inr)}`);
    lines.push(`- **Verified Recoverable Amount:** ${formatINR(audit.recoverable_amount_inr)}`);
    lines.push(`- **Formula Trace:** ${audit.calculator_trace.formula_summary}`);
    lines.push('');
    lines.push(`| Line | Description | Billed | Approved | Disallowed | Recoverable | Verdict | Citations |`);
    lines.push(`| :--- | :--- | ---: | ---: | ---: | ---: | :--- | :--- |`);
    for (const item of audit.line_items) {
      lines.push(
        `| ${item.line_id} | ${item.description} | ${formatINR(item.billed_inr)} | ${formatINR(item.approved_inr)} | ${formatINR(item.disallowed_inr)} | ${formatINR(item.recoverable_inr)} | ${item.audit_verdict} | ${item.citation_ids.join(', ')} |`,
      );
    }
    lines.push('');
  }

  if (run.compliance && run.compliance.findings.length > 0) {
    lines.push(`## 2. IRDAI Master Circular 2024 Compliance Findings`);
    for (const f of run.compliance.findings) {
      lines.push(`### ${f.finding_id}: ${f.issue_title} (${f.severity})`);
      lines.push(`- **Applicable Amount:** ${formatINR(f.applicable_amount_inr)}`);
      lines.push(`- **Citations:** ${f.source_ids.join(', ')}`);
      lines.push(`- **Analysis:** ${f.regulatory_analysis}`);
      lines.push('');
    }
  }

  if (appeals) {
    lines.push(`## 3. Stage 1 — Insurer GRO Reconsideration Letter`);
    lines.push(`**To:** ${appeals.gro_letter.recipient}`);
    lines.push(`**Subject:** ${appeals.gro_letter.subject}`);
    lines.push('');
    lines.push(appeals.gro_letter.body);
    lines.push('');

    lines.push(`## 4. Stage 2 — IRDAI Bima Bharosa Portal Complaint Summary`);
    lines.push(`- **Complainant Category:** ${appeals.bima_bharosa.complainant_category}`);
    lines.push(`- **Policy Type:** ${appeals.bima_bharosa.policy_type}`);
    lines.push(`- **Complaint Type:** ${appeals.bima_bharosa.complaint_type}`);
    lines.push(`- **Sub-Category:** ${appeals.bima_bharosa.complaint_description_type}`);
    lines.push(`- **Disputed Amount:** ${formatINR(appeals.bima_bharosa.disputed_amount_inr)}`);
    lines.push(`- **IRDAI Clauses Cited:** ${appeals.bima_bharosa.irdai_clauses_cited.join(', ')}`);
    lines.push('');
    lines.push(appeals.bima_bharosa.portal_summary);
    lines.push('');
    lines.push(`**Relief Sought:** ${appeals.bima_bharosa.relief_sought}`);
    lines.push('');

    lines.push(`## 5. Stage 3 — Insurance Ombudsman Escalation Brief (${appeals.ombudsman_brief.annexure_ref})`);
    lines.push(`**Jurisdiction:** ${appeals.ombudsman_brief.jurisdiction_note}`);
    lines.push('');
    lines.push(`**Chronology of Events:**`);
    appeals.ombudsman_brief.chronology.forEach((entry, idx) => {
      lines.push(`${idx + 1}. ${entry}`);
    });
    lines.push('');
    lines.push(`**Grounds of Complaint:**`);
    lines.push(appeals.ombudsman_brief.grounds_of_complaint);
    lines.push('');
    lines.push(`**Statutory Penalty Notice:**`);
    lines.push(appeals.ombudsman_brief.statutory_penalty_notice);
    lines.push('');
    lines.push(`**Prayer for Relief:**`);
    lines.push(appeals.ombudsman_brief.prayer_for_relief);
  }

  return lines.join('\n');
}
