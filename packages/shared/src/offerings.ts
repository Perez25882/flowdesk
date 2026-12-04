/**
 * What a business offers, as building blocks it can combine: a beauty artist
 * can sell wigs, take appointments and hold wigs left for a revamp, all at once.
 * Navigation, onboarding steps and the assistant follow the resolved set.
 */
export const OFFERINGS = ['SELL', 'APPOINTMENTS', 'DROP_OFF', 'QUOTES'] as const;
export type Offering = (typeof OFFERINGS)[number];

export const OFFERING_LABELS: Record<Offering, { label: string; examples: string }> = {
  SELL: { label: 'I sell products', examples: 'Wigs, clothes, provisions, phones' },
  APPOINTMENTS: { label: 'People book my time', examples: 'Makeup, nails, hair, consultations' },
  DROP_OFF: { label: 'People leave items with me', examples: 'Wig revamp, alterations, repairs, laundry' },
  QUOTES: { label: 'I price each job on request', examples: 'Cakes, decor, printing, furniture' },
};

const SERVICE_PROFILES = new Set(['APPOINTMENT', 'PROFESSIONAL_SERVICES']);

function canonical(values: readonly unknown[]): Offering[] {
  return OFFERINGS.filter((o) => values.includes(o));
}

/**
 * The blocks a business uses. An explicit choice wins; until the owner makes
 * one, the blocks are derived so the business sees exactly what it saw before.
 */
export function resolveOfferings(input: {
  offerings?: readonly string[] | null | undefined;
  profile?: string | null | undefined;
  bookingsEnabled?: boolean | null | undefined;
  serviceEnabled?: boolean | null | undefined;
}): Offering[] {
  const explicit = canonical(input.offerings ?? []);
  if (explicit.length > 0) return explicit;

  const derived = new Set<Offering>();
  if (input.profile && SERVICE_PROFILES.has(input.profile)) derived.add('APPOINTMENTS');
  else derived.add('SELL');
  if (input.profile === 'CUSTOM_ORDER') derived.add('QUOTES');
  if (input.bookingsEnabled || input.serviceEnabled) derived.add('APPOINTMENTS');
  return canonical([...derived]);
}

/** A non-empty set of known blocks in canonical order, or null when the input is not one. */
export function parseOfferings(value: unknown): Offering[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (!value.every((v) => (OFFERINGS as readonly unknown[]).includes(v))) return null;
  return canonical(value);
}

/**
 * Keeps a chosen set in step with the bookings switch in Settings. A set not
 * chosen yet stays empty, and switching bookings off never empties a set.
 */
export function withAppointments(offerings: readonly string[], on: boolean): Offering[] {
  const current = canonical(offerings);
  if (current.length === 0) return current;
  if (on) return canonical([...current, 'APPOINTMENTS']);
  const rest = current.filter((o) => o !== 'APPOINTMENTS');
  return rest.length > 0 ? rest : current;
}

/** The automation profile closest to a set of blocks, used to pre-select it in setup. */
export function profileForOfferings(offerings: readonly Offering[]): 'ONLINE_RETAIL' | 'CUSTOM_ORDER' | 'APPOINTMENT' {
  if (offerings.includes('QUOTES')) return 'CUSTOM_ORDER';
  if (offerings.includes('SELL')) return 'ONLINE_RETAIL';
  return 'APPOINTMENT';
}
