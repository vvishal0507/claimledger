import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileCheck2,
  Loader2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type { AuditRunRecord } from '../types/audit';
import { buildPrintableMarkdownReport, formatINR } from '../utils/formatters';
import { Button } from './ui/Primitives';

interface ApprovalAndAppealsProps {
  run: AuditRunRecord;
  isApproving: boolean;
  approvalError: string | null;
  onApprove: (userNotes: string, selectedStages: string[]) => void;
  onReviseNote: (userNotes: string) => void;
  onNotify?: (message: string) => void;
}

type AppealTab = 'gro' | 'bima_bharosa' | 'ombudsman';

const STAGE_OPTIONS = [
  { id: 'gro_letter', label: 'Stage 1 · Insurer GRO Letter' },
  { id: 'bima_bharosa', label: 'Stage 2 · IRDAI Bima Bharosa' },
  { id: 'ombudsman_brief', label: 'Stage 3 · Ombudsman (VI-A)' },
];

export function ApprovalAndAppeals({
  run,
  isApproving,
  approvalError,
  onApprove,
  onReviseNote,
  onNotify,
}: ApprovalAndAppealsProps) {
  const [userNotes, setUserNotes] = useState(run.user_notes || '');
  const [selectedStages, setSelectedStages] = useState<string[]>(
    run.selected_stages?.length ? run.selected_stages : STAGE_OPTIONS.map((s) => s.id),
  );
  const [activeTab, setActiveTab] = useState<AppealTab>('gro');
  const [copiedTab, setCopiedTab] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  const toggleStage = (stageId: string) => {
    setSelectedStages((prev) =>
      prev.includes(stageId)
        ? prev.length > 1
          ? prev.filter((s) => s !== stageId)
          : prev
        : [...prev, stageId],
    );
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTab(label);
      onNotify?.('Copied appeal text to clipboard.');
      setTimeout(() => setCopiedTab(null), 2000);
    } catch {
      onNotify?.('Copy blocked by browser permissions.');
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildPrintableMarkdownReport(run);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `claimledger-escalation-${run.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Downloaded Markdown escalation packet.');
  };

  // 1. Human-in-the-Loop Approval Gate
  if (run.status === 'awaiting_approval' || run.status === 'generating_appeals') {
    const recoverable = run.financial_audit?.recoverable_amount_inr ?? 0;
    const violatedClauses = Array.from(
      new Set(
        (run.compliance?.findings ?? []).flatMap((f) =>
          f.source_ids.filter((id) => id.startsWith('IRDAI-')),
        ),
      ),
    );
    const missingCount = run.verification?.missing_evidence_checklist.length ?? 0;

    return (
      <section
        aria-label="Human approval gate"
        data-testid="hitl-approval-gate"
        className="cl-surface rounded-2xl overflow-hidden border-[#C9DEFC]"
      >
        <div className="cl-grad-sky-mint px-6 py-5 border-b border-[#D8E7FA] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl cl-icon-3d-mint text-[#0F766E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#1D4ED8]">
                Human Review Required · Stage 4 Gate
              </p>
              <h2 className="font-display text-base font-bold text-[#1E293B] mt-0.5">
                Confirm Audit Findings Before Drafting Appeals
              </h2>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] text-[#748196]">Verified Recoverable</p>
            <p className="font-mono tabular-nums text-xl font-bold text-[#0F766E]">
              {formatINR(recoverable)}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Concise Verification Snapshot */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3.5">
              <p className="text-[11px] text-[#748196]">Citations Verified</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-bold text-[#5B46B8]">
                {run.verification?.verified_citations_count ?? 0}/
                {run.verification?.total_citations_count ?? 0} passed
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3.5">
              <p className="text-[11px] text-[#748196]">IRDAI Clauses Flagged</p>
              <p className="mt-1 font-mono text-xs font-semibold text-[#1E293B] truncate">
                {violatedClauses.length > 0 ? violatedClauses.join(', ') : 'Review compliance list'}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3.5">
              <p className="text-[11px] text-[#748196]">Supporting Docs</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-bold text-[#0F766E]">
                {missingCount} checklist items
              </p>
            </div>
          </div>

          {run.verification?.critic_summary && (
            <p className="text-xs text-[#344054] leading-relaxed bg-[#E8F2FF]/45 border border-[#D8E7FA] rounded-xl px-4 py-3">
              {run.verification.critic_summary}
            </p>
          )}

          {/* Escalation Stage Selector */}
          <div>
            <p className="text-xs font-semibold text-[#1E293B] mb-2.5">
              Escalation Documents to Generate
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STAGE_OPTIONS.map((stage) => {
                const checked = selectedStages.includes(stage.id);
                return (
                  <label
                    key={stage.id}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#E7F6EF]/75 border-[#BEE5D2] text-[#0F766E]'
                        : 'bg-white border-[#E8EDF3] text-[#344054]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStage(stage.id)}
                      className="rounded border-[#CBD5E1] accent-[#0F766E] cursor-pointer"
                    />
                    <span>{stage.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Optional Policyholder Notes */}
          <div>
            <label
              htmlFor="hitl-user-notes"
              className="block text-xs font-semibold text-[#1E293B] mb-1.5"
            >
              Optional Notes for Appeal Letters
            </label>
            <textarea
              id="hitl-user-notes"
              rows={2}
              value={userNotes}
              onChange={(e) => {
                setUserNotes(e.target.value);
                if (noteSaved) setNoteSaved(false);
              }}
              placeholder="Add hospital contact details, discharge timeline notes, or earlier insurer ticket numbers..."
              className="w-full rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#1E293B] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>

          {approvalError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{approvalError}</span>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EDF3]">
            <Button
              type="button"
              variant="secondary"
              disabled={isApproving}
              onClick={() => {
                onReviseNote(userNotes);
                setNoteSaved(true);
                onNotify?.('Saved revision notes to this audit.');
              }}
            >
              <span>{noteSaved ? 'Notes Saved' : 'Save Revision Notes'}</span>
            </Button>

            <Button
              type="button"
              variant="mint"
              disabled={isApproving}
              data-testid="approve-generate-btn"
              onClick={() => onApprove(userNotes, selectedStages)}
            >
              {isApproving || run.status === 'generating_appeals' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Escalation Packets…</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                  <span>Approve &amp; Generate Appeal Packets</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // 2. Generated Appeal Packets Viewer (Layered White Document Cards over Soft Lavender Surface)
  const bundle = run.appeal_bundle;
  if (!bundle) return null;

  const activeCopyText =
    activeTab === 'gro'
      ? `To: ${bundle.gro_letter.recipient}\nSubject: ${bundle.gro_letter.subject}\n\n${bundle.gro_letter.body}`
      : activeTab === 'bima_bharosa'
        ? `Category: ${bundle.bima_bharosa.complainant_category}\nPolicy Type: ${bundle.bima_bharosa.policy_type}\nComplaint Type: ${bundle.bima_bharosa.complaint_type} — ${bundle.bima_bharosa.complaint_description_type}\nDisputed Amount: ${formatINR(bundle.bima_bharosa.disputed_amount_inr)}\nIRDAI Clauses: ${bundle.bima_bharosa.irdai_clauses_cited.join(', ')}\n\n${bundle.bima_bharosa.portal_summary}\n\nRelief Sought: ${bundle.bima_bharosa.relief_sought}`
        : `${bundle.ombudsman_brief.annexure_ref}\nJurisdiction: ${bundle.ombudsman_brief.jurisdiction_note}\n\nChronology:\n${bundle.ombudsman_brief.chronology.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\nGrounds:\n${bundle.ombudsman_brief.grounds_of_complaint}\n\nStatutory Penalty Notice:\n${bundle.ombudsman_brief.statutory_penalty_notice}\n\nPrayer for Relief:\n${bundle.ombudsman_brief.prayer_for_relief}`;

  return (
    <section
      aria-label="Generated escalation packets"
      data-testid="appeal-packets-viewer"
      className="rounded-3xl bg-[#F0ECFF]/70 border border-[#D8CFFC] p-5 sm:p-6 space-y-4"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl cl-icon-3d-lav text-[#5B46B8] flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#1E293B]">
              Escalation Appeal Packets
            </h2>
            <p className="text-xs text-[#5B46B8]">
              Verified Claim Amount:{' '}
              <span className="font-mono font-semibold tabular-nums">
                {formatINR(bundle.verified_recoverable_inr)}
              </span>
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleCopy(activeCopyText, activeTab)}
            data-testid="copy-appeal-btn"
          >
            {copiedTab === activeTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDownloadMarkdown}
            data-testid="download-report-btn"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.md)</span>
          </Button>
          <Button type="button" variant="lavender" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print PDF</span>
          </Button>
        </div>
      </div>

      {/* Required Documentation/Non-Legal Disclaimer */}
      <div className="rounded-xl bg-white/85 border border-[#D8CFFC] px-4 py-2.5 text-[11px] text-[#344054] leading-relaxed">
        <span className="font-semibold text-[#5B46B8]">Documentation Notice: </span>
        {bundle.disclaimer}
      </div>

      {/* Document Tabs */}
      <div
        role="tablist"
        aria-label="Escalation stages"
        className="no-print flex flex-wrap gap-2"
      >
        {[
          { id: 'gro' as const, label: 'GRO Letter' },
          { id: 'bima_bharosa' as const, label: 'Bima Bharosa' },
          { id: 'ombudsman' as const, label: 'Ombudsman Brief' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              data-testid={`appeal-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#5B46B8] text-white shadow-[0_4px_12px_-4px_rgba(91,70,184,0.45)]'
                  : 'bg-white text-[#344054] border border-[#E8EDF3] hover:border-[#D8CFFC]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Layered Crisp White Document Sheet */}
      <div className="bg-white rounded-2xl border border-[#E8EDF3] p-5 sm:p-7 shadow-[0_12px_30px_-16px_rgba(91,70,184,0.18)]">
        {activeTab === 'gro' && (
          <div className="space-y-4">
            <div className="pb-4 border-b border-[#E8EDF3] space-y-1.5 text-xs">
              <p className="text-[#748196]">
                <span className="font-semibold text-[#344054]">To: </span>
                {bundle.gro_letter.recipient}
              </p>
              <p className="text-[#1E293B] font-semibold">
                <span className="text-[#748196] font-normal">Subject: </span>
                {bundle.gro_letter.subject}
              </p>
            </div>
            <div className="text-xs sm:text-[13px] text-[#344054] leading-7 whitespace-pre-wrap">
              {bundle.gro_letter.body}
            </div>
          </div>
        )}

        {activeTab === 'bima_bharosa' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3">
                <p className="text-[11px] text-[#748196]">Complainant Category</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {bundle.bima_bharosa.complainant_category}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3">
                <p className="text-[11px] text-[#748196]">Policy Type</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {bundle.bima_bharosa.policy_type}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF3] p-3">
                <p className="text-[11px] text-[#748196]">Complaint Type</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {bundle.bima_bharosa.complaint_type} · {bundle.bima_bharosa.complaint_description_type}
                </p>
              </div>
              <div className="rounded-xl bg-[#E7F6EF]/60 border border-[#BEE5D2] p-3">
                <p className="text-[11px] text-[#0F766E]">Disputed Amount</p>
                <p className="mt-0.5 font-mono tabular-nums font-bold text-[#0F766E]">
                  {formatINR(bundle.bima_bharosa.disputed_amount_inr)}
                </p>
              </div>
            </div>

            {bundle.bima_bharosa.irdai_clauses_cited.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#748196] mr-1">Clauses:</span>
                {bundle.bima_bharosa.irdai_clauses_cited.map((clause) => (
                  <span
                    key={clause}
                    className="font-mono text-[10px] px-2 py-0.5 rounded-lg bg-[#F0ECFF] text-[#5B46B8] border border-[#D8CFFC]"
                  >
                    {clause}
                  </span>
                ))}
              </div>
            )}

            <div className="text-xs sm:text-[13px] text-[#344054] leading-7 whitespace-pre-wrap">
              {bundle.bima_bharosa.portal_summary}
            </div>

            <div className="rounded-xl bg-[#E7F6EF]/50 border border-[#BEE5D2] p-4 text-xs text-[#1E293B]">
              <p className="font-semibold text-[#0F766E] mb-1">Relief Sought</p>
              <p className="leading-relaxed">{bundle.bima_bharosa.relief_sought}</p>
            </div>
          </div>
        )}

        {activeTab === 'ombudsman' && (
          <div className="space-y-4 text-xs sm:text-[13px] text-[#344054]">
            <div className="pb-3 border-b border-[#E8EDF3]">
              <p className="font-mono text-[11px] font-semibold text-[#5B46B8]">
                {bundle.ombudsman_brief.annexure_ref}
              </p>
              <p className="mt-1 text-xs text-[#748196]">{bundle.ombudsman_brief.jurisdiction_note}</p>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#1E293B] mb-2">Chronology of Events</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                {bundle.ombudsman_brief.chronology.map((entry, idx) => (
                  <li key={idx}>{entry}</li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#1E293B] mb-1.5">Grounds of Complaint</h3>
              <p className="leading-7 whitespace-pre-wrap">
                {bundle.ombudsman_brief.grounds_of_complaint}
              </p>
            </div>

            <div className="rounded-xl bg-[#E8F2FF]/60 border border-[#C9DEFC] p-4 text-xs">
              <p className="font-semibold text-[#1D4ED8] mb-1">Statutory Penalty Notice</p>
              <p className="leading-relaxed text-[#344054]">
                {bundle.ombudsman_brief.statutory_penalty_notice}
              </p>
            </div>

            <div className="rounded-xl bg-[#E7F6EF]/60 border border-[#BEE5D2] p-4 text-xs">
              <p className="font-semibold text-[#0F766E] mb-1">Prayer for Relief</p>
              <p className="leading-relaxed text-[#344054]">
                {bundle.ombudsman_brief.prayer_for_relief}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
