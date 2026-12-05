import { describe, expect, it } from 'vitest';
import type { Job, JobStatus } from '@/hooks/useJobs';
import { jobsDue } from './jobs-due';

const now = new Date(2026, 11, 5, 9, 0);
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();
const job = (id: string, status: JobStatus, promisedAt: string | null): Job => ({
  id, reference: `FD-J${id}`, description: 'Wig', optionLabel: null, turnaroundLabel: null, price: null, promisedAt, status,
  notes: null, readyAt: null, createdAt: at(1), customer: { id: 'c', name: 'Ama', waNumber: '233200000000' }, jobType: null,
});

describe('jobsDue', () => {
  it('lists late and due-today work, oldest promise first, and counts what is ready', () => {
    const result = jobsDue([
      job('1', 'RECEIVED', at(6)),          // tomorrow: not yet
      job('2', 'IN_PROGRESS', at(5, 17)),   // today
      job('3', 'RECEIVED', at(3)),          // late
      job('4', 'READY', at(4)),             // done, waiting for the customer
      job('5', 'RECEIVED', null),           // no date promised
      job('6', 'IN_PROGRESS', at(5, 0)),    // today, just after midnight
    ], now);
    expect(result.due.map((j) => j.id)).toEqual(['3', '6', '2']);
    expect(result.late).toBe(1);
    expect(result.ready).toBe(1);
  });
});
