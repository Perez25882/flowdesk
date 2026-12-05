import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { CUSTOMER_TEMPLATES } from '../../services/notifications/customer-notifications.js';
import { OWNER_TEMPLATES } from '../../services/notifications/owner-notifications.js';
import { loadTenantCredentials } from '../../services/whatsapp/client.js';

/**
 * Flowdesk's message templates, put on each shop's own WhatsApp account.
 *
 * A template belongs to one WhatsApp Business Account, and every shop connects
 * its own, so no shop can use a template another shop's account holds. Without
 * them, order updates, "your item is ready" and the owner's own alerts fail at
 * Meta once the person has been quiet for 24 hours. So Flowdesk submits any that are missing, with the
 * access the shop granted at Embedded Signup, and records what Meta says.
 */

/** Meta's word for each template (APPROVED, PENDING, REJECTED, PAUSED…), or ours: NOT_CREATED. */
export interface TemplateVerdict {
  status: string;
  reason: string | null;
}
export type TemplateVerdicts = Record<string, TemplateVerdict>;

/** Meta will not review a template without an example value for each variable. */
const SAMPLES: Record<string, string> = {
  name: 'Ama',
  ref: 'FD-1042',
  business: 'Adjoa Beauty',
  amount: '150.00',
  reason: 'The item is out of stock.',
  details: 'Sent with Kofi Express.',
};

/** Example values for the owner alerts, in placeholder order. */
const OWNER_SAMPLES: Record<keyof typeof OWNER_TEMPLATES, string[]> = {
  new_order: ['FD-1042', 'Adjoa Beauty', 'Ama', '150.00', '2'],
  low_stock: ['Adjoa Beauty', 'Bridal lashes', '3', '5', '2'],
  payment: ['150.00', 'Adjoa Beauty', 'Ama', 'FD-1042', '2'],
};

export interface ManagedTemplate { name: string; language: string; body: string; examples: string[] }

/** Every template Flowdesk sends from a shop's number, in the order Settings lists them. */
export const MANAGED_TEMPLATES: ManagedTemplate[] = [
  ...Object.values(CUSTOMER_TEMPLATES).map(({ name, language, body, variables }) => (
    { name, language, body, examples: variables.map((variable) => SAMPLES[variable] ?? variable) })),
  ...(Object.keys(OWNER_TEMPLATES) as Array<keyof typeof OWNER_TEMPLATES>).map((kind) => (
    { ...OWNER_TEMPLATES[kind], examples: OWNER_SAMPLES[kind] })),
];

const RECHECK_AFTER_MS = 6 * 3_600_000;
const TICK_MS = 5 * 60_000;
const SHOPS_PER_TICK = 5;
const MAX_PAGES = 10;

type Fetch = typeof fetch;

export function templateRequest(template: ManagedTemplate): Record<string, unknown> {
  return {
    name: template.name,
    language: template.language,
    category: 'UTILITY',
    components: [{
      type: 'BODY',
      text: template.body,
      example: { body_text: [template.examples] },
    }],
  };
}

interface MetaTemplate { name: string; language: string; status: string; category?: string; rejected_reason?: string }
interface MetaError { error?: { message?: string; error_user_msg?: string } }

function verdictOf(found: MetaTemplate): TemplateVerdict {
  if (found.rejected_reason && found.rejected_reason !== 'NONE') return { status: found.status, reason: found.rejected_reason };
  // Meta may refile a utility template as marketing, which costs more and needs opt-in.
  if (found.category && found.category !== 'UTILITY') return { status: found.status, reason: `Meta filed it as ${found.category}` };
  return { status: found.status, reason: null };
}

async function listTemplates(wabaId: string, token: string, fetchImpl: Fetch): Promise<Map<string, MetaTemplate>> {
  const found = new Map<string, MetaTemplate>();
  const first = new URL(`https://graph.facebook.com/${env.META_API_VERSION}/${wabaId}/message_templates`);
  first.searchParams.set('fields', 'name,language,status,category,rejected_reason');
  first.searchParams.set('limit', '100');
  let next: string | undefined = first.toString();
  for (let page = 0; next && page < MAX_PAGES; page += 1) {
    const response = await fetchImpl(next, { headers: { Authorization: `Bearer ${token}` }, redirect: 'error', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Listing templates failed with ${response.status}`);
    const body = await response.json() as { data?: MetaTemplate[]; paging?: { next?: string } };
    for (const item of body.data ?? []) found.set(`${item.name}:${item.language}`, item);
    // Only ever send the token back to Meta.
    next = body.paging?.next?.startsWith('https://graph.facebook.com/') ? body.paging.next : undefined;
  }
  return found;
}

async function createTemplate(wabaId: string, token: string, template: ManagedTemplate, fetchImpl: Fetch): Promise<TemplateVerdict> {
  const response = await fetchImpl(`https://graph.facebook.com/${env.META_API_VERSION}/${wabaId}/message_templates`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(templateRequest(template)),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json().catch(() => ({})) as { status?: string; category?: string } & MetaError;
  if (!response.ok) {
    return { status: 'NOT_CREATED', reason: body.error?.error_user_msg ?? body.error?.message ?? `Meta answered ${response.status}` };
  }
  return verdictOf({ name: template.name, language: template.language, status: body.status ?? 'PENDING', ...(body.category ? { category: body.category } : {}) });
}

/**
 * Submits whichever Flowdesk templates the shop's account lacks and records
 * Meta's verdict on all of them. Returns null when the shop has no WhatsApp
 * account Flowdesk can manage (not connected, or connected by hand without one).
 */
export async function syncCustomerTemplates(businessId: string, fetchImpl: Fetch = fetch): Promise<TemplateVerdicts | null> {
  const business = await prisma.business.findUnique({ where: { id: businessId }, select: { waWabaId: true } });
  const wabaId = business?.waWabaId;
  if (!wabaId || !/^\d+$/.test(wabaId)) return null;
  const credentials = await loadTenantCredentials(businessId);
  if (!credentials) return null;

  const existing = await listTemplates(wabaId, credentials.accessToken, fetchImpl);
  const verdicts: TemplateVerdicts = {};
  for (const template of MANAGED_TEMPLATES) {
    const found = existing.get(`${template.name}:${template.language}`);
    verdicts[template.name] = found ? verdictOf(found) : await createTemplate(wabaId, credentials.accessToken, template, fetchImpl);
  }
  // Only if the shop still has the account these verdicts are about.
  await prisma.business.updateMany({
    where: { id: businessId, waWabaId: wabaId },
    data: { waTemplates: verdicts as unknown as Prisma.InputJsonValue, waTemplatesCheckedAt: new Date() },
  });
  logger.info({ businessId, statuses: Object.values(verdicts).map((v) => v.status) }, 'WhatsApp templates checked');
  return verdicts;
}

/** Runs the sync for a shop without holding up the caller. */
export function syncCustomerTemplatesSoon(businessId: string): void {
  void syncCustomerTemplates(businessId).catch((error: unknown) => {
    logger.warn({ businessId, error }, 'WhatsApp template sync failed; the periodic check will retry');
  });
}

/** Rechecks a few shops at a time, so approvals and rejections reach Settings. */
export async function syncDueTemplates(now = new Date()): Promise<number> {
  const stale = new Date(+now - RECHECK_AFTER_MS);
  const due = await prisma.business.findMany({
    where: {
      waWabaId: { not: null }, waAccessToken: { not: null },
      OR: [{ waTemplatesCheckedAt: null }, { waTemplatesCheckedAt: { lte: stale } }],
    },
    select: { id: true, waTemplatesCheckedAt: true },
    orderBy: { waTemplatesCheckedAt: { sort: 'asc', nulls: 'first' } },
    take: SHOPS_PER_TICK,
  });
  let checked = 0;
  for (const shop of due) {
    // Claim it, so two instances do not submit the same templates twice.
    const claimed = await prisma.business.updateMany({
      where: { id: shop.id, waTemplatesCheckedAt: shop.waTemplatesCheckedAt }, data: { waTemplatesCheckedAt: now },
    });
    if (!claimed.count) continue;
    await syncCustomerTemplates(shop.id).catch((error: unknown) => {
      logger.warn({ businessId: shop.id, error }, 'WhatsApp template sync failed; will retry later');
    });
    checked += 1;
  }
  return checked;
}

export function startTemplateSync(): () => Promise<void> {
  let active: Promise<unknown> | undefined;
  const timer = setInterval(() => {
    if (!active) active = syncDueTemplates().catch(() => logger.warn('WhatsApp template check will retry'))
      .finally(() => { active = undefined; });
  }, TICK_MS);
  timer.unref();
  return async () => { clearInterval(timer); await active; };
}
