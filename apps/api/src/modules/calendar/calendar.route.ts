import { createHash, randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { requireOwner } from '../../middleware/role.middleware.js';
import { success } from '../../utils/response.js';
import { OPEN } from '../jobs/jobs.service.js';
import { buildCalendar, type CalendarEvent } from './calendar.ics.js';

const DAY_MS = 86_400_000;
const BOOKING_REMINDER_MINUTES = 60;
/** Drop-off due dates remind at 08:00 on the day (Accra keeps UTC all year). */
const DUE_REMINDER_MINUTES_AFTER_MIDNIGHT = 8 * 60;
const FEED_FILE = /^([A-Za-z0-9_-]{43})\.ics$/;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const appUrl = (path: string) => `${(env.FRONTEND_URL ?? 'http://localhost:5173').split(',')[0]!.trim().replace(/\/$/, '')}${path}`;

/** Bookings from a month back to six months ahead, and every drop-off still in the shop with a ready date. */
export async function calendarEvents(businessId: string, now = new Date()): Promise<CalendarEvent[]> {
  const [appointments, jobs] = await Promise.all([
    prisma.appointment.findMany({
      where: { businessId, status: { in: ['BOOKED', 'CONFIRMED', 'COMPLETED'] },
        startsAt: { gte: new Date(now.getTime() - 30 * DAY_MS), lte: new Date(now.getTime() + 180 * DAY_MS) } },
      orderBy: { startsAt: 'asc' }, take: 1000,
      select: { id: true, reference: true, startsAt: true, endsAt: true, notes: true,
        service: { select: { name: true } }, customer: { select: { name: true, waNumber: true } } },
    }),
    prisma.job.findMany({
      where: { businessId, status: { in: OPEN }, promisedAt: { not: null } },
      orderBy: { promisedAt: 'asc' }, take: 500,
      select: { id: true, reference: true, description: true, promisedAt: true, optionLabel: true,
        customer: { select: { name: true, waNumber: true } } },
    }),
  ]);
  const who = (c: { name: string | null; waNumber: string }) => (c.name ? `${c.name} (+${c.waNumber})` : `+${c.waNumber}`);
  return [
    ...appointments.map((a): CalendarEvent => ({
      uid: `appointment-${a.id}@flowdesk`, start: a.startsAt, end: a.endsAt, alarmMinutes: BOOKING_REMINDER_MINUTES,
      summary: `${a.service.name} · ${a.customer.name ?? `+${a.customer.waNumber}`}`,
      description: [a.reference, `Customer: ${who(a.customer)}`, a.notes].filter(Boolean).join('\n'),
    })),
    ...jobs.map((j): CalendarEvent => ({
      uid: `job-${j.id}@flowdesk`, start: j.promisedAt!, allDay: true, alarmMinutes: DUE_REMINDER_MINUTES_AFTER_MIDNIGHT,
      summary: `Due: ${j.description} · ${j.customer.name ?? `+${j.customer.waNumber}`}`,
      description: [[j.reference, j.optionLabel].filter(Boolean).join(' · '), `Customer: ${who(j.customer)}`].join('\n'),
    })),
  ];
}

/**
 * The calendar feed phones subscribe to. No sign-in: the long random token in
 * the address is the key, stored only as a hash, and the owner can replace it.
 */
export async function calendarPublicRoutes(app: FastifyInstance): Promise<void> {
  app.get('/calendar/:file', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (request, reply) => {
    const token = FEED_FILE.exec((request.params as { file: string }).file)?.[1];
    const business = token
      ? await prisma.business.findUnique({ where: { calendarTokenHash: hash(token) }, select: { id: true, name: true, deletedAt: true } })
      : null;
    if (!business || business.deletedAt) return reply.code(404).type('text/plain').send('Not found');
    const ics = buildCalendar(`${business.name} — Flowdesk`, await calendarEvents(business.id));
    return reply.header('Cache-Control', 'private, max-age=300').header('Content-Disposition', 'inline; filename="flowdesk.ics"')
      .type('text/calendar; charset=utf-8').send(ics);
  });
}

/** The owner's private calendar link. A new link replaces the old one, which stops working at once. */
export default async function calendarLinkRoutes(app: FastifyInstance): Promise<void> {
  const owner = { preHandler: requireOwner };

  app.get('/calendar-link', owner, async (request, reply) => {
    const business = await prisma.business.findUnique({ where: { id: request.business!.id }, select: { calendarTokenHash: true } });
    return success(reply, { active: Boolean(business?.calendarTokenHash) });
  });

  app.post('/calendar-link', owner, async (request, reply) => {
    const token = randomBytes(32).toString('base64url');
    await prisma.business.update({ where: { id: request.business!.id }, data: { calendarTokenHash: hash(token) } });
    return success(reply, { active: true, url: appUrl(`/api/v1/calendar/${token}.ics`) });
  });

  app.delete('/calendar-link', owner, async (request, reply) => {
    await prisma.business.update({ where: { id: request.business!.id }, data: { calendarTokenHash: null } });
    return success(reply, { active: false });
  });
}
