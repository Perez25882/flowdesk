import { Worker } from 'bullmq';
import { logger } from '../../config/logger.js';
import { redisSubscriber } from '../../config/redis.js';
import { deliverOwnerAlert } from './alerts.deliver.js';
import { OWNER_ALERTS_QUEUE_NAME, type OwnerAlertJobData } from './alerts.queue.js';

export const ownerAlertsWorker = new Worker<OwnerAlertJobData>(OWNER_ALERTS_QUEUE_NAME, async (job) => deliverOwnerAlert(job.data), {
  // @ts-expect-error ioredis vs BullMQ bundled types
  connection: redisSubscriber,
  concurrency: 5,
  autorun: false,
});

ownerAlertsWorker.on('failed', (job, error) => {
  logger.error({ error, businessId: job?.data?.businessId, kind: job?.data?.kind, attempts: job?.attemptsMade }, 'Owner alert failed');
});
