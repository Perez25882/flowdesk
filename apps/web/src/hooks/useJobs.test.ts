import { describe, expect, it } from 'vitest';
import { dueLabel, quote, type JobType } from './useJobs';

const revamp: JobType = { id: 't', name: 'Wig revamp', description: null, aliases: [], active: true,
  options: [{ label: 'Full revamp', price: 250 }], turnarounds: [{ label: 'Express', days: 2, fee: 50 }] };
const now = new Date(2026, 11, 4, 18, 0);

describe('quote', () => {
  it('matches the API: option price plus fee, ready in the turnaround days', () => {
    expect(quote(revamp, 'Full revamp', 'Express', now)).toEqual({ price: 300, promisedAt: new Date(2026, 11, 6, 18, 0) });
    expect(quote(revamp, '', '', now)).toEqual({ price: null, promisedAt: null });
  });
});

describe('dueLabel', () => {
  it('counts calendar days, not hours', () => {
    expect(dueLabel(new Date(2026, 11, 4, 9, 0).toISOString(), now)).toEqual({ text: 'Due today', tone: 'soon' });
    expect(dueLabel(new Date(2026, 11, 5, 8, 0).toISOString(), now)).toEqual({ text: 'Due tomorrow', tone: 'soon' });
    expect(dueLabel(new Date(2026, 11, 2, 23, 0).toISOString(), now)).toEqual({ text: 'Overdue 2 days', tone: 'late' });
    expect(dueLabel(null, now)).toBeNull();
  });
});
