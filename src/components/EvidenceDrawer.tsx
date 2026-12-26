import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  X,
} from 'lucide-react';
import type { VerificationResult } from '../types/audit';

interface EvidenceDrawerProps {
  verification: VerificationResult | null;
  selectedCitationId: string | null;
  checkedEvidenceIds: Record<string, boolean>;
  onSelectCitation: (sourceId: string) => void;
  onToggleEvidence: (evidenceId: string) => void;
  onCloseDrawer?: () => void;
  mode?: 'panel' | 'page';
}

export function EvidenceDrawer({
  verification,
  selectedCitationId,
  checkedEvidenceIds,
  onSelectCitation,
  onToggleEvidence,
  onCloseDrawer,
  mode = 'panel',
}: EvidenceDrawerProps) {
  const entries = verification ? Object.values(verification.citation_registry) : [];
  const activeEntry =
    (selectedCitationId && verification?.citation_registry[selectedCitationId]) ||
    entries.find((e) => e.source_type === 'IRDAI_RULE') ||
    entries[0] ||
    null;

  const isPage = mode === 'page';

  return (
    <aside
      aria-label="Verifiable evidence and missing documents"
      className={
        isPage
          ? 'max-w-5xl mx-auto space-y-6'
          : 'no-print bg-white border-l border-[#E8EDF3] flex flex-col h-full overflow-y-auto'
      }
    >
      {/* Header */}
      <div
        className={
          isPage
            ? 'cl-surface rounded-2xl px-6 py-4 bg-[#F0ECFF]/75 border-[#D8CFFC] flex items-center justify-between gap-3'
            : 'px-5 py-4 bg-[#F0ECFF]/75 border-b border-[#D8CFFC] flex items-center justify-between gap-2'
        }
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl cl-icon-3d-lav text-[#5B46B8] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-[#1E293B]">
              Evidence &amp; Citations
            </h2>
            <p className="text-[11px] text-[#5B46B8] font-medium">
              {verification
                ? `${verification.verified_citations_count}/${verification.total_citations_count} citations verified`
                : 'Select any citation to inspect source text'}
            </p>
          </div>
        </div>
        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close evidence panel"
            className="p-1.5 rounded-xl text-[#5B46B8] hover:bg-white/70 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!verification ? (
        <div className={isPage ? 'cl-surface rounded-2xl p-8 text-center' : 'p-6 text-center'}>
          <p className="text-xs text-[#748196] leading-relaxed">
            Run an audit to inspect programmatically verified IRDAI Master Circular 2024 clauses,
            line-item sources, and your supporting documents checklist.
          </p>
        </div>
      ) : (
        <div className={isPage ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : 'divide-y divide-[#E8EDF3]'}>
          {/* 1. Citation Inspector */}
          <section
            aria-label="Citation inspector"
            className={isPage ? 'cl-surface rounded-2xl p-5 space-y-4' : 'p-5 space-y-3.5'}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#1E293B]">Citation Inspector</h3>
              <span
                data-testid="critic-verification-status"
                className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold ${
                  verification.unverified_flags.length === 0 ? 'text-[#0F766E]' : 'text-amber-700'
                }`}
              >
                {verification.unverified_flags.length === 0 ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>VERIFIED</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{verification.unverified_flags.length} FLAGGED</span>
                  </>
                )}
              </span>
            </div>

            {activeEntry && (
              <div
                data-testid="active-citation-card"
                className="rounded-2xl bg-[#F0ECFF]/45 border border-[#D8CFFC] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#5B46B8]">
                    [{activeEntry.source_id}]
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      activeEntry.status === 'VERIFIED' ? 'text-[#0F766E]' : 'text-rose-700'
                    }`}
                  >
                    {activeEntry.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#1E293B]">{activeEntry.title}</p>
                <p className="text-[11px] font-mono text-[#748196]">{activeEntry.clause_or_ref}</p>
                <p className="text-xs text-[#344054] leading-relaxed bg-white rounded-xl border border-[#E8EDF3] p-3">
                  {activeEntry.excerpt}
                </p>
                {activeEntry.remedy && (
                  <p className="text-[11px] text-[#0F766E] leading-relaxed">
                    <span className="font-semibold">Remedy: </span>
                    {activeEntry.remedy}
                  </p>
                )}
              </div>
            )}

            {/* Quick Reference Switcher */}
            {entries.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-[#748196] mb-2">
                  Verified Sources ({entries.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {entries.map((entry) => {
                    const isSelected = activeEntry?.source_id === entry.source_id;
                    return (
                      <button
                        key={entry.source_id}
                        type="button"
                        onClick={() => onSelectCitation(entry.source_id)}
                        className={`font-mono text-[10px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#5B46B8] text-white border-[#5B46B8]'
                            : 'bg-white text-[#5B46B8] border-[#D8CFFC] hover:bg-[#F0ECFF]'
                        }`}
                      >
                        [{entry.source_id}]
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. Missing Evidence Checklist */}
          <section
            aria-label="Supporting documents checklist"
            className={isPage ? 'cl-surface rounded-2xl p-5 space-y-3.5' : 'p-5 space-y-3'}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                <h3 className="text-xs font-bold text-[#1E293B]">Supporting Documents</h3>
              </div>
              <span className="font-mono text-[11px] text-[#748196]">
                {verification.missing_evidence_checklist.length} items
              </span>
            </div>

            <ul className="space-y-2.5">
              {verification.missing_evidence_checklist.map((item) => {
                const checked = Boolean(checkedEvidenceIds[item.id]);
                return (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      checked
                        ? 'bg-[#E7F6EF]/60 border-[#BEE5D2]'
                        : 'bg-[#F8FAFC] border-[#E8EDF3]'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleEvidence(item.id)}
                        className="mt-0.5 rounded border-[#CBD5E1] accent-[#0F766E] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-xs font-semibold ${
                              checked ? 'line-through text-[#748196]' : 'text-[#1E293B]'
                            }`}
                          >
                            {item.document_name}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-semibold ${
                              item.priority === 'ESSENTIAL' ? 'text-[#5B46B8]' : 'text-[#748196]'
                            }`}
                          >
                            {item.priority}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#748196] leading-relaxed">
                          {item.why_required}
                        </p>
                        <p className="mt-1 text-[11px] text-[#344054]">
                          <span className="font-medium text-[#748196]">Obtain from: </span>
                          {item.where_to_obtain}
                        </p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </aside>
  );
}
