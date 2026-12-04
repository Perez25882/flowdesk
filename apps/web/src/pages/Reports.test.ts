import { describe, expect, it } from 'vitest';
import { axis, change } from './Reports';

describe('reports helpers', () => {
  it('rounds the change and has none without a previous period', () => {
    expect(change(118, 100)).toBe(18);
    expect(change(90, 100)).toBe(-10);
    expect(change(50, 0)).toBeNull();
  });

  it('spreads axis labels from the first date to the last', () => {
    const dates = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'];
    expect(axis(dates, 3)).toEqual(['1 NOV', '3 NOV', '5 NOV']);
    expect(axis(['2026-11-01'], 3)).toEqual(['1 NOV']);
  });
});
