import crypto from 'node:crypto';
import type { AgentName, AgentTimelineStep, AuditRunRecord } from '../src/types/audit';
import type { UploadedAttachment } from './agents/triageAgent';
import { PRIMARY_MODEL } from './geminiClient';

export interface AuditEventRecord {
  id: string;
  run_id: string;
  agent_name: AgentName | 'orchestrator';
  event_type: string;
  payload_json: unknown;
  latency_ms: number;
  created_at: string;
}

export interface InternalRunContext {
  record: AuditRunRecord;
  rawInputText: string;
  attachment: UploadedAttachment | null;
  events: AuditEventRecord[];
  started: boolean;
}

const runsStore = new Map<string, InternalRunContext>();

// Sliding-window IP rate limiter (default 10 runs/hr/IP)
const ipHitTimestamps = new Map<string, number[]>();

export function checkRunRateLimit(ip: string): { allowed: boolean; remaining: number; limit: number } {
  const limit = Math.max(1, Number(process.env.RATE_LIMIT_PER_HOUR || 10));
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  const recent = (ipHitTimestamps.get(ip) ?? []).filter((ts) => ts > oneHourAgo);

  if (recent.length >= limit) {
    ipHitTimestamps.set(ip, recent);
    return { allowed: false, remaining: 0, limit };
  }

  recent.push(now);
  ipHitTimestamps.set(ip, recent);
  return { allowed: true, remaining: limit - recent.length, limit };
}

export function createInitialTimeline(): AgentTimelineStep[] {
  return [
    {
      agent: 'triage_agent',
      label: 'Triage & PII Redaction',
      role: 'Agent 1 · Orchestrator & Intake',
      status: 'pending',
    },
    {
      agent: 'forensic_math_agent',
      label: 'Bill Extraction & Forensic Math',
      role: 'Agent 2 · Deterministic Calculator',
      status: 'pending',
    },
    {
      agent: 'regulatory_agent',
      label: 'Policy & IRDAI 2024 Compliance',
      role: 'Agent 3 · Regulatory Auditor',
      status: 'pending',
    },
    {
      agent: 'critic_agent',
      label: 'Citation Verification & Critic Gate',
      role: 'Agent 4 · Hallucination Guard',
      status: 'pending',
    },
    {
      agent: 'appeal_agent',
      label: 'Escalation Packet Generation',
      role: 'Agent 5 · HITL-Gated Execution',
      status: 'pending',
    },
  ];
}

export function createRun(params: {
  scenarioId?: string | null;
  scenarioTitle: string;
  rawInputText: string;
  attachment?: UploadedAttachment | null;
}): InternalRunContext {
  const id = crypto.randomUUID();
  const record: AuditRunRecord = {
    id,
    created_at: new Date().toISOString(),
    status: 'queued',
    scenario_id: params.scenarioId ?? null,
    scenario_title: params.scenarioTitle,
    redacted_input_text: '',
    pii_redactions_count: 0,
    pii_types_masked: [],
    plan: null,
    financial_audit: null,
    compliance: null,
    verification: null,
    approval_status: 'pending',
    user_notes: '',
    selected_stages: ['gro_letter', 'bima_bharosa', 'ombudsman_brief'],
    appeal_bundle: null,
    timeline: createInitialTimeline(),
    metrics: {
      active_model: PRIMARY_MODEL,
      total_elapsed_ms: 0,
      verified_citations_count: 0,
      total_citations_count: 0,
      fallback_downgrade_used: false,
    },
    error_message: null,
  };

  const ctx: InternalRunContext = {
    record,
    rawInputText: params.rawInputText,
    attachment: params.attachment ?? null,
    events: [],
    started: false,
  };

  runsStore.set(id, ctx);

  // Cap in-memory store to most recent 100 runs to prevent unbounded growth
  if (runsStore.size > 100) {
    const oldestKey = runsStore.keys().next().value;
    if (oldestKey) runsStore.delete(oldestKey);
  }

  return ctx;
}

export function getRunContext(runId: string): InternalRunContext | undefined {
  return runsStore.get(runId);
}

export function listRuns(): AuditRunRecord[] {
  return Array.from(runsStore.values())
    .map((ctx) => ctx.record)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export function appendAuditEvent(
  runId: string,
  agentName: AgentName | 'orchestrator',
  eventType: string,
  payload: unknown,
  latencyMs = 0,
): AuditEventRecord | null {
  const ctx = runsStore.get(runId);
  if (!ctx) return null;

  const event: AuditEventRecord = {
    id: crypto.randomUUID(),
    run_id: runId,
    agent_name: agentName,
    event_type: eventType,
    payload_json: payload,
    latency_ms: latencyMs,
    created_at: new Date().toISOString(),
  };

  ctx.events.push(event);
  return event;
}
