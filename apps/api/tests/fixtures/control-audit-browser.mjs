// Batch 5 Workstream D: click every visible control for each role and route of the compiled product and record what it did.
// A control is VERIFIED only when an effect was observed (navigation, write request, dialog, state or DOM change, accepted input).
// Controls with no observed effect, a page error or a 5xx are written out as findings for review. Synthetic data and transports only.
// Usage (inside disposable-services.mjs): CONTROL_AUDIT_OUT=<file.json> node apps/api/tests/fixtures/control-audit-browser.mjs
// AUDIT_MODE=a11y instead runs keyboard-only journeys and Axe (B5_AXE) with reflow checks for every role, route and width.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

setTimeout(() => process.exit(1), 5_400_000).unref();
for (const name of ['DATABASE_URL', 'REDIS_URL']) {
  const url = new URL(process.env[name]);
  assert.equal(url.hostname, '127.0.0.1');
  assert.ok(url.port && (name === 'DATABASE_URL' ? url.pathname.startsWith('/flowdesk_g1_') : url.port !== '6379'));
}
const out = process.env.CONTROL_AUDIT_OUT;
// AUDIT_ONLY=<regex> limits the control pass to matching routes, for a targeted rerun of triaged findings.
const only = process.env.AUDIT_ONLY ? new RegExp(process.env.AUDIT_ONLY) : null;
assert.ok(out, 'Set CONTROL_AUDIT_OUT');
process.env.PAYSTACK_SECRET_KEY = 'sk_test_control_audit_fixture';
process.env.PAYSTACK_PUBLIC_KEY = 'pk_test_control_audit_fixture';
process.env.RESEND_API_KEY = 'synthetic-control-audit-mail';
process.env.RESEND_FROM_EMAIL = 'fixture@flowdesk.invalid';
const localFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === 'api.paystack.co' && url.pathname === '/transaction/initialize') {
    const { reference } = JSON.parse(String(options.body));
    return Response.json({ status: true, data: { reference, authorization_url: 'https://checkout.invalid/' + reference, access_code: 'fixture' } });
  }
  if (url.hostname === 'api.paystack.co') return Response.json({ status: true, data: [] });
  if (url.hostname === 'graph.facebook.com') return Response.json({ messages: [{ id: 'wamid.' + randomUUID() }], data: [] });
  if (url.hostname === 'api.resend.com') return Response.json({ id: 'synthetic-mail' });
  assert.equal(url.hostname, '127.0.0.1', 'Only synthetic transports are allowed');
  return localFetch(input, options);
};

const load = (file) => import(pathToFileURL(resolve(file)).href);
const { chromium } = await load(process.env.B2_PLAYWRIGHT);
const { prisma } = await load('apps/api/dist/config/database.js');
const { disconnectRedis } = await load('apps/api/dist/config/redis.js');
const { createApp } = await load('apps/api/dist/app.js');
const { signAccessToken } = await load('apps/api/dist/services/auth/tokens.js');
const { startSSEFanout, stopSSEFanout } = await load('apps/api/dist/services/sse/sse.manager.js');
const { releaseGateway } = await load('apps/api/scripts/release-gateway.mjs');
const password = 'Control-audit-fixture-2026!';
const hash = await createRequire(pathToFileURL(resolve('apps/api/dist/app.js')))('bcrypt').hash(password, 4);

const app = await createApp();
await startSSEFanout();
const origin = new URL(await app.listen({ host: '127.0.0.1', port: 0 }));
const api = (method, path, payload, token) => app.inject({ method, url: '/api/v1' + path,
  headers: { authorization: 'Bearer ' + token }, ...(payload ? { payload } : {}) });

