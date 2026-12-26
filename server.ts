import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { SCENARIO_PRESETS, getScenarioById } from './server/data/scenarios';
import { FAST_MODEL, PRIMARY_MODEL } from './server/geminiClient';
import { checkRunRateLimit, createRun, getRunContext, listRuns } from './server/store';
import { orchestrator } from './server/orchestrator';
import type { UploadedAttachment } from './server/agents/triageAgent';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'image/png',
  'image/jpeg',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Upload a PDF, TXT, PNG, or JPG file (max 5 MB).'));
    }
  },
});

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // 1. Lightweight health check (<100ms, never calls Gemini)
  app.get('/healthz', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ClaimLedger',
      models: {
        primary: PRIMARY_MODEL,
        fast: FAST_MODEL,
      },
      storage: process.env.DATABASE_URL ? 'postgresql' : 'in_memory_fallback',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Pre-built Indian claim denial scenarios
  app.get('/api/scenarios', (_req, res) => {
    res.json({
      scenarios: SCENARIO_PRESETS.map((s) => ({
        id: s.id,
        title: s.title,
        short_title: s.short_title,
        category_tag: s.category_tag,
        recoverable_inr: s.recoverable_inr,
        total_billed_inr: s.total_billed_inr,
        disallowed_inr: s.disallowed_inr,
        insurer_name: s.insurer_name,
        hospital_name: s.hospital_name,
        highlight_clause: s.highlight_clause,
        summary: s.summary,
      })),
    });
  });

  // 2b. List actual runs recorded in the store (for Audit History view)
  app.get('/api/runs', (_req, res) => {
    const runs = listRuns().map((r) => ({
      id: r.id,
      created_at: r.created_at,
      status: r.status,
      scenario_title: r.scenario_title,
      recoverable_amount_inr: r.financial_audit?.recoverable_amount_inr ?? null,
      total_billed_inr: r.financial_audit?.total_billed_inr ?? null,
      verified_citations_count: r.verification?.verified_citations_count ?? 0,
      total_citations_count: r.verification?.total_citations_count ?? 0,
      has_appeals: Boolean(r.appeal_bundle),
    }));
    res.json({ runs });
  });

  // 3. Create audit run (multipart PDF/TXT/PNG/JPG or JSON text/scenario preset)
  app.post('/api/runs', (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      upload.single('file')(req, res, (err) => {
        if (err) {
          const message =
            err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
              ? 'File exceeds 5 MB limit. Please upload a smaller PDF, TXT, or image.'
              : err instanceof Error
                ? err.message
                : 'File upload failed.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    } else {
      next();
    }
  }, (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRunRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Rate limit reached (${rate.limit} audit runs per hour per IP). Please try again shortly.`,
      });
      return;
    }

    const body = (req.body ?? {}) as {
      scenario_id?: string;
      text?: string;
      title?: string;
    };

    const scenarioId = typeof body.scenario_id === 'string' ? body.scenario_id.trim() : '';
    let rawText = typeof body.text === 'string' ? body.text.trim() : '';
    let scenarioTitle =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 140)
        : 'Custom Hospital Bill & Denial Audit';
    let attachment: UploadedAttachment | null = null;

    if (scenarioId) {
      const preset = getScenarioById(scenarioId);
      if (!preset) {
        res.status(404).json({ error: 'Requested scenario preset was not found.' });
        return;
      }
      rawText = preset.raw_document_text;
      scenarioTitle = preset.title;
    }

    const uploadedFile = req.file;
    if (uploadedFile) {
      if (uploadedFile.mimetype === 'text/plain') {
        const fileText = uploadedFile.buffer.toString('utf-8').trim();
        rawText = rawText ? `${rawText}\n\n${fileText}` : fileText;
      } else {
        attachment = {
          filename: uploadedFile.originalname.replace(/[^a-zA-Z0-9._-]/g, '_'),
          mimeType: uploadedFile.mimetype,
          base64Data: uploadedFile.buffer.toString('base64'),
        };
      }
      if (!scenarioId && scenarioTitle === 'Custom Hospital Bill & Denial Audit') {
        scenarioTitle = `Uploaded Audit — ${uploadedFile.originalname.slice(0, 80)}`;
      }
    }

    if (!rawText && !attachment) {
      res.status(400).json({
        error:
          'Provide a hospital bill / denial letter text, upload a PDF/TXT/image file, or select a demo scenario.',
      });
      return;
    }

    if (rawText.length > 60000) {
      res.status(400).json({
        error: 'Submitted text exceeds 60,000 characters. Please paste the itemized bill and denial summary.',
      });
      return;
    }

    const ctx = createRun({
      scenarioId: scenarioId || null,
      scenarioTitle,
      rawInputText: rawText,
      attachment,
    });

    // Kick off stages 1-4 asynchronously while returning { run_id } immediately
    void orchestrator.executeStages1To4(ctx.record.id);

    res.status(201).json({
      run_id: ctx.record.id,
      status: ctx.record.status,
      scenario_title: ctx.record.scenario_title,
    });
  });

  // 4. Server-Sent Events (SSE) stream for live multi-agent telemetry
  app.get('/api/runs/:runId/stream', (req, res) => {
    const { runId } = req.params;
    if (!UUID_PATTERN.test(runId)) {
      res.status(400).json({ error: 'Invalid run identifier.' });
      return;
    }

    const ctx = getRunContext(runId);
    if (!ctx) {
      res.status(404).json({ error: 'Audit run not found.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (eventName: string, data: unknown) => {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    // Replay any events already emitted before the SSE connection attached
    for (const pastEvent of ctx.events) {
      writeEvent(pastEvent.event_type, pastEvent.payload_json);
    }

    // If run is already paused/completed/errored, close stream cleanly after replay
    if (
      ctx.record.status === 'awaiting_approval' ||
      ctx.record.status === 'completed' ||
      ctx.record.status === 'error'
    ) {
      res.end();
      return;
    }

    // 15-second heartbeat ping
    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    const unsubscribe = orchestrator.subscribe(runId, (ev) => {
      writeEvent(ev.event_type, ev.payload_json);
      if (
        ev.event_type === 'awaiting_approval' ||
        ev.event_type === 'error' ||
        ev.event_type === 'appeals_ready'
      ) {
        clearInterval(heartbeat);
        unsubscribe();
        res.end();
      }
    });

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  // 5. Human-in-the-Loop Approval Gate -> Triggers Agent 5
  app.post('/api/runs/:runId/approve', async (req, res) => {
    const { runId } = req.params;
    if (!UUID_PATTERN.test(runId)) {
      res.status(400).json({ error: 'Invalid run identifier.' });
      return;
    }

    const ctx = getRunContext(runId);
    if (!ctx) {
      res.status(404).json({ error: 'Audit run not found.' });
      return;
    }

    const body = (req.body ?? {}) as {
      approved?: boolean;
      user_notes?: string;
      selected_stages?: string[];
    };

    if (body.approved !== true) {
      ctx.record.approval_status = 'revision_requested';
      ctx.record.user_notes = typeof body.user_notes === 'string' ? body.user_notes.slice(0, 2000) : '';
      res.json({ run: ctx.record, message: 'Revision note saved. Ready to approve when finalized.' });
      return;
    }

    const userNotes =
      typeof body.user_notes === 'string' ? body.user_notes.trim().slice(0, 2000) : '';
    const allowedStages = new Set(['gro_letter', 'bima_bharosa', 'ombudsman_brief']);
    const selectedStages = Array.isArray(body.selected_stages)
      ? body.selected_stages.filter((s) => typeof s === 'string' && allowedStages.has(s))
      : ['gro_letter', 'bima_bharosa', 'ombudsman_brief'];

    try {
      const result = await orchestrator.approveAndGenerateAppeals(runId, userNotes, selectedStages);
      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate escalation packets.';
      res.status(502).json({ error: message });
    }
  });

  // 6. Fetch persisted run state (for page reloads & direct links)
  app.get('/api/runs/:runId', (req, res) => {
    const { runId } = req.params;
    if (!UUID_PATTERN.test(runId)) {
      res.status(400).json({ error: 'Invalid run identifier.' });
      return;
    }

    const ctx = getRunContext(runId);
    if (!ctx) {
      res.status(404).json({ error: 'Audit run not found.' });
      return;
    }

    res.json({ run: ctx.record, events_count: ctx.events.length });
  });

  // Mount Vite middleware in development or serve static dist/ in production
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const backendStatic = path.resolve(process.cwd(), 'backend', 'static');
    const staticRoot = fs.existsSync(distDir) ? distDir : backendStatic;
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClaimLedger server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ClaimLedger server:', err);
  process.exit(1);
});
