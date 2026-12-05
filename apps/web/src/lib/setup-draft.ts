import type { Offering } from '@flowdesk/shared';

/** What POST /onboarding/draft returns: the AI's reading of the owner's description, prices only where the owner wrote them. */
export interface SetupDraft {
  offerings: Offering[];
  services: { name: string; durationMinutes: number; price: number | null }[];
  jobTypes: { name: string; options: { label: string; price: number | null }[]; turnarounds: { label: string; days: number }[] }[];
  questions: string[];
}

/** The draft as the owner edits it: ticked or not, prices as typed. */
export interface DraftPicks {
  services: { on: boolean; name: string; durationMinutes: number; price: string }[];
  jobTypes: { on: boolean; name: string; options: { label: string; price: string }[]; turnarounds: { label: string; days: number }[] }[];
}

const typed = (price: number | null): string => (price === null ? '' : String(price));

export function picksFromDraft(draft: SetupDraft): DraftPicks {
  return {
    services: draft.services.map((s) => ({ ...s, on: true, price: typed(s.price) })),
    jobTypes: draft.jobTypes.map((j) => ({ ...j, on: true, options: j.options.map((o) => ({ ...o, price: typed(o.price) })) })),
  };
}

/** A typed price: blank is "no price", "1,500" is 1500, anything else that is not money is undefined. */
export function readPrice(text: string): number | null | undefined {
  const clean = text.trim().replace(/,/g, '');
  if (!clean) return null;
  const value = Number(clean);
  return Number.isFinite(value) && value >= 0 && value <= 10_000_000 && Math.round(value * 100) / 100 === value ? value : undefined;
}

/**
 * The ticked items as POST /onboarding/draft/apply wants them, and what still
 * stops saving. A service may go without a price; a drop-off price choice may not,
 * because a customer is quoted from it.
 */
export function applyBody(picks: DraftPicks): {
  body: { services: { name: string; durationMinutes: number; price: number | null }[]; jobTypes: { name: string; options: { label: string; price: number }[]; turnarounds: { label: string; days: number }[] }[] };
  problems: string[];
} {
  const problems: string[] = [];
  const services = picks.services.filter((s) => s.on).map((s) => {
    const price = readPrice(s.price);
    if (price === undefined) problems.push(`${s.name}: the price is not an amount`);
    return { name: s.name, durationMinutes: s.durationMinutes, price: price ?? null };
  });
  const jobTypes = picks.jobTypes.filter((j) => j.on).map((j) => ({
    name: j.name,
    turnarounds: j.turnarounds,
    options: j.options.map((o) => {
      const price = readPrice(o.price);
      if (price == null) problems.push(`${j.name}, ${o.label}: add a price`);
      return { label: o.label, price: price ?? 0 };
    }),
  }));
  return { body: { services, jobTypes }, problems };
}
