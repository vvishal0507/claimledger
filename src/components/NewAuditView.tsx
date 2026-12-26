import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { ScenarioSummary } from '../types/audit';
import { formatINR } from '../utils/formatters';
import { Button, InfoTooltip, SectionHeader } from './ui/Primitives';

interface NewAuditViewProps {
  scenarios: ScenarioSummary[];
  activeScenarioId: string | null;
  isBusy: boolean;
  customText: string;
  selectedFile: File | null;
  validationError: string | null;
  onCustomTextChange: (value: string) => void;
  onFileSelect: (file: File | null) => void;
  onRunScenario: (scenarioId: string) => void;
  onRunCustomAudit: () => void;
}

const ACCEPTED_EXTENSIONS = '.pdf,.txt,.png,.jpg,.jpeg';

export function NewAuditView({
  scenarios,
  activeScenarioId,
  isBusy,
  customText,
  selectedFile,
  validationError,
  onCustomTextChange,
  onFileSelect,
  onRunScenario,
  onRunCustomAudit,
}: NewAuditViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Mint-Accented Header */}
      <section className="cl-grad-mint-lav rounded-3xl border border-[#C9E7D7] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Automatic PII Masking Enabled</span>
              <InfoTooltip
                label="About PII redaction"
                text="Aadhaar, PAN, mobile numbers, emails, and policy IDs are masked server-side before analysis."
              />
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1E293B]">
              Submit a Hospital Bill or Denial Letter
            </h2>
            <p className="mt-1.5 text-sm text-[#344054] leading-relaxed">
              Upload a discharge summary, final bill, or TPA deduction letter—or paste itemized
              charges below for deterministic verification.
            </p>
          </div>
        </div>

        {/* Upload Dropzone + Paste Area */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Elevated Dropzone */}
          <div className="bg-white rounded-2xl border border-[#D8E7DE] p-5 flex flex-col justify-between shadow-[0_4px_16px_-10px_rgba(15,118,110,0.14)]">
            <div>
              <p className="text-xs font-semibold text-[#1E293B] mb-3">
                1. Upload Document (Optional)
              </p>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                  isDragging
                    ? 'border-[#0F766E] bg-[#E7F6EF]'
                    : 'border-[#BEE5D2] bg-[#F8FCF9] hover:border-[#0F766E]/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS}
                  onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
                  className="sr-only"
                  id="bill-file-upload"
                  data-testid="bill-file-upload"
                />

                {selectedFile ? (
                  <div className="flex items-center justify-between gap-3 bg-white border border-[#BEE5D2] rounded-xl px-3.5 py-3 text-left">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#E7F6EF] text-[#0F766E] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1E293B] truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] font-mono text-[#748196]">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onFileSelect(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove uploaded file"
                      className="p-1.5 rounded-lg text-[#748196] hover:text-[#BE123C] hover:bg-rose-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <label htmlFor="bill-file-upload" className="cursor-pointer block">
                    <div className="w-11 h-11 rounded-2xl cl-icon-3d-mint text-[#0F766E] mx-auto flex items-center justify-center">
                      <Upload className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-[#1E293B]">
                      Drop bill or denial letter here, or click to browse
                    </p>
                    <p className="mt-1 text-[11px] text-[#748196]">
                      PDF, TXT, PNG, or JPG · Max 5 MB
                    </p>
                  </label>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E8EDF3] flex items-center justify-between text-[11px] text-[#748196]">
              <span>Supports hospital bills, TPA summaries, and policy excerpts</span>
            </div>
          </div>

          {/* Paste Text Area */}
          <div className="bg-white rounded-2xl border border-[#D8E7DE] p-5 flex flex-col justify-between shadow-[0_4px_16px_-10px_rgba(15,118,110,0.14)]">
            <div>
              <label
                htmlFor="custom-bill-text"
                className="block text-xs font-semibold text-[#1E293B] mb-3"
              >
                2. Paste Bill or Denial Excerpt
              </label>
              <textarea
                id="custom-bill-text"
                data-testid="custom-bill-textarea"
                rows={6}
                value={customText}
                onChange={(e) => onCustomTextChange(e.target.value)}
                placeholder="Example: Room rent capped at ₹5,000/day vs ₹7,500 billed (3 days). TPA deducted 33% from ₹1,20,000 cardiac stent and ₹18,000 pharmacy..."
                className="w-full rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#1E293B] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15 resize-y leading-relaxed"
              />
            </div>

            <div className="mt-4">
              {validationError && (
                <div
                  role="alert"
                  data-testid="intake-validation-error"
                  className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{validationError}</span>
                </div>
              )}

              <Button
                type="button"
                variant="mint"
                disabled={isBusy}
                onClick={onRunCustomAudit}
                data-testid="run-custom-audit-btn"
                className="w-full"
              >
                <span>{isBusy ? 'Audit in Progress…' : 'Run Verification Audit'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* One-Click Pre-Loaded Demo Cases */}
      {scenarios.length > 0 && (
        <section aria-label="Sample scenarios">
          <SectionHeader
            title="Or Launch a Pre-Loaded Sample Claim"
            subtitle="Inspect complete Indian health insurance disputes with verified rupee calculations."
            accent="sky"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scenarios.map((scenario) => {
              const isSelected = activeScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  disabled={isBusy}
                  data-testid={`scenario-btn-${scenario.id}`}
                  onClick={() => onRunScenario(scenario.id)}
                  className={`cl-surface cl-card-interactive rounded-2xl p-5 text-left flex flex-col justify-between cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                    isSelected ? 'ring-2 ring-[#1D4ED8] bg-[#E8F2FF]/35' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#1D4ED8]">
                        {scenario.category_tag}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#0F766E]">
                        {formatINR(scenario.recoverable_inr)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-bold text-[#1E293B]">
                      {scenario.short_title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#748196] leading-relaxed">
                      {scenario.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E8EDF3] flex items-center justify-between text-[11px]">
                    <span className="text-[#748196] truncate pr-2">{scenario.insurer_name}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E] shrink-0">
                      <span>Run</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
