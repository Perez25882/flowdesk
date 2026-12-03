import { describe, expect, it } from 'vitest';
import { itemsLine, paymentChip, placedAt } from './order-display';

const pay = (amount: number, method: string, voidedAt: string | null = null) =>
  ({ id: method + amount, amount, method, confidence: 'GATEWAY_CONFIRMED' as never, voidedAt });

describe('paymentChip', () => {
  it('names the method of a fully paid order', () => {
    expect(paymentChip({ status: 'PENDING', totalAmount: 260, payments: [pay(260, 'MOMO_MTN')] })).toEqual({ tone: 'done', label: 'Paid · MoMo' });
  });
  it('ignores voided payments', () => {
    expect(paymentChip({ status: 'PENDING', totalAmount: 260, payments: [pay(260, 'CASH', '2026-12-01')] })).toEqual({ tone: 'canc', label: 'Unpaid' });
  });
  it('says part paid when some money is in', () => {
    expect(paymentChip({ status: 'PENDING', totalAmount: 260, amountPaid: 100 }).label).toBe('Part paid');
  });
  it('does not call an unpriced order unpaid', () => {
    expect(paymentChip({ status: 'PENDING', totalAmount: 0 }).label).toBe('No price yet');
  });
});

describe('itemsLine', () => {
  it('marks quantities above one', () => {
    expect(itemsLine([{ description: 'Leather sandals', quantity: 2 }, { description: 'Head wrap', quantity: 1 }])).toBe('Leather sandals ×2, Head wrap');
  });
});

describe('placedAt', () => {
  const now = new Date(2026, 11, 3, 12, 0);
  it('says today with the time', () => {
    expect(placedAt(new Date(2026, 11, 3, 8, 20).toISOString(), now)).toEqual({ time: '08:20', day: 'Today' });
  });
  it('says yesterday across a month boundary', () => {
    expect(placedAt(new Date(2026, 10, 30, 9, 0).toISOString(), new Date(2026, 11, 1, 10, 0)).day).toBe('Yesterday');
  });
  it('gives a short date for older orders', () => {
    expect(placedAt(new Date(2026, 10, 20, 9, 0).toISOString(), now).day).toBe('20 Nov');
  });
});
