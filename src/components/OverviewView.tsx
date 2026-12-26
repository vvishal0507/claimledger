import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  FileCheck2,
  FilePlus2,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import type { RunHistorySummary, ScenarioSummary } from '../types/audit';
import { formatINR } from '../utils/formatters';
import { LedgerIllustration3D } from './ui/LedgerIllustration3D';
import { Button, SectionHeader } from './ui/Primitives';

interface OverviewViewProps {
  scenarios: ScenarioSummary[];
  history: RunHistorySummary[];
  isBusy: boolean;
  onStartNewAudit: () => void;
  onRunScenario: (scenarioId: string) => void;
  onOpenRun: (runId: string) => void;
  onOpenHistory: () => void;
}

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'PII Masking',
    note: 'Redacts identifiers server-side',
    icon: ShieldCheck,
    iconClass: 'cl-icon-3d-mint text-[#0F766E]',
  },
  {
    step: '02',
    title: 'Line-Item Math',
    note: 'Deterministic rupee audit',
    icon: Calculator,
    iconClass: 'cl-icon-3d-mint text-[#0F766E]',
  },
  {
    step: '03',
    title: 'IRDAI 2024 Check',
    note: 'Clause-level compliance',
    icon: Scale,
    iconClass: 'cl-icon-3d-lav text-[#5B46B8]',
  },
  {
    step: '04',
    title: 'Citation Review',
    note: 'Verified sources + approval',
    icon: CheckCircle2,
    iconClass: 'cl-icon-3d-sky text-[#1D4ED8]',
  },
  {
    step: '05',
    title: 'Appeal Packets',
    note: 'GRO, Bima Bharosa, Ombudsman',
    icon: FileCheck2,
    iconClass: 'cl-icon-3d-lav text-[#5B46B8]',
  },
];

export function OverviewView({
  scenarios,
  history,
  isBusy,
  onStartNewAudit,
  onRunScenario,
  onOpenRun,
  onOpenHistory,
}: OverviewViewProps) {
  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero Surface: Soft Sky Blue -> Mint Gradient + 3D Ledger Illustration */}
      <section
        aria-label="ClaimLedger overview"
        className="cl-grad-sky-mint rounded-3xl border border-[#D8E7FA] p-6 sm:p-8 lg:p-10 shadow-[0_12px_36px_-18px_rgba(29,78,216,0.16)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] gap-8 items-center">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
              IRDAI Master Circular 2024 · Hospital Bill &amp; Claim Auditor
            </p>
            <h1 className="mt-2.5 font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#1E293B] leading-[1.18] [text-wrap:balance]">
              Verify hospital bill deductions with transparent math and cited clauses.
            </h1>
            <p className="mt-3 text-sm text-[#344054] leading-relaxed max-w-xl">
              Upload a discharge bill or insurer denial letter to reconcile disallowed line items,
              inspect verified regulatory citations, and prepare formal escalation documents after
              your review.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button type="button" variant="mint" onClick={onStartNewAudit} disabled={isBusy}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>Start New Audit</span>
              </Button>
              {scenarios.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onRunScenario(scenarios[0].id)}
                  disabled={isBusy}
                >
                  <span>Try Cardiac Angioplasty Case</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <LedgerIllustration3D />
          </div>
        </div>
      </section>

      {/* Compact 5-Stage Verification Strip */}
      <section aria-label="Audit workflow stages">
        <SectionHeader
          title="Five-Stage Verification Pipeline"
          subtitle="Every claim passes through deterministic checks before documents are drafted."
          accent="sky"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {WORKFLOW_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="cl-surface rounded-2xl p-4 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${stage.iconClass}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#748196]">
                    {stage.step}
                  </span>
                </div>
                <div className="mt-3.5">
                  <h3 className="text-xs font-bold text-[#1E293B]">{stage.title}</h3>
                  <p className="mt-0.5 text-[11px] text-[#748196] leading-snug">{stage.note}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Sample Cases (Real Backend Scenarios) */}
      {scenarios.length > 0 && (
        <section aria-label="Sample claim scenarios">
          <SectionHeader
            title="Sample Indian Claim Disputes"
            subtitle="Run a live end-to-end audit on realistic hospital bill and denial scenarios."
            accent="mint"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scenarios.map((scenario, idx) => {
              const topAccent =
                idx === 0
                  ? 'border-t-[#1D4ED8]'
                  : idx === 1
                    ? 'border-t-[#0F766E]'
                    : 'border-t-[#5B46B8]';
              return (
                <button
                  key={scenario.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRunScenario(scenario.id)}
                  className={`cl-surface cl-card-interactive rounded-2xl border-t-2 ${topAccent} p-5 text-left flex flex-col justify-between cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#5B46B8]">
                        {scenario.category_tag}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#0F766E] tabular-nums">
                        {formatINR(scenario.recoverable_inr)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-bold text-[#1E293B]">
                      {scenario.short_title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#748196] leading-relaxed line-clamp-2">
                      {scenario.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E8EDF3] flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#748196] truncate pr-2">
                      {scenario.highlight_clause}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] shrink-0">
                      <span>Audit</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Session Audits (Strictly Real Runs — Never Fake History) */}
      <section aria-label="Recent audit runs">
        <SectionHeader
          title="Recent Session Audits"
          subtitle="Completed and in-progress runs recorded in this session."
          accent="lavender"
          action={
            history.length > 0 ? (
              <Button type="button" variant="ghost" size="sm" onClick={onOpenHistory}>
                <span>View all ({history.length})</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            ) : undefined
          }
        />

        {history.length === 0 ? (
          <div className="cl-surface rounded-2xl px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl cl-icon-3d-lav text-[#5B46B8] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">No audits run in this session yet</p>
                <p className="text-xs text-[#748196] mt-0.5">
                  Upload a bill or run one of the sample claim disputes above to see live verification results.
                </p>
              </div>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onStartNewAudit}>
              <span>Upload Documents</span>
            </Button>
          </div>
        ) : (
          <div className="cl-surface rounded-2xl divide-y divide-[#E8EDF3] overflow-hidden">
            {history.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenRun(item.id)}
                className="w-full px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1E293B] truncate">
                    {item.scenario_title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#748196] font-mono">
                    {item.id.slice(0, 8)} · {new Date(item.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {item.recoverable_amount_inr !== null && (
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#0F766E]">
                      {formatINR(item.recoverable_amount_inr)}
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#5B46B8] capitalize">
                    {item.status.replace('_', ' ')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#748196]" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Subtle Documentation Framing Disclaimer */}
      <p className="text-[11px] text-[#748196] text-center pb-2">
        ClaimLedger is a billing-audit and regulatory documentation assistant — never a substitute
        for legal counsel or clinical medical advice.
      </p>
    </div>
  );
}
