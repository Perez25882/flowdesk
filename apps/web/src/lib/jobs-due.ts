import type { Job } from '@/hooks/useJobs';

/**
 * What the morning needs from the drop-offs: items still being worked on that
 * are late or promised for today (oldest promise first), and how many are
 * ready and waiting for the customer.
 */
export function jobsDue(jobs: Job[], now = new Date()): { due: Job[]; late: number; ready: number } {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const tomorrow = new Date(start);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const due = jobs
    .filter((j) => (j.status === 'RECEIVED' || j.status === 'IN_PROGRESS') && j.promisedAt && Date.parse(j.promisedAt) < tomorrow.getTime())
    .sort((a, b) => a.promisedAt!.localeCompare(b.promisedAt!));
  return {
    due,
    late: due.filter((j) => isLate(j, now)).length,
    ready: jobs.filter((j) => j.status === 'READY').length,
  };
}

/** Promised for a day that has already ended. */
export function isLate(job: Job, now = new Date()): boolean {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return Boolean(job.promisedAt) && Date.parse(job.promisedAt!) < start.getTime();
}
