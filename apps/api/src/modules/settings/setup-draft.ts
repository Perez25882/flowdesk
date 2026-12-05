import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { OFFERINGS, type Offering } from '@flowdesk/shared';
import { prisma } from '../../config/database.js';
import { logger } from '../../config/logger.js';
import { extractJsonObject, requestAssistantText } from '../../services/intent/assistant-client.js';
import { AppError } from '../../utils/errors.js';
import { CreateServiceSchema } from '../bookings/bookings.schema.js';
import { CreateJobTypeSchema } from '../jobs/jobs.schema.js';

/**
 * "Tell us what you do": the owner describes the business in their own words
 * and the model drafts the blocks, services and drop-off price lists. Nothing
 * is saved here; the owner ticks what is right and `applySetupDraft` saves it.
 */
export interface SetupDraft {
  offerings: Offering[];
  services: { name: string; durationMinutes: number; price: number | null }[];
  jobTypes: { name: string; options: { label: string; price: number | null }[]; turnarounds: { label: string; days: number }[] }[];
  questions: string[];
}

const price = { anyOf: [{ type: 'number' }, { type: 'null' }] };
const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const array = (items: unknown) => ({ type: 'array', items });

export const DRAFT_SCHEMA = object({
  offerings: array({ type: 'string', enum: [...OFFERINGS] }),
  services: array(object({ name: { type: 'string' }, durationMinutes: { type: 'integer' }, price })),
  jobTypes: array(object({
    name: { type: 'string' },
    options: array(object({ label: { type: 'string' }, price })),
    turnarounds: array(object({ label: { type: 'string' }, days: { type: 'integer' } })),
  })),
  questions: array({ type: 'string' }),
});

const SYSTEM_PROMPT = `You set up Flowdesk, a WhatsApp business tool in Ghana, from an owner's description of their business.
Pick the building blocks that fit (offerings), any of:
- SELL: sells ready items (wigs, clothes, food, phones).
- APPOINTMENTS: customers book a time (makeup, braiding, haircut, consultation, home visit).
- DROP_OFF: customers leave an item to be worked on and collect it later (wig revamp, tailoring alteration, phone repair, laundry).
- QUOTES: custom work priced per request (made-to-order outfits, catering, events).
services: things booked by time, each with a typical length in minutes.
jobTypes: kinds of drop-off work. options are its price choices ("Wash only", "Full revamp"); turnarounds are how long it takes ("Standard", 5 days).
Use the owner's own words for names, short and plain. Do not list products.
Prices are Ghana cedis. Give a price ONLY when the owner wrote that amount for that item; otherwise null. Never guess a price.
questions: at most 3 short questions about what is missing, such as prices you could not find.
Reply with the JSON object only.`;

const LIMITS = { services: 12, jobTypes: 8, options: 12, turnarounds: 6, questions: 3 } as const;

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const records = (value: unknown): Record<string, unknown>[] =>
  (Array.isArray(value) ? value : []).filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
const int = (value: unknown, min: number, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : null;
/** First of each name, compared without case: "Wash" and "wash" are one item. */
function unique<T>(items: T[], key: (item: T) => string, max: number): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item).toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, max);
}

/** Every amount written in the description: "GH₵1,500" and "250cedis" count, as 1500 and 250. */
export function mentionedAmounts(description: string): Set<number> {
  return new Set([...description.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].map((m) => Number(m[0].replace(/,/g, ''))).filter(Number.isFinite));
}

/**
 * Checks the model's draft against the owner's words. A price survives only
 * when the owner wrote that amount, so a plausible invented price never
 * reaches a customer; the owner fills the gaps on the next screen.
 */
