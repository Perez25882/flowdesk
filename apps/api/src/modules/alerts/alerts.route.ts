import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { env, features } from '../../config/env.js';
import { requireOwner } from '../../middleware/role.middleware.js';
import { success } from '../../utils/response.js';
import { deliverOwnerAlert } from './alerts.deliver.js';

const endpoint = z.string().url().max(2048).startsWith('https://');
const DeviceSchema = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().min(1).max(256), auth: z.string().min(1).max(256) }),
}).strict();

/** Phone and email alerts for the owner. Staff alerts come later; these routes are the owner's alone. */
export default async function alertRoutes(app: FastifyInstance): Promise<void> {
  const owner = { preHandler: requireOwner };

  app.get('/alerts', owner, async (request, reply) => {
    const businessId = request.business!.id;
    const [business, devices] = await Promise.all([
      prisma.business.findUnique({ where: { id: businessId }, select: { email: true } }),
      prisma.pushSubscription.count({ where: { businessId } }),
    ]);
    return success(reply, {
      push: { available: features.push, publicKey: features.push ? env.VAPID_PUBLIC_KEY : null, devices },
      email: { available: features.email, address: business?.email ?? null },
    });
  });

  // A phone that signs in to another shop takes its alerts with it, so the endpoint moves.
  app.put('/alerts/devices', owner, async (request, reply) => {
    const { endpoint: url, keys } = DeviceSchema.parse(request.body);
    const businessId = request.business!.id;
    const userAgent = request.headers['user-agent']?.slice(0, 300) ?? null;
    await prisma.pushSubscription.upsert({
      where: { endpoint: url },
      create: { businessId, endpoint: url, p256dh: keys.p256dh, auth: keys.auth, userAgent },
      update: { businessId, p256dh: keys.p256dh, auth: keys.auth, userAgent },
    });
    return success(reply, { devices: await prisma.pushSubscription.count({ where: { businessId } }) });
  });

  app.delete('/alerts/devices', owner, async (request, reply) => {
    const { endpoint: url } = z.object({ endpoint }).parse(request.body);
    const businessId = request.business!.id;
    await prisma.pushSubscription.deleteMany({ where: { businessId, endpoint: url } });
    return success(reply, { devices: await prisma.pushSubscription.count({ where: { businessId } }) });
  });

  // Sent straight away, not queued, so the owner sees at once whether it reached them.
  app.post('/alerts/test', owner, async (request, reply) => {
    const result = await deliverOwnerAlert({ businessId: request.business!.id, kind: 'test', refId: randomUUID() });
    return success(reply, result ?? { pushed: 0, emailed: false });
  });
}
