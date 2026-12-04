import { z } from 'zod';

const label = z.string().trim().min(1).max(60);
const cedis = z.coerce.number().min(0).max(10_000_000).multipleOf(0.01);
const uniqueLabels = (items: { label: string }[]) =>
  new Set(items.map((item) => item.label.toLowerCase())).size === items.length;

/** One price choice: "Wash only" for 80, "Full revamp" for 250. */
export const PriceOptionSchema = z.object({ label, price: cedis }).strict();
/** One way to be ready: "Standard" in 5 days, "Express" in 2 days for 50 more. */
export const TurnaroundSchema = z.object({ label, days: z.coerce.number().int().min(0).max(365), fee: cedis.default(0) }).strict();

export const CreateJobTypeSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  aliases: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  options: z.array(PriceOptionSchema).max(12).refine(uniqueLabels, 'Each price option needs its own name').default([]),
  turnarounds: z.array(TurnaroundSchema).max(6).refine(uniqueLabels, 'Each turnaround needs its own name').default([]),
}).strict();

export const UpdateJobTypeSchema = CreateJobTypeSchema.partial().extend({ active: z.boolean().optional() }).strict();

export const CreateJobSchema = z.object({
  customerId: z.string().min(1).optional(),
  customerPhone: z.string().trim().min(9).max(20).optional(),
  customerName: z.string().trim().max(120).optional(),
  jobTypeId: z.string().min(1).nullable().optional(),
  /** What was left: "Brazilian wig, 20 inch, wash and curl". */
  description: z.string().trim().min(1).max(500),
  optionLabel: label.nullable().optional(),
  turnaroundLabel: label.nullable().optional(),
  /** Overrides the price list. Omitted: option price plus turnaround fee. */
  price: cedis.nullable().optional(),
  /** Overrides the turnaround. Omitted: today plus the turnaround's days. */
  promisedAt: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
}).strict().refine((data) => data.customerId || data.customerPhone, {
  message: 'Choose a customer or enter their phone number', path: ['customerPhone'],
});

export const UpdateJobSchema = z.object({
  description: z.string().trim().min(1).max(500).optional(),
  price: cedis.nullable().optional(),
  promisedAt: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
}).strict();

export const JOB_STATUSES = ['RECEIVED', 'IN_PROGRESS', 'READY', 'COLLECTED', 'CANCELLED'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const JobStatusSchema = z.object({ status: z.enum(JOB_STATUSES) }).strict();
export const ListJobsQuerySchema = z.object({
  scope: z.enum(['open', 'closed']).default('open'),
  customerId: z.string().min(1).optional(),
});

export type PriceOption = z.infer<typeof PriceOptionSchema>;
export type Turnaround = z.infer<typeof TurnaroundSchema>;
