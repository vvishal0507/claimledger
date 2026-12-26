export type AgentName =
  | 'triage_agent'
  | 'forensic_math_agent'
  | 'regulatory_agent'
  | 'critic_agent'
  | 'appeal_agent';

export type RunStatus =
  | 'queued'
  | 'running'
  | 'awaiting_approval'
  | 'generating_appeals'
  | 'completed'
  | 'error';

export type LineItemCategory =
  | 'room_rent'
  | 'associate_medical'
  | 'implant_mrp'
  | 'pharmacy_mrp'
  | 'diagnostics_mrp'
  | 'clinical_procedure'
  | 'medical_consumable_payable'
  | 'sla_delay_charge'
  | 'non_payable_consumable'
  | 'other';

export interface BillLineItemInput {
  line_id: string;
  description: string;
  category: LineItemCategory;
  billed_inr: number;
  approved_inr: number;
  insurer_reason: string;
  proportionate_deduction_applied?: boolean;
}

export interface PolicyParameters {
  policy_room_rent_cap_per_day: number | null;
  actual_room_rent_per_day: number | null;
  room_days: number | null;
  continuous_coverage_months: number | null;
  discharge_delay_hours: number | null;
  fraud_proven: boolean;
  insurer_name: string;
  hospital_name: string;
  policy_type: string;
  claim_number_masked: string;
}

export interface AuditedLineItem extends BillLineItemInput {
  disallowed_inr: number;
  expected_valid_disallowance_inr: number;
  recoverable_inr: number;
  audit_verdict: 'VIOLATION' | 'VALID_DEDUCTION' | 'FULLY_APPROVED';
  audit_explanation: string;
  citation_ids: string[];
}

export interface FinancialAuditResult {
  policy_parameters: PolicyParameters;
  proportionate_ratio: number | null;
  proportionate_deduction_pct: number | null;
  total_billed_inr: number;
  total_approved_inr: number;
  total_disallowed_inr: number;
  valid_disallowance_inr: number;
  recoverable_amount_inr: number;
  line_items: AuditedLineItem[];
  calculator_trace: {
    formula_summary: string;
    moratorium_triggered: boolean;
    sla_delay_triggered: boolean;
    exempt_categories_protected: string[];
    math_verified_deterministically: boolean;
  };
}

export interface AuditPlan {
  case_title: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  dispute_categories: string[];
  summary: string;
  ordered_tasks: Array<{
    agent: AgentName;
    objective: string;
  }>;
  pii_redactions_count: number;
  pii_types_masked: string[];
}

export interface ComplianceFinding {
  finding_id: string;
  issue_title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE';
  insurer_action: string;
  regulatory_analysis: string;
  applicable_amount_inr: number;
  source_ids: string[];
  grounding_urls?: Array<{ title?: string; url: string }>;
}

export interface ComplianceResult {
  findings: ComplianceFinding[];
  grounding_used: boolean;
  grounding_sources: Array<{ title?: string; url: string }>;
  overall_compliance_verdict: string;
}

export interface CitationAuditEntry {
  source_id: string;
  status: 'VERIFIED' | 'UNVERIFIED';
  source_type: 'IRDAI_RULE' | 'BILL_LINE_ITEM' | 'POLICY_CLAUSE' | 'WEB_GROUNDING' | 'UNKNOWN';
  title: string;
  clause_or_ref: string;
  excerpt: string;
  remedy?: string;
}

export interface MissingEvidenceItem {
  id: string;
  document_name: string;
  why_required: string;
  priority: 'ESSENTIAL' | 'RECOMMENDED';
  where_to_obtain: string;
}

export interface VerificationResult {
  verified_citations_count: number;
  total_citations_count: number;
  unverified_flags: string[];
  citation_registry: Record<string, CitationAuditEntry>;
  missing_evidence_checklist: MissingEvidenceItem[];
  critic_summary: string;
  ready_for_human_approval: boolean;
}

export interface AppealBundle {
  generated_at: string;
  disclaimer: string;
  verified_recoverable_inr: number;
  gro_letter: {
    subject: string;
    recipient: string;
    body: string;
  };
  bima_bharosa: {
    complainant_category: string;
    policy_type: string;
    complaint_type: string;
    complaint_description_type: string;
    disputed_amount_inr: number;
    irdai_clauses_cited: string[];
    portal_summary: string;
    relief_sought: string;
  };
  ombudsman_brief: {
    annexure_ref: string;
    jurisdiction_note: string;
    chronology: string[];
    grounds_of_complaint: string;
    statutory_penalty_notice: string;
    prayer_for_relief: string;
  };
}

export interface AgentTimelineStep {
  agent: AgentName;
  label: string;
  role: string;
  status: 'pending' | 'running' | 'completed' | 'awaiting_approval' | 'error';
  model_used?: string;
  latency_ms?: number;
  summary?: string;
  tool_input?: unknown;
  tool_output?: unknown;
  started_at?: string;
  completed_at?: string;
}

export interface AuditRunRecord {
  id: string;
  created_at: string;
  status: RunStatus;
  scenario_id?: string | null;
  scenario_title: string;
  redacted_input_text: string;
  pii_redactions_count: number;
  pii_types_masked: string[];
  plan: AuditPlan | null;
  financial_audit: FinancialAuditResult | null;
  compliance: ComplianceResult | null;
  verification: VerificationResult | null;
  approval_status: 'pending' | 'approved' | 'revision_requested';
  user_notes: string;
  selected_stages: string[];
  appeal_bundle: AppealBundle | null;
  timeline: AgentTimelineStep[];
  metrics: {
    active_model: string;
    total_elapsed_ms: number;
    verified_citations_count: number;
    total_citations_count: number;
    fallback_downgrade_used: boolean;
  };
  error_message?: string | null;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  short_title: string;
  category_tag: string;
  recoverable_inr: number;
  total_billed_inr: number;
  disallowed_inr: number;
  insurer_name: string;
  hospital_name: string;
  highlight_clause: string;
  summary: string;
  raw_document_text: string;
  structured_seed: {
    policy_parameters: PolicyParameters;
    line_items: BillLineItemInput[];
  };
}

export type ScenarioSummary = Omit<ScenarioPreset, 'raw_document_text' | 'structured_seed'>;

export interface RunHistorySummary {
  id: string;
  created_at: string;
  status: RunStatus;
  scenario_title: string;
  recoverable_amount_inr: number | null;
  total_billed_inr: number | null;
  verified_citations_count: number;
  total_citations_count: number;
  has_appeals: boolean;
}

