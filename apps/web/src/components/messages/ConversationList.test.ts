import { describe, expect, it } from 'vitest';
import { ago } from './ConversationList';

describe('ago', () => {
  const now = Date.parse('2026-12-03T10:30:00Z');
  it('counts minutes under an hour', () => expect(ago('2026-12-03T10:28:00Z', now)).toBe('2m'));
  it('counts whole hours under a day', () => expect(ago('2026-12-03T08:00:00Z', now)).toBe('2h'));
  it('counts days after that', () => expect(ago('2026-11-30T10:30:00Z', now)).toBe('3d'));
  it('never goes negative for a clock running ahead', () => expect(ago('2026-12-03T10:31:00Z', now)).toBe('0m'));
});
