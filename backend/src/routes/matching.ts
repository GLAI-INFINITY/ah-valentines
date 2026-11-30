import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';
import { runMatching, resetAllMatches, getUserMatch, getMatchById, endMatch, activateMatch } from '../services/matching.js';

export async function matchingRoutes(fastify: FastifyInstance) {
  // User: Request matching
  fastify.post('/request', { preHandler: authMiddleware }, async (request) => {
    const settings = await prisma.eventSettings.findUnique({ where: { id: 'singleton' } });
    if (!settings?.matchingEnabled) {
      return { error: 'Matching is not currently enabled' };
    }

    // Check if user already has an active match
    const existingMatch = await getUserMatch(request.user!.userId);
    if (existingMatch) {
      return { match: existingMatch, message: 'Already matched' };
    }

    // For now, matching is admin-triggered. User just gets notified when matched.
    return { message: 'Matching request registered. You will be matched when admin runs matching.' };
  });

  // User: Check match status
  fastify.get('/status', { preHandler: authMiddleware }, async (request) => {
    const match = await getUserMatch(request.user!.userId);
    return { match };
  });

  // Admin: Run random matching
  fastify.post('/admin/run', { preHandler: adminMiddleware }, async () => {
    const result = await runMatching();
    return { ...result, message: `Matched ${result.matched} users, ${result.unmatched} unmatched` };
  });

  // Admin: Reset all matches
  fastify.post('/admin/reset', { preHandler: adminMiddleware }, async () => {
    const count = await resetAllMatches();
    return { message: `Reset ${count} matches` };
  });

  // Get match by ID (for chat)
  fastify.get('/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const match = await getMatchById(matchId);

    if (!match) return { match: null };

    // Verify user is part of this match
    if (match.user1.id !== request.user!.userId && match.user2.id !== request.user!.userId) {
      return { match: null };
    }

    return { match };
  });

  // End match (user)
  fastify.post('/:matchId/end', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const { reason } = request.body as { reason?: string };
    const match = await endMatch(matchId, request.user!.userId, reason);
    return { match };
  });
}