async function owner(name, profile, extra = {}) {
  const email = `audit-${randomUUID()}@flowdesk.invalid`;
  const business = await prisma.business.create({ data: { name, ownerName: 'Fixture owner', email, emailVerifiedAt: new Date(),
    passwordHash: hash, waPhoneNumberId: 'audit-' + randomUUID(), waAccessToken: 'synthetic-fixture-only',
    paystackSubaccountCode: 'ACCT_' + randomUUID(), ...extra } });
  const token = signAccessToken({ businessId: business.id, plan: 'BUSINESS' }, '15m');
  assert.equal((await api('PUT', '/onboarding/profile', { profile, revision: 0 }, token)).statusCode, 200);
  return { business, email, token };
}
const retail = await owner('Audit retail shop', 'ONLINE_RETAIL');
const service = await owner('Audit service studio', 'PROFESSIONAL_SERVICES', { bookingsEnabled: true });
const businessId = retail.business.id;
const customer = await prisma.customer.create({ data: { businessId, waNumber: '233209400001', name: 'Audit customer', lastInboundAt: new Date() } });
await prisma.customer.create({ data: { businessId, waNumber: '233209400002', name: 'Second audit customer' } });
for (const [index, status] of ['PENDING', 'CONFIRMED', 'DISPATCHED'].entries()) {
  await prisma.order.create({ data: { businessId, customerId: customer.id, referenceNumber: 'FD-AUD0' + index, rawMessage: 'Audit order',
    status, totalAmount: 40 + index, amountPaid: 0 } });
}
await prisma.product.create({ data: { businessId, name: 'Audit tracked item', unit: 'piece', price: 40, stockQuantity: 5, commerceMode: 'TRACKED' } });
await prisma.product.create({ data: { businessId, name: 'Audit simple item', unit: 'piece', price: 15 } });
await prisma.message.create({ data: { businessId, customerId: customer.id, waMessageId: 'audit-' + randomUUID(), direction: 'INBOUND',
  body: 'Is the tracked item still available?', requiresReview: true } });
await prisma.payment.create({ data: { businessId, customerId: customer.id, amount: 20, confidence: 'SELLER_ATTESTED', method: 'CASH' } });
const invoice = (await api('POST', '/commerce/invoices', { customerId: customer.id, dueAt: new Date(Date.now() + 86_400_000).toISOString(),
  lines: [{ description: 'Audit invoice line', quantity: 1, unitMinor: 4500 }] }, retail.token)).json().data;
assert.equal((await api('POST', `/commerce/invoices/${invoice.id}/decision`, { action: 'ISSUE' }, retail.token)).statusCode, 200);
await prisma.workflowSettings.upsert({ where: { businessId }, create: { businessId, enabled: true, profile: 'ONLINE_RETAIL' },
  update: { enabled: true } });
const staff = {};
for (const [digit, role] of [[1, 'MANAGER'], [2, 'OPERATIONS'], [3, 'DELIVERY']].values()) {
  staff[role] = await prisma.staff.create({ data: { businessId, role, name: 'Audit ' + role.toLowerCase(), phone: '23320940010' + digit,
    passwordHash: hash, inviteAcceptedAt: new Date() } });
}

const gateway = releaseGateway(origin, resolve('apps/web/dist'));
gateway.listen(0, '127.0.0.1');
await once(gateway, 'listening');
const base = 'http://127.0.0.1:' + gateway.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.B2_CHROMIUM, args: ['--disable-background-networking'] });

const appRoutes = ['/dashboard', '/dashboard?view=work', '/setup', '/orders', '/orders?view=board', '/orders?workspace=quotes',
  '/customers', '/customers/<customer>', '/products', '/payments', '/payments?view=review', '/payments?view=invoices', '/reports',
  '/bookings', '/messages', '/messages?view=cases', '/messages?c=<customer>', '/staff',
  ...['business', 'assistant', 'replies', 'payouts', 'plan', 'account'].map((section) => '/settings?section=' + section)];
const actors = [
  { role: 'public', routes: ['/', '/login', '/register', '/forgot-password', '/reset-password', '/staff/accept', '/privacy', '/terms', '/no-such-page'] },
  { role: 'owner', profile: 'ONLINE_RETAIL', identity: retail.email, routes: appRoutes },
  { role: 'owner', profile: 'PROFESSIONAL_SERVICES', identity: service.email, routes: ['/dashboard', '/dashboard?view=work', '/setup',
    '/bookings', '/bookings?view=services', '/bookings?view=operations', '/messages', '/settings?section=business'] },
  ...['MANAGER', 'OPERATIONS', 'DELIVERY'].map((role) => ({ role, profile: 'ONLINE_RETAIL', identity: staff[role].phone, staff: true, routes: appRoutes })),
];

