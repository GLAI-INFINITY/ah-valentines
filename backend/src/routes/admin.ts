import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { adminMiddleware } from '../middleware/auth.js';
import { getStats, getUsers, getUserDetails, suspendUser, unsuspendUser, getMatches, endMatchAdmin, getSettings, updateSettings } from '../services/admin.js';
import { adminUserQuerySchema, adminReportQuerySchema, adminSettingsSchema } from '../utils/validation.js';
import { getReports, updateReportStatus } from '../services/safety.js';
import { ReportStatus } from '@prisma/client';

export async function adminRoutes(fastify: FastifyInstance) {
  // Dashboard stats
  fastify.get('/stats', { preHandler: adminMiddleware }, async () => {
    const stats = await getStats();
    return { stats };
  });

  // Users management
  fastify.get('/users', { preHandler: adminMiddleware }, async (request) => {
    const query = adminUserQuerySchema.parse(request.query);
    const result = await getUsers(query);
    return result;
  });

  fastify.get('/users/:userId', { preHandler: adminMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    const user = await getUserDetails(userId);
    return { user };
  });

  fastify.patch('/users/:userId/suspend', { preHandler: adminMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    const { reason } = request.body as { reason: string };
    const user = await suspendUser(userId, request.user!.userId, reason);
    return { user };
  });

  fastify.patch('/users/:userId/unsuspend', { preHandler: adminMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    const user = await unsuspendUser(userId);
    return { user };
  });

  // Matches management
  fastify.get('/matches', { preHandler: adminMiddleware }, async (request) => {
    const { page, limit, status } = request.query as { page?: string; limit?: string; status?: string };
    const result = await getMatches({
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      status,
    });
    return result;
  });

  fastify.post('/matches/:matchId/end', { preHandler: adminMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const { reason } = request.body as { reason: string };
    const match = await endMatchAdmin(matchId, request.user!.userId, reason);
    return { match };
  });

  // Reports management
  fastify.get('/reports', { preHandler: adminMiddleware }, async (request) => {
    const query = adminReportQuerySchema.parse(request.query);
    const result = await getReports({
      ...query,
      status: query.status as 'all' | 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
    });
    return result;
  });

  fastify.patch('/reports/:reportId', { preHandler: adminMiddleware }, async (request) => {
    const { reportId } = request.params as { reportId: string };
    const { status, resolution } = request.body as { status: ReportStatus; resolution?: string };
    const report = await updateReportStatus(reportId, status, request.user!.userId, resolution);
    return { report };
  });

  // Settings
  fastify.get('/settings', { preHandler: adminMiddleware }, async () => {
    const settings = await getSettings();
    return { settings };
  });

  fastify.patch('/settings', { preHandler: adminMiddleware }, async (request) => {
    const data = adminSettingsSchema.parse(request.body);
    const settings = await updateSettings(data);
    return { settings };
  });
}