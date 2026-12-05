import { describe, expect, it } from 'vitest';
import { invitePhone } from './Staff';

describe('invitePhone', () => {
  it('puts the shown +233 in front and drops a trunk 0', () => {
    expect(invitePhone('24 771 3011')).toBe('+233247713011');
    expect(invitePhone('024 771 3011')).toBe('+233247713011');
  });

  it('keeps a number already typed with 233', () => {
    expect(invitePhone('233 24 771 3011')).toBe('+233247713011');
  });
});