// Runs in the page: list visible interactive controls in document order with a stable key and an audit id.
function enumerate() {
  const selector = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=tab], [role=switch], [role=menuitem], [role=checkbox]';
  const seen = new Map();
  return [...document.querySelectorAll(selector)].filter((element) => {
    if (!element.getClientRects().length) return false;
    const style = getComputedStyle(element);
    return style.visibility === 'visible' && !element.closest('[inert], [aria-hidden="true"]');
  }).map((element, index) => {
    const label = (element.getAttribute('aria-label') ?? element.labels?.[0]?.textContent ?? element.getAttribute('placeholder') ??
      element.textContent ?? element.getAttribute('title') ?? '').trim().replace(/\s+/g, ' ').slice(0, 120);
    const kind = element.getAttribute('role') ?? (element.localName === 'input' ? 'input:' + element.type : element.localName);
    const key = kind + '|' + label;
    const occurrence = seen.get(key) ?? 0;
    seen.set(key, occurrence + 1);
    const ordinal = seen.get('#' + kind) ?? 0;
    seen.set('#' + kind, ordinal + 1);
    element.setAttribute('data-audit-id', String(index));
    const describedBy = (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(' ');
    return { id: index, key, kind, label, occurrence, ordinal, collapsed: Boolean(element.closest('details:not([open]) > :not(summary)')), chrome: Boolean(element.closest('aside, header, nav, footer') && !element.closest('main')),
      disabled: element.matches(':disabled, [aria-disabled="true"]'), href: element.getAttribute('href'),
      submit: element.localName === 'button' && element.type === 'submit' && Boolean(element.form),
      reason: element.getAttribute('title') || describedBy || null };
  });
}

// Runs in the page before a click: start counting DOM changes and capture observable state.
function arm(id) {
  const target = document.querySelector(`[data-audit-id="${id}"]`);
  window.__audit = { mutations: 0 };
  window.__auditObserver?.disconnect();
  window.__auditObserver = new MutationObserver((records) => {
    window.__audit.mutations += records.filter((record) => record.attributeName !== 'data-audit-id').length;
  });
  window.__auditObserver.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const details = target?.closest('details');
  return { url: location.href, expanded: target?.getAttribute('aria-expanded'), selected: target?.getAttribute('aria-selected'),
    pressed: target?.getAttribute('aria-pressed'), open: details?.open ?? null, checked: target?.checked ?? null,
    dialogs: document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open]').length,
    alerts: [...document.querySelectorAll('[role=alert], [role=status]')].map((node) => node.textContent.trim()).join('|'),
    focus: document.activeElement?.outerHTML.slice(0, 80) ?? null };
}

function observe(id) {
  const target = document.querySelector(`[data-audit-id="${id}"]`);
  const details = target?.closest('details');
  const form = target?.form;
  return { url: location.href, expanded: target?.getAttribute('aria-expanded'), selected: target?.getAttribute('aria-selected'),
    pressed: target?.getAttribute('aria-pressed'), open: details?.open ?? null, checked: target?.checked ?? null,
    dialogs: document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open]').length,
    alerts: [...document.querySelectorAll('[role=alert], [role=status]')].map((node) => node.textContent.trim()).join('|'),
    focus: document.activeElement?.outerHTML.slice(0, 80) ?? null, invalidForm: form ? !form.checkValidity() : false,
    mutations: window.__audit?.mutations ?? 0, value: target && 'value' in target ? target.value : null, present: Boolean(target) };
}

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const sample = (kind) => ({ 'input:email': 'audit@flowdesk.invalid', 'input:tel': '233209400099', 'input:number': '3',
  'input:password': 'Audit-only-value-1', 'input:url': 'https://example.invalid', 'input:date': '2027-01-15',
  'input:time': '10:30', 'input:datetime-local': '2027-01-15T10:30', 'input:month': '2027-01' })[kind] ?? 'Audit entry';

// The authenticated SSE stream keeps a connection open, so 'networkidle' never fires. Settle on a stable
// count of rendered controls and busy regions instead.
async function settle(page, limit = 5_000) {
  const snapshot = () => page.evaluate(() => document.querySelectorAll('button, a[href], input, select, textarea, [aria-busy=true], [role=progressbar]').length + ':' +
    document.querySelectorAll('[aria-busy=true], [role=progressbar]').length).catch(() => 'navigating');
  let last = await snapshot();
  for (let waited = 0, stable = 0; waited < limit && stable < 2; waited += 250) {
    await delay(250);
    const now = await snapshot();
    stable = now === last && !now.endsWith(':0') ? 0 : now === last ? stable + 1 : 0;
    last = now;
  }
}

