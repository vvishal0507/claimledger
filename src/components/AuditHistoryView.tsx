import { ArrowRight, Clock, FileCheck2, FilePlus2 } from 'lucide-react';
import type { RunHistorySummary } from '../types/audit';
import { formatINR } from '../utils/formatters';
import { Button, EmptyState, SectionHeader } from './ui/Primitives';

interface AuditHistoryViewProps {
  history: RunHistorySummary[];
  activeRunId: string | null;
  onOpenRun: (runId: string) => void;
  onStartNewAudit: () => void;
}

export function AuditHistoryView({
  history,
  activeRunId,
  onOpenRun,
  onStartNewAudit,
}: AuditHistoryViewProps) {
  if (history.length === 0) {
    return (
      <div className="py-8">
        <EmptyState
          icon={<Clock className="w-5 h-5" aria-hidden="true" />}
          tone="sky"
          title="No Audit History Yet"
          description="Audits you run during this session will appear here with their verified recoverable totals and escalation status."
          action={
            <Button type="button" variant="mint" onClick={onStartNewAudit}>
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>Start New Audit</span>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <SectionHeader
        title="Audit History"
        subtitle="Select any recorded audit run to reopen its financial ledger, verified citations, and appeal packets."
        accent="sky"
        action={
          <Button type="button" variant="mint" size="sm" onClick={onStartNewAudit}>
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Audit</span>
          </Button>
        }
      />

      <div className="cl-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-[#E8EDF3] bg-[#F8FAFC] text-[11px] font-semibold text-[#748196]">
                <th className="py-3 px-5">Case</th>
                <th className="py-3 px-4 text-right">Billed</th>
                <th className="py-3 px-4 text-right">Recoverable</th>
                <th className="py-3 px-4">Citations</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EDF3] text-xs">
              {history.map((item) => {
                const isCurrent = item.id === activeRunId;
                return (
                  <tr
                    key={item.id}
                    className={
                      isCurrent ? 'bg-[#E8F2FF]/45' : 'hover:bg-[#F8FAFC] transition-colors'
                    }
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-[#1E293B]">{item.scenario_title}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#748196]">
                        {item.id.slice(0, 8)} ·{' '}
                        {new Date(item.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#344054]">
                      {item.total_billed_inr !== null ? formatINR(item.total_billed_inr) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F766E]">
                      {item.recoverable_amount_inr !== null
                        ? formatINR(item.recoverable_amount_inr)
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#5B46B8]">
                      {item.total_citations_count > 0
                        ? `${item.verified_citations_count}/${item.total_citations_count}`
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#344054] capitalize">
                        {item.has_appeals && (
                          <FileCheck2 className="w-3.5 h-3.5 text-[#5B46B8]" aria-hidden="true" />
                        )}
                        <span>{item.status.replace('_', ' ')}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Button
                        type="button"
                        variant={isCurrent ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => onOpenRun(item.id)}
                      >
                        <span>{isCurrent ? 'Open' : 'Inspect'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
