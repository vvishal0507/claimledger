import { BookOpen, Menu, Plus, ShieldCheck } from 'lucide-react';
import type { AuditRunRecord } from '../types/audit';
import { formatLatency } from '../utils/formatters';
import { BrandLogo } from './ui/BrandLogo';
import { Button } from './ui/Primitives';
import type { NavView } from './Sidebar';

interface TopBarProps {
  activeView: NavView;
  run: AuditRunRecord | null;
  liveElapsedMs: number;
  onOpenMobileMenu: () => void;
  onOpenEvidenceDrawer: () => void;
  onNewAudit: () => void;
}

const VIEW_TITLES: Record<NavView, string> = {
  overview: 'Overview',
  new_audit: 'New Audit',
  audit_results: 'Audit Workbench',
  audit_history: 'Audit History',
  agent_activity: 'Agent Activity',
  financial: 'Financial Verification',
  evidence: 'Evidence & Citations',
  appeals: 'Appeal Packets',
  help: 'IRDAI Guide & Disclaimers',
};

export function TopBar({
  activeView,
  run,
  liveElapsedMs,
  onOpenMobileMenu,
  onOpenEvidenceDrawer,
  onNewAudit,
}: TopBarProps) {
  const elapsedDisplay =
    run && run.status === 'running'
      ? formatLatency(liveElapsedMs)
      : run && run.metrics.total_elapsed_ms > 0
        ? formatLatency(run.metrics.total_elapsed_ms)
        : null;

  const citationsDisplay =
    run && run.verification
      ? `${run.verification.verified_citations_count}/${run.verification.total_citations_count} verified`
      : null;

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E8EDF3] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Compact Logo / Desktop View Heading */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-xl text-[#344054] hover:bg-[#E8F2FF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="lg:hidden">
          <BrandLogo variant="horizontal" />
        </div>

        <div className="hidden lg:flex items-center gap-3 min-w-0">
          <h1 className="font-display text-[15px] font-bold text-[#1E293B] whitespace-nowrap">
            {VIEW_TITLES[activeView]}
          </h1>
          {run && (
            <>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="text-xs text-[#748196] truncate max-w-[300px]">
                {run.scenario_title}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Center: Compact Live Audit Telemetry (only real data, clean unboxed metadata) */}
      <div
        className="hidden md:flex items-center gap-3 text-xs text-[#748196] whitespace-nowrap"
        aria-label="Audit status telemetry"
      >
        <span className="inline-flex items-center gap-1.5 text-[#0F766E] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {run && run.pii_redactions_count > 0
              ? `${run.pii_redactions_count} PII Masked`
              : 'PII Protection On'}
          </span>
        </span>
        {elapsedDisplay && (
          <>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#344054]">{elapsedDisplay}</span>
          </>
        )}
        {citationsDisplay && (
          <>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#5B46B8] font-medium">
              {citationsDisplay}
            </span>
          </>
        )}
      </div>

      {/* Right: Evidence Drawer Trigger (tablet/small desktop) + New Audit CTA */}
      <div className="flex items-center gap-2 shrink-0">
        {run?.verification && activeView === 'audit_results' && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onOpenEvidenceDrawer}
            className="hidden sm:inline-flex xl:hidden"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#5B46B8]" aria-hidden="true" />
            <span>Evidence</span>
          </Button>
        )}

        <Button type="button" variant="mint" size="sm" onClick={onNewAudit}>
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Audit</span>
        </Button>
      </div>
    </header>
  );
}
