import { describe, expect, it, vi } from 'vitest';

// Pure helpers under test; the module reaches for Prisma and Redis at import time.
vi.mock('../src/config/database.js', () => ({ prisma: {} }));
vi.mock('../src/config/redis.js', () => ({ redis: {}, redisSubscriber: {}, rateLimitRedis: {}, sseSubscriber: {} }));
vi.mock('../src/services/notifications/customer-notifications.js', () => ({ notifyJobReady: vi.fn() }));

const { NEXT_STATUS, quoteJob } = await import('../src/modules/jobs/jobs.service.js');
const { jobAmounts, renderJobPriceList, renderOpenJobs, readList } = await import('../src/modules/jobs/jobs.context.js');
const { PriceOptionSchema } = await import('../src/modules/jobs/jobs.schema.js');
const { buildEvidenceSet } = await import('../src/services/assistant/evidence.js');
const { validateGrounding } = await import('../src/services/assistant/grounding.js');

const revamp = {
  options: [{ label: 'Wash only', price: 80 }, { label: 'Full revamp', price: 250 }],
  turnarounds: [{ label: 'Standard', days: 5, fee: 0 }, { label: 'Express', days: 2, fee: 50.5 }],
};
const now = new Date('2026-12-04T10:00:00Z');

describe('quoteJob', () => {
  it('adds the turnaround fee to the option price and sets the ready date', () => {
    expect(quoteJob(revamp, 'Full revamp', 'Express', now)).toEqual({ price: 300.5, promisedAt: new Date('2026-12-06T10:00:00Z') });
    expect(quoteJob(revamp, 'Wash only', null, now)).toEqual({ price: 80, promisedAt: null });
    expect(quoteJob(null, null, null, now)).toEqual({ price: null, promisedAt: null });
  });

  it('refuses a choice that is not on the price list', () => {
    expect(() => quoteJob(revamp, 'Dye', null, now)).toThrow('not on this price list');
    expect(() => quoteJob(null, null, 'Express', now)).toThrow('not on this price list');
  });
});

describe('job status', () => {
  it('ends at collected or cancelled, and lets ready step back', () => {
    expect(NEXT_STATUS.COLLECTED).toEqual([]);
    expect(NEXT_STATUS.CANCELLED).toEqual([]);
    expect(NEXT_STATUS.READY).toContain('IN_PROGRESS');
    expect(NEXT_STATUS.RECEIVED).not.toContain('COLLECTED');
  });
});

describe('assistant text', () => {
  it('lists the price list the way a customer would hear it', () => {
    expect(renderJobPriceList([{ name: 'Wig revamp', description: null, aliases: ['wig wash'], ...revamp }])).toBe(
      '- Wig revamp (also called: wig wash)\n  Prices: Wash only GHS 80.00; Full revamp GHS 250.00\n  Ready in: Standard 5 days; Express 2 days (+GHS 50.50)');
  });

  it('says where each of the customer\'s jobs is', () => {
    expect(renderOpenJobs([
      { reference: 'FD-J0001', description: 'Bone straight wig', status: 'IN_PROGRESS', promisedAt: new Date('2026-12-09T10:00:00Z') },
      { reference: 'FD-J0002', description: 'Curly wig', status: 'READY', promisedAt: new Date('2026-12-05T10:00:00Z') },
    ])).toBe('- FD-J0001: Bone straight wig. Status: being worked on. Promised for Wed 9 Dec\n- FD-J0002: Curly wig. Status: READY to collect');
  });

  it('allows every figure the price list can produce, and nothing in between', () => {
    expect(jobAmounts([revamp], [120]).sort((a, b) => a - b)).toEqual([0, 50.5, 80, 120, 130.5, 250, 300.5]);
  });

  it('drops malformed stored entries instead of quoting them', () => {
    expect(readList([{ label: 'Wash only', price: 80 }, { label: '' }, 'junk'], PriceOptionSchema)).toEqual([{ label: 'Wash only', price: 80 }]);
    expect(readList(null, PriceOptionSchema)).toEqual([]);
  });
});

describe('assistant fact-check for drop-off work', () => {
  const evidence = buildEvidenceSet({
    products: [], profile: null, openOrders: [], mentionedQuantities: [], businessPhones: [],
    jobs: { refs: ['FD-J0002'], amounts: jobAmounts([revamp], []) },
  });
  const check = (text: string) => validateGrounding({ text, evidence, groundedOn: ['job'], citedStock: [], requireCitation: false }).failures;

  it("lets a correct quote and the customer's own reference through", () => {
    expect(check('A full revamp with express is GHS 300.50. Your wig FD-J0002 is being worked on.')).toEqual([]);
  });

  it("stops an invented price or someone else's reference", () => {
    expect(check('A full revamp is GHS 200.')).toContain('unverified_amount');
    expect(check('Your wig FD-J0009 is ready.')).toContain('unknown_order_reference');
  });
});
