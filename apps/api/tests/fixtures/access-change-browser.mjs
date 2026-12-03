// Batch 5 completion: authentication and permission changes observed through the compiled product.
// Session refresh, role change with an open page, in-flight permission loss on a staff financial action,
// Team-page deactivation, stale owner approval and logout. Synthetic transports only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

setTimeout(() => process.exit(1), 300_000).unref();
for (const name of ['DATABASE_URL', 'REDIS_URL']) {
  const url = new URL(process.env[name]);
  assert.equal(url.hostname, '127.0.0.1');
  assert.ok(url.port && (name === 'DATABASE_URL' ? url.pathname.startsWith('/flowdesk_g1_') : url.port !== '6379'));
}
process.env.PAYSTACK_SECRET_KEY = 'sk_test_access_change_fixture';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_access_change_fixture';
const providerCalls = [];
const localFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === 'api.paystack.co' || url.hostname === 'graph.facebook.com') {
    providerCalls.push(url.pathname);
    if (url.pathname === '/transaction/initialize') {
      const { reference } = JSON.parse(String(options.body));
      return Response.json({ status: true, data: { reference, authorization_url: 'https://checkout.invalid/' + reference, access_code: 'fixture' } });
    }
    return Response.json({ messages: [{ id: 'wamid.' + randomUUID() }] });
  }
  assert.equal(url.hostname, '127.0.0.1', 'Only synthetic transports are allowed');
  return localFetch(input, options);
};

const load = (file) => import(pathToFileURL(resolve(file)).href);
const { chromium } = await load(process.env.B2_PLAYWRIGHT);
const { prisma } = await load('apps/api/dist/config/database.js');
const { disconnectRedis } = await load('apps/api/dist/config/redis.js');
const { createApp } = await load('apps/api/dist/app.js');
const { signAccessToken } = await load('apps/api/dist/services/auth/tokens.js');
const { admitWorkflow } = await load('apps/api/dist/modules/workflows/workflow.store.js');
const { recoverWorkflows } = await load('apps/api/dist/modules/workflows/workflow.worker.js');
const { releaseGateway } = await load('apps/api/scripts/release-gateway.mjs');
const password = 'Access-change-fixture-2026!';
const hash = await createRequire(pathToFileURL(resolve('apps/api/dist/app.js')))('bcrypt').hash(password, 4);

const email = `access-${randomUUID()}@flowdesk.invalid`;
const business = await prisma.business.create({ data: { name: 'Access change shop', ownerName: 'Fixture owner', email,
  emailVerifiedAt: new Date(), passwordHash: hash, waPhoneNumberId: 'access-' + randomUUID(), waAccessToken: 'synthetic-fixture-only',
  paystackSubaccountCode: 'ACCT_' + randomUUID() } });
const customer = await prisma.customer.create({ data: { businessId: business.id, waNumber: '233209300001', name: 'Access customer',
  lastInboundAt: new Date() } });
const staff = (role, digit, name) => prisma.staff.create({ data: { businessId: business.id, role, name, phone: '23320930001' + digit,
  passwordHash: hash, inviteAcceptedAt: new Date() } });
const manager = await staff('MANAGER', 1, 'Fixture manager');
const operator = await staff('OPERATIONS', 2, 'Fixture operator');
const ownerToken = signAccessToken({ businessId: business.id, plan: 'BUSINESS' }, '15m');

const app = await createApp();
const origin = new URL(await app.listen({ host: '127.0.0.1', port: 0 }));
const api = (method, path, payload, token = ownerToken) => app.inject({ method, url: '/api/v1' + path,
  headers: { authorization: 'Bearer ' + token }, ...(payload ? { payload } : {}) });
const invoice = (await api('POST', '/commerce/invoices', { customerId: customer.id, dueAt: new Date(Date.now() + 86_400_000).toISOString(),
  lines: [{ description: 'Access fixture service', quantity: 1, unitMinor: 4500 }] })).json().data;
assert.equal((await api('POST', `/commerce/invoices/${invoice.id}/decision`, { action: 'ISSUE' })).statusCode, 200);

