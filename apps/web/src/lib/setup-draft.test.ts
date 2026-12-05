import { describe, expect, it } from 'vitest';
import { applyBody, picksFromDraft, readPrice, type SetupDraft } from './setup-draft';

const draft: SetupDraft = {
  offerings: ['APPOINTMENTS', 'DROP_OFF'],
  services: [{ name: 'Bridal makeup', durationMinutes: 120, price: 450 }, { name: 'Gele', durationMinutes: 30, price: null }],
  jobTypes: [{ name: 'Wig revamp', options: [{ label: 'Wash only', price: 80 }, { label: 'Full revamp', price: null }], turnarounds: [{ label: 'Standard', days: 5 }] }],
  questions: [],
};

describe('readPrice', () => {
  it('reads what owners type, and refuses what is not money', () => {
    expect(readPrice('')).toBeNull();
    expect(readPrice(' 1,500 ')).toBe(1500);
    expect(readPrice('80.5')).toBe(80.5);
    expect(readPrice('eighty')).toBeUndefined();
    expect(readPrice('-5')).toBeUndefined();
    expect(readPrice('1.234')).toBeUndefined();
  });
});

describe('applyBody', () => {
  it('asks for a price on every drop-off choice before saving, but lets a service go without', () => {
    const { body, problems } = applyBody(picksFromDraft(draft));
    expect(problems).toEqual(['Wig revamp, Full revamp: add a price']);
    expect(body.services).toEqual([{ name: 'Bridal makeup', durationMinutes: 120, price: 450 }, { name: 'Gele', durationMinutes: 30, price: null }]);
  });

  it('sends only what the owner ticked, with the prices they typed', () => {
    const picks = picksFromDraft(draft);
    picks.services[1]!.on = false;
    picks.jobTypes[0]!.options[1]!.price = '250';
    const { body, problems } = applyBody(picks);
    expect(problems).toEqual([]);
    expect(body).toEqual({
      services: [{ name: 'Bridal makeup', durationMinutes: 120, price: 450 }],
      jobTypes: [{ name: 'Wig revamp', options: [{ label: 'Wash only', price: 80 }, { label: 'Full revamp', price: 250 }], turnarounds: [{ label: 'Standard', days: 5 }] }],
    });
  });
});
