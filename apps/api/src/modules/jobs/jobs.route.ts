import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { created, success } from '../../utils/response.js';
import { NotFoundError } from '../../utils/errors.js';
import { requireCapability } from '../../middleware/role.middleware.js';
import * as jobs from './jobs.service.js';
import {
  CreateJobSchema, CreateJobTypeSchema, JobStatusSchema, ListJobsQuerySchema, UpdateJobSchema, UpdateJobTypeSchema,
} from './jobs.schema.js';

/**
 * Drop-off work: items customers leave with the business.
 *
 * Same grants as the diary. Job types are the price list, so they sit behind
 * `products.*`; jobs are this business's orders, so they sit behind `orders.*`,
 * with `orders.create` required to read them because a rider's `orders.read`
 * is scoped to their own deliveries.
 */
export default async function jobRoutes(app: FastifyInstance): Promise<void> {
  const canReadList = { preHandler: requireCapability('products.read') };
  const canWriteList = { preHandler: requireCapability('products.write') };
  const canTakeJobs = requireCapability('orders.create');
  const canReadJobs = { preHandler: [canTakeJobs, requireCapability('orders.read')] };
  const canMoveJobs = { preHandler: [canTakeJobs, requireCapability('orders.transition')] };
  const id = (request: FastifyRequest) => (request.params as { id: string }).id;
  const actor = (request: FastifyRequest) => request.user?.staffId ?? null;

  app.get('/job-types', canReadList, async (request, reply) => success(reply, await jobs.listJobTypes(request.business!.id)));

  app.post('/job-types', canWriteList, async (request, reply) => {
    const data = CreateJobTypeSchema.parse(request.body);
    const row = await prisma.jobType.create({ data: { ...data, businessId: request.business!.id, description: data.description ?? null } });
    return created(reply, row);
  });

  app.patch('/job-types/:id', canWriteList, async (request, reply) => {
    const data = UpdateJobTypeSchema.parse(request.body);
    const saved = await prisma.jobType.updateMany({
      where: { id: id(request), businessId: request.business!.id, deletedAt: null },
      // exactOptionalPropertyTypes: send only the fields that came in.
      data: Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as Prisma.JobTypeUpdateManyMutationInput,
    });
    if (!saved.count) throw new NotFoundError('That kind of job no longer exists');
    return success(reply, (await jobs.listJobTypes(request.business!.id)).find((row) => row.id === id(request)));
  });

  // Soft delete: jobs already taken in keep their history and price.
  app.delete('/job-types/:id', canWriteList, async (request, reply) => {
    const saved = await prisma.jobType.updateMany({ where: { id: id(request), businessId: request.business!.id, deletedAt: null },
      data: { deletedAt: new Date(), active: false } });
    if (!saved.count) throw new NotFoundError('That kind of job no longer exists');
    return success(reply, { id: id(request) });
  });

  app.get('/jobs', canReadJobs, async (request, reply) => {
    const query = ListJobsQuerySchema.parse(request.query);
    return success(reply, await jobs.listJobs(request.business!.id, query.scope, query.customerId));
  });

  app.post('/jobs', { preHandler: canTakeJobs }, async (request, reply) => {
    return created(reply, await jobs.createJob(request.business!.id, CreateJobSchema.parse(request.body), actor(request)));
  });

  app.patch('/jobs/:id', { preHandler: canTakeJobs }, async (request, reply) => {
    return success(reply, await jobs.updateJob(request.business!.id, id(request), UpdateJobSchema.parse(request.body)));
  });

  app.post('/jobs/:id/status', canMoveJobs, async (request, reply) => {
    const { status } = JobStatusSchema.parse(request.body);
    return success(reply, await jobs.moveJob(request.business!.id, id(request), status, actor(request)));
  });
}