async function probe(page, control, path) {
  const target = page.locator(`[data-audit-id="${control.id}"]`);
  const effects = [];
  const requests = [];
  const errors = [];
  const onRequest = (request) => { if (new URL(request.url()).pathname.startsWith('/api/') && request.method() !== 'GET') requests.push(request); };
  const onDialog = (dialog) => { effects.push('confirmation: ' + dialog.message().split('\n')[0].slice(0, 100)); void dialog.dismiss(); };
  const onPageError = (error) => errors.push(error.message.slice(0, 200));
  const onPopup = (popup) => { effects.push('opened window'); void popup.close(); };
  const onDownload = (download) => effects.push('download ' + download.suggestedFilename());
  // Pause before listening, so a late popup or download from the previous probe is not attributed to this one.
  await delay(300);
  page.on('request', onRequest); page.on('dialog', onDialog); page.on('pageerror', onPageError);
  page.on('popup', onPopup); page.on('download', onDownload);
  try {
    if (control.collapsed) {
      await target.evaluate((element) => { for (let node = element.closest('details'); node; node = node.parentElement?.closest('details')) node.open = true; });
      effects.push('opened its section');
    }
    const before = await page.evaluate(arm, control.id);
    if (control.kind === 'input:file') {
      await target.setInputFiles({ name: 'audit.png', mimeType: 'image/png', buffer: png });
      effects.push('file accepted');
    } else if (control.kind === 'select') {
      const values = await target.locator('option').evaluateAll((options) => options.filter((option) => !option.disabled).map((option) => option.value));
      const current = await target.inputValue();
      const next = values.find((value) => value !== current);
      if (next === undefined) effects.push('single option');
      else { await target.selectOption(next); if ((await target.inputValue()) === next) effects.push('selection accepted'); }
    } else if (control.kind === 'textarea' || /^input:(text|search|email|tel|number|password|url|date|time|datetime-local|month)$/.test(control.kind)) {
      await target.fill(sample(control.kind));
      if ((await target.inputValue()) === sample(control.kind)) effects.push('entry accepted');
    } else {
      // A skip link or other focus-revealed control is operated from the keyboard when a pointer cannot reach it.
      await target.click({ timeout: 4_000 }).catch(async () => {
        await target.focus();
        await page.keyboard.press('Enter');
        effects.push('operated from the keyboard');
      });
    }
    await settle(page, 3_000);
    const after = await page.evaluate(observe, control.id).catch(() => ({ url: page.url(), mutations: 0 }));
    if (after.url !== before.url) effects.push('navigated to ' + new URL(after.url).pathname + new URL(after.url).search);
    for (const field of ['expanded', 'selected', 'pressed', 'open', 'checked']) {
      if (after[field] !== undefined && after[field] !== before[field]) effects.push(`${field} ${before[field]} -> ${after[field]}`);
    }
    if (after.present === false && after.url === before.url) effects.push('replaced in place by ' + (after.focus ?? 'no focused element'));
    if (after.dialogs > before.dialogs) effects.push('dialog opened');
    if (after.alerts && after.alerts !== before.alerts) effects.push('announced: ' + after.alerts.slice(0, 120));
    if (after.invalidForm && control.submit) effects.push('form validation blocked submit');
    if (after.focus && after.focus !== before.focus && effects.every((effect) => ['operated from the keyboard', 'opened its section'].includes(effect))) effects.push('focus moved');
    if (after.mutations > 2 && effects.every((effect) => ['operated from the keyboard', 'opened its section'].includes(effect))) effects.push(`page changed (${after.mutations} DOM mutations)`);
    for (const request of requests) {
      const response = await request.response().catch(() => null);
      effects.push(`${request.method()} ${new URL(request.url()).pathname.replace(/[0-9a-f-]{20,}/g, '<id>')} ${response?.status() ?? 'no response'}`);
      if (response && response.status() >= 500) errors.push(`server ${response.status()} from ${request.method()} ${new URL(request.url()).pathname}`);
    }
  } catch (error) {
    errors.push(error.message.split('\n')[0].slice(0, 200));
  } finally {
    page.off('request', onRequest); page.off('dialog', onDialog); page.off('pageerror', onPageError);
    page.off('popup', onPopup); page.off('download', onDownload);
  }
  const external = control.href && /^(https?:|mailto:|tel:)/.test(control.href) && !control.href.startsWith(base);
  if (external && !effects.length) effects.push('external destination ' + control.href.slice(0, 80));
  const observed = effects.filter((effect) => !['operated from the keyboard', 'opened its section'].includes(effect));
  const disposition = errors.length ? 'FAILED' : observed.length ? 'VERIFIED' : 'NO OBSERVED EFFECT';
  return { path, ...pick(control), disposition, effects, errors };
}

