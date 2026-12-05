import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { logger } from '../../config/logger.js';
import { ConflictError, NotFoundError, ValidationError } from '../../utils/errors.js';
import { normalizeGhanaPhone } from '../../utils/phone.js';
import { upsertCustomerByPhone } from '../customers/customers.repository.js';
import { logActivity } from '../staff/staff-activity.repository.js';
import { notifyJobReady } from '../../services/notifications/customer-notifications.js';
import { readList } from './jobs.context.js';
import {
  PriceOptionSchema, TurnaroundSchema, type JobStatus, type PriceOption, type Turnaround,
} from './jobs.schema.js';
import type { z } from 'zod';
import type { CreateJobSchema, UpdateJobSchema } from './jobs.schema.js';

const DAY_MS = 86_400_000;
export const OPEN: JobStatus[] = ['RECEIVED', 'IN_PROGRESS', 'READY'];

/** Where a job may go next. READY can step back when the owner tapped it too early. */
export const NEXT_STATUS: Record<JobStatus, readonly JobStatus[]> = {
  RECEIVED: ['IN_PROGRESS', 'READY', 'CANCELLED'],
  IN_PROGRESS: ['RECEIVED', 'READY', 'CANCELLED'],
  READY: ['IN_PROGRESS', 'COLLECTED', 'CANCELLED'],
  COLLECTED: [],
  CANCELLED: [],
};

const JOB_SELECT = {
  id: true, reference: true, description: true, optionLabel: true, turnaroundLabel: true, price: true,
  promisedAt: true, status: true, notes: true, readyAt: true, collectedAt: true, cancelledAt: true, createdAt: true,
  customer: { select: { id: true, name: true, waNumber: true } },
  jobType: { select: { id: true, name: true } },
} satisfies Prisma.JobSelect;

/**
 * The price and ready date the business's own price list gives: the option's
 * price plus the turnaround's fee, ready that many days from now.
 */
export function quoteJob(
  type: { options: PriceOption[]; turnarounds: Turnaround[] } | null,
  optionLabel: string | null | undefined,
  turnaroundLabel: string | null | undefined,
  now: Date,
): { price: number | null; promisedAt: Date | null } {
  const option = optionLabel ? type?.options.find((o) => o.label === optionLabel) : undefined;
  const turnaround = turnaroundLabel ? type?.turnarounds.find((t) => t.label === turnaroundLabel) : undefined;
  if (optionLabel && !option) throw new ValidationError(`"${optionLabel}" is not on this price list`);
  if (turnaroundLabel && !turnaround) throw new ValidationError(`"${turnaroundLabel}" is not on this price list`);
  const price = option ? Math.round((option.price + (turnaround?.fee ?? 0)) * 100) / 100 : null;
  return { price, promisedAt: turnaround ? new Date(now.getTime() + turnaround.days * DAY_MS) : null };
}

export async function listJobTypes(businessId: string) {
  const rows = await prisma.jobType.findMany({ where: { businessId, deletedAt: null }, orderBy: { name: 'asc' } });
  return rows.map((row) => ({ ...row, options: readList(row.options, PriceOptionSchema), turnarounds: readList(row.turnarounds, TurnaroundSchema) }));
}

export async function listJobs(businessId: string, scope: 'open' | 'closed', customerId?: string) {
  return prisma.job.findMany({
    where: { businessId, status: scope === 'open' ? { in: OPEN } : { notIn: OPEN }, ...(customerId ? { customerId } : {}) },
    orderBy: scope === 'open' ? [{ promisedAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }] : [{ updatedAt: 'desc' }],
    take: 200,
    select: JOB_SELECT,
  });
}

/** `FD-J0001`, one past the highest this business has issued. Callers hold the per-business lock. */
async function nextJobReference(tx: Prisma.TransactionClient, businessId: string): Promise<string> {
  const [row] = await tx.$queryRaw<{ n: number | null }[]>`
    SELECT max(substring(reference from 5)::int) AS n FROM jobs WHERE "businessId" = ${businessId}`;
  return `FD-J${String((row?.n ?? 0) + 1).padStart(4, '0')}`;
}

