import { GoogleGenAI } from '@google/genai';

export const PRIMARY_MODEL = process.env.GEMINI_PRIMARY_MODEL?.trim() || 'gemini-helium';
export const FAST_MODEL = process.env.GEMINI_FAST_MODEL?.trim() || 'gemini-3.5-flash-lite';

let cachedClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run Gemini agents.',
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedClient;
}

export interface GeminiCallResult<T> {
  data: T;
  modelUsed: string;
  latencyMs: number;
  downgraded: boolean;
  groundingSources?: Array<{ title?: string; url: string }>;
}

interface CallJsonOptions {
  tier: 'primary' | 'fast';
  systemInstruction: string;
  input:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      >;
  schema: Record<string, unknown>;
}

function getHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.statusCode === 'number') return anyErr.statusCode;
  const msg = String(anyErr.message ?? '');
  if (/\b429\b|RESOURCE_EXHAUSTED/i.test(msg)) return 429;
  if (/\b503\b|UNAVAILABLE/i.test(msg)) return 503;
  if (/\b404\b|NOT_FOUND/i.test(msg)) return 404;
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function executeWithRetry<T>(
  model: string,
  fn: (targetModel: string) => Promise<T>,
  allowDowngrade: boolean,
): Promise<{ result: T; modelUsed: string; downgraded: boolean }> {
  const backoffDelays = [1000, 2000, 4000];
  let currentModel = model;
  let downgraded = false;

  const candidateModels: string[] = [currentModel];
  if (allowDowngrade) {
    if (currentModel !== 'gemini-helium') candidateModels.push('gemini-helium');
    if (currentModel !== FAST_MODEL) candidateModels.push(FAST_MODEL);
  }

  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < candidateModels.length; mIdx += 1) {
    currentModel = candidateModels[mIdx];
    downgraded = mIdx > 0;

    for (let attempt = 0; attempt <= backoffDelays.length; attempt += 1) {
      try {
        const result = await fn(currentModel);
        return { result, modelUsed: currentModel, downgraded };
      } catch (err) {
        lastError = err;
        const status = getHttpStatus(err);

        // Model not found or SLA timeout -> immediately downgrade to fast model
        if ((status === 404 || (err instanceof Error && err.message === 'MODEL_SLA_TIMEOUT')) && mIdx < candidateModels.length - 1) {
          break;
        }

        // Transient quota/availability error -> exponential backoff 1s, 2s, 4s
        if ((status === 429 || status === 503) && attempt < backoffDelays.length) {
          await sleep(backoffDelays[attempt]);
          continue;
        }

        // Sustained 429/503 -> move to next downgrade candidate if available
        if ((status === 429 || status === 503) && mIdx < candidateModels.length - 1) {
          break;
        }

        throw err;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini API request failed after retries.');
}

export async function callGeminiStructuredJson<T>(
  options: CallJsonOptions,
): Promise<GeminiCallResult<T>> {
  const ai = getClient();
  const targetModel = options.tier === 'primary' ? PRIMARY_MODEL : FAST_MODEL;
  const startedAt = Date.now();

  const { result, modelUsed, downgraded } = await executeWithRetry(
    targetModel,
    async (modelName) => {
      const generationConfig =
        modelName === 'gemini-helium'
          ? { thinking_level: 'minimal' as const }
          : modelName.startsWith('gemini-4')
            ? { thinking_level: 'low' as const }
            : undefined;

      const requestPromise = ai.interactions.create({
        model: modelName,
        input: options.input,
        system_instruction: options.systemInstruction,
        ...(generationConfig ? { generation_config: generationConfig } : {}),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: options.schema,
        },
        store: false,
      });

      const isPrimaryWithFallback = options.tier === 'primary' && modelName !== FAST_MODEL;
      const interaction = isPrimaryWithFallback
        ? await Promise.race([
            requestPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('MODEL_SLA_TIMEOUT')), 14000),
            ),
          ])
        : await requestPromise;

      const text = interaction.output_text;
      if (!text) {
        throw new Error(`Model ${modelName} returned an empty response.`);
      }
      return JSON.parse(extractJsonText(text)) as T;
    },
    options.tier === 'primary',
  );

  return {
    data: result,
    modelUsed,
    latencyMs: Date.now() - startedAt,
    downgraded,
  };
}

/**
 * Optional Google Search Grounding verification helper for Agent 3.
 * Bounded by a 4-second timeout so if Search Grounding is slow, unavailable, or rate-limited,
 * Agent 3 immediately falls back to the local curated IRDAI 2024 knowledge base.
 */
export async function fetchGroundedIrdaiReferences(
  query: string,
): Promise<{ used: boolean; sources: Array<{ title?: string; url: string }>; snippet: string }> {
  if (process.env.DISABLE_SEARCH_GROUNDING === 'true') {
    return { used: false, sources: [], snippet: '' };
  }

  try {
    const ai = getClient();
    const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
    const searchPromise = ai.interactions.create({
      model: PRIMARY_MODEL === 'gemini-3.8-flash' ? 'gemini-helium' : PRIMARY_MODEL,
      input: query,
      system_instruction:
        'Provide a concise 2-sentence verification of the relevant IRDAI Master Circular on Health Insurance Business 2024 clause.',
      generation_config: { thinking_level: 'minimal' },
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const interaction = await Promise.race([searchPromise, timeoutPromise]);
    if (!interaction) {
      return { used: false, sources: [], snippet: '' };
    }

    const sources: Array<{ title?: string; url: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    return {
      used: sources.length > 0,
      sources: sources.slice(0, 4),
      snippet: interaction.output_text?.slice(0, 500) ?? '',
    };
  } catch {
    // Graceful fallback to local curated irdai_rules.json knowledge base
    return { used: false, sources: [], snippet: '' };
  }
}
