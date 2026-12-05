import { describe, expect, it } from 'vitest';
import { withCountryCode } from './phone';

describe('withCountryCode', () => {
  it('drops the trunk zero from a local number', () => {
    expect(withCountryCode('024 418 7702')).toBe('+233244187702');
  });
  it('accepts the number typed without the zero', () => {
    expect(withCountryCode('24 418 7702')).toBe('+233244187702');
  });
  it('keeps a number already in international form', () => {
    expect(withCountryCode('+44 7700-900123')).toBe('+447700900123');
  });
});
