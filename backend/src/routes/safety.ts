import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { blockUser, unblockUser, getBlockedUsers, isBlocked, reportUser, requestIdentityReveal, respondToRevealRequest, getRevealStatus, getRevealedIdentity, endConversation } from '../services/safety.js';
import { blockSchema, reportSchema, revealRequestSchema, revealResponseSchema } from '../utils/validation.js';

export async function safetyRoutes(fastify: FastifyInstance) {
  // Block user
  fastify.post('/block/:userId', { preHandler: authMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    const body = request.body as { reason?: string };
    const data = blockSchema.parse({ userId, reason: body.reason });
    const block = await blockUser(request.user!.userId, data.userId, data.reason);
    return { block };
  });

  // Unblock user
  fastify.delete('/block/:userId', { preHandler: authMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    await unblockUser(request.user!.userId, userId);
    return { success: true };
  });

  // Get blocked users
  fastify.get('/blocks', { preHandler: authMiddleware }, async (request) => {
    const blocks = await getBlockedUsers(request.user!.userId);
    return { blocks };
  });

  // Check if user is blocked
  fastify.get('/block/check/:userId', { preHandler: authMiddleware }, async (request) => {
    const { userId } = request.params as { userId: string };
    const blocked = await isBlocked(request.user!.userId, userId);
    return { blocked };
  });

  // Report user
  fastify.post('/report', { preHandler: authMiddleware }, async (request) => {
    const data = reportSchema.parse(request.body);
    const report = await reportUser(request.user!.userId, data.reportedUserId, data.reason, data.details);
    return { report };
  });

  // Request identity reveal
  fastify.post('/reveal/request', { preHandler: authMiddleware }, async (request) => {
    const data = revealRequestSchema.parse(request.body);
    const consent = await requestIdentityReveal(data.matchId, request.user!.userId);
    return { consent };
  });

  // Respond to reveal request
  fastify.patch('/reveal/respond', { preHandler: authMiddleware }, async (request) => {
    const data = revealResponseSchema.parse(request.body);
    const consent = await respondToRevealRequest(data.matchId, request.user!.userId, data.consent);
    return { consent };
  });

  // Get reveal status
  fastify.get('/reveal/status/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const status = await getRevealStatus(matchId, request.user!.userId);
    return { status };
  });

  // Get revealed identity (only if both consented)
  fastify.get('/reveal/identity/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const identity = await getRevealedIdentity(matchId, request.user!.userId);
    return { identity };
  });

  // End conversation
  fastify.post('/end-chat/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    await endConversation(matchId, request.user!.userId);
    return { success: true };
  });
}