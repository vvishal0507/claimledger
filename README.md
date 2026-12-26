# ClaimLedger

**Multi-Agent Health Insurance Claim Denial & Hospital Bill Auditor (IRDAI Master Circular 2024)**

ClaimLedger replaces passive chatbots with a 5-agent audit pipeline, deterministic financial verification, programmatic citation auditing, and a mandatory Human-in-the-Loop (HITL) approval gate before generating formal escalation packets (Insurer GRO Reconsideration Letter, IRDAI Bima Bharosa Portal Summary, and Insurance Ombudsman Annexure VI-A Brief).

> **Framing Notice:** ClaimLedger is strictly a **billing-audit and regulatory documentation assistant**, never a substitute for legal counsel or clinical medical advice.

---

## Problem Statement & India Context

Indian health insurance policyholders and hospital TPA billing desks routinely confront opaque claim disallowances:
- **Illegal proportionate deductions** applied to NPPA-capped implants (stents, prostheses), inpatient pharmacy medicines, and diagnostics billed at MRP—violating IRDAI Master Circular 2024 Clause 3.2.
- **Misclassified clinical consumables**, where therapeutic blood components (SDP platelets) or surgical infusion sets are lumped into Annexure-I non-payable toiletries.
- **Cashless discharge SLA breaches** exceeding the mandatory 3-hour IRDAI discharge authorization limit, causing families to bear additional hospital stay charges.
- **Wrongful pre-existing disease (PED) repudiations** after 60 continuous months of policy coverage, violating IRDAI's 60-month Moratorium Clause (reduced from 8 years to 60 months under IRDAI Master Circular 2024).

---

## 5-Agent Architecture

```mermaid
flowchart LR
    U[User Intake<br/>PDF / Image / Paste / Scenario] --> A1[Agent 1: Triage & PII Redactor<br/>Fast Model + PII Masking]
    A1 -->|AuditPlan SSE| A2[Agent 2: Forensic Extraction<br/>Primary Model + Deterministic Calculator]
    A2 -->|Verified FinancialAudit SSE| A3[Agent 3: Regulatory Compliance<br/>Primary Model + IRDAI 2024 KB + Search Grounding]
    A3 -->|ComplianceFindings SSE| A4[Agent 4: Verification & Critic<br/>Fast Model + Programmatic source_registry Check]
    A4 -->|awaiting_approval SSE| HITL{Human-in-the-Loop<br/>Approval Gate}
    HITL -->|POST /api/runs/:id/approve| A5[Agent 5: Appeal Generator<br/>Primary Model · GRO / Bima Bharosa / Ombudsman VI-A]
```

---

## API Endpoints

| Endpoint | Purpose |
| :--- | :--- |
| `GET /healthz` | Lightweight health check (<100ms, never calls Gemini) |
| `GET /api/scenarios` | Returns 3 pre-built Indian claim denial scenarios |
| `POST /api/runs` | Multipart upload (PDF/TXT/PNG/JPG, max 5 MB) or JSON text/scenario (IP rate-limited) |
| `GET /api/runs/:runId/stream` | Live Server-Sent Events (SSE) with 15s `: ping` heartbeats |
| `POST /api/runs/:runId/approve` | HITL approval gate that triggers Agent 5 escalation generation |
| `GET /api/runs/:runId` | Persisted run state for seamless page reloads |

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

```env
GEMINI_API_KEY=your_server_side_api_key
GEMINI_PRIMARY_MODEL=gemini-helium
GEMINI_FAST_MODEL=gemini-3.5-flash-lite
DATABASE_URL=
RATE_LIMIT_PER_HOUR=10
```

---

## Local Setup & Testing

```bash
# Install dependencies
npm install

# Run TypeScript deterministic math, PII redactor & Critic verification tests
npx --yes tsx --test server/tools/billCalculator.test.ts

# Run Python deterministic calculator & PII/Citation tests
python3 -m unittest backend/tests/test_calculator.py

# Start full-stack dev server on port 3000
npm run dev
```

---

## Render Deployment

The included `render.yaml` deploys ClaimLedger as a single Render Web Service serving both the React SPA and `/api/*` endpoints with zero CORS overhead and health checks on `/healthz`. Set `GEMINI_API_KEY` (and optionally `DATABASE_URL`) in the Render dashboard environment variables.
