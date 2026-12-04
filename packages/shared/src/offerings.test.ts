import { describe, expect, it } from 'vitest';
import { parseOfferings, profileForOfferings, resolveOfferings, withAppointments } from './offerings.js';

describe('resolveOfferings', () => {
  it('derives today\'s behaviour when the owner has not chosen blocks', () => {
    expect(resolveOfferings({})).toEqual(['SELL']);
    expect(resolveOfferings({ profile: 'ONLINE_RETAIL' })).toEqual(['SELL']);
    expect(resolveOfferings({ profile: 'CUSTOM_ORDER' })).toEqual(['SELL', 'QUOTES']);
    expect(resolveOfferings({ profile: 'APPOINTMENT' })).toEqual(['APPOINTMENTS']);
    expect(resolveOfferings({ profile: 'PROFESSIONAL_SERVICES' })).toEqual(['APPOINTMENTS']);
    expect(resolveOfferings({ profile: 'ONLINE_RETAIL', bookingsEnabled: true })).toEqual(['SELL', 'APPOINTMENTS']);
    expect(resolveOfferings({ serviceEnabled: true })).toEqual(['SELL', 'APPOINTMENTS']);
    expect(resolveOfferings({ offerings: [], profile: 'APPOINTMENT', bookingsEnabled: true })).toEqual(['APPOINTMENTS']);
  });

  it('uses the owner\'s explicit choice, in a fixed order, ignoring unknown values', () => {
    expect(resolveOfferings({ offerings: ['APPOINTMENTS', 'SELL'], profile: 'APPOINTMENT' })).toEqual(['SELL', 'APPOINTMENTS']);
    expect(resolveOfferings({ offerings: ['DROP_OFF', 'NOPE'] })).toEqual(['DROP_OFF']);
  });

  it('falls back to deriving when every stored value is unknown', () => {
    expect(resolveOfferings({ offerings: ['NOPE'], profile: 'APPOINTMENT' })).toEqual(['APPOINTMENTS']);
  });
});

describe('parseOfferings', () => {
  it('accepts a non-empty set of known blocks and dedupes it', () => {
    expect(parseOfferings(['APPOINTMENTS', 'SELL', 'SELL'])).toEqual(['SELL', 'APPOINTMENTS']);
  });

  it('rejects empty, unknown or non-array input', () => {
    expect(parseOfferings([])).toBeNull();
    expect(parseOfferings(['SELL', 'NOPE'])).toBeNull();
    expect(parseOfferings('SELL')).toBeNull();
  });
});

describe('profileForOfferings', () => {
  it('picks the automation engine closest to the blocks', () => {
    expect(profileForOfferings(['SELL'])).toBe('ONLINE_RETAIL');
    expect(profileForOfferings(['QUOTES'])).toBe('CUSTOM_ORDER');
    expect(profileForOfferings(['SELL', 'QUOTES', 'APPOINTMENTS'])).toBe('CUSTOM_ORDER');
    expect(profileForOfferings(['APPOINTMENTS'])).toBe('APPOINTMENT');
    expect(profileForOfferings(['APPOINTMENTS', 'DROP_OFF'])).toBe('APPOINTMENT');
    expect(profileForOfferings(['DROP_OFF'])).toBe('APPOINTMENT');
    expect(profileForOfferings(['SELL', 'APPOINTMENTS', 'DROP_OFF'])).toBe('ONLINE_RETAIL');
  });
});

describe('withAppointments', () => {
  it('follows the bookings switch only for a chosen set, and never empties it', () => {
    expect(withAppointments([], true)).toEqual([]);
    expect(withAppointments(['DROP_OFF', 'SELL'], true)).toEqual(['SELL', 'APPOINTMENTS', 'DROP_OFF']);
    expect(withAppointments(['SELL', 'APPOINTMENTS'], false)).toEqual(['SELL']);
    expect(withAppointments(['APPOINTMENTS'], false)).toEqual(['APPOINTMENTS']);
  });
});
