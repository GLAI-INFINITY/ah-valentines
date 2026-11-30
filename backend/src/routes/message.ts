import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { sendMessage, getMessages, markAsRead, getUnreadCount } from '../services/message.js';
import { messageSchema } from '../utils/validation.js';

export async function messageRoutes(fastify: FastifyInstance) {
  // Get messages for a match
  fastify.get('/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const { limit, before } = request.query as { limit?: string; before?: string };
    const messages = await getMessages(matchId, request.user!.userId, limit ? parseInt(limit) : 50, before ? new Date(before) : undefined);
    return { messages: messages.reverse() }; // Return in chronological order
  });

  // Send message (REST fallback)
  fastify.post('/:matchId', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    const body = request.body as { content: string };
    const data = messageSchema.parse({ matchId, content: body.content });
    const message = await sendMessage(data.matchId, request.user!.userId, data.content);
    return { message };
  });

  // Mark messages as read
  fastify.post('/:matchId/read', { preHandler: authMiddleware }, async (request) => {
    const { matchId } = request.params as { matchId: string };
    await markAsRead(matchId, request.user!.userId);
    return { success: true };
  });

  // Get unread count
  fastify.get('/unread/count', { preHandler: authMiddleware }, async (request) => {
    const count = await getUnreadCount(request.user!.userId);
    return { count };
  });
}