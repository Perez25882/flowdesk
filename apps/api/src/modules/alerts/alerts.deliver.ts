import webpush from 'web-push';
import { prisma } from '../../config/database.js';
import { env, features } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { redis } from '../../config/redis.js';
import { sendOwnerAlertEmail } from '../../services/email/transactional.js';
import type { OwnerAlertJobData } from './alerts.queue.js';
import { renderAlert, wantsAlert, type Alert } from './alerts.render.js';

const PUSH_TTL_SECONDS = 6 * 60 * 60;
// shortcut: one email per kind per 10 minutes, the rest only on the phone; a digest would need its own schedule.
const EMAIL_QUIET_SECONDS = 10 * 60;

if (features.push) webpush.setVapidDetails(env.VAPID_SUBJECT!, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);

/** Sends to every phone the owner turned alerts on for. Returns how many took it. */
export async function pushToDevices(businessId: string, alert: Alert): Promise<number> {
  if (!features.push) return 0;
  const devices = await prisma.pushSubscription.findMany({ where: { businessId } });
  const payload = JSON.stringify(alert);
  const results = await Promise.all(devices.map(async (device) => {
    try {
      await webpush.sendNotification({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } }, payload,
        { TTL: PUSH_TTL_SECONDS, urgency: 'high' });
      return true;
    } catch (error: unknown) {
      const status = (error as { statusCode?: number }).statusCode;
      // The phone unsubscribed or the browser was reset: this address will never work again.
      if (status === 404 || status === 410) await prisma.pushSubscription.deleteMany({ where: { id: device.id } });
      else logger.warn({ businessId, status }, 'Phone alert was not accepted');
      return false;
    }
  }));
  return results.filter(Boolean).length;
}

async function emailOwner(business: { id: string; name: string; email: string | null }, kind: string, alert: Alert): Promise<boolean> {
  if (!business.email || !features.email) return false;
  if (kind !== 'test') {
    const fresh = await redis.set(`owner-alert-email:${business.id}:${kind}`, '1', 'EX', EMAIL_QUIET_SECONDS, 'NX');
    if (fresh !== 'OK') return false;
  }
  return sendOwnerAlertEmail(business.email, business.name, alert);
}

export async function deliverOwnerAlert({ businessId, kind, refId }: OwnerAlertJobData): Promise<{ pushed: number; emailed: boolean } | null> {
  const business = await prisma.business.findUnique({ where: { id: businessId }, select: { id: true, name: true, email: true, alertByEmail: true,
    notifyOnNewOrder: true, notifyOnBooking: true, notifyOnNeedsYou: true, notifyOnPayment: true, notifyOnLowStock: true } });
  if (!business || !wantsAlert(business, kind)) return null;
  const alert = await renderAlert(businessId, kind, refId);
  if (!alert) return null;
  // Push and email fail on their own: a broken phone subscription must not stop the email.
  const [pushed, emailed] = await Promise.all([
    pushToDevices(businessId, alert),
    business.alertByEmail ? emailOwner(business, kind, alert) : Promise.resolve(false),
  ]);
  return { pushed, emailed };
}
