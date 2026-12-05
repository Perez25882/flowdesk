import { describe, expect, it } from 'vitest';
import { currentStepIndex, nextStepAfter } from './setup-steps';

const step = (id: string, href: string, done = false) => ({ id, href, done });
const steps = [
  step('profile', '/setup#profile', true),
  step('shop', '/settings?section=business', true),
  step('catalogue', '/products'),
  step('facts', '/settings?section=assistant'),
  step('team', '/staff'),
  step('whatsapp', '/settings?section=business'),
];
const at = (pathname: string, search = '') => ({ pathname, search });

describe('setup steps', () => {
  it('finds the step for the page the owner is on, query included', () => {
    expect(currentStepIndex(steps, at('/products'))).toBe(2);
    expect(currentStepIndex(steps, at('/settings', '?section=assistant'))).toBe(3);
  });

  it('prefers the unfinished step when two steps share a page', () => {
    expect(currentStepIndex(steps, at('/settings', '?section=business'))).toBe(5);
  });

  it('returns -1 on a page that is not a setup step', () => {
    expect(currentStepIndex(steps, at('/orders'))).toBe(-1);
    expect(currentStepIndex(steps, at('/settings', '?section=payouts'))).toBe(-1);
  });

  it('moves on to the next unfinished step, never back to step one', () => {
    expect(nextStepAfter(steps, 0)?.id).toBe('catalogue');
    expect(nextStepAfter(steps, 2)?.id).toBe('facts');
    expect(nextStepAfter(steps, -1)?.id).toBe('catalogue');
  });

  it('has no next step after the last unfinished one', () => {
    expect(nextStepAfter(steps, 5)).toBeNull();
  });
});