const pick = ({ kind, label, occurrence, chrome, href }) => ({ kind, label, occurrence, chrome, ...(href ? { href } : {}) });

async function signIn(page, actor) {
  if (!actor.identity) return;
  await page.context().clearCookies();
  await page.goto(base + '/login');
  if (actor.staff) await page.getByRole('tab', { name: 'Staff member' }).click();
  await page.locator(actor.staff ? '#phone' : '#email').fill(actor.identity);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20_000 });
}

let openErrors = [];
async function open(page, actor, path) {
  openErrors = [];
  const onError = (error) => openErrors.push(error.message.split('\n')[0].slice(0, 200));
  // The app's error boundary catches render errors, so they surface only through its console report.
  const onConsole = async (message) => {
    if (message.type() !== 'error' || !message.text().startsWith('[flowdesk] render error')) return;
    const [, error] = message.args();
    openErrors.push('render error ' + String(await error?.evaluate((value) => value?.message ?? value).catch(() => message.text())).slice(0, 200));
  };
  page.on('pageerror', onError);
  page.on('console', onConsole);
  const load = async () => {
    await page.goto(base + path.replace('<customer>', customer.id));
    await page.locator('h1').first().waitFor({ state: 'attached', timeout: 8_000 }).catch(() => {});
    await settle(page);
  };
  await load();
  if (actor.identity && new URL(page.url()).pathname === '/login') {
    await delay(1_100);
    await signIn(page, actor);
    await load();
  }
  page.off('pageerror', onError);
  page.off('console', onConsole);
  return page.evaluate(enumerate);
}

const results = [];
const save = () => writeFile(out, JSON.stringify(results, null, 2) + '\n');
async function actorPage(actor, width) {
  const context = await browser.newContext({ viewport: { width, height: width > 800 ? 768 : 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.setDefaultNavigationTimeout(45_000);
  await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await signIn(page, actor);
  return page;
}

async function auditControls() {
  for (const actor of actors) {
    const page = await actorPage(actor, 1366);
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: width > 800 ? 768 : 844 });
      const chromeDone = new Set();
      // The narrow pass covers responsive navigation; page content is the same as the wide pass.
      for (const path of (width > 800 ? actor.routes : actor.routes.slice(0, 1)).filter((route) => !only || only.test(route))) {
        try {
        const listed = await open(page, actor, path);
        const access = await page.getByRole('heading', { name: 'Access restricted' }).count() ? 'restricted' : 'open';
        results.push({ type: 'route', role: actor.role, profile: actor.profile ?? null, width, path, access,
          finalPath: new URL(page.url()).pathname, controls: listed.length, ...(openErrors.length ? { error: 'uncaught: ' + openErrors[0] } : {}) });
        if (openErrors.length) process.exitCode = 1;
        for (const control of listed) {
          if (control.chrome && (width > 800 ? chromeDone.has(control.key + control.occurrence) : false)) continue;
          if (!control.chrome && width < 800) continue;
          if (control.chrome) chromeDone.add(control.key + control.occurrence);
          const fresh = await open(page, actor, path);
          const current = fresh.find((entry) => entry.key === control.key && entry.occurrence === control.occurrence) ??
            fresh.find((entry) => entry.kind === control.kind && entry.ordinal === control.ordinal && entry.chrome === control.chrome);
          const entry = { type: 'control', role: actor.role, profile: actor.profile ?? null, width };
          if (!current) results.push({ ...entry, path, ...pick(control), disposition: 'NOT REPRODUCIBLE', effects: [], errors: [] });
          else if (current.disabled) {
            results.push({ ...entry, path, ...pick(current), disposition: current.reason || current.submit ? 'INTENTIONALLY DISABLED' : 'DISABLED WITHOUT REASON',
              effects: [], errors: [], reason: current.reason ?? (current.submit ? 'submit is enabled once the form has a change' : null) });
          } else results.push({ ...entry, ...(await probe(page, current, path)) });
        }
        } catch (error) {
          results.push({ type: 'route', role: actor.role, profile: actor.profile ?? null, width, path, error: error.message.split('\n')[0] });
          process.exitCode = 1;
        }
        await save();
      }
      console.log(`[audit] ${actor.role}${actor.profile ? ' ' + actor.profile : ''} ${width}px done`);
    }
    await page.context().close();
  }
}

