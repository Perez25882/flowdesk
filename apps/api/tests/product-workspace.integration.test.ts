import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { PrismaClient, StaffRole } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const database = process.env.G1_BATCH_DATABASE_URL;
const cache = process.env.G1_BATCH_REDIS_URL;
const fixtures = database || cache ? describe : describe.skip;

fixtures('Batch 5 product workspace on PostgreSQL and Redis', () => {
  let prisma: PrismaClient;
  let app: FastifyInstance;
  let sign: typeof import('../src/services/auth/tokens.js').signAccessToken;
  let closeRedis: () => void;
  let closeOutbound: () => Promise<void>;

  beforeAll(async () => {
    if (![database, cache].every((value) => value && new URL(value).hostname === '127.0.0.1' && new URL(value).port) ||
        !new URL(database!).pathname.startsWith('/flowdesk_g1_') || new URL(cache!).port === '6379') {
      throw new Error('Use disposable loopback PostgreSQL and Redis');
    }
    process.env.DATABASE_URL = database;
    process.env.REDIS_URL = cache!;
    ({ prisma } = await import('../src/config/database.js'));
    ({ signAccessToken: sign } = await import('../src/services/auth/tokens.js'));
    const redisConfig = await import('../src/config/redis.js');
    closeRedis = () => [redisConfig.redis, redisConfig.redisSubscriber, redisConfig.sseSubscriber, redisConfig.rateLimitRedis]
      .forEach((client) => client.disconnect());
    await redisConfig.connectRedis();
    const { outboundMessagesQueue } = await import('../src/queues/outbound.queue.js');
    const { ownerAlertsQueue } = await import('../src/modules/alerts/alerts.queue.js');
    closeOutbound = async () => { await outboundMessagesQueue.close(); await ownerAlertsQueue.close(); };
    app = await (await import('../src/app.js')).createApp();
  }, 60_000);

  afterAll(async () => {
    try {
      await closeOutbound?.();
      await app?.close();
      await prisma?.$disconnect();
    } finally { closeRedis?.(); }
  });

  async function tenant() {
    const business = await prisma.business.create({ data: { name: 'Local fixture company', ownerName: 'Fixture owner',
      waPhoneNumberId: randomUUID(), waAccessToken: 'synthetic-fixture-token' } });
    const businessId = business.id;
    const customer = await prisma.customer.create({ data: { businessId, waNumber: '233209010001', name: 'Fixture customer', lastInboundAt: new Date() } });
    const staff = (role: StaffRole, suffix: number) => prisma.staff.create({ data: { businessId, role, name: `Fixture ${role}`,
      phone: `23320901100${suffix}`, inviteAcceptedAt: new Date() } });
    const api = (method: 'GET' | 'POST' | 'PUT' | 'PATCH', path: string, payload?: Record<string, unknown>, actor?: { id: string; role: StaffRole }) =>
      app.inject({ method, url: '/api/v1' + path, ...(payload ? { payload } : {}), headers: { authorization: 'Bearer ' +
        sign({ businessId, plan: 'BUSINESS', ...(actor ? { staffId: actor.id, role: actor.role } : {}) }, '15m') } });
    return { businessId, customer, staff, api };
  }

  function data(response: { statusCode: number; body: string; json: () => { data: any } }, status = 200) {
    expect(response.statusCode, response.body).toBe(status);
    return response.json().data;
  }

  it('persists profile, distinguishes addresses from provider evidence, and rejects stale and staff writes', async () => {
    const f = await tenant();
    const manager = await f.staff('MANAGER', 1);
    const before = data(await f.api('GET', '/onboarding'));
    expect(before).toMatchObject({ profile: null, profileRevision: 0, ready: false, providers: { whatsapp: 'VERIFICATION_PENDING' } });
    const request = { profile: 'APPOINTMENT', revision: 0 };
    expect((await f.api('PUT', '/onboarding/profile', request, manager)).statusCode).toBe(403);
    expect(data(await f.api('PUT', '/onboarding/profile', request))).toMatchObject({ profile: 'APPOINTMENT', profileRevision: 1, ready: false });
    expect((await f.api('PUT', '/onboarding/profile', { ...request, profile: 'ONLINE_RETAIL' })).statusCode).toBe(409);
    expect(data(await f.api('GET', '/onboarding')).steps).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'hours', blocking: true, done: false })]));
    expect(await prisma.workflowSettings.findUnique({ where: { businessId: f.businessId } })).toMatchObject({ enabled: false, supportMode: 'OWNER_REVIEW' });
  });

  it('stores building blocks for a mixed business and keeps the bookings switch in step', async () => {
    const f = await tenant();
    const manager = await f.staff('MANAGER', 1);
    const stored = () => prisma.business.findUnique({ where: { id: f.businessId }, select: { offerings: true, bookingsEnabled: true } });
    const mixed = { offerings: ['DROP_OFF', 'SELL', 'APPOINTMENTS'] };
    expect((await f.api('PUT', '/onboarding/offerings', mixed, manager)).statusCode).toBe(403);
    expect((await f.api('PUT', '/onboarding/offerings', { offerings: [] })).statusCode).toBe(400);
    expect((await f.api('PUT', '/onboarding/offerings', { offerings: ['SELL', 'NOPE'] })).statusCode).toBe(400);
    const state = data(await f.api('PUT', '/onboarding/offerings', mixed));
    expect(state.steps.find((s: { id: string }) => s.id === 'catalogue')).toMatchObject({ title: 'Add products and services', done: false, href: '/products' });
    expect(state.steps.map((s: { id: string }) => s.id)).toEqual(expect.arrayContaining(['hours', 'facts']));
    expect(await stored()).toEqual({ offerings: ['SELL', 'APPOINTMENTS', 'DROP_OFF'], bookingsEnabled: true });

    data(await f.api('PUT', '/onboarding/offerings', { offerings: ['SELL'] }));
    data(await f.api('PUT', '/onboarding/profile', { profile: 'APPOINTMENT', revision: 0 }));
    expect(await stored()).toEqual({ offerings: ['SELL'], bookingsEnabled: false });
    expect(data(await f.api('PATCH', '/businesses/me', { bookingsEnabled: true }))).toMatchObject({ bookingsEnabled: true, offerings: ['SELL', 'APPOINTMENTS'] });
  });

  it('takes in drop-off jobs from the price list, numbers them safely and tells the customer when ready', async () => {
    const f = await tenant();
    const other = await tenant();
    const rider = await f.staff('DELIVERY', 1);
    const type = data(await f.api('POST', '/job-types', { name: 'Wig revamp', aliases: ['wig wash'],
      options: [{ label: 'Wash only', price: 80 }, { label: 'Full revamp', price: 250 }],
      turnarounds: [{ label: 'Standard', days: 5 }, { label: 'Express', days: 2, fee: 50 }] }), 201);
    expect((await f.api('POST', '/job-types', { name: 'Bad', options: [{ label: 'A', price: 1 }, { label: 'a', price: 2 }] })).statusCode).toBe(400);

    const before = Date.now();
    const [first, second] = await Promise.all([
      f.api('POST', '/jobs', { customerPhone: '0209010099', customerName: 'Walk-in', jobTypeId: type.id,
        description: 'Bone straight, 20 inch', optionLabel: 'Full revamp', turnaroundLabel: 'Express' }),
      f.api('POST', '/jobs', { customerId: f.customer.id, description: 'Curly wig, wash' }),
    ]);
    const revamp = data(first, 201);
    const wash = data(second, 201);
    expect([revamp.reference, wash.reference].sort()).toEqual(['FD-J0001', 'FD-J0002']);
    expect(revamp).toMatchObject({ price: '300', status: 'RECEIVED', optionLabel: 'Full revamp', customer: { waNumber: '233209010099', name: 'Walk-in' } });
    expect(new Date(revamp.promisedAt).getTime() - before).toBeGreaterThanOrEqual(2 * 86_400_000 - 5_000);
    expect(wash).toMatchObject({ price: null, promisedAt: null });
    expect((await f.api('POST', '/jobs', { customerId: f.customer.id, jobTypeId: type.id, description: 'x', optionLabel: 'Dye' })).statusCode).toBe(400);

    expect((await f.api('GET', '/jobs', undefined, rider)).statusCode).toBe(403);
    expect(data(await f.api('GET', '/jobs')).map((job: { reference: string }) => job.reference)).toEqual([revamp.reference, wash.reference]);
    expect((await other.api('POST', `/jobs/${wash.id}/status`, { status: 'READY' })).statusCode).toBe(404);

    const ready = data(await f.api('POST', `/jobs/${wash.id}/status`, { status: 'READY' }));
    expect(ready).toMatchObject({ job: { status: 'READY' }, notice: { sent: true } });
    expect((await f.api('POST', `/jobs/${wash.id}/status`, { status: 'RECEIVED' })).statusCode).toBe(400);
    data(await f.api('POST', `/jobs/${wash.id}/status`, { status: 'COLLECTED' }));
    expect(data(await f.api('GET', '/jobs?scope=closed')).map((job: { id: string }) => job.id)).toEqual([wash.id]);

    // A shop whose WhatsApp is broken must not be told the customer was messaged.
    await prisma.business.update({ where: { id: f.businessId }, data: { waConnectionState: 'TOKEN_INVALID' } });
    expect(data(await f.api('POST', `/jobs/${revamp.id}/status`, { status: 'READY' })))
      .toMatchObject({ job: { status: 'READY' }, notice: { sent: false, reason: 'whatsapp_not_connected' } });
    expect(await prisma.staffActivity.count({ where: { businessId: f.businessId, resourceType: 'job' } })).toBe(5);
  });

  it("lets only the owner turn on phone alerts, and renders alerts from this shop's own records", async () => {
    const f = await tenant();
    const other = await tenant();
    const manager = await f.staff('MANAGER', 1);
    expect((await f.api('GET', '/alerts', undefined, manager)).statusCode).toBe(403);
    expect(data(await f.api('GET', '/alerts'))).toMatchObject({ push: { devices: 0 } });

    const device = { endpoint: `https://push.example/${randomUUID()}`, keys: { p256dh: 'p256dh-key', auth: 'auth-key' } };
    expect(data(await f.api('PUT', '/alerts/devices', device))).toEqual({ devices: 1 });
    expect((await f.api('PUT', '/alerts/devices', { ...device, endpoint: 'http://push.example/plain' })).statusCode).toBe(400);
    expect((await f.api('PUT', '/alerts/devices', device, manager)).statusCode).toBe(403);
    // The same phone signed in to another shop takes its alerts with it.
    expect(data(await other.api('PUT', '/alerts/devices', device))).toEqual({ devices: 1 });
    expect(data(await f.api('GET', '/alerts'))).toMatchObject({ push: { devices: 0 } });
    expect(data(await f.api('DELETE', '/alerts/devices', { endpoint: device.endpoint }))).toEqual({ devices: 0 });
    expect(data(await other.api('DELETE', '/alerts/devices', { endpoint: device.endpoint }))).toEqual({ devices: 0 });

    const { renderAlert, AlertSubjectMissing } = await import('../src/modules/alerts/alerts.render.js');
    const order = await prisma.order.create({ data: { businessId: f.businessId, customerId: f.customer.id, referenceNumber: 'FD-ALERT1', rawMessage: 'Alert fixture' } });
    expect(await renderAlert(f.businessId, 'new_order', order.id)).toMatchObject({ title: 'New order FD-ALERT1', link: `/orders?order=${order.id}` });
    await expect(renderAlert(other.businessId, 'new_order', order.id)).rejects.toBeInstanceOf(AlertSubjectMissing);
    expect(data(await f.api('POST', '/alerts/test'))).toEqual({ pushed: 0, emailed: false });
  });

  it('saves the setup the owner confirmed from a draft, once, and only for the owner', async () => {
    const f = await tenant();
    const manager = await f.staff('MANAGER', 1);
    expect((await f.api('POST', '/onboarding/draft', { description: 'I braid hair and revamp wigs' }, manager)).statusCode).toBe(403);
    expect((await f.api('POST', '/onboarding/draft/apply', { services: [] }, manager)).statusCode).toBe(403);

    await prisma.service.create({ data: { businessId: f.businessId, name: 'Knotless braids', durationMinutes: 240 } });
    const body = {
      services: [{ name: 'knotless braids', durationMinutes: 180 }, { name: 'Bridal makeup', durationMinutes: 120, price: 450 }],
      jobTypes: [{ name: 'Wig revamp', options: [{ label: 'Wash only', price: 80 }], turnarounds: [{ label: 'Standard', days: 5 }] }],
    };
    expect(data(await f.api('POST', '/onboarding/draft/apply', body)).added).toEqual({ services: 1, jobTypes: 1 });
    expect(data(await f.api('POST', '/onboarding/draft/apply', body)).added).toEqual({ services: 0, jobTypes: 0 });

    const services = await prisma.service.findMany({ where: { businessId: f.businessId, name: { in: ['Bridal makeup', 'Knotless braids', 'knotless braids'] } }, orderBy: { name: 'asc' } });
    expect(services.map((s) => [s.name, s.durationMinutes, s.price?.toString() ?? null])).toEqual([['Bridal makeup', 120, '450'], ['Knotless braids', 240, null]]);
    const wig = await prisma.jobType.findFirstOrThrow({ where: { businessId: f.businessId, name: 'Wig revamp' } });
    expect(wig.options).toEqual([{ label: 'Wash only', price: 80 }]);
    expect((await f.api('POST', '/onboarding/draft/apply', { services: [{ name: 'Too short', durationMinutes: 0 }] })).statusCode).toBe(400);
  });

  it("serves the owner's private calendar link with bookings and due dates, and stops it on request", async () => {
    const f = await tenant();
    const other = await tenant();
    const manager = await f.staff('MANAGER', 1);
    expect((await f.api('POST', '/calendar-link', undefined, manager)).statusCode).toBe(403);
    expect(data(await f.api('GET', '/calendar-link'))).toEqual({ active: false });

    const service = await prisma.service.create({ data: { businessId: f.businessId, name: 'Bridal makeup', durationMinutes: 90 } });
    const startsAt = new Date(Date.now() + 3 * 86_400_000);
    const slot = (n: number) => ({ startsAt: new Date(+startsAt + n * 7_200_000), endsAt: new Date(+startsAt + n * 7_200_000 + 5_400_000),
      blockedUntil: new Date(+startsAt + n * 7_200_000 + 5_400_000) });
    await prisma.appointment.create({ data: { businessId: f.businessId, serviceId: service.id, customerId: f.customer.id, reference: 'FD-A-CAL01', ...slot(0) } });
    await prisma.appointment.create({ data: { businessId: f.businessId, serviceId: service.id, customerId: f.customer.id, reference: 'FD-A-CAL02', status: 'CANCELLED', ...slot(1) } });
    data(await f.api('POST', '/jobs', { customerId: f.customer.id, description: 'Curly wig, wash', promisedAt: startsAt.toISOString() }), 201);

    const first = data(await f.api('POST', '/calendar-link'));
    const path = (url: string) => new URL(url).pathname;
    expect(path(first.url)).toMatch(/^\/api\/v1\/calendar\/[A-Za-z0-9_-]{43}\.ics$/);
    const feed = await app.inject({ method: 'GET', url: path(first.url) });
    expect(feed.statusCode).toBe(200);
    expect(feed.headers['content-type']).toContain('text/calendar');
    expect(feed.body).toContain('SUMMARY:Bridal makeup · Fixture customer');
    expect(feed.body).toContain('FD-A-CAL01');
    expect(feed.body).not.toContain('FD-A-CAL02');
    expect(feed.body).toContain('SUMMARY:Due: Curly wig\\, wash · Fixture customer');

    const second = data(await f.api('POST', '/calendar-link'));
    expect((await app.inject({ method: 'GET', url: path(first.url) })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: path(second.url) })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/api/v1/calendar/not-a-token.ics' })).statusCode).toBe(404);
    expect(data(await other.api('GET', '/calendar-link'))).toEqual({ active: false });
    expect(data(await f.api('DELETE', '/calendar-link'))).toEqual({ active: false });
    expect((await app.inject({ method: 'GET', url: path(second.url) })).statusCode).toBe(404);
  });

  it('scopes operational counts and context to the tenant, role and delivery assignment', async () => {
    const f = await tenant();
    const other = await tenant();
    const [rider, otherRider, operator] = await Promise.all([f.staff('DELIVERY', 1), f.staff('DELIVERY', 2), f.staff('OPERATIONS', 3)]);
    const order = (businessId: string, customerId: string, referenceNumber: string, assignedStaffId?: string) =>
      ({ businessId, customerId, referenceNumber, rawMessage: 'Scoped fixture', assignedStaffId });
    await prisma.order.createMany({ data: [order(f.businessId, f.customer.id, 'FD-1', rider.id),
      order(f.businessId, f.customer.id, 'FD-2', otherRider.id), order(other.businessId, other.customer.id, 'FD-1')] });
    const owner = data(await f.api('GET', '/dashboard/overview?days=30'));
    expect(owner).toMatchObject({ orders: { received: 2, pending: 2 }, money: { verifiedReceipts: '0.00', outstandingInvoices: '0.00' } });
    expect(data(await f.api('GET', '/dashboard/overview', undefined, rider))).toMatchObject({
      orders: { received: 1, pending: 1 }, money: null, visits: null, care: null, decisions: null,
    });
    expect(data(await f.api('GET', '/dashboard/overview', undefined, operator)).money).toBeNull();
    const context = `/conversations/${f.customer.id}/context`;
    expect(data(await f.api('GET', context)).orders).toHaveLength(2);
    expect((await f.api('GET', context, undefined, rider)).statusCode).toBe(403);
    expect((await other.api('GET', context)).statusCode).toBe(404);
  });

  it('creates one invoice after concurrent retries, preserves account identity, and validates outstanding amounts', async () => {
    const f = await tenant();
    const other = await tenant();
    const input = { customerId: f.customer.id, requestKey: randomUUID(), dueAt: new Date(Date.now() + 86_400_000).toISOString(),
      lines: [{ description: 'Fixture price', quantity: 2, unitMinor: 325 }] };
    const results = await Promise.all(Array.from({ length: 4 }, () => f.api('POST', '/commerce/invoices', input)));
    const invoices = results.map((result) => data(result, 201));
    expect(new Set(invoices.map(({ id }) => id)).size).toBe(1);
    const path = '/commerce/invoices/' + invoices[0].id;
    const draftPath = '/commerce/invoices/drafts/' + input.requestKey;
    expect(await prisma.commerceInvoice.count({ where: { businessId: f.businessId } })).toBe(1);
    expect((await f.api('POST', '/commerce/invoices', { ...input, terms: 'Different obligation' })).statusCode).toBe(409);
    expect((await other.api('POST', '/commerce/invoices', input)).statusCode).toBe(404);
    expect((await other.api('GET', path)).statusCode).toBe(404);
    expect(data(await other.api('GET', draftPath))).toBeNull();
    expect(data(await f.api('GET', draftPath))).toMatchObject({ id: invoices[0].id });
    const ownInvoice = data(await other.api('POST', '/commerce/invoices', { ...input, customerId: other.customer.id }), 201);
    expect(ownInvoice.id).not.toBe(invoices[0].id);
    data(await f.api('POST', `${path}/decision`, { action: 'ISSUE' }));
    expect(data(await f.api('GET', path)).scopeKind).toBe('STANDALONE');
    expect(data(await f.api('GET', '/dashboard/overview')).money).toEqual({ verifiedReceipts: '0.00', outstandingInvoices: '6.50', openInvoices: 1 });
    expect(data(await other.api('GET', '/dashboard/overview')).money.openInvoices).toBe(0);
  });

  it('recovers the one saved manual order by request identity and rejects mismatched or foreign replays', async () => {
    const f = await tenant();
    const other = await tenant();
    const rider = await f.staff('DELIVERY', 1);
    const key = randomUUID();
    const payload = { requestKey: key, customerId: f.customer.id, rawMessage: 'Fixture manual order',
      items: [{ description: 'Fixture item', quantity: 2, unitPrice: 3.50 }] };
    const results = await Promise.all(Array.from({ length: 4 }, () => f.api('POST', '/orders', payload)));
    const ids = results.map((result) => data(result, 201).id);
    expect(new Set(ids).size).toBe(1);
    expect(await prisma.order.count({ where: { businessId: f.businessId } })).toBe(1);
    const lookup = '/orders/manual/' + key;
    expect(data(await f.api('GET', lookup))).toEqual({ id: ids[0] });
    expect(data(await other.api('GET', lookup))).toBeNull();
    expect((await f.api('GET', lookup, undefined, rider)).statusCode).toBe(403);
    expect((await f.api('POST', '/orders', { ...payload, notes: 'Changed' })).statusCode).toBe(409);
    expect((await other.api('POST', '/orders', payload)).statusCode).toBe(404);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: ids[0] } })).totalAmount.toFixed(2)).toBe('7.00');
  });

  it('measures scoped aggregate and thread reads over synthetic operating volumes', async () => {
    const f = await tenant();
    const { businessId, customer } = f;
    const service = await prisma.service.create({ data: { businessId, name: 'Fixture visit', durationMinutes: 10 } });
    const now = Date.now() + 60_000;
    await Promise.all([
      prisma.order.createMany({ data: Array.from({ length: 480 }, (_, i) => ({ businessId, customerId: customer.id,
        referenceNumber: `FD-${i}`, rawMessage: 'Synthetic order' })) }),
      prisma.appointment.createMany({ data: Array.from({ length: 360 }, (_, i) => ({ businessId, customerId: customer.id,
        serviceId: service.id, reference: `AP-${i}`, startsAt: new Date(now + i * 900_000), endsAt: new Date(now + i * 900_000 + 600_000),
        blockedUntil: new Date(now + i * 900_000 + 600_000) })) }),
      prisma.message.createMany({ data: Array.from({ length: 2_400 }, (_, i) => ({ businessId, customerId: customer.id,
        waMessageId: `${businessId}-${i}`, direction: 'INBOUND' as const, body: `Synthetic message ${i}` })) }),
      prisma.customer.createMany({ data: Array.from({ length: 1_000 }, (_, i) => ({ businessId,
        waNumber: `2332072${String(i).padStart(5, '0')}`, name: `Synthetic customer ${i}` })) }),
    ]);
    const started = performance.now();
    const overview = data(await f.api('GET', '/dashboard/overview?days=30'));
    const overviewMs = performance.now() - started;
    const threadStarted = performance.now();
    const thread = data(await f.api('GET', `/conversations/${customer.id}`));
    const threadMs = performance.now() - threadStarted;
    const reportStart = performance.now();
    const report = data(await f.api('GET', '/reports?days=90'));
    const reportMs = performance.now() - reportStart;
    const exportStart = performance.now();
    const exported = await f.api('GET', '/reports/export.csv?days=90');
    const exportMs = performance.now() - exportStart;
    const searchStart = performance.now();
    const [firstPage, secondPage] = await Promise.all([
      f.api('GET', '/customers?search=Synthetic&page=1&pageSize=25'),
      f.api('GET', '/customers?search=Synthetic&page=2&pageSize=25'),
    ]);
    const searchMs = performance.now() - searchStart;
    const firstIds = new Set(data(firstPage).map((row: { id: string }) => row.id));
    expect(firstIds.size).toBe(25);
    expect(data(secondPage).filter((row: { id: string }) => firstIds.has(row.id))).toHaveLength(0);
    expect(report.orders).toBe(480);
    expect(exported.statusCode).toBe(200);
    expect(exported.body).toContain('"Total",0.00,480');
    expect(overview.orders.pending).toBe(480);
    expect(overview.visits.upcoming).toBe(360);
    expect(thread.messages).toHaveLength(200);
    const previous = data(await f.api('GET', `/conversations/${customer.id}?before=${thread.nextBefore}`));
    expect(previous.messages).toHaveLength(200);
    const seen = new Set(thread.messages.map(({ id }: { id: string }) => id));
    expect(previous.messages.some(({ id }: { id: string }) => seen.has(id))).toBe(false);
    const other = await tenant();
    expect((await other.api('GET', `/conversations/${other.customer.id}?before=${thread.nextBefore}`)).statusCode).toBe(404);
    console.info(`Batch 5 fixture timings overview=${overviewMs.toFixed(1)}ms thread=${threadMs.toFixed(1)}ms ` +
      `report=${reportMs.toFixed(1)}ms csv=${exportMs.toFixed(1)}ms concurrentSearch=${searchMs.toFixed(1)}ms`);

    // The whole history is reachable page by page, once each, in order.
    const historyStart = performance.now();
    const ids = new Set<string>();
    let cursor: string | null = null;
    let pages = 0;
    do {
      const page = data(await f.api('GET', `/conversations/${customer.id}` + (cursor ? `?before=${cursor}` : '')));
      for (const { id } of page.messages as { id: string }[]) ids.add(id);
      cursor = page.nextBefore ?? null;
      pages++;
    } while (cursor && pages < 20);
    const historyMs = performance.now() - historyStart;
    expect(ids.size).toBe(2_400);
    expect(pages).toBe(12);

    // Work Center pages tied timestamps at volume without repeating or dropping items.
    const tied = new Date(60_000);
    await prisma.workflow.createMany({ data: Array.from({ length: 240 }, () => ({ businessId, customerId: customer.id, sourceId: randomUUID(),
      correlationKey: randomUUID(), definition: 'whatsapp-business', version: 3, policyRevision: 1, operator: 'CARE' as const,
      state: 'WAITING_OWNER_APPROVAL' as const, reason: 'Scale fixture', createdAt: tied, deadlineAt: new Date(Date.now() + 60_000) })) });
    const workStart = performance.now();
    const work = new Set<string>();
    let after: string | undefined;
    for (let page = 0; page < 10; page++) {
      const rows = data(await f.api('GET', '/workflows?state=WAITING_OWNER_APPROVAL' + (after ? `&afterId=${after}` : ''))) as { id: string }[];
      rows.forEach(({ id }) => work.add(id));
      if (rows.length < 50) break;
      after = rows.at(-1)!.id;
    }
    const workMs = performance.now() - workStart;
    expect(work.size).toBe(240);

    // Customer search pages end exactly at the last match.
    const last = data(await f.api('GET', '/customers?search=Synthetic&page=40&pageSize=25'));
    const beyond = data(await f.api('GET', '/customers?search=Synthetic&page=41&pageSize=25'));
    expect(last).toHaveLength(25);
    expect(beyond).toHaveLength(0);

    // Repeated dashboard refresh and a burst of concurrent mixed reads stay correct.
    const refreshes: number[] = [];
    for (let index = 0; index < 10; index++) {
      const start = performance.now();
      expect(data(await f.api('GET', '/dashboard/overview?days=30')).orders.pending).toBe(480);
      refreshes.push(performance.now() - start);
    }
    refreshes.sort((a, b) => a - b);
    const burstStart = performance.now();
    const burst = await Promise.all(Array.from({ length: 24 }, (_, index) => f.api('GET', [
      '/dashboard/overview?days=30', '/reports?days=90', `/conversations/${customer.id}`, '/customers?search=Synthetic&page=3&pageSize=25',
    ][index % 4]!)));
    const burstMs = performance.now() - burstStart;
    expect(burst.map((response) => response.statusCode)).toEqual(Array(24).fill(200));
    console.info(`Batch 5 scale walk history=${historyMs.toFixed(1)}ms/12 pages workCenter=${workMs.toFixed(1)}ms/240 items ` +
      `refreshMedian=${refreshes[5]!.toFixed(1)}ms refreshMax=${refreshes[9]!.toFixed(1)}ms concurrent24=${burstMs.toFixed(1)}ms`);
  }, 120_000);
});