export async function createJob(businessId: string, input: z.infer<typeof CreateJobSchema>, actorId: string | null) {
  return prisma.$transaction(async (tx) => {
    // Two people taking in items at once must not get the same reference.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'jobs:' + businessId}))`;
    const customer = input.customerId
      ? await tx.customer.findFirst({ where: { id: input.customerId, businessId, deletedAt: null }, select: { id: true } })
      : await upsertCustomerByPhone(businessId, phoneOrThrow(input.customerPhone!), input.customerName || null, tx);
    if (!customer) throw new NotFoundError('Customer not found');

    const type = input.jobTypeId
      ? await tx.jobType.findFirst({ where: { id: input.jobTypeId, businessId, deletedAt: null } })
      : null;
    if (input.jobTypeId && !type) throw new NotFoundError('That kind of job no longer exists');
    const quote = quoteJob(type && { options: readList(type.options, PriceOptionSchema), turnarounds: readList(type.turnarounds, TurnaroundSchema) },
      input.optionLabel, input.turnaroundLabel, new Date());
    const price = input.price !== undefined ? input.price : quote.price;

    const job = await tx.job.create({
      data: {
        businessId, customerId: customer.id, jobTypeId: type?.id ?? null, reference: await nextJobReference(tx, businessId),
        description: input.description, optionLabel: input.optionLabel ?? null, turnaroundLabel: input.turnaroundLabel ?? null,
        price: price === null ? null : new Prisma.Decimal(price),
        promisedAt: input.promisedAt !== undefined ? input.promisedAt : quote.promisedAt, notes: input.notes ?? null,
      },
      select: JOB_SELECT,
    });
    await logActivity({ staffId: actorId, businessId, action: 'job.received', resourceId: job.id, resourceType: 'job', note: `Job ${job.reference} received` }, tx);
    return job;
  });
}

function phoneOrThrow(raw: string): string {
  const phone = normalizeGhanaPhone(raw);
  if (phone.length < 9) throw new ValidationError('Enter the customer\'s phone number');
  return phone;
}

export async function updateJob(businessId: string, id: string, input: z.infer<typeof UpdateJobSchema>) {
  const data: Prisma.JobUpdateManyMutationInput = {
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.price !== undefined ? { price: input.price === null ? null : new Prisma.Decimal(input.price) } : {}),
    ...(input.promisedAt !== undefined ? { promisedAt: input.promisedAt } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
  };
  const saved = await prisma.job.updateMany({ where: { id, businessId }, data });
  if (!saved.count) throw new NotFoundError('Job not found');
  return prisma.job.findUniqueOrThrow({ where: { id }, select: JOB_SELECT });
}

export type ReadyNotice = { sent: boolean; reason?: string };

/** Same rule the booking notices use: without a working number the queue can only fail. */
async function whatsappConnected(businessId: string): Promise<boolean> {
  const b = await prisma.business.findUnique({ where: { id: businessId }, select: { waPhoneNumberId: true, waAccessToken: true, waConnectionState: true } });
  return Boolean(b?.waPhoneNumberId && b.waAccessToken && !['TOKEN_INVALID', 'NUMBER_UNAVAILABLE'].includes(b.waConnectionState));
}

/**
 * Moves a job along. Guarded on the status the caller saw, so two people
 * tapping at once cannot both mark it ready and message the customer twice.
 */
export async function moveJob(businessId: string, id: string, status: JobStatus, actorId: string | null) {
  const current = await prisma.job.findFirst({ where: { id, businessId }, select: { status: true, reference: true } });
  if (!current) throw new NotFoundError('Job not found');
  if (current.status === status) return { job: await prisma.job.findUniqueOrThrow({ where: { id }, select: JOB_SELECT }), notice: null };
  if (!NEXT_STATUS[current.status].includes(status)) {
    throw new ValidationError(`A ${current.status.toLowerCase().replace('_', ' ')} job cannot be marked ${status.toLowerCase().replace('_', ' ')}`);
  }
  const now = new Date();
  const job = await prisma.$transaction(async (tx) => {
    const moved = await tx.job.updateMany({
      where: { id, businessId, status: current.status },
      data: {
        status,
        ...(status === 'READY' ? { readyAt: now } : {}),
        ...(status === 'COLLECTED' ? { collectedAt: now } : {}),
        ...(status === 'CANCELLED' ? { cancelledAt: now } : {}),
      },
    });
    if (!moved.count) throw new ConflictError('Someone else just updated this job. Refresh and try again.');
    await logActivity({ staffId: actorId, businessId, action: `job.${status.toLowerCase()}`, resourceId: id, resourceType: 'job',
      note: `Job ${current.reference} → ${status}` }, tx);
    return tx.job.findUniqueOrThrow({ where: { id }, select: JOB_SELECT });
  });

  let notice: ReadyNotice | null = null;
  if (status === 'READY') {
    // The job is ready whether or not the message goes; a failed send is reported, not rolled back.
    notice = !(await whatsappConnected(businessId)) ? { sent: false, reason: 'whatsapp_not_connected' } : await notifyJobReady(id)
      .then((decision): ReadyNotice => (decision?.allowed ? { sent: true } : { sent: false, reason: decision?.reason ?? 'unavailable' }))
      .catch((error: unknown) => {
        logger.error({ error, businessId, jobId: id }, 'Failed to tell customer their job is ready');
        return { sent: false, reason: 'error' };
      });
  }
  return { job, notice };
}
