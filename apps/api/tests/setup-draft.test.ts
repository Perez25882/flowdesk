import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requestAssistantText: vi.fn() }));
vi.mock('../src/config/database.js', () => ({ prisma: {} }));
vi.mock('../src/config/logger.js', () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('../src/services/intent/assistant-client.js', () => ({
  requestAssistantText: mocks.requestAssistantText,
  extractJsonObject: (raw: string) => JSON.parse(raw) as unknown,
}));

const { checkDraft, draftSetup, mentionedAmounts } = await import('../src/modules/settings/setup-draft.js');

const WIG_ARTIST = 'I do bridal makeup for 450 cedis and revamp wigs: wash only GH₵80, full revamp 1,500. Ready in 5 days.';

describe('mentionedAmounts', () => {
  it('reads amounts the way owners write them', () => {
    expect([...mentionedAmounts(WIG_ARTIST)]).toEqual([450, 80, 1500, 5]);
  });
});

describe('checkDraft', () => {
  it('keeps a price only when the owner wrote that amount', () => {
    const draft = checkDraft({
      offerings: ['APPOINTMENTS', 'DROP_OFF'],
      services: [{ name: 'Bridal makeup', durationMinutes: 120, price: 450 }, { name: 'Gele tying', durationMinutes: 30, price: 100 }],
      jobTypes: [{ name: 'Wig revamp', options: [{ label: 'Wash only', price: 80 }, { label: 'Full revamp', price: 1500 }, { label: 'Colour', price: 300 }],
        turnarounds: [{ label: 'Standard', days: 5 }] }],
      questions: [],
    }, WIG_ARTIST);
    expect(draft?.services.map((s) => s.price)).toEqual([450, null]);
    expect(draft?.jobTypes[0]?.options.map((o) => o.price)).toEqual([80, 1500, null]);
  });

  it('adds the blocks its items need, in the usual order, and refuses a draft with none', () => {
    const draft = checkDraft({ offerings: ['SELL', 'NONSENSE'], services: [{ name: 'Braids', durationMinutes: 180, price: null }], jobTypes: [], questions: [] }, 'x');
    expect(draft?.offerings).toEqual(['SELL', 'APPOINTMENTS']);
    expect(checkDraft({ offerings: [], services: [], jobTypes: [], questions: [] }, 'x')).toBeNull();
    expect(checkDraft('not an object', 'x')).toBeNull();
  });

  it('tidies what the model wrote: repeats, odd lengths, missing days, too many questions', () => {
    const draft = checkDraft({
      offerings: ['DROP_OFF'],
      services: [{ name: '  Makeup  ', durationMinutes: 1 }, { name: 'makeup', durationMinutes: 60 }, { name: '', durationMinutes: 60 }, { name: 'Long', durationMinutes: 'soon' }],
      jobTypes: [{ name: 'Repair', options: 'none', turnarounds: [{ label: 'Fast', days: 'two' }, { label: 'Slow', days: 9.6 }] }],
      questions: ['a?', 'b?', 'c?', 'd?', 7],
    }, 'x');
    expect(draft?.services).toEqual([{ name: 'Makeup', durationMinutes: 5, price: null }, { name: 'Long', durationMinutes: 60, price: null }]);
    expect(draft?.jobTypes).toEqual([{ name: 'Repair', options: [], turnarounds: [{ label: 'Slow', days: 10 }] }]);
    expect(draft?.questions).toEqual(['a?', 'b?', 'c?']);
  });
});

describe('draftSetup', () => {
  beforeEach(() => mocks.requestAssistantText.mockReset());

  it('says plainly when the AI is not available, so the owner picks by hand', async () => {
    mocks.requestAssistantText.mockResolvedValue({ ok: false, reason: 'not_configured' });
    await expect(draftSetup(WIG_ARTIST)).rejects.toMatchObject({ statusCode: 503, code: 'AI_UNAVAILABLE' });
  });

  it('returns the checked draft, and passes the owner words as data', async () => {
    mocks.requestAssistantText.mockResolvedValue({ ok: true, model: 'm', text: JSON.stringify({
      offerings: ['APPOINTMENTS'], services: [{ name: 'Bridal makeup', durationMinutes: 120, price: 999 }], jobTypes: [], questions: ['How much is gele?'],
    }) });
    const draft = await draftSetup(WIG_ARTIST);
    expect(draft).toEqual({ offerings: ['APPOINTMENTS'], services: [{ name: 'Bridal makeup', durationMinutes: 120, price: null }], jobTypes: [], questions: ['How much is gele?'] });
    expect(mocks.requestAssistantText.mock.calls[0]?.[0].userPrompt).toContain(WIG_ARTIST);
  });
});