// 640 and 320 CSS pixels are the reflow widths of a 1280px window at 200% and 400% zoom (WCAG 1.4.10).
async function auditAccessibility() {
  assert.ok(process.env.B5_AXE, 'Set B5_AXE');
  for (const actor of actors) {
    // One signed-in context per actor, resized per width: sign-in is rate limited per caller.
    const page = await actorPage(actor, 1366);
    for (const width of [1366, 768, 390, 640, 320]) {
      await page.setViewportSize({ width, height: width > 800 ? 768 : 844 });
      for (const path of actor.routes.filter((route) => !only || only.test(route))) {
        await open(page, actor, path);
        const heading = page.locator('h1').first();
        const headingVisible = await heading.isVisible().catch(() => false);
        const overflow = await page.evaluate(() => {
          const main = document.querySelector('main');
          if (!(document.documentElement.scrollWidth > window.innerWidth + 1 || (main && main.scrollWidth > main.clientWidth + 1))) return false;
          // Report the measurements and the deepest unclipped elements past the viewport edge.
          const edge = window.innerWidth + 1;
          // Within main, compare against main's own edge; clipping scrollers inside main (tab strips) are excluded.
          const right = main ? main.getBoundingClientRect().right + 1 : edge;
          const clipped = (node) => { for (let up = node.parentElement; up && up !== main; up = up.parentElement) {
            if (getComputedStyle(up).overflowX !== 'visible' && up.getBoundingClientRect().right <= right) return true; } return false; };
          const past = (node) => node.getBoundingClientRect().right > (main?.contains(node) ? right : edge) && !clipped(node);
          const culprits = [...document.querySelectorAll('body *')].filter((node) => past(node) && ![...node.children].some(past)).slice(0, 4)
            .map((node) => node.tagName.toLowerCase() + (typeof node.className === 'string' && node.className ? '.' + node.className.trim().split(/\s+/).slice(0, 5).join('.') : '') +
              ' "' + (node.textContent ?? '').trim().slice(0, 30) + '" right=' + Math.round(node.getBoundingClientRect().right));
          const first = [...document.querySelectorAll('main *')].find(past);
          const chain = [];
          for (let up = first; up && up !== main; up = up.parentElement) chain.push(up.tagName.toLowerCase() + '.' + String(up.className).trim().split(/\s+/).slice(0, 3).join('.') + '=' + Math.round(up.getBoundingClientRect().width));
          return { document: document.documentElement.scrollWidth, viewport: window.innerWidth, main: main ? [main.scrollWidth, main.clientWidth] : null, culprits, chain };
        });
        await page.addScriptTag({ path: process.env.B5_AXE });
        const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }))
          .violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.slice(0, 5).map((node) => node.target.join(' ')) })));
        results.push({ type: 'accessibility', role: actor.role, profile: actor.profile ?? null, width, path,
          finalPath: new URL(page.url()).pathname, headingVisible, overflow, violations });
      }
      await save();
      console.log(`[a11y] ${actor.role}${actor.profile ? ' ' + actor.profile : ''} ${width}px done`);
    }
    await page.context().close();
  }
}