const gateway = releaseGateway(origin, resolve('apps/web/dist'));
gateway.listen(0, '127.0.0.1');
await once(gateway, 'listening');
const base = 'http://127.0.0.1:' + gateway.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.B2_CHROMIUM, args: ['--disable-background-networking'] });

async function session(identity, isStaff, width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(16_000);
  await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto(base + '/login');
  if (isStaff) await page.getByRole('tab', { name: 'Staff member' }).click();
  await page.locator(isStaff ? '#phone' : '#email').fill(identity);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
  return page;
}
const invoicePath = `/payments?view=invoices&invoice=${invoice.id}`;
const invoiceRegion = (page) => page.getByRole('region', { name: 'Standalone invoice' });

try {
  // 1. An expired access token is refreshed once and the request retried.
  const managerPage = await session(manager.phone, true);
  let expired = 0;
  await managerPage.route(`**/api/v1/commerce/invoices/${invoice.id}`, async (route) => {
    if (expired++ === 0) return route.fulfill({ status: 401, contentType: 'application/json',
      body: JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }) });
    return route.continue();
  });
  const refreshed = managerPage.waitForResponse((response) => new URL(response.url()).pathname === '/api/v1/auth/refresh');
  await managerPage.goto(base + invoicePath);
  assert.equal((await refreshed).status(), 200);
  await invoiceRegion(managerPage).getByText(/Access fixture service/).waitFor();
  assert.ok(expired >= 2, 'The client did not retry after refreshing');
  await managerPage.unroute(`**/api/v1/commerce/invoices/${invoice.id}`);
  console.log('Expired access token refreshed through the httpOnly session and the invoice request retried.');

  // 2. The owner lowers the manager's role while their page is open: the next request ends the session.
  assert.equal((await api('PATCH', `/staff/${manager.id}`, { role: 'OPERATIONS' })).statusCode, 200);
  await managerPage.goto(base + '/reports');
  await managerPage.waitForURL('**/login**');
  const demoted = await session(manager.phone, true);
  await demoted.goto(base + '/reports');
  await demoted.getByRole('heading', { name: 'Access restricted' }).waitFor();
  await demoted.goto(base + '/staff');
  await demoted.getByRole('heading', { name: 'Access restricted' }).waitFor();
  console.log('Role change revoked the open session; after sign-in the lower role is refused on direct report and team URLs.');

  // 3. A staff checkout already in flight loses its permission before the server transaction runs.
  const operatorPage = await session(operator.phone, true);
  await operatorPage.goto(base + invoicePath);
  await operatorPage.route(`**/api/v1/commerce/invoices/${invoice.id}/checkout`, async (route) => {
    await prisma.staff.update({ where: { id: operator.id }, data: { role: 'DELIVERY' } });
    await route.continue();
  });
  const refused = operatorPage.waitForResponse((response) => response.url().endsWith('/checkout') && response.request().method() === 'POST');
  await invoiceRegion(operatorPage).getByRole('button', { name: 'Send payment link' }).click();
  assert.equal((await refused).status(), 403);
  await invoiceRegion(operatorPage).getByRole('alert').waitFor();
  assert.equal(await prisma.paymentRequest.count({ where: { businessId: business.id } }), 0);
  assert.ok(!providerCalls.includes('/transaction/initialize'), 'A refused checkout reached the provider');
  await prisma.staff.update({ where: { id: operator.id }, data: { role: 'OPERATIONS' } });
  console.log('A checkout started before its permission was removed returned 403 with no payment request or provider call.');

  // 4. The owner disables the operator from the Team page; their open page is signed out on its next request.
  const owner = await session(email, false, 1366);
  await owner.goto(base + '/staff');
  const row = owner.getByText('Fixture operator', { exact: true }).locator('xpath=ancestor::*[.//button][1]');
  const confirmation = owner.waitForEvent('dialog').then(async (dialog) => {
    assert.match(dialog.message(), /^Disable Fixture operator\?/);
    await dialog.accept();
  });
  await row.getByRole('button', { name: 'Disable' }).click();
  await confirmation;
  await row.getByRole('button', { name: 'Re-enable' }).waitFor();
  await operatorPage.unroute(`**/api/v1/commerce/invoices/${invoice.id}/checkout`);
  await operatorPage.goto(base + '/messages');
  await operatorPage.waitForURL('**/login**');
  // Sign after the revocation second so this exercises the membership check rather than the epoch.
  await new Promise((done) => setTimeout(done, 1_100));
  assert.equal((await api('GET', '/commerce/invoices', undefined,
    signAccessToken({ businessId: business.id, plan: 'BUSINESS', staffId: operator.id, role: 'OPERATIONS' }, '15m'))).statusCode, 403);
  console.log('Team-page deactivation signed out the open staff session and the account can no longer read invoices.');

  // 5. Two owner tabs hold the same approval; only the first decision is recorded.
  await prisma.workflowSettings.create({ data: { businessId: business.id, enabled: true, profile: 'ONLINE_RETAIL' } });
  await prisma.order.create({ data: { businessId: business.id, customerId: customer.id, referenceNumber: 'FD-70707', rawMessage: 'fixture', status: 'CONFIRMED' } });
  const message = await prisma.message.create({ data: { businessId: business.id, customerId: customer.id, waMessageId: randomUUID(),
    direction: 'INBOUND', type: 'TEXT', intent: 'STATUS_CHECK', processed: true, body: 'Where is my order FD-70707?' } });
  await prisma.$transaction((tx) => admitWorkflow(tx, { businessId: business.id, customerId: customer.id, messageId: message.id,
    receiptId: randomUUID(), phoneNumberId: business.waPhoneNumberId, body: message.body, replyTo: null }, new Date()));
  await recoverWorkflows(new Date());
  await recoverWorkflows(new Date(Date.now() + 3_000));
  const second = await owner.context().newPage();
  await second.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  for (const tab of [owner, second]) {
    await tab.goto(base + '/dashboard?view=work');
    await tab.getByRole('button', { name: 'View', exact: true }).first().click();
    await tab.getByRole('button', { name: 'Approve reply' }).waitFor();
  }
  await owner.getByRole('button', { name: 'Approve reply' }).click();
  await owner.getByText('Owner approved the update').waitFor();
  const stale = second.waitForResponse((response) => /\/workflows\/[^/]+\/decision$/.test(new URL(response.url()).pathname));
  await second.getByRole('button', { name: 'Approve reply' }).click();
  assert.equal((await stale).status(), 409);
  await second.getByRole('alert').first().waitFor();
  const workflow = await prisma.workflow.findUniqueOrThrow({ where: { businessId_sourceId: { businessId: business.id, sourceId: message.id } },
    include: { evidence: true } });
  assert.equal(workflow.evidence.filter((event) => event.eventType === 'APPROVAL_APPROVED').length, 1);
  assert.equal((await api('POST', `/workflows/${workflow.id}/decision`, { approve: true, revision: workflow.revision },
    signAccessToken({ businessId: business.id, plan: 'BUSINESS', staffId: manager.id, role: 'OPERATIONS' }, '15m'))).statusCode, 403);
  console.log('A second tab approving the same work received 409 and exactly one approval was recorded.');

  // 6. Logout ends the refresh session; a later visit returns to sign-in.
  await second.close();
  await owner.getByRole('button', { name: /Sign out/ }).click();
  await owner.waitForURL('**/login**');
  await owner.goto(base + '/dashboard');
  await owner.waitForURL('**/login**');
  console.log('Sign out removed the refresh session and a protected URL returned to sign-in.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  gateway.closeAllConnections();
  await new Promise((done) => gateway.close(done));
  const { outboundMessagesQueue } = await load('apps/api/dist/queues/outbound.queue.js');
  app.server.closeAllConnections();
  await app.close();
  await outboundMessagesQueue.close();
  await prisma.$disconnect();
  await disconnectRedis();
}
process.exit(process.exitCode ?? 0);
