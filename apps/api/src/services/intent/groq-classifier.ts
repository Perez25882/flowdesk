import crypto from 'node:crypto';
import type { IntentClassification } from '@flowdesk/shared';
import { IntentType } from '@flowdesk/shared';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { redis } from '../../config/redis.js';
import type { AiClassifier } from './ai-classifier.js';
import { GROQ_API_URL, GROQ_DEFAULT_MODEL } from './assistant-providers/groq.js';

// Room for a reasoning model's preamble before the JSON; the reply itself is ~20 tokens.
const MAX_TOKENS = 256;
const TIMEOUT_MS = 5_000;
const MAX_INPUT_LENGTH = 500;
const CACHE_TTL_SECONDS = 86_400;

const SYSTEM_PROMPT = `You classify WhatsApp messages sent to a Ghanaian business into one of:
ORDER, PAYMENT, INQUIRY, STATUS_CHECK, COMPLAINT, GREETING, OTHER.
Messages may be in English, Ghanaian English, or Pidgin.
Respond ONLY with JSON: {"intent":"ORDER","confidence":0.9}
No explanation. No markdown. No preamble.`;

const VALID_AI_INTENTS: readonly string[] = [
  IntentType.ORDER,
  IntentType.PAYMENT,
  IntentType.INQUIRY,
  IntentType.STATUS_CHECK,
  IntentType.COMPLAINT,
  IntentType.GREETING,
  IntentType.OTHER,
];

/** Scoped by business — see the equivalent note in `haiku-classifier.ts`. */
function computeCacheKey(text: string, businessId: string): string {
  const normalized = text.trim().toLowerCase();
  const hash = crypto.createHash('sha256').update(normalized).digest('hex');
  return `intent:groq:${businessId}:${hash.slice(0, 16)}`;
}

function truncateInput(text: string): string {
  if (text.length <= MAX_INPUT_LENGTH) {
    return text;
  }
  return `${text.slice(0, MAX_INPUT_LENGTH)}...`;
}

function parseAiResponse(raw: string): IntentClassification | null {
  let trimmed = raw.trim();

  if (trimmed.startsWith('```')) {
    const lines = trimmed.split('\n');
    if (lines[0]?.startsWith('```')) {
      lines.shift();
    }
    if (lines[lines.length - 1]?.startsWith('```')) {
      lines.pop();
    }
    trimmed = lines.join('\n').trim();
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(trimmed);
  } catch {
    logger.warn({ raw }, 'Groq returned malformed JSON');
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }

  const record = parsed as Record<string, unknown>;

  const intentValue = record.intent;
  if (typeof intentValue !== 'string') {
    return null;
  }

  if (!VALID_AI_INTENTS.includes(intentValue)) {
    logger.warn({ intent: intentValue }, 'Groq returned invalid intent value');
    return null;
  }

  const confidenceValue = record.confidence;
  let confidence = 0;

  if (typeof confidenceValue === 'number') {
    confidence = Math.max(0, Math.min(1, confidenceValue));
  }

  return {
    intent: intentValue as IntentType,
    confidence: parseFloat(confidence.toFixed(2)),
    matchedPatterns: [],
  };
}

function createUnclassified(): IntentClassification {
  return {
    intent: IntentType.UNCLASSIFIED,
    confidence: 0,
    matchedPatterns: [],
  };
}

/** The label-only classifier when AI_PROVIDER=groq; same model as the assistant. */
export class GroqClassifier implements AiClassifier {
  readonly name = 'Groq';

  private readonly model: string;

  constructor() {
    if (!env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY is required when AI_PROVIDER=groq');
    }
    this.model = env.ASSISTANT_MODEL ?? GROQ_DEFAULT_MODEL;
  }

  async classify(text: string, businessId: string): Promise<IntentClassification> {
    const cacheKey = computeCacheKey(text, businessId);

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as IntentClassification;
        if (parsed && typeof parsed.intent === 'string' && typeof parsed.confidence === 'number') {
          logger.debug({ cacheKey }, 'Groq intent classification cache hit');
          return parsed;
        }
      }
    } catch {
      logger.warn({ cacheKey }, 'Failed to parse cached Groq intent classification');
    }

    const truncated = truncateInput(text);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: MAX_TOKENS,
          temperature: 0,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: truncated },
          ],
          stream: false,
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.text().catch(() => 'unknown');
        logger.error(
          { status: response.status, body: errorBody },
          'Groq API returned non-OK status',
        );
        return createUnclassified();
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data.choices?.[0]?.message?.content;

      if (typeof rawText !== 'string') {
        logger.warn({ data }, 'Groq response missing content');
        return createUnclassified();
      }

      const classification = parseAiResponse(rawText);

      if (classification === null) {
        return createUnclassified();
      }

      try {
        await redis.setex(cacheKey, CACHE_TTL_SECONDS, JSON.stringify(classification));
      } catch {
        logger.warn({ cacheKey }, 'Failed to cache Groq intent classification in Redis');
      }

      return classification;
    } catch (error: unknown) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === 'AbortError') {
        logger.warn('Groq classification timed out');
      } else {
        logger.error({ error }, 'Groq classification failed');
      }

      return createUnclassified();
    }
  }
}
