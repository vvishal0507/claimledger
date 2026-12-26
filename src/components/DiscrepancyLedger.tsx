import {
  CheckCircle2,
  ExternalLink,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import type {
  ComplianceResult,
  FinancialAuditResult,
  VerificationResult,
} from '../types/audit';
import { formatINR } from '../utils/formatters';
import { InfoTooltip, KpiCard, SectionHeader } from './ui/Primitives';

interface DiscrepancyLedgerProps {
  financialAudit: FinancialAuditResult | null;
  compliance: ComplianceResult | null;
  verification: VerificationResult | null;
  isLoading: boolean;
  selectedCitationId: string | null;
  onSelectCitation: (sourceId: string) => void;
}

export function DiscrepancyLedger({
  financialAudit,
  compliance,
  verification,
  isLoading,
  selectedCitationId,
  onSelectCitation,
}: DiscrepancyLedgerProps) {
  if (!financialAudit && isLoading) {
    return (
      <section aria-label="Loading financial reconciliation" className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {['Total Billed', 'Insurer Approved', 'Disallowed', 'Recoverable'].map((label) => (
            <div key={label} className="cl-surface rounded-2xl p-4 animate-pulse">
              <p className="text-xs text-[#748196]">{label}</p>
              <div className="mt-2.5 h-6 w-24 rounded-lg bg-[#E8EDF3]" />
            </div>
          ))}
        </div>
        <div className="cl-surface rounded-2xl p-6 animate-pulse space-y-3">
          <div className="h-4 w-56 rounded-lg bg-[#E8EDF3]" />
          <div className="h-24 w-full rounded-xl bg-[#F8FAFC]" />
        </div>
      </section>
    );
  }

  if (!financialAudit) return null;

  return (
    <div className="space-y-6">
      {/* 1. Financial Summary KPI Strip (Soft Mint Highlight on Recoverable) */}
      <section aria-label="Financial audit totals">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard
            label="Total Billed"
            value={formatINR(financialAudit.total_billed_inr)}
            helper={financialAudit.policy_parameters.hospital_name}
            tone="neutral"
          />
          <KpiCard
            label="Insurer Approved"
            value={formatINR(financialAudit.total_approved_inr)}
            helper={financialAudit.policy_parameters.insurer_name}
            tone="sky"
          />
          <KpiCard
            label="Total Disallowed"
            value={formatINR(financialAudit.total_disallowed_inr)}
            helper={`Valid deduction: ${formatINR(financialAudit.valid_disallowance_inr)}`}
            tone="dispute"
          />
          <KpiCard
            label="Verified Recoverable"
            value={formatINR(financialAudit.recoverable_amount_inr)}
            helper="Deterministic rupee check"
            tone="mint"
            testId="verified-recoverable-amount"
          />
        </div>
      </section>

      {/* 2. Discrepancy Ledger Table */}
      <section aria-label="Line-item discrepancy ledger" className="cl-surface rounded-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#E7F6EF]/75 border-b border-[#CFEADB] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold text-[#1E293B]">
                Line-Item Financial Reconciliation
              </h2>
              <InfoTooltip
                label="Formula explanation"
                text={financialAudit.calculator_trace.formula_summary}
              />
            </div>
            <p className="mt-0.5 text-xs text-[#344054]">
              {financialAudit.calculator_trace.formula_summary}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Math Verified</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b border-[#E8EDF3] bg-[#F8FAFC] text-[11px] font-semibold text-[#748196]">
                <th className="py-3 px-4">Line Item</th>
                <th className="py-3 px-3 text-right">Billed</th>
                <th className="py-3 px-3 text-right">Approved</th>
                <th className="py-3 px-3 text-right">Disallowed</th>
                <th className="py-3 px-3 text-right">Recoverable</th>
                <th className="py-3 px-4">Verdict &amp; Citations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EDF3] text-xs">
              {financialAudit.line_items.map((item) => {
                const isViolation = item.audit_verdict === 'VIOLATION';
                const isValid = item.audit_verdict === 'VALID_DEDUCTION';

                return (
                  <tr
                    key={item.line_id}
                    className={
                      isViolation
                        ? 'bg-[#E7F6EF]/25 hover:bg-[#E7F6EF]/45 transition-colors'
                        : 'hover:bg-[#F8FAFC] transition-colors'
                    }
                  >
                    <td className="py-3.5 px-4 align-top max-w-[280px]">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[11px] text-[#748196] shrink-0">
                          {item.line_id}
                        </span>
                        <span className="font-semibold text-[#1E293B]">{item.description}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#748196] leading-relaxed">
                        {item.audit_explanation}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono tabular-nums text-[#344054] whitespace-nowrap">
                      {formatINR(item.billed_inr)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono tabular-nums text-[#344054] whitespace-nowrap">
                      {formatINR(item.approved_inr)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono tabular-nums text-[#BE123C] whitespace-nowrap">
                      {item.disallowed_inr > 0 ? formatINR(item.disallowed_inr) : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono tabular-nums font-semibold whitespace-nowrap">
                      {item.recoverable_inr > 0 ? (
                        <span className="text-[#0F766E]">{formatINR(item.recoverable_inr)}</span>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex flex-col gap-1.5">
                        <span
                          className={`text-[11px] font-semibold ${
                            isViolation
                              ? 'text-[#0F766E]'
                              : isValid
                                ? 'text-[#748196]'
                                : 'text-[#1D4ED8]'
                          }`}
                        >
                          {isViolation
                            ? 'Over-deduction Flagged'
                            : isValid
                              ? 'Valid Policy Deduction'
                              : 'Fully Approved'}
                        </span>

                        {item.citation_ids.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.citation_ids.map((cid) => {
                              const verified =
                                verification?.citation_registry[cid]?.status === 'VERIFIED';
                              const active = selectedCitationId === cid;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  data-testid={`citation-chip-${cid}`}
                                  onClick={() => onSelectCitation(cid)}
                                  className={`font-mono text-[10px] px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#5B46B8] text-white border-[#5B46B8]'
                                      : verified
                                        ? 'bg-[#F0ECFF] text-[#5B46B8] border-[#D8CFFC] hover:border-[#5B46B8]'
                                        : 'bg-[#F8FAFC] text-[#344054] border-[#E8EDF3] hover:border-[#5B46B8]'
                                  }`}
                                >
                                  [{cid}]
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. IRDAI Regulatory Compliance Findings (Soft Lavender Identity) */}
      {compliance && compliance.findings.length > 0 && (
        <section aria-label="Regulatory compliance findings">
          <SectionHeader
            title="IRDAI Master Circular 2024 Findings"
            subtitle={compliance.overall_compliance_verdict}
            accent="lavender"
            action={
              compliance.grounding_used ? (
                <span className="text-[11px] font-semibold text-[#5B46B8]">
                  Live Web Grounding Verified
                </span>
              ) : undefined
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compliance.findings.map((finding) => (
              <article
                key={finding.finding_id}
                className="cl-surface rounded-2xl p-5 border-t-2 border-t-[#5B46B8] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl cl-icon-3d-lav text-[#5B46B8] flex items-center justify-center shrink-0 mt-0.5">
                        {finding.severity === 'CRITICAL' ? (
                          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Scale className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] font-semibold text-[#5B46B8]">
                          {finding.finding_id} · {finding.severity}
                        </span>
                        <h3 className="text-xs font-bold text-[#1E293B] mt-0.5">
                          {finding.issue_title}
                        </h3>
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-xs font-semibold text-[#0F766E] shrink-0">
                      {formatINR(finding.applicable_amount_inr)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-[#344054] leading-relaxed">
                    {finding.regulatory_analysis}
                  </p>
                </div>

                {finding.source_ids.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#E8EDF3] flex flex-wrap gap-1.5">
                    {finding.source_ids.map((cid) => (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onSelectCitation(cid)}
                        className={`font-mono text-[10px] px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                          selectedCitationId === cid
                            ? 'bg-[#5B46B8] text-white border-[#5B46B8]'
                            : 'bg-[#F0ECFF] text-[#5B46B8] border-[#D8CFFC] hover:border-[#5B46B8]'
                        }`}
                      >
                        [{cid}]
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          {compliance.grounding_sources.length > 0 && (
            <div className="mt-4 cl-surface rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold text-[#5B46B8]">Grounded References:</span>
              {compliance.grounding_sources.slice(0, 4).map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline truncate max-w-[260px]"
                >
                  <span className="truncate">{src.title || src.url}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
