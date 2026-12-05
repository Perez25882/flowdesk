import { Queue } from 'bullmq';
import { logger } from '../../config/logger.js';
import { redis } from '../../config/redis.js';
import type { AlertKind } from './alerts.render.js';

export const OWNER_ALERTS_QUEUE_NAME = 'owner-alerts';

export interface OwnerAlertJobData {
  businessId: string;
  kind: AlertKind;
  /** The order, payment, stock movement, message or appointment the alert is about. */
  refId: string;
}

export const ownerAlertsQueue = new Queue<OwnerAlertJobData, unknown, string>(OWNER_ALERTS_QUEUE_NAME, {
  // @ts-expect-error ioredis v5.11.0 vs BullMQ bundled v5.10.1 type mismatch
  connection: redis,
  defaultJobOptions: {
    // Retries cover a record that is not committed yet when the job first runs.
    attempts: 4,
    backoff: { type: 'exponential', delay: 5_000 },
    // Kept for a day so the job id also stops the same event alerting twice.
    removeOnComplete: { age: 86_400, count: 5_000 },
    removeOnFail: { age: 7 * 86_400 },
  },
});

/**
 * Queues a phone and email alert for the owner. Never throws: the order,
 * payment or chat that raised it matters more than the alert.
 */
export async function queueOwnerAlert(businessId: string, kind: AlertKind, refId: string): Promise<void> {
  try {
    // @ts-expect-error BullMQ v5 NameType inference
    await ownerAlertsQueue.add(kind, { businessId, kind, refId }, { jobId: `${kind}-${refId}` });
  } catch (error: unknown) {
    logger.error({ error, businessId, kind }, 'Failed to queue owner alert');
  }
}
