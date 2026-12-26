import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  FileCheck2,
  FilePlus2,
  RotateCcw,
} from 'lucide-react';
import type { AuditRunRecord, RunHistorySummary, ScenarioSummary } from './types/audit';
import { Sidebar, type NavView } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { NewAuditView } from './components/NewAuditView';
import { AgentTimeline } from './components/AgentTimeline';
import { DiscrepancyLedger } from './components/DiscrepancyLedger';
import { ApprovalAndAppeals } from './components/ApprovalAndAppeals';
import { EvidenceDrawer } from './components/EvidenceDrawer';
import { AuditHistoryView } from './components/AuditHistoryView';
import { HelpGuideView } from './components/HelpGuideView';
import { BrandLogo } from './components/ui/BrandLogo';
import { Button, EmptyState } from './components/ui/Primitives';

function useIsXlViewport(): boolean {
  const [isXl, setIsXl] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)');
    const onChange = (e: MediaQueryListEvent) => setIsXl(e.matches);
    setIsXl(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isXl;
}

export default function App() {
  const isXl = useIsXlViewport();

  const [activeView, setActiveView] = useState<NavView>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);

  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [history, setHistory] = useState<RunHistorySummary[]>([]);
  const [run, setRun] = useState<AuditRunRecord | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);

  const [customText, setCustomText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastAttempt, setLastAttempt] = useState<
    { type: 'scenario'; id: string } | { type: 'custom' } | null
  >(null);

  const [selectedCitationId, setSelectedCitationId] = useState<string | null>(null);
  const [evidenceDrawerOpen, setEvidenceDrawerOpen] = useState(false);
  const [checkedEvidenceIds, setCheckedEvidenceIds] = useState<Record<string, boolean>>({});
  const [isApproving, setIsApproving] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [liveElapsedMs, setLiveElapsedMs] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const runStartTimeRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const closeStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/runs');
      if (res.ok) {
        const data = (await res.json()) as { runs?: RunHistorySummary[] };
        if (data.runs) setHistory(data.runs);
      }
    } catch {
      // Ignore transient refresh failures
    }
  }, []);

  const syncRunIdInUrl = useCallback((runId: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (runId) {
        url.searchParams.set('run', runId);
      } else {
        url.searchParams.delete('run');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors inside sandboxed iframes
    }
  }, []);

  const attachSseStream = useCallback(
    (runId: string) => {
      closeStream();
      runStartTimeRef.current = Date.now();
      setLiveElapsedMs(0);

      const es = new EventSource(`/api/runs/${runId}/stream`);
      eventSourceRef.current = es;

      const handleRunEvent = (ev: MessageEvent) => {
        try {
          const payload = JSON.parse(ev.data) as { run?: AuditRunRecord; message?: string };
          if (payload.run) {
            setRun(payload.run);
            if (payload.run.verification) {
              setSelectedCitationId((prev) => {
                if (prev && payload.run?.verification?.citation_registry[prev]) return prev;
                const firstRule = Object.values(
                  payload.run?.verification?.citation_registry ?? {},
                ).find((c) => c.source_type === 'IRDAI_RULE');
                return firstRule?.source_id ?? prev;
              });
            }
          }
          if (ev.type === 'error') {
            setApiError(payload.message || 'An error occurred during audit verification.');
            closeStream();
            void refreshHistory();
          } else if (ev.type === 'awaiting_approval' || ev.type === 'appeals_ready') {
            closeStream();
            void refreshHistory();
          }
        } catch {
          // Ignore malformed keepalive frames
        }
      };

      const eventTypes = [
        'triage_started',
        'plan_ready',
        'forensic_done',
        'regulatory_done',
        'critic_done',
        'awaiting_approval',
        'appeals_ready',
        'error',
      ];

      eventTypes.forEach((t) => es.addEventListener(t, handleRunEvent as EventListener));

      es.onerror = () => {
        void fetch(`/api/runs/${runId}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { run?: AuditRunRecord } | null) => {
            if (data?.run) {
              setRun(data.run);
              if (data.run.status === 'error' && data.run.error_message) {
                setApiError(data.run.error_message);
              }
            }
          })
          .finally(() => {
            closeStream();
            void refreshHistory();
          });
      };
    },
    [closeStream, refreshHistory],
  );

  // Live timer while audit is streaming
  useEffect(() => {
    if (!run || (run.status !== 'running' && run.status !== 'queued')) {
      return;
    }
    const timer = setInterval(() => {
      if (runStartTimeRef.current) {
        setLiveElapsedMs(Date.now() - runStartTimeRef.current);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [run?.status]);

  // Initial hydration: scenarios + history + persisted ?run=<id>
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const persistedRunId = params.get('run');

    const init = async () => {
      try {
        const [scenRes, histRes, runRes] = await Promise.all([
          fetch('/api/scenarios').catch(() => null),
          fetch('/api/runs').catch(() => null),
          persistedRunId ? fetch(`/api/runs/${persistedRunId}`).catch(() => null) : Promise.resolve(null),
        ]);

        if (!active) return;

        if (scenRes?.ok) {
          const data = (await scenRes.json()) as { scenarios?: ScenarioSummary[] };
          if (data.scenarios) setScenarios(data.scenarios);
        }

        if (histRes?.ok) {
          const data = (await histRes.json()) as { runs?: RunHistorySummary[] };
          if (data.runs) setHistory(data.runs);
        }

        if (runRes?.ok) {
          const data = (await runRes.json()) as { run?: AuditRunRecord };
          if (data.run) {
            setRun(data.run);
            setActiveScenarioId(data.run.scenario_id ?? null);
            setActiveView('audit_results');
            if (data.run.status === 'running' || data.run.status === 'queued') {
              attachSseStream(data.run.id);
            }
          }
        }
      } finally {
        if (active) setIsHydrating(false);
      }
    };

    void init();
    return () => {
      active = false;
      closeStream();
    };
  }, [attachSseStream, closeStream]);

  const startScenarioAudit = async (scenarioId: string) => {
    setValidationError(null);
    setApiError(null);
    setApprovalError(null);
    setSelectedCitationId(null);
    setCheckedEvidenceIds({});
    setEvidenceDrawerOpen(false);
    setActiveScenarioId(scenarioId);
    setLastAttempt({ type: 'scenario', id: scenarioId });
    setActiveView('audit_results');

    try {
      const response = await fetch('/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_id: scenarioId }),
      });

      const payload = (await response.json()) as { run_id?: string; error?: string };
      if (!response.ok || !payload.run_id) {
        throw new Error(payload.error || 'Could not start audit run.');
      }

      syncRunIdInUrl(payload.run_id);

      const runResp = await fetch(`/api/runs/${payload.run_id}`);
      if (runResp.ok) {
        const runData = (await runResp.json()) as { run: AuditRunRecord };
        setRun(runData.run);
      }

      void refreshHistory();
      attachSseStream(payload.run_id);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to start audit run.');
    }
  };

  const startCustomAudit = async () => {
    setApiError(null);
    setApprovalError(null);

    if (!customText.trim() && !selectedFile) {
      setValidationError(
        'Please paste a hospital bill or denial letter excerpt, or upload a PDF/TXT/image file.',
      );
      return;
    }

    if (selectedFile && selectedFile.size > 5 * 1024 * 1024) {
      setValidationError('File exceeds 5 MB limit. Please select a smaller document.');
      return;
    }

    setValidationError(null);
    setActiveScenarioId(null);
    setSelectedCitationId(null);
    setCheckedEvidenceIds({});
    setEvidenceDrawerOpen(false);
    setLastAttempt({ type: 'custom' });
    setActiveView('audit_results');

    try {
      let response: Response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (customText.trim()) formData.append('text', customText.trim());
        response = await fetch('/api/runs', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/runs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: customText.trim() }),
        });
      }

      const payload = (await response.json()) as { run_id?: string; error?: string };
      if (!response.ok || !payload.run_id) {
        throw new Error(payload.error || 'Could not start custom audit run.');
      }

      syncRunIdInUrl(payload.run_id);

      const runResp = await fetch(`/api/runs/${payload.run_id}`);
      if (runResp.ok) {
        const runData = (await runResp.json()) as { run: AuditRunRecord };
        setRun(runData.run);
      }

      void refreshHistory();
      attachSseStream(payload.run_id);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to start custom audit run.');
    }
  };

  const handleOpenHistoryRun = async (runId: string) => {
    closeStream();
    setApiError(null);
    setApprovalError(null);
    setEvidenceDrawerOpen(false);
    try {
      const res = await fetch(`/api/runs/${runId}`);
      if (!res.ok) throw new Error('Unable to load recorded audit run.');
      const data = (await res.json()) as { run: AuditRunRecord };
      setRun(data.run);
      setActiveScenarioId(data.run.scenario_id ?? null);
      setSelectedCitationId(null);
      syncRunIdInUrl(data.run.id);
      setActiveView('audit_results');
      if (data.run.status === 'running' || data.run.status === 'queued') {
        attachSseStream(data.run.id);
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load audit run.');
    }
  };

  const handleApprove = async (userNotes: string, selectedStages: string[]) => {
    if (!run) return;
    setIsApproving(true);
    setApprovalError(null);

    try {
      const response = await fetch(`/api/runs/${run.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approved: true,
          user_notes: userNotes,
          selected_stages: selectedStages,
        }),
      });
      const payload = (await response.json()) as { run?: AuditRunRecord; error?: string };
      if (!response.ok || !payload.run) {
        throw new Error(payload.error || 'Failed to generate escalation packets.');
      }
      setRun(payload.run);
      void refreshHistory();
      showToast('Escalation appeal packets ready.');
    } catch (err) {
      setApprovalError(
        err instanceof Error ? err.message : 'Unable to generate escalation packets.',
      );
    } finally {
      setIsApproving(false);
    }
  };

  const handleReviseNote = async (userNotes: string) => {
    if (!run) return;
    try {
      const response = await fetch(`/api/runs/${run.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approved: false,
          user_notes: userNotes,
        }),
      });
      if (response.ok) {
        const payload = (await response.json()) as { run?: AuditRunRecord };
        if (payload.run) setRun(payload.run);
      }
    } catch {
      // Keep local note state intact
    }
  };

  const handleStartNewAudit = () => {
    setValidationError(null);
    setApiError(null);
    setEvidenceDrawerOpen(false);
    setActiveView('new_audit');
  };

  const handleSelectCitation = (sourceId: string) => {
    setSelectedCitationId(sourceId);
    if (!isXl && activeView === 'audit_results') {
      setEvidenceDrawerOpen(true);
    } else if (activeView !== 'audit_results' && activeView !== 'evidence') {
      setActiveView('evidence');
    }
  };

  const handleRetry = () => {
    if (!lastAttempt) return;
    if (lastAttempt.type === 'scenario') {
      void startScenarioAudit(lastAttempt.id);
    } else {
      void startCustomAudit();
    }
  };

  const isBusy =
    run?.status === 'queued' ||
    run?.status === 'running' ||
    run?.status === 'generating_appeals' ||
    isApproving;

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <BrandLogo variant="loading" />
      </div>
    );
  }

  const showDockedEvidencePane = activeView === 'audit_results' && Boolean(run) && isXl;
  const showSlideOverEvidenceDrawer =
    activeView === 'audit_results' && Boolean(run) && !isXl && evidenceDrawerOpen;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#344054]">
      {/* Left Collapsible Navigation Sidebar + Mobile Slide-in Drawer */}
      <Sidebar
        activeView={activeView}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        hasActiveRun={Boolean(run)}
        historyCount={history.length}
        citationsCount={run?.verification?.verified_citations_count ?? 0}
        awaitingApproval={run?.status === 'awaiting_approval'}
        onSelectView={(v) => {
          setActiveView(v);
          setEvidenceDrawerOpen(false);
        }}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          run={run}
          liveElapsedMs={liveElapsedMs}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenEvidenceDrawer={() => setEvidenceDrawerOpen(true)}
          onNewAudit={handleStartNewAudit}
        />

        {/* Workspace Content Area */}
        <div
          className={
            showDockedEvidencePane
              ? 'flex-1 grid grid-cols-[minmax(0,1fr)_348px] min-h-[calc(100vh-4rem)]'
              : 'flex-1 min-h-[calc(100vh-4rem)]'
          }
        >
          <main className="px-4 sm:px-6 lg:px-8 py-6 sm:py-7 min-w-0">
            {/* Explicit Retry Banner on API Error */}
            {apiError && (
              <div
                role="alert"
                className="mb-6 max-w-5xl mx-auto p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertCircle
                    className="w-4 h-4 text-rose-700 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-rose-900">
                      Audit Execution Interrupted
                    </p>
                    <p className="text-xs text-rose-700 mt-0.5 break-words">{apiError}</p>
                  </div>
                </div>
                {lastAttempt && (
                  <Button type="button" variant="secondary" size="sm" onClick={handleRetry}>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retry Audit</span>
                  </Button>
                )}
              </div>
            )}

            {/* VIEW 1: Overview */}
            {activeView === 'overview' && (
              <OverviewView
                scenarios={scenarios}
                history={history}
                isBusy={Boolean(isBusy)}
                onStartNewAudit={handleStartNewAudit}
                onRunScenario={(id) => void startScenarioAudit(id)}
                onOpenRun={(id) => void handleOpenHistoryRun(id)}
                onOpenHistory={() => setActiveView('audit_history')}
              />
            )}

            {/* VIEW 2: New Audit Intake Studio */}
            {activeView === 'new_audit' && (
              <NewAuditView
                scenarios={scenarios}
                activeScenarioId={activeScenarioId}
                isBusy={Boolean(isBusy)}
                customText={customText}
                selectedFile={selectedFile}
                validationError={validationError}
                onCustomTextChange={(v) => {
                  setCustomText(v);
                  if (validationError) setValidationError(null);
                }}
                onFileSelect={(f) => {
                  setSelectedFile(f);
                  if (validationError) setValidationError(null);
                }}
                onRunScenario={(id) => void startScenarioAudit(id)}
                onRunCustomAudit={() => void startCustomAudit()}
              />
            )}

            {/* VIEW 3: Active Audit Workbench (Full Combined Results) */}
            {activeView === 'audit_results' &&
              (!run ? (
                <div className="py-8">
                  <EmptyState
                    icon={<FilePlus2 className="w-5 h-5" aria-hidden="true" />}
                    tone="mint"
                    title="No Active Audit Loaded"
                    description="Start a new verification audit or select a sample hospital claim dispute to inspect line-item math, citations, and appeal packets."
                    action={
                      <Button type="button" variant="mint" onClick={handleStartNewAudit}>
                        <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                        <span>Start New Audit</span>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="space-y-6 max-w-5xl mx-auto">
                  {/* Case Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#748196]">
                        <span className="font-mono">Run {run.id.slice(0, 8)}</span>
                        {run.plan && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                run.plan.risk_level === 'HIGH'
                                  ? 'text-[#BE123C]'
                                  : run.plan.risk_level === 'MEDIUM'
                                    ? 'text-[#5B46B8]'
                                    : 'text-[#0F766E]'
                              }`}
                            >
                              {run.plan.risk_level} Priority
                            </span>
                          </>
                        )}
                        {run.pii_redactions_count > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0F766E] font-medium">
                              {run.pii_redactions_count} PII fields masked
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-1 font-display text-lg sm:text-xl font-bold tracking-tight text-[#1E293B]">
                        {run.scenario_title}
                      </h2>
                    </div>

                    {run.verification && !isXl && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setEvidenceDrawerOpen(true)}
                        className="no-print"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#5B46B8]" aria-hidden="true" />
                        <span>
                          Evidence ({run.verification.verified_citations_count}/
                          {run.verification.total_citations_count})
                        </span>
                      </Button>
                    )}
                  </div>

                  {/* 1. Live 5-Stage Pipeline Timeline */}
                  <AgentTimeline steps={run.timeline} />

                  {/* 2. Deterministic Financial Ledger + IRDAI Compliance */}
                  <DiscrepancyLedger
                    financialAudit={run.financial_audit}
                    compliance={run.compliance}
                    verification={run.verification}
                    isLoading={run.status === 'running' || run.status === 'queued'}
                    selectedCitationId={selectedCitationId}
                    onSelectCitation={handleSelectCitation}
                  />

                  {/* 3. HITL Approval Gate OR Appeal Packets */}
                  <ApprovalAndAppeals
                    run={run}
                    isApproving={isApproving}
                    approvalError={approvalError}
                    onApprove={(notes, stages) => void handleApprove(notes, stages)}
                    onReviseNote={(notes) => void handleReviseNote(notes)}
                    onNotify={showToast}
                  />
                </div>
              ))}

            {/* VIEW 4: Audit History */}
            {activeView === 'audit_history' && (
              <AuditHistoryView
                history={history}
                activeRunId={run?.id ?? null}
                onOpenRun={(id) => void handleOpenHistoryRun(id)}
                onStartNewAudit={handleStartNewAudit}
              />
            )}

            {/* VIEW 5: Agent Activity (Focused View) */}
            {activeView === 'agent_activity' &&
              (!run ? (
                <div className="py-8">
                  <EmptyState
                    icon={<Activity className="w-5 h-5" aria-hidden="true" />}
                    tone="sky"
                    title="No Active Pipeline Run"
                    description="Start an audit to follow each verification stage and inspect structured tool inputs and outputs."
                    action={
                      <Button type="button" variant="primary" onClick={handleStartNewAudit}>
                        <span>Start New Audit</span>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="max-w-4xl mx-auto space-y-4">
                  <AgentTimeline steps={run.timeline} />
                </div>
              ))}

            {/* VIEW 6: Financial Verification (Focused View) */}
            {activeView === 'financial' &&
              (!run?.financial_audit ? (
                <div className="py-8">
                  <EmptyState
                    icon={<Calculator className="w-5 h-5" aria-hidden="true" />}
                    tone="mint"
                    title="No Financial Reconciliation Yet"
                    description="Run an audit on a hospital bill to verify rupee totals, proportionate deduction limits, and recoverable amounts."
                    action={
                      <Button type="button" variant="mint" onClick={handleStartNewAudit}>
                        <span>Upload Hospital Bill</span>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="max-w-5xl mx-auto">
                  <DiscrepancyLedger
                    financialAudit={run.financial_audit}
                    compliance={run.compliance}
                    verification={run.verification}
                    isLoading={false}
                    selectedCitationId={selectedCitationId}
                    onSelectCitation={handleSelectCitation}
                  />
                </div>
              ))}

            {/* VIEW 7: Evidence & Citations (Focused Full-Page View) */}
            {activeView === 'evidence' &&
              (!run?.verification ? (
                <div className="py-8">
                  <EmptyState
                    icon={<BookOpen className="w-5 h-5" aria-hidden="true" />}
                    tone="lavender"
                    title="No Citations Loaded"
                    description="Complete a bill audit to inspect programmatically verified IRDAI clauses and your supporting document checklist."
                    action={
                      <Button type="button" variant="lavender" onClick={handleStartNewAudit}>
                        <span>Start New Audit</span>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <EvidenceDrawer
                  mode="page"
                  verification={run.verification}
                  selectedCitationId={selectedCitationId}
                  checkedEvidenceIds={checkedEvidenceIds}
                  onSelectCitation={setSelectedCitationId}
                  onToggleEvidence={(id) =>
                    setCheckedEvidenceIds((prev) => ({ ...prev, [id]: !prev[id] }))
                  }
                />
              ))}

            {/* VIEW 8: Appeal Packets (Focused View) */}
            {activeView === 'appeals' &&
              (!run ? (
                <div className="py-8">
                  <EmptyState
                    icon={<FileCheck2 className="w-5 h-5" aria-hidden="true" />}
                    tone="lavender"
                    title="No Appeal Packets Generated"
                    description="Run an audit and confirm findings at the Human Review gate to draft GRO, Bima Bharosa, and Insurance Ombudsman packets."
                    action={
                      <Button type="button" variant="lavender" onClick={handleStartNewAudit}>
                        <span>Start New Audit</span>
                      </Button>
                    }
                  />
                </div>
              ) : (
                <div className="max-w-5xl mx-auto">
                  <ApprovalAndAppeals
                    run={run}
                    isApproving={isApproving}
                    approvalError={approvalError}
                    onApprove={(notes, stages) => void handleApprove(notes, stages)}
                    onReviseNote={(notes) => void handleReviseNote(notes)}
                    onNotify={showToast}
                  />
                </div>
              ))}

            {/* VIEW 9: Help / IRDAI Guide & Disclaimers */}
            {activeView === 'help' && <HelpGuideView />}
          </main>

          {/* Docked Right Evidence Panel (Mounted ONLY on xl+ when Audit Workbench has an active run) */}
          {showDockedEvidencePane && (
            <div className="h-[calc(100vh-4rem)] sticky top-16">
              <EvidenceDrawer
                mode="panel"
                verification={run?.verification ?? null}
                selectedCitationId={selectedCitationId}
                checkedEvidenceIds={checkedEvidenceIds}
                onSelectCitation={setSelectedCitationId}
                onToggleEvidence={(id) =>
                  setCheckedEvidenceIds((prev) => ({ ...prev, [id]: !prev[id] }))
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Responsive Slide-Over Evidence Drawer (Mounted ONLY when <xl and opened) */}
      {showSlideOverEvidenceDrawer && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Evidence and citations drawer"
        >
          <div
            className="fixed inset-0 bg-[#344054]/25 backdrop-blur-[1px]"
            onClick={() => setEvidenceDrawerOpen(false)}
          />
          <div className="relative z-10 w-[380px] max-w-[92vw] h-full bg-white shadow-2xl">
            <EvidenceDrawer
              mode="panel"
              verification={run?.verification ?? null}
              selectedCitationId={selectedCitationId}
              checkedEvidenceIds={checkedEvidenceIds}
              onSelectCitation={setSelectedCitationId}
              onToggleEvidence={(id) =>
                setCheckedEvidenceIds((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onCloseDrawer={() => setEvidenceDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-white border border-[#BEE5D2] px-4 py-2.5 text-xs font-semibold text-[#0F766E] shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
