import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase, prisma } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { syncAccessTokenFromEnv } from './services/whatsapp/sync-token.js';
import { startSSEFanout, stopSSEFanout } from './services/sse/sse.manager.js';
import { messageProcessorWorker } from './workers/message-processor.worker.js';
import { intentClassifierWorker } from './workers/intent-classifier.worker.js';
import { outboundWorker, startDurableOutboundRecovery } from './workers/outbound.worker.js';
import { deadLetterWorker } from './workers/dead-letter.worker.js';
import { insightsWorker } from './workers/insights.worker.js';
import { ownerAlertsWorker } from './modules/alerts/alerts.worker.js';
import { scheduleDailyInsights } from './queues/insights.queue.js';
import { startTextReceiptWorker } from './workers/text-receipt.worker.js';
import { startPaystackSettlementWorker } from './workers/paystack-settlement.worker.js';
import { startFulfillmentRecovery } from './workers/fulfillment-recovery.js';
import { startWorkflowRecovery } from './modules/workflows/workflow.worker.js';
import { startCommerceReminderRecovery } from './modules/commerce/commerce.reminders.js';
import { startTemplateSync } from './modules/whatsapp/whatsapp.templates.js';

const SHUTDOWN_TIMEOUT_MS = 30_000;

async function drainQueues(): Promise<void> {
  // Closed in pipeline order so in-flight work can finish downstream rather
  // than being orphaned mid-way.
  await messageProcessorWorker.close();
  await intentClassifierWorker.close();
  await outboundWorker.close();
  await deadLetterWorker.close();
  await insightsWorker.close();
  await ownerAlertsWorker.close();
  logger.info('Queue drain completed');
}

async function startServer(): Promise<void> {
  const app = await createApp();

  await connectDatabase();
  await connectRedis();
  await prisma.$queryRaw`SELECT 1 FROM fulfillment_tasks LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM whatsapp_sends LIMIT 0`;
  const [schema] = await prisma.$queryRaw<Array<{ applied: boolean }>>`
    SELECT EXISTS (SELECT 1 FROM "_prisma_migrations" WHERE migration_name = '20261114210000_durable_low_stock'
      AND finished_at IS NOT NULL AND rolled_back_at IS NULL) AS applied
  `;
  if (!schema?.applied) throw new Error('G1 schema is missing the durable stock alert migration');
  await prisma.$queryRaw`SELECT "actionSourceId" FROM workflows LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM workflow_settings LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM workflow_evidence LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM workflow_approvals LIMIT 0`;
  await prisma.$queryRaw`SELECT 1 FROM commerce_quotes LIMIT 0`;
  const [inbox] = await prisma.$queryRaw<{ enabled: boolean }[]>`SELECT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgrelid = 'messages'::regclass AND tgname = 'inbox_count_inbound_after_insert'
      AND tgenabled IN ('O', 'A') AND NOT tgisinternal
  ) AS enabled`;
  if (!inbox?.enabled) throw new Error('Inbox schema is missing the inbound position trigger');
  const workers = [outboundWorker, insightsWorker, ownerAlertsWorker, intentClassifierWorker, ...(env.NODE_ENV === 'test'
    ? [] : [messageProcessorWorker, deadLetterWorker])];
  for (const worker of workers) {
    void worker.run().catch((error: Error) => logger.error({ name: error.name, queue: worker.name }, 'Queue worker stopped'));
  }

  // Must run before traffic is accepted: a dashboard connecting to this
  // instance would otherwise miss events raised on any other instance.
  await startSSEFanout();

  await syncAccessTokenFromEnv().catch((error: unknown) => {
    logger.error({ error }, 'Failed to sync WhatsApp access token from environment');
  });

  // Keyed by name and pattern in Redis, so every instance calling this
  // converges on one schedule rather than one each. A failure here must not
  // stop the server: the summaries are a courtesy, the message pipeline is not.
  await scheduleDailyInsights().catch((error: unknown) => {
    logger.error({ error }, 'Failed to install the daily summary schedule');
  });

  const stopTextReceipts = env.WHATSAPP_TEXT_DISPATCH_ENABLED ? startTextReceiptWorker() : undefined;
  const stopPaystack = startPaystackSettlementWorker();
  const stopOutbound = startDurableOutboundRecovery();
  const stopFulfillment = startFulfillmentRecovery();
  const stopWorkflows = startWorkflowRecovery();
  const stopReminders = startCommerceReminderRecovery();
  const stopTemplateSync = startTemplateSync();
  let isShuttingDown = false;

  async function shutdown(signal: NodeJS.Signals): Promise<void> {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown started');

    const shutdownTimeout = setTimeout(() => {
      logger.error({ timeoutMs: SHUTDOWN_TIMEOUT_MS }, 'Graceful shutdown timed out');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    try {
      await app.close();
      await stopTextReceipts?.();
      await stopPaystack();
      await stopOutbound();
      await stopFulfillment();
      await stopWorkflows();
      await stopReminders();
      await stopTemplateSync();
      await drainQueues();
      await stopSSEFanout();
      await disconnectRedis();
      await disconnectDatabase();
      clearTimeout(shutdownTimeout);
      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error: unknown) {
      clearTimeout(shutdownTimeout);
      logger.error({ error }, 'Graceful shutdown failed');
      process.exit(1);
    }
  }

  process.on('SIGTERM', (signal) => {
    void shutdown(signal);
  });

  process.on('SIGINT', (signal) => {
    void shutdown(signal);
  });

  await app.listen({ port: env.PORT, host: env.HOST });
  logger.info({ port: env.PORT }, 'Flowdesk API server started');
}

startServer().catch((error: unknown) => {
  logger.error({ error }, 'Failed to start Flowdesk API server');
  process.exit(1);
});
