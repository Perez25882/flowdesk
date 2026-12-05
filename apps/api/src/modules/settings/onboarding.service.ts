import { prisma } from '../../config/database.js';
import { env, features } from '../../config/env.js';
import { hasGroundableFacts, type BusinessProfile, type Offering } from '@flowdesk/shared';
import { ConflictError, NotFoundError } from '../../utils/errors.js';
import { profiles } from '../workflows/workflow.contract.js';

type Profile = typeof profiles[number];
type ProviderState = 'NOT_CONFIGURED' | 'INCOMPLETE' | 'LOCAL_VALIDATION' | 'VERIFICATION_PENDING' | 'VERIFIED' | 'ERROR' | 'DISABLED';
type StepId = 'profile' | 'shop' | 'facts' | 'catalogue' | 'hours' | 'policies' | 'team' | 'whatsapp' | 'payouts' | 'assistant';
type Step = { id: StepId; title: string; why: string; done: boolean; blocking: boolean; href: string };
interface OnboardingState {
  profile: Profile | null;
  profileRevision: number;
  steps: Step[];
  completed: number;
  total: number;
  ready: boolean;
  providers: { whatsapp: ProviderState; payments: ProviderState };
}

export async function saveSetupProfile(businessId: string, profile: Profile, revision: number): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const [business] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM businesses WHERE id = ${businessId}
      AND active AND "deletedAt" IS NULL AND "deactivatedAt" IS NULL AND "suspendedAt" IS NULL FOR NO KEY UPDATE`;
    if (!business) throw new NotFoundError('Business not found');
    const saved = revision === 0
      ? await tx.workflowSettings.createMany({ data: { businessId, profile, enabled: false, supportMode: 'OWNER_REVIEW' }, skipDuplicates: true })
      : await tx.workflowSettings.updateMany({ where: { businessId, revision }, data: { profile, revision: { increment: 1 } } });
    if (!saved.count) throw new ConflictError('Your business setup changed. Refresh before saving.');
    if (profile === 'APPOINTMENT' || profile === 'PROFESSIONAL_SERVICES') {
      // Once the owner has chosen blocks, those decide whether bookings are on.
      await tx.business.updateMany({ where: { id: businessId, offerings: { isEmpty: true } }, data: { bookingsEnabled: true } });
    }
  });
}

/** Stores the blocks the owner chose; bookings are on exactly when APPOINTMENTS is one of them. */
export async function saveOfferings(businessId: string, offerings: Offering[]): Promise<void> {
  const saved = await prisma.business.updateMany({
    where: { id: businessId, active: true, deletedAt: null, deactivatedAt: null, suspendedAt: null },
    data: { offerings, bookingsEnabled: offerings.includes('APPOINTMENTS') },
  });
  if (!saved.count) throw new NotFoundError('Business not found');
}

export async function getOnboardingState(businessId: string): Promise<OnboardingState> {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { name: true, ownerName: true, waPhoneNumberId: true, waAccessToken: true, waWebhookVerified: true,
      waConnectionState: true, waConnectionCheckedAt: true, waDisplayNumber: true,
      businessProfile: true, catalogueMode: true, paystackSubaccountCode: true, payoutConnectedAt: true, offerings: true,
      workflowSettings: { select: { profile: true, revision: true, enabled: true } },
      serviceSettings: { select: { enabled: true } }, commercePolicy: { select: { enabled: true } } },
  });
  if (!business) throw new NotFoundError('Business not found');
  const profile = (business.workflowSettings?.profile ?? null) as Profile | null;
  // Chosen blocks decide what to set up; without them, the profile decides exactly as before.
  const blocks = business.offerings as Offering[];
  const books = blocks.length > 0 ? blocks.includes('APPOINTMENTS') : profile === 'APPOINTMENT' || profile === 'PROFESSIONAL_SERVICES';
  const sells = !books || blocks.includes('SELL') || blocks.includes('QUOTES');
  const service = books && !sells;
  const phone = business.waPhoneNumberId;
  const hasMeta = Boolean(phone && business.waAccessToken);
  const [products, services, staff, inbound, paystack] = await Promise.all([
    sells ? prisma.product.count({ where: { businessId, active: true, deletedAt: null } }) : 0,
    books ? prisma.service.count({ where: { businessId, active: true, deletedAt: null, bookingRevision: { gt: 0 } } }) : 0,
    prisma.staff.count({ where: { businessId, active: true, inviteAcceptedAt: { not: null } } }),
    hasMeta && env.NODE_ENV === 'production' && phone
      ? prisma.$queryRaw<{ id: string }[]>`SELECT r.id FROM whatsapp_text_receipts r
        JOIN whatsapp_phone_ownership o ON o.id = r."ownershipId" AND o."businessId" = r."businessId"
        WHERE r."businessId" = ${businessId} AND r."phoneNumberId" = ${phone} AND o."phoneNumberId" = ${phone}
          AND o."endedAt" IS NULL AND r.kind = 'TEXT' AND r.status = 'COMPLETED' LIMIT 1` : null,
    features.billing && env.NODE_ENV === 'production' && business.payoutConnectedAt
      ? prisma.paystackSettlement.findFirst({ where: { request: { businessId }, createdAt: { gte: business.payoutConnectedAt } }, select: { id: true } }) : null,
  ]);
  const whatsapp: ProviderState = business.waConnectionState === 'TOKEN_INVALID' || business.waConnectionState === 'NUMBER_UNAVAILABLE' ? 'ERROR'
    : !hasMeta ? (phone || business.waAccessToken ? 'INCOMPLETE' : features.whatsapp ? 'NOT_CONFIGURED' : 'DISABLED')
      : env.NODE_ENV !== 'production' && business.waDisplayNumber && business.waConnectionCheckedAt ? 'LOCAL_VALIDATION'
        : business.waWebhookVerified && business.waConnectionState === 'ACTIVE' && business.waDisplayNumber &&
          business.waConnectionCheckedAt && inbound?.length ? 'VERIFIED' : 'VERIFICATION_PENDING';
  const payments: ProviderState = !features.billing ? 'DISABLED' : !business.paystackSubaccountCode ? 'NOT_CONFIGURED'
    : env.NODE_ENV !== 'production' && business.payoutConnectedAt ? 'LOCAL_VALIDATION'
      : paystack && env.PAYSTACK_SECRET_KEY?.startsWith('sk_live_') ? 'VERIFIED' : 'VERIFICATION_PENDING';
  const providerDone = (state: ProviderState) => state === 'VERIFIED' || state === 'DISABLED';
  const productsDone = products > 0 || business.catalogueMode === 'ENQUIRY_LED';
  const serviceSetup = '/bookings?view=operations#service-setup';
  const steps: Step[] = [
    { id: 'profile', title: 'Choose how you work', why: 'Show the workspaces your business uses.', done: Boolean(profile), blocking: true, href: '/setup#profile' },
    { id: 'shop', title: 'Confirm business details', why: 'Use your existing business name and contact details.', done: Boolean(business.name.trim() && business.ownerName.trim()), blocking: true, href: '/settings?section=business' },
    { id: 'catalogue', title: books && sells ? 'Add products and services' : books ? 'Add services and prices' : 'Add products and prices',
      why: books && sells ? 'Give your team current prices, stock and service durations.' : books ? 'Customers book at a configured price and duration.' : 'Give your team current prices and stock.',
      done: (!sells || productsDone) && (!books || services > 0), blocking: true, href: sells && !productsDone ? '/products' : books ? serviceSetup : '/products' },
    ...(books ? [{ id: 'hours' as const, title: 'Set business hours and time zone', why: 'Record the hours, limits and policies your team uses.',
      done: business.serviceSettings?.enabled === true, blocking: true, href: serviceSetup }] : []),
    ...(sells ? [{ id: 'facts' as const, title: 'Set hours and customer terms', why: 'Record the hours, limits and policies your team uses.',
      done: hasGroundableFacts(business.businessProfile as BusinessProfile | null), blocking: false, href: '/settings?section=assistant' }] : []),
    { id: 'policies', title: service ? 'Review deposits and booking rules' : 'Review checkout and fulfillment',
      why: 'Choose how work is confirmed and paid for.', done: service ? services > 0 : business.commercePolicy?.enabled === true,
      blocking: false, href: service ? serviceSetup : '/orders?workspace=quotes' },
    { id: 'team', title: 'Invite your team', why: 'Invite staff when you are ready to assign work.', done: staff > 0, blocking: false, href: '/staff' },
    { id: 'assistant', title: 'Choose assistant permissions', why: 'Control when FlowDesk tracks requests and when a person reviews them.',
      done: business.workflowSettings?.enabled === true, blocking: false, href: '/dashboard?view=work' },
    { id: 'whatsapp', title: 'Customer messaging', why: 'Provider setup is separate from using your local workspace.', done: providerDone(whatsapp), blocking: false, href: '/settings?section=business' },
    { id: 'payouts', title: 'Online payments', why: 'Review the provider setup and its verification status.', done: providerDone(payments), blocking: false, href: '/settings?section=payouts' },
  ];
  return { profile, profileRevision: business.workflowSettings?.revision ?? 0, steps,
    completed: steps.filter(({ done }) => done).length, total: steps.length,
    ready: steps.every(({ blocking, done }) => !blocking || done), providers: { whatsapp, payments } };
}
