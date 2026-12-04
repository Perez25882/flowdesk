import { prisma } from '../../config/database.js';

export const ALERT_KINDS = ['new_order', 'new_booking', 'needs_you', 'payment', 'low_stock', 'test'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

export interface Alert {
  title: string;
  body: string;
  /** A page in the web app, opened when the owner taps the alert. */
  link: string;
  /** Alerts with the same tag replace each other on the phone instead of piling up. */
  tag: string;
}

/** Thrown when the record is not visible yet, so the queue retries a little later. */
export class AlertSubjectMissing extends Error {}

type AlertPreferences = {
  notifyOnNewOrder: boolean;
  notifyOnBooking: boolean;
  notifyOnNeedsYou: boolean;
  notifyOnPayment: boolean;
  notifyOnLowStock: boolean;
};

/** The owner's own switches in Settings decide which kinds reach them at all. */
export function wantsAlert(prefs: AlertPreferences, kind: AlertKind): boolean {
  switch (kind) {
    case 'new_order': return prefs.notifyOnNewOrder;
    case 'new_booking': return prefs.notifyOnBooking;
    case 'needs_you': return prefs.notifyOnNeedsYou;
    case 'payment': return prefs.notifyOnPayment;
    case 'low_stock': return prefs.notifyOnLowStock;
    case 'test': return true;
  }
}

const money = (value: unknown) => `GHS ${Number(value).toFixed(2)}`;
const qty = (value: unknown) => Number(value).toFixed(3).replace(/\.?0+$/, '');
const snippet = (text: string, max = 120) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

export function bookingTime(at: Date, timeZone = 'Africa/Accra'): string {
  return at.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone });
}

/**
 * The words of one alert, read fresh from the record it is about. Returns null
 * when the alert no longer makes sense (a refund, stock already refilled), and
 * throws {@link AlertSubjectMissing} when the record is not there yet.
 */
export async function renderAlert(businessId: string, kind: AlertKind, refId: string): Promise<Alert | null> {
  switch (kind) {
    case 'new_order': {
      const order = await prisma.order.findFirst({ where: { id: refId, businessId },
        select: { referenceNumber: true, totalAmount: true, customer: { select: { name: true } } } });
      if (!order) throw new AlertSubjectMissing(kind);
      return { title: `New order ${order.referenceNumber}`, body: `${order.customer?.name ?? 'A customer'} · ${money(order.totalAmount)}`,
        link: `/orders?order=${refId}`, tag: `order-${refId}` };
    }
    case 'payment': {
      const payment = await prisma.payment.findFirst({ where: { id: refId, businessId },
        select: { amount: true, direction: true, customer: { select: { name: true } }, order: { select: { referenceNumber: true } } } });
      if (!payment) throw new AlertSubjectMissing(kind);
      if (payment.direction !== 'IN') return null;
      const from = payment.customer?.name ? `From ${payment.customer.name}` : 'Payment recorded';
      return { title: `${money(payment.amount)} came in`, body: payment.order ? `${from} for order ${payment.order.referenceNumber}` : from,
        link: '/payments', tag: `payment-${refId}` };
    }
    case 'low_stock': {
      const movement = await prisma.stockMovement.findFirst({ where: { id: refId, businessId },
        select: { product: { select: { id: true, name: true, unit: true, stockQuantity: true, reorderThreshold: true } } } });
      if (!movement) throw new AlertSubjectMissing(kind);
      const p = movement.product;
      if (Number(p.reorderThreshold) <= 0 || Number(p.stockQuantity) > Number(p.reorderThreshold)) return null;
      return { title: `${p.name} is running low`, body: `${qty(p.stockQuantity)} ${p.unit} left. You asked to know at ${qty(p.reorderThreshold)}.`,
        link: '/products', tag: `stock-${p.id}` };
    }
    case 'needs_you': {
      const message = await prisma.message.findFirst({ where: { id: refId, businessId },
        select: { body: true, customerId: true, customer: { select: { name: true, waNumber: true } } } });
      if (!message) throw new AlertSubjectMissing(kind);
      const who = message.customer?.name ?? message.customer?.waNumber ?? 'A customer';
      return { title: `${who} needs you`, body: message.body ? `“${snippet(message.body)}”` : 'They sent something the assistant should not answer alone.',
        link: message.customerId ? `/messages?c=${message.customerId}` : '/messages?filter=needs_you', tag: `chat-${message.customerId ?? refId}` };
    }
    case 'new_booking': {
      const appointment = await prisma.appointment.findFirst({ where: { id: refId, businessId },
        select: { reference: true, startsAt: true, service: { select: { name: true } }, customer: { select: { name: true, waNumber: true } } } });
      if (!appointment) throw new AlertSubjectMissing(kind);
      return { title: `New booking: ${appointment.service.name}`,
        body: `${appointment.customer.name ?? appointment.customer.waNumber} · ${bookingTime(appointment.startsAt)}`,
        link: '/bookings', tag: `booking-${refId}` };
    }
    case 'test':
      return { title: 'Alerts are on', body: 'This is how Flowdesk will tell you when something needs you.', link: '/settings', tag: 'test' };
  }
}