async function keyboardJourneys() {
  const step = async (journey, name, run) => {
    try { await run(); results.push({ type: 'keyboard', journey, step: name, passed: true }); }
    catch (error) { results.push({ type: 'keyboard', journey, step: name, passed: false, error: error.message.split('\n')[0] }); throw error; }
  };
  const focused = (page) => page.evaluate(() => {
    const element = document.activeElement;
    return { id: element?.id ?? '', text: (element?.getAttribute('aria-label') ?? element?.textContent ?? '').trim().replace(/\s+/g, ' ') };
  });
  const tabTo = async (page, matches, limit = 80) => {
    for (let index = 0; index < limit; index++) {
      await page.keyboard.press('Tab');
      if (matches(await focused(page))) return;
    }
    throw new Error('Keyboard focus never reached the target');
  };
  for (const actor of [actors[1], actors[5]]) {
    const journey = actor.staff ? 'delivery staff' : 'retail owner';
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    try {
      await page.goto(base + '/login');
      await step(journey, 'sign in with the keyboard only', async () => {
        if (actor.staff) {
          await tabTo(page, (element) => element.text === 'Owner' || element.text === 'Staff member');
          if ((await focused(page)).text !== 'Staff member') await page.keyboard.press('ArrowRight');
          await page.keyboard.press('Enter');
        }
        await tabTo(page, (element) => element.id === (actor.staff ? 'phone' : 'email'));
        await page.keyboard.type(actor.identity);
        await tabTo(page, (element) => element.id === 'password');
        await page.keyboard.type(password);
        await page.keyboard.press('Enter');
        await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20_000 });
      });
      // Recorded, not asserted: after the in-app sign-in, sequential focus continues from where the form was.
      await page.locator('main#main h1').first().waitFor();
      await page.keyboard.press('Tab');
      results.push({ type: 'observation', journey, check: 'first Tab after in-app sign-in', focused: (await focused(page)).text.slice(0, 60) });
      await step(journey, 'skip link is the first stop on a loaded page and moves focus to the main content', async () => {
        await page.reload();
        await page.locator('h1').first().waitFor();
        await page.keyboard.press('Tab');
        assert.equal((await focused(page)).text, 'Skip to content');
        await page.keyboard.press('Enter');
        assert.ok(await page.evaluate(() => Boolean(document.activeElement?.closest('main') || document.activeElement?.id === 'main')));
      });
      await step(journey, 'open Orders from the navigation', async () => {
        await tabTo(page, (element) => /^Orders\b/.test(element.text));
        await page.keyboard.press('Enter');
        await page.waitForURL((url) => url.pathname === '/orders');
      });
      if (!actor.staff) {
        await step(journey, 'open and close the new order dialog with focus returned', async () => {
          await page.locator('h1').first().waitFor();
          await tabTo(page, (element) => element.text === 'New order');
          await page.keyboard.press('Enter');
          await page.getByRole('dialog').waitFor();
          for (let index = 0; index < 40; index++) {
            await page.keyboard.press('Tab');
            assert.ok(await page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]'))), 'Focus left the open dialog');
          }
          await page.keyboard.press('Escape');
          await page.getByRole('dialog').waitFor({ state: 'detached' });
          // Radix returns focus to the trigger after the close animation frame.
          for (let attempt = 0; attempt < 20 && (await focused(page)).text !== 'New order'; attempt++) await delay(100);
          assert.equal((await focused(page)).text, 'New order', 'Focus did not return to New order');
        });
        // The resilience pass may already have marked this thread read, so toggle whichever action is offered.
        await step(journey, 'open a conversation and change its read state', async () => {
          await page.goto(base + '/messages');
          await page.locator('h1').first().waitFor();
          await tabTo(page, (element) => element.text.includes('Audit customer'));
          await page.keyboard.press('Enter');
          await page.getByText('Is the tracked item still available?', { exact: true }).waitFor();
          await tabTo(page, (element) => element.text === 'Mark read' || element.text === 'Mark unread');
          const next = (await focused(page)).text === 'Mark read' ? 'Mark unread' : 'Mark read';
          await page.keyboard.press('Enter');
          await page.getByRole('button', { name: next, exact: true }).waitFor();
        });
      } else {
        await step(journey, 'restricted page is announced without trapping focus', async () => {
          await page.goto(base + '/reports');
          await page.getByRole('heading', { name: 'Access restricted' }).waitFor();
          await tabTo(page, (element) => element.text.length > 0, 5);
        });
      }
    } catch {
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
}

