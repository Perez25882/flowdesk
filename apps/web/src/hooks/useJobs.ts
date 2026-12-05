import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export type JobStatus = 'RECEIVED' | 'IN_PROGRESS' | 'READY' | 'COLLECTED' | 'CANCELLED';
export interface PriceOption { label: string; price: number }
export interface Turnaround { label: string; days: number; fee: number }

/** A kind of drop-off work and its price list: "Wig revamp", wash only or full, standard or express. */
export interface JobType {
  id: string;
  name: string;
  description: string | null;
  aliases: string[];
  options: PriceOption[];
  turnarounds: Turnaround[];
  active: boolean;
}
export type JobTypeInput = Pick<JobType, 'name' | 'aliases' | 'options' | 'turnarounds'> & { description?: string | null };

export interface Job {
  id: string;
  reference: string;
  description: string;
  optionLabel: string | null;
  turnaroundLabel: string | null;
  /** Decimal from the API, as a string. */
  price: string | null;
  promisedAt: string | null;
  status: JobStatus;
  notes: string | null;
  readyAt: string | null;
  createdAt: string;
  customer: { id: string; name: string | null; waNumber: string };
  jobType: { id: string; name: string } | null;
}

export interface NewJobInput {
  customerPhone: string;
  customerName?: string;
  jobTypeId?: string | null;
  description: string;
  optionLabel?: string | null;
  turnaroundLabel?: string | null;
  price?: number | null;
  promisedAt?: string | null;
  notes?: string | null;
}

/** Whether the customer was told, after a job is marked ready. */
export interface ReadyNotice { sent: boolean; reason?: string }

export function useJobs(scope: 'open' | 'closed'): UseQueryResult<Job[], Error> {
  return useQuery({ queryKey: ['jobs', scope], queryFn: () => apiFetch<Job[]>(`/jobs?scope=${scope}`) });
}

export function useJobTypes(): UseQueryResult<JobType[], Error> {
  return useQuery({ queryKey: ['job-types'], queryFn: () => apiFetch<JobType[]>('/job-types') });
}

export function useCreateJob(): UseMutationResult<Job, Error, NewJobInput> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: NewJobInput) => apiFetch<Job>('/jobs', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });
}

export function useMoveJob(): UseMutationResult<{ job: Job; notice: ReadyNotice | null }, Error, { id: string; status: JobStatus }> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => apiFetch<{ job: Job; notice: ReadyNotice | null }>(`/jobs/${id}/status`, { method: 'POST', body: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });
}

export function useSaveJobType(): UseMutationResult<JobType, Error, { id?: string; data: JobTypeInput }> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => apiFetch<JobType>(id ? `/job-types/${id}` : '/job-types', { method: id ? 'PATCH' : 'POST', body: data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
  });
}

export function useDeleteJobType(): UseMutationResult<unknown, Error, string> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/job-types/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-types'] }),
  });
}

const DAY_MS = 86_400_000;

/** The same rule the API applies: option price plus turnaround fee, ready that many days from now. */
export function quote(type: JobType | undefined, optionLabel: string, turnaroundLabel: string, now = new Date()): { price: number | null; promisedAt: Date | null } {
  const option = type?.options.find((o) => o.label === optionLabel);
  const turnaround = type?.turnarounds.find((t) => t.label === turnaroundLabel);
  return {
    price: option ? Math.round((option.price + (turnaround?.fee ?? 0)) * 100) / 100 : null,
    promisedAt: turnaround ? new Date(now.getTime() + turnaround.days * DAY_MS) : null,
  };
}

/** "Overdue", "Due today", "Due tomorrow" or the date, judged in the viewer's own calendar days. */
export function dueLabel(promisedAt: string | null, now = new Date()): { text: string; tone: 'late' | 'soon' | 'calm' } | null {
  if (!promisedAt) return null;
  const due = new Date(promisedAt);
  const days = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime()
    - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / DAY_MS);
  if (days < 0) return { text: `Overdue ${-days} day${days === -1 ? '' : 's'}`, tone: 'late' };
  if (days === 0) return { text: 'Due today', tone: 'soon' };
  if (days === 1) return { text: 'Due tomorrow', tone: 'soon' };
  return { text: `Due ${due.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`, tone: 'calm' };
}