export function checkDraft(raw: unknown, description: string): SetupDraft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const draft = raw as Record<string, unknown>;
  const said = mentionedAmounts(description);
  const keepPrice = (value: unknown): number | null => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
    const cedis = Math.round(value * 100) / 100;
    return said.has(cedis) ? cedis : null;
  };

  const services = unique(records(draft.services).map((s) => ({
    name: text(s.name, 120), durationMinutes: int(s.durationMinutes, 5, 1440) ?? 60, price: keepPrice(s.price),
  })), (s) => s.name, LIMITS.services);

  const jobTypes = unique(records(draft.jobTypes).map((j) => ({
    name: text(j.name, 120),
    options: unique(records(j.options).map((o) => ({ label: text(o.label, 60), price: keepPrice(o.price) })), (o) => o.label, LIMITS.options),
    turnarounds: unique(records(j.turnarounds).flatMap((t) => {
      const days = int(t.days, 0, 365);
      return days === null ? [] : [{ label: text(t.label, 60), days }];
    }), (t) => t.label, LIMITS.turnarounds),
  })), (j) => j.name, LIMITS.jobTypes);

  const chosen = new Set<string>(Array.isArray(draft.offerings) ? draft.offerings.filter((o): o is string => typeof o === 'string') : []);
  if (services.length > 0) chosen.add('APPOINTMENTS');
  if (jobTypes.length > 0) chosen.add('DROP_OFF');
  const offerings = OFFERINGS.filter((o) => chosen.has(o));
  if (offerings.length === 0) return null;

  const questions = (Array.isArray(draft.questions) ? draft.questions : []).map((q) => text(q, 200)).filter(Boolean).slice(0, LIMITS.questions);
  return { offerings, services, jobTypes, questions };
}

const AI_UNAVAILABLE = 'Flowdesk could not draft your setup just now. Pick what you offer below instead, or try again.';

export async function draftSetup(description: string): Promise<SetupDraft> {
  const result = await requestAssistantText({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt: `The owner wrote:\n"""\n${description}\n"""`,
    schema: DRAFT_SCHEMA,
  });
  if (!result.ok) {
    logger.info({ reason: result.reason }, 'Setup draft unavailable');
    throw new AppError(AI_UNAVAILABLE, 503, 'AI_UNAVAILABLE');
  }
  const draft = checkDraft(extractJsonObject(result.text), description);
  if (!draft) {
    logger.warn({ sample: result.text.slice(0, 200) }, 'Setup draft did not match the contract');
    throw new AppError(AI_UNAVAILABLE, 503, 'AI_UNAVAILABLE');
  }
  return draft;
}

export const ApplyDraftSchema = z.object({
  services: z.array(CreateServiceSchema).max(LIMITS.services).default([]),
  jobTypes: z.array(CreateJobTypeSchema).max(LIMITS.jobTypes).default([]),
}).strict();

/**
 * Saves what the owner confirmed. Names the business already has are skipped,
 * so pressing the button twice, or after adding a service by hand, adds nothing twice.
 */
export async function applySetupDraft(businessId: string, input: z.infer<typeof ApplyDraftSchema>): Promise<{ services: number; jobTypes: number }> {
  return prisma.$transaction(async (tx) => {
    // Two clicks at once would both see the names missing; one waits for the other.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'setup-draft:' + businessId}, 0))`;
    const [haveServices, haveJobTypes] = await Promise.all([
      tx.service.findMany({ where: { businessId, deletedAt: null }, select: { name: true } }),
      tx.jobType.findMany({ where: { businessId, deletedAt: null }, select: { name: true } }),
    ]);
    const fresh = <T extends { name: string }>(items: T[], have: { name: string }[]) => {
      const taken = new Set(have.map((row) => row.name.trim().toLowerCase()));
      return unique(items, (item) => item.name, items.length).filter((item) => !taken.has(item.name.toLowerCase()));
    };
    const services = fresh(input.services, haveServices);
    const jobTypes = fresh(input.jobTypes, haveJobTypes);
    if (services.length > 0) await tx.service.createMany({
      data: services.map((s) => ({
        businessId, name: s.name, description: s.description ?? null, aliases: s.aliases, durationMinutes: s.durationMinutes,
        bufferMinutes: s.bufferMinutes, capacity: s.capacity, price: s.price == null ? null : new Prisma.Decimal(s.price),
      })),
    });
    if (jobTypes.length > 0) await tx.jobType.createMany({ data: jobTypes.map((j) => ({ ...j, businessId, description: j.description ?? null })) });
    return { services: services.length, jobTypes: jobTypes.length };
  });
}
