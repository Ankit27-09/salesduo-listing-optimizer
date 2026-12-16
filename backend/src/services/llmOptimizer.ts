import { setTimeout as sleep } from 'node:timers/promises';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.ts';
import type { OptimizedCopy, SourceListing } from '../types.ts';
import { AppError } from '../utils/AppError.ts';
import { reviewOptimizedCopy } from './listingPolicy.ts';
import {
  buildPrompt,
  optimizationSchema,
  SYSTEM_INSTRUCTION,
  type RejectedAttempt,
} from './optimizationPrompt.ts';

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 3_000;
const TIME_LIMIT_MS = 120_000; // for the whole run, repairs included

export interface ModelReply {
  model: string;
  output: string;
}

export type Generate = (prompt: string, deadline: number) => Promise<ModelReply>;

/** The parts of an SDK error used here. Timeouts and dropped connections have no status. */
interface GeminiError extends Error {
  status?: number;
  body?: string;
}

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
const { $schema, ...responseSchema } = z.toJSONSchema(optimizationSchema);

function toAppError(error: GeminiError): AppError {
  const keyRejected =
    error.status === 401 || error.status === 403 || error.body?.includes('API_KEY_INVALID');

  if (keyRejected) {
    return new AppError(
      502,
      'LLM_KEY_REJECTED',
      'Gemini rejected the API key configured on the server.',
      { cause: error },
    );
  }
  return new AppError(
    503,
    'LLM_UNAVAILABLE',
    'The AI model is overloaded or out of quota. Wait a minute and try again.',
    { cause: error },
  );
}

/** True for overloads, timeouts and dropped connections, which often clear within seconds. */
const isTemporary = (error: GeminiError) => !error.status || error.status >= 500;

/**
 * Calls Gemini, moving to the next configured model when one fails. Busy models are asked again
 * until the deadline; a model that is out of quota or retired is not.
 */
async function generateWithGemini(prompt: string, deadline: number): Promise<ModelReply> {
  let models = env.GEMINI_MODELS;
  let lastError = toAppError(new Error('No time left to call Gemini'));

  while (models.length > 0 && Date.now() < deadline) {
    const busyModels: string[] = [];

    for (const model of models) {
      const timeLeft = deadline - Date.now();
      if (timeLeft <= 0) break;

      try {
        const interaction = await ai.interactions.create(
          {
            model,
            system_instruction: SYSTEM_INSTRUCTION,
            input: prompt,
            response_format: { type: 'text', mime_type: 'application/json', schema: responseSchema },
            generation_config: { thinking_level: 'low' },
            store: false,
          },
          { timeout_ms: Math.min(REQUEST_TIMEOUT_MS, timeLeft), retries: { strategy: 'none' } },
        );
        return { model, output: interaction.output_text ?? '' };
      } catch (caught) {
        const error = caught as GeminiError;
        lastError = toAppError(error);
        if (lastError.code === 'LLM_KEY_REJECTED') throw lastError; // every model shares the same key
        console.warn(`Gemini model ${model} failed (${error.status ?? error.name})`);
        if (isTemporary(error)) busyModels.push(model);
      }
    }

    models = busyModels;
    if (models.length > 0) await sleep(RETRY_DELAY_MS);
  }
  throw lastError;
}

interface Evaluation {
  copy: OptimizedCopy | null;
  problems: string[];
}

/** Splits model output into usable copy (null when the structure is wrong) and its problems. */
function evaluateOutput(output: string, listing: SourceListing): Evaluation {
  let json: unknown;
  try {
    json = JSON.parse(output);
  } catch {
    return { copy: null, problems: ['The output is not valid JSON'] };
  }

  const parsed = optimizationSchema.safeParse(json);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`);
    return { copy: null, problems };
  }

  const copy: OptimizedCopy = {
    title: parsed.data.optimizedTitle,
    bullets: parsed.data.optimizedBullets,
    description: parsed.data.optimizedDescription,
    keywords: parsed.data.suggestedKeywords,
  };
  const problems = reviewOptimizedCopy(copy, listing).map(({ field, message }) => `${field}: ${message}`);
  return { copy, problems };
}

/**
 * Generates optimized copy, sending failed checks back to the model for repair. Structurally
 * invalid output is never returned. If small policy issues survive every attempt, the cleanest
 * version is returned and the issues stay visible to the user.
 */
export async function optimizeListing(
  listing: SourceListing,
  generate: Generate = generateWithGemini,
): Promise<{ optimized: OptimizedCopy; model: string }> {
  const deadline = Date.now() + TIME_LIMIT_MS;
  let best: { copy: OptimizedCopy; problems: string[]; model: string } | null = null;
  let rejected: RejectedAttempt | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response: ModelReply;
    try {
      response = await generate(buildPrompt(listing, rejected), deadline);
    } catch (error) {
      if (best) break; // a usable version beats failing because a repair call did
      throw error;
    }

    const { copy, problems } = evaluateOutput(response.output, listing);
    if (copy && (!best || problems.length < best.problems.length)) {
      best = { copy, problems, model: response.model };
    }
    if (problems.length === 0) break;
    rejected = { output: response.output, problems };
  }

  if (!best) {
    throw new AppError(
      502,
      'LLM_INVALID_OUTPUT',
      'The AI model returned an incomplete listing. Please run the optimization again.',
    );
  }
  return { optimized: best.copy, model: best.model };
}
