import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { sendChatRequest, respondToChatRequest, getPendingRequests, getSentRequests } from '../services/chat.js';
import { chatRequestSchema, chatRequestResponseSchema } from '../utils/validation.js';

export async function chatRoutes(fastify: FastifyInstance) {
  // Send chat request
  fastify.post('/request', { preHandler: authMiddleware }, async (request) => {
    const data = chatRequestSchema.parse(request.body);
    const result = await sendChatRequest(request.user!.userId, data.matchId);
    return { request: result };
  });

  // Accept/decline chat request
  fastify.patch('/request/:requestId', { preHandler: authMiddleware }, async (request) => {
    const { requestId } = request.params as { requestId: string };
    const body = request.body as { accept: boolean };
    const data = chatRequestResponseSchema.parse({ requestId, accept: body.accept });
    const result = await respondToChatRequest(data.requestId, request.user!.userId, data.accept);
    return { request: result };
  });

  // Get pending requests (received)
  fastify.get('/requests', { preHandler: authMiddleware }, async (request) => {
    const requests = await getPendingRequests(request.user!.userId);
    return { requests };
  });

  // Get sent requests
  fastify.get('/requests/sent', { preHandler: authMiddleware }, async (request) => {
    const requests = await getSentRequests(request.user!.userId);
    return { requests };
  });
}