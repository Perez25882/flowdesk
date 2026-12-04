import { prisma } from '../../config/database.js';
import { PriceOptionSchema, TurnaroundSchema, type JobStatus, type PriceOption, type Turnaround } from './jobs.schema.js';
import type { z } from 'zod';

const OPEN: JobStatus[] = ['RECEIVED', 'IN_PROGRESS', 'READY'];

/** Reads a stored price list, dropping anything malformed rather than quoting it. */
export function readList<T>(value: unknown, schema: z.ZodType<T, z.ZodTypeDef, unknown>): T[] {
  return Array.isArray(value) ? value.flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  }) : [];
}

const money = (value: number) => `GHS ${value.toFixed(2)}`;

/** The business's drop-off price list, as lines the assistant can quote. */
export function renderJobPriceList(types: { name: string; description: string | null; aliases: string[]; options: PriceOption[]; turnarounds: Turnaround[] }[]): string {
  return types.map((type) => {
    const lines = [`- ${type.name}${type.aliases.length ? ` (also called: ${type.aliases.join(', ')})` : ''}${type.description ? `: ${type.description}` : ''}`];
    if (type.options.length) lines.push(`  Prices: ${type.options.map((o) => `${o.label} ${money(o.price)}`).join('; ')}`);
    if (type.turnarounds.length) {
      lines.push(`  Ready in: ${type.turnarounds.map((t) => `${t.label} ${t.days} day${t.days === 1 ? '' : 's'}${t.fee ? ` (+${money(t.fee)})` : ''}`).join('; ')}`);
    }
    return lines.join('\n');
  }).join('\n');
}

/** A customer's own open jobs, so "is my wig ready?" is answered from the record. */
export function renderOpenJobs(jobs: { reference: string; description: string; status: JobStatus; promisedAt: Date | null }[], timeZone = 'Africa/Accra'): string {
  const day = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone });
  const said: Record<JobStatus, string> = {
    RECEIVED: 'received, not started', IN_PROGRESS: 'being worked on', READY: 'READY to collect', COLLECTED: 'collected', CANCELLED: 'cancelled',
  };
  return jobs.map((job) => `- ${job.reference}: ${job.description}. Status: ${said[job.status]}${job.promisedAt && job.status !== 'READY' ? `. Promised for ${day(job.promisedAt)}` : ''}`).join('\n');
}

export interface JobContext {
  priceList: string;
  openJobs: string;
  /** References the assistant may quote back: this customer's own open jobs only. */
  refs: string[];
  /** Every figure the price list can produce, so a correct quote passes the amount check. */
  amounts: number[];
}

/** Each option price, each fee, and each option with each fee, plus this customer's agreed prices. */
export function jobAmounts(types: { options: PriceOption[]; turnarounds: Turnaround[] }[], jobPrices: number[]): number[] {
  const amounts = new Set(jobPrices);
  for (const type of types) {
    for (const turnaround of type.turnarounds) amounts.add(turnaround.fee);
    for (const option of type.options) {
      amounts.add(option.price);
      for (const turnaround of type.turnarounds) amounts.add(Math.round((option.price + turnaround.fee) * 100) / 100);
    }
  }
  return [...amounts];
}

/** What the assistant needs about drop-off work, or null when there is nothing to say. */
export async function loadJobContext(businessId: string, customerId: string | null): Promise<JobContext | null> {
  const [rows, jobs] = await Promise.all([
    prisma.jobType.findMany({ where: { businessId, deletedAt: null, active: true }, orderBy: { name: 'asc' },
      select: { name: true, description: true, aliases: true, options: true, turnarounds: true } }),
    customerId
      ? prisma.job.findMany({ where: { businessId, customerId, status: { in: OPEN } }, orderBy: { createdAt: 'asc' }, take: 10,
        select: { reference: true, description: true, status: true, promisedAt: true, price: true } })
      : [],
  ]);
  if (!rows.length && !jobs.length) return null;
  const types = rows.map((row) => ({ ...row, options: readList(row.options, PriceOptionSchema), turnarounds: readList(row.turnarounds, TurnaroundSchema) }));
  return {
    priceList: renderJobPriceList(types),
    openJobs: renderOpenJobs(jobs),
    refs: jobs.map((job) => job.reference),
    amounts: jobAmounts(types, jobs.flatMap((job) => (job.price === null ? [] : [Number(job.price)]))),
  };
}
