import { describe, expect, it } from 'vitest';
import { clock } from './DayBoard';

describe('clock', () => {
  it('reads an instant as the shop wall clock, not the browser one', () => {
    expect(clock('2026-12-03T10:30:00Z', 'Africa/Accra')).toEqual({ date: '2026-12-03', minutes: 630, label: '10:30' });
    expect(clock('2026-12-03T23:30:00Z', 'Africa/Lagos')).toEqual({ date: '2026-12-04', minutes: 30, label: '00:30' });
  });
});
