import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  PauseCircle,
} from 'lucide-react';
import type { AgentTimelineStep } from '../types/audit';
import { formatLatency } from '../utils/formatters';

interface AgentTimelineProps {
  steps: AgentTimelineStep[];
  compact?: boolean;
}

export function AgentTimeline({ steps, compact = false }: AgentTimelineProps) {
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);

  const completedCount = steps.filter((s) => s.status === 'completed').length;

  return (
    <section
      aria-label="Audit execution timeline"
      className="cl-surface rounded-2xl overflow-hidden"
    >
      {/* Soft Sky-Blue Header */}
      <div className="px-5 py-3.5 bg-[#E8F2FF]/70 border-b border-[#D8E7FA] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#1E293B]">
            Verification Pipeline Activity
          </h2>
        </div>
        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#1D4ED8]">
          {completedCount}/{steps.length} stages complete
        </span>
      </div>

      {/* Connected Vertical Timeline */}
      <ol className={compact ? 'p-4 space-y-2.5' : 'p-5 space-y-3'}>
        {steps.map((step, index) => {
          const isExpanded = expandedAgent === step.agent;
          const hasTrace = Boolean(step.tool_input || step.tool_output);
          const isLast = index === steps.length - 1;

          const nodeClasses =
            step.status === 'completed'
              ? 'bg-[#E7F6EF] text-[#0F766E] border-[#BEE5D2]'
              : step.status === 'running'
                ? 'bg-[#E8F2FF] text-[#1D4ED8] border-[#C9DEFC]'
                : step.status === 'awaiting_approval'
                  ? 'bg-[#F0ECFF] text-[#5B46B8] border-[#D8CFFC]'
                  : step.status === 'error'
                    ? 'bg-rose-50 text-[#BE123C] border-rose-200'
                    : 'bg-[#F8FAFC] text-[#94A3B8] border-[#E8EDF3]';

          const statusText =
            step.status === 'completed'
              ? { label: 'Completed', cls: 'text-[#0F766E]' }
              : step.status === 'running'
                ? { label: 'Running', cls: 'text-[#1D4ED8]' }
                : step.status === 'awaiting_approval'
                  ? { label: 'Awaiting Approval', cls: 'text-[#5B46B8]' }
                  : step.status === 'error'
                    ? { label: 'Error', cls: 'text-[#BE123C]' }
                    : { label: 'Queued', cls: 'text-[#748196]' };

          return (
            <li
              key={step.agent}
              data-testid={`agent-step-${step.agent}`}
              className="relative flex gap-3.5"
            >
              {/* Timeline Rail + Node */}
              <div className="flex flex-col items-center shrink-0">
                <div
                  className={`w-7 h-7 rounded-xl border flex items-center justify-center ${nodeClasses}`}
                >
                  {step.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : step.status === 'running' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : step.status === 'awaiting_approval' ? (
                    <PauseCircle className="w-4 h-4" aria-hidden="true" />
                  ) : step.status === 'error' ? (
                    <AlertCircle className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </div>
                {!isLast && (
                  <div
                    className={`w-px flex-1 my-1 min-h-[16px] ${
                      step.status === 'completed' ? 'bg-[#BEE5D2]' : 'bg-[#E8EDF3]'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Step Card Content (Mobile-safe stacked metadata) */}
              <div className="flex-1 min-w-0 pb-2">
                <div className="rounded-xl border border-[#E8EDF3] bg-white px-4 py-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-xs font-bold text-[#1E293B]">{step.label}</span>
                        <span className={`text-[11px] font-semibold ${statusText.cls}`}>
                          {statusText.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#748196] mt-0.5">{step.role}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[#748196] shrink-0">
                      {step.latency_ms !== undefined && step.latency_ms > 0 && (
                        <span className="tabular-nums text-[#344054]">
                          {formatLatency(step.latency_ms)}
                        </span>
                      )}
                      {hasTrace && (
                        <button
                          type="button"
                          onClick={() => setExpandedAgent(isExpanded ? null : step.agent)}
                          className="inline-flex items-center gap-0.5 font-sans font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Details</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {step.summary && (
                    <p className="mt-2 text-xs text-[#344054] leading-relaxed">{step.summary}</p>
                  )}

                  {isExpanded && hasTrace && (
                    <div className="mt-3 pt-3 border-t border-[#E8EDF3] grid grid-cols-1 md:grid-cols-2 gap-3">
                      {step.tool_input !== undefined && (
                        <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3">
                          <p className="text-[10px] font-mono font-semibold text-[#748196] mb-1.5">
                            INPUT SNAPSHOT
                          </p>
                          <pre className="text-[11px] font-mono text-[#344054] overflow-x-auto max-h-40 whitespace-pre-wrap break-words">
                            {JSON.stringify(step.tool_input, null, 2)}
                          </pre>
                        </div>
                      )}
                      {step.tool_output !== undefined && (
                        <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3">
                          <p className="text-[10px] font-mono font-semibold text-[#748196] mb-1.5">
                            OUTPUT SNAPSHOT
                          </p>
                          <pre className="text-[11px] font-mono text-[#344054] overflow-x-auto max-h-40 whitespace-pre-wrap break-words">
                            {JSON.stringify(step.tool_output, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
