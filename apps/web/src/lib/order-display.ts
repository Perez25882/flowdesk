import type { OrderWithRelations } from '@/types/order';

export type PaymentTone = 'done' | 'pend' | 'canc';

const SHORT_METHOD: Record<string, string> = {
  MOMO_MTN: 'MoMo',
  MOMO_VODAFONE: 'Telecel',
  MOMO_AIRTELTIGO: 'AT Money',
  CASH: 'Cash',
  BANK_TRANSFER: 'Transfer',
  CARD: 'Card',
};

/**
 * The payment chip on an order row, as in the mocks: "Paid · MoMo", "Part paid", "Unpaid".
 * Voided payments do not count, and an order with no price yet is "No price yet", not unpaid.
 */
export function paymentChip(order: Pick<OrderWithRelations, 'totalAmount' | 'amountPaid' | 'payments' | 'status'>): { tone: PaymentTone; label: string } {
  const total = Number(order.totalAmount ?? 0);
  const live = (order.payments ?? []).filter((p) => !p.voidedAt);
  const paid = order.amountPaid !== undefined ? Number(order.amountPaid) : live.reduce((sum, p) => sum + Number(p.amount), 0);
  if (total <= 0) return { tone: 'canc', label: 'No price yet' };
  if (paid >= total) {
    const method = live[live.length - 1]?.method;
    const short = method ? SHORT_METHOD[method] : undefined;
    return { tone: 'done', label: short ? `Paid · ${short}` : 'Paid' };
  }
  if (paid > 0) return { tone: 'pend', label: 'Part paid' };
  return { tone: 'canc', label: 'Unpaid' };
}

/** "Kente tote, Beaded earrings ×2": the line under the customer's name. */
export function itemsLine(items: { description: string; quantity: number }[]): string {
  return items.map((i) => (i.quantity > 1 ? `${i.description} ×${i.quantity}` : i.description)).join(', ');
}

/** When an order came in, as the mocks write it: { time: "08:20", day: "Today" | "Yesterday" | "3 Dec" }. */
export function placedAt(iso: string, now: Date = new Date()): { time: string; day: string } {
  const at = new Date(iso);
  const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (at.toDateString() === now.toDateString()) return { time, day: 'Today' };
  if (at.toDateString() === yesterday.toDateString()) return { time, day: 'Yesterday' };
  return { time, day: at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
}
