import { EventEmitter } from 'node:events';
import { runTriageAgent } from './agents/triageAgent';
import { runForensicMathAgent } from './agents/forensicMathAgent';
import { runRegulatoryAgent } from './agents/regulatoryAgent';
import { runCriticAgent } from './agents/criticAgent';
import { runAppealAgent } from './agents/appealAgent';
import {
  appendAuditEvent,
  getRunContext,
  type AuditEventRecord,
} from './store';
import type { AgentName, AppealBundle, AuditRunRecord } from '../src/types/audit';

class AuditOrchestrator {
  private emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(100);
  }

  public subscribe(runId: string, listener: (event: AuditEventRecord) => void): () => void {
    const channel = `run:${runId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  private emitEvent(
    runId: string,
    agentName: AgentName | 'orchestrator',
    eventType: string,
    payload: unknown,
    latencyMs = 0,
  ) {
    const event = appendAuditEvent(runId, agentName, eventType, payload, latencyMs);
    if (event) {
      this.emitter.emit(`run:${runId}`, event);
    }
  }

  private updateStep(
    record: AuditRunRecord,
    agent: AgentName,
    patch: Partial<AuditRunRecord['timeline'][number]>,
  ) {
    const step = record.timeline.find((s) => s.agent === agent);
    if (step) {
      Object.assign(step, patch);
    }
  }

  public async executeStages1To4(runId: string): Promise<void> {
    const ctx = getRunContext(runId);
    if (!ctx || ctx.started) return;
    ctx.started = true;

    const record = ctx.record;
    const runStart = Date.now();
    record.status = 'running';

    try {
      // --- AGENT 1: TRIAGE & PII REDACTION ---
      this.updateStep(record, 'triage_agent', {
        status: 'running',
        started_at: new Date().toISOString(),
      });
      this.emitEvent(runId, 'triage_agent', 'triage_started', {
        run: record,
        message: 'Masking sensitive PII and triaging hospital bill & denial letter...',
      });

      const triage = await runTriageAgent(ctx.rawInputText, ctx.attachment);
      record.redacted_input_text = triage.redactedText;
      record.pii_redactions_count = triage.plan.pii_redactions_count;
      record.pii_types_masked = triage.plan.pii_types_masked;
      record.plan = triage.plan;
      if (!record.scenario_id && triage.plan.case_title) {
        record.scenario_title = triage.plan.case_title;
      }
      record.metrics.active_model = triage.modelUsed;
      record.metrics.total_elapsed_ms = Date.now() - runStart;
      record.metrics.fallback_downgrade_used =
        record.metrics.fallback_downgrade_used || triage.downgraded;

      this.updateStep(record, 'triage_agent', {
        status: 'completed',
        model_used: triage.modelUsed,
        latency_ms: triage.latencyMs,
        summary: `Redacted ${triage.plan.pii_redactions_count} PII fields · Risk: ${triage.plan.risk_level} · ${triage.plan.dispute_categories.join(', ')}`,
        tool_input: triage.toolInput,
        tool_output: triage.toolOutput,
        completed_at: new Date().toISOString(),
      });

      // Mark Agent 2 running immediately before emitting plan_ready
      this.updateStep(record, 'forensic_math_agent', {
        status: 'running',
        started_at: new Date().toISOString(),
      });
      this.emitEvent(
        runId,
        'triage_agent',
        'plan_ready',
        { run: record, plan: triage.plan },
        triage.latencyMs,
      );

      // --- AGENT 2: FORENSIC EXTRACTION & DETERMINISTIC BILL CALCULATOR ---
      const forensic = await runForensicMathAgent(triage.redactedText, ctx.attachment);
      record.financial_audit = forensic.financialAudit;
      record.metrics.active_model = forensic.modelUsed;
      record.metrics.total_elapsed_ms = Date.now() - runStart;
      record.metrics.fallback_downgrade_used =
        record.metrics.fallback_downgrade_used || forensic.downgraded;

      this.updateStep(record, 'forensic_math_agent', {
        status: 'completed',
        model_used: forensic.modelUsed,
        latency_ms: forensic.latencyMs,
        summary: `Verified ${forensic.financialAudit.line_items.length} bill lines deterministically · Recoverable: ₹${forensic.financialAudit.recoverable_amount_inr.toLocaleString('en-IN')}`,
        tool_input: forensic.toolInput,
        tool_output: forensic.toolOutput,
        completed_at: new Date().toISOString(),
      });

      this.updateStep(record, 'regulatory_agent', {
        status: 'running',
        started_at: new Date().toISOString(),
      });
      this.emitEvent(
        runId,
        'forensic_math_agent',
        'forensic_done',
        { run: record, financial_audit: forensic.financialAudit },
        forensic.latencyMs,
      );

      // --- AGENT 3: POLICY & IRDAI 2024 COMPLIANCE ---
      const regulatory = await runRegulatoryAgent(forensic.financialAudit);
      record.compliance = regulatory.compliance;
      record.metrics.active_model = regulatory.modelUsed;
      record.metrics.total_elapsed_ms = Date.now() - runStart;
      record.metrics.fallback_downgrade_used =
        record.metrics.fallback_downgrade_used || regulatory.downgraded;

      this.updateStep(record, 'regulatory_agent', {
        status: 'completed',
        model_used: regulatory.modelUsed,
        latency_ms: regulatory.latencyMs,
        summary: `Mapped ${regulatory.compliance.findings.length} regulatory findings against IRDAI Master Circular 2024${regulatory.compliance.grounding_used ? ' + Live Web Grounding' : ''}`,
        tool_input: regulatory.toolInput,
        tool_output: regulatory.toolOutput,
        completed_at: new Date().toISOString(),
      });

      this.updateStep(record, 'critic_agent', {
        status: 'running',
        started_at: new Date().toISOString(),
      });
      this.emitEvent(
        runId,
        'regulatory_agent',
        'regulatory_done',
        { run: record, compliance: regulatory.compliance },
        regulatory.latencyMs,
      );

      // --- AGENT 4: CRITIC CITATION VERIFICATION & MISSING EVIDENCE ---
      const critic = await runCriticAgent(forensic.financialAudit, regulatory.compliance);
      record.verification = critic.verification;
      record.metrics.active_model = critic.modelUsed;
      record.metrics.total_elapsed_ms = Date.now() - runStart;
      record.metrics.verified_citations_count = critic.verification.verified_citations_count;
      record.metrics.total_citations_count = critic.verification.total_citations_count;
      record.metrics.fallback_downgrade_used =
        record.metrics.fallback_downgrade_used || critic.downgraded;

      this.updateStep(record, 'critic_agent', {
        status: 'completed',
        model_used: critic.modelUsed,
        latency_ms: critic.latencyMs,
        summary: `Programmatically verified ${critic.verification.verified_citations_count}/${critic.verification.total_citations_count} citations · ${critic.verification.missing_evidence_checklist.length} evidence items queued`,
        tool_input: critic.toolInput,
        tool_output: critic.toolOutput,
        completed_at: new Date().toISOString(),
      });

      this.emitEvent(
        runId,
        'critic_agent',
        'critic_done',
        { run: record, verification: critic.verification },
        critic.latencyMs,
      );

      // --- PAUSE AT HUMAN-IN-THE-LOOP APPROVAL GATE ---
      record.status = 'awaiting_approval';
      this.updateStep(record, 'appeal_agent', {
        status: 'awaiting_approval',
        summary: 'Paused for Human-in-the-Loop review & approval before generating escalation packets.',
      });

      this.emitEvent(runId, 'orchestrator', 'awaiting_approval', {
        run: record,
        recoverable_amount_inr: forensic.financialAudit.recoverable_amount_inr,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected error during multi-agent audit execution.';
      record.status = 'error';
      record.error_message = message;
      record.metrics.total_elapsed_ms = Date.now() - runStart;

      const activeStep = record.timeline.find((s) => s.status === 'running');
      if (activeStep) {
        activeStep.status = 'error';
        activeStep.summary = message;
      }

      this.emitEvent(runId, activeStep?.agent ?? 'orchestrator', 'error', {
        run: record,
        message,
      });
    }
  }

  public async approveAndGenerateAppeals(
    runId: string,
    userNotes: string,
    selectedStages: string[],
  ): Promise<{ run: AuditRunRecord; appeal_bundle: AppealBundle }> {
    const ctx = getRunContext(runId);
    if (!ctx) {
      throw new Error('Audit run not found.');
    }

    const record = ctx.record;
    if (!record.financial_audit || !record.compliance || !record.verification) {
      throw new Error('Audit stages 1–4 must complete before generating appeal packets.');
    }

    const stepStart = Date.now();
    record.status = 'generating_appeals';
    record.approval_status = 'approved';
    record.user_notes = userNotes;
    record.selected_stages =
      selectedStages.length > 0
        ? selectedStages
        : ['gro_letter', 'bima_bharosa', 'ombudsman_brief'];

    this.updateStep(record, 'appeal_agent', {
      status: 'running',
      started_at: new Date().toISOString(),
      summary: 'Generating grounded GRO Letter, Bima Bharosa Summary & Ombudsman Annexure VI-A...',
    });

    try {
      const appeal = await runAppealAgent(
        record.financial_audit,
        record.compliance,
        record.verification,
        userNotes,
        record.selected_stages,
      );

      record.appeal_bundle = appeal.appealBundle;
      record.status = 'completed';
      record.metrics.active_model = appeal.modelUsed;
      record.metrics.total_elapsed_ms += Date.now() - stepStart;
      record.metrics.fallback_downgrade_used =
        record.metrics.fallback_downgrade_used || appeal.downgraded;

      this.updateStep(record, 'appeal_agent', {
        status: 'completed',
        model_used: appeal.modelUsed,
        latency_ms: appeal.latencyMs,
        summary: `Generated 3 verified escalation packets grounded on ₹${appeal.appealBundle.verified_recoverable_inr.toLocaleString('en-IN')} recoverable demand.`,
        tool_input: appeal.toolInput,
        tool_output: appeal.toolOutput,
        completed_at: new Date().toISOString(),
      });

      this.emitEvent(
        runId,
        'appeal_agent',
        'appeals_ready',
        { run: record, appeal_bundle: appeal.appealBundle },
        appeal.latencyMs,
      );

      return { run: record, appeal_bundle: appeal.appealBundle };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate escalation packets.';
      record.status = 'awaiting_approval';
      record.error_message = message;
      this.updateStep(record, 'appeal_agent', {
        status: 'error',
        summary: message,
      });
      throw err;
    }
  }
}

export const orchestrator = new AuditOrchestrator();
