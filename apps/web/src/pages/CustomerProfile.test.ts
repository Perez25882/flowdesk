import { describe, expect, it } from 'vitest';
import { monthlySpend } from './CustomerProfile';

const order = (createdAt: string, totalAmount: number, status = 'FULFILLED') =>
  ({ id: createdAt, referenceNumber: '1', status, totalAmount, createdAt });

describe('monthlySpend', () => {
  it('sums the last six calendar months and skips cancelled orders', () => {
    const now = new Date(2026, 11, 3);
    const months = monthlySpend([
      order('2026-11-24T09:00:00', 540), order('2026-11-02T09:00:00', 60),
      order('2026-09-14T09:00:00', 320), order('2026-07-01T09:00:00', 150, 'CANCELLED'),
      order('2026-05-30T09:00:00', 999),
    ], now);
    expect(months.map((m) => m.label)).toEqual(['JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']);
    expect(months.map((m) => m.total)).toEqual([0, 0, 320, 0, 600, 0]);
  });
});
