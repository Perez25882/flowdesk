/**
 * Where an owner is in business setup. Each step after the first lives on an
 * ordinary page (Products, Settings…), so the guide works out the step from
 * the page and points at the next unfinished one.
 */
interface StepLike { id: string; href: string; done: boolean }

function matches(href: string, location: { pathname: string; search: string }): boolean {
  const target = new URL(href, 'http://x');
  if (target.pathname !== location.pathname) return false;
  const here = new URLSearchParams(location.search);
  return [...target.searchParams].every(([key, value]) => here.get(key) === value);
}

/** Index of the step for this page, preferring an unfinished one; -1 when the page is not a step. */
export function currentStepIndex(steps: StepLike[], location: { pathname: string; search: string }): number {
  const candidates = steps.map((step, index) => ({ step, index })).filter(({ step }) => matches(step.href, location));
  return (candidates.find(({ step }) => !step.done) ?? candidates[0])?.index ?? -1;
}

/** The first unfinished step after `index`, skipping the business-type step; null when none is left. */
export function nextStepAfter<T extends StepLike>(steps: T[], index: number): T | null {
  return steps.find((step, i) => i > index && step.id !== 'profile' && !step.done) ?? null;
}