// Throttled network (about 3G) and history navigation for the retail owner. Timings are single local samples, not capacity claims.
async function resilience() {
  const page = await actorPage(actors[1], 1366);
  const record = (check, passed, detail) => results.push({ type: 'resilience', check, passed, ...detail });
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 25_000 });
    for (const path of ['/dashboard', '/orders', '/messages?c=<customer>', '/payments?view=invoices']) {
      const started = Date.now();
      await page.goto(base + path.replace('<customer>', customer.id), { timeout: 60_000 });
      await page.locator('main h1').first().waitFor({ timeout: 60_000 });
      const headingMs = Date.now() - started;
      await settle(page, 60_000);
      const alerts = await page.locator('main [role=alert]').allTextContents();
      record('slow network ' + path, alerts.length === 0, { headingMs, settledMs: Date.now() - started, alerts });
    }
    const writes = [];
    page.on('request', (request) => { if (request.method() !== 'GET' && request.url().includes('/read-state')) writes.push(request); });
    await page.goto(base + '/messages?c=' + customer.id, { timeout: 60_000 });
    const region = page.getByRole('region', { name: 'Conversation assignment and read state' });
    const button = region.getByRole('button', { name: /^Mark (read|unread)$/ });
    await button.waitFor({ timeout: 60_000 });
    const label = await button.textContent();
    await button.click();
    await region.getByRole('button', { name: label === 'Mark read' ? 'Mark unread' : 'Mark read', exact: true }).waitFor({ timeout: 60_000 });
    record('slow network single read-state write', writes.length === 1, { writes: writes.length });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    const trail = [['/dashboard', 'dashboard'], ['/orders', 'orders'], ['/orders?view=board', 'orders board'], ['/messages?c=' + customer.id, 'thread']];
    for (const [path] of trail) { await page.goto(base + path); await page.locator('main h1').first().waitFor(); }
    const at = async () => { const url = new URL(page.url()); return url.pathname + url.search; };
    const expectations = [[-1, '/orders?view=board'], [-1, '/orders'], [-1, '/dashboard'], [1, '/orders'], [1, '/orders?view=board']];
    for (const [direction, expected] of expectations) {
      if (direction < 0) await page.goBack(); else await page.goForward();
      await page.locator('main h1').first().waitFor();
      const current = await at();
      const boardShown = await page.getByRole('region', { name: /board/i }).count().catch(() => 0);
      record(`history ${direction < 0 ? 'back' : 'forward'} to ${expected}`, current === expected, { current, boardShown });
    }
  } catch (error) {
    record('resilience run', false, { error: error.message.split('\n')[0] });
  } finally {
    await page.context().close();
  }
  if (results.some((entry) => entry.type === 'resilience' && !entry.passed)) process.exitCode = 1;
}

try {
  if (process.env.AUDIT_MODE === 'a11y') {
    await resilience();
    await keyboardJourneys();
    await auditAccessibility();
  } else await auditControls();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await save();
  const tally = (entries, field) => entries.reduce((total, entry) => ({ ...total, [field(entry)]: (total[field(entry)] ?? 0) + 1 }), {});
  console.log('[audit] controls ' + JSON.stringify(tally(results.filter((entry) => entry.type === 'control'), (entry) => entry.disposition)));
  const pages = results.filter((entry) => entry.type === 'accessibility');
  if (pages.length) console.log(`[a11y] ${pages.length} page samples; ${pages.filter((entry) => entry.violations.length).length} with Axe findings; ` +
    `${pages.filter((entry) => entry.overflow).length} with horizontal overflow; ${pages.filter((entry) => !entry.headingVisible).length} without a visible heading; ` +
    `keyboard ${JSON.stringify(tally(results.filter((entry) => entry.type === 'keyboard'), (entry) => entry.passed ? 'passed' : 'failed'))}; ` +
    `resilience ${JSON.stringify(tally(results.filter((entry) => entry.type === 'resilience'), (entry) => entry.passed ? 'passed' : 'failed'))}`);
  await browser.close();
  gateway.closeAllConnections();
  await new Promise((done) => gateway.close(done));
  const { outboundMessagesQueue } = await load('apps/api/dist/queues/outbound.queue.js');
  app.server.closeAllConnections();
  await app.close();
  await outboundMessagesQueue.close();
  await prisma.$disconnect();
  await stopSSEFanout();
  await disconnectRedis();
}
process.exit(process.exitCode ?? 0);
