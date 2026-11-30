import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken, extractTokenFromHeader, JWTPayload } from '../utils/auth.js';
import { prisma } from '../utils/prisma.js';

interface AuthUser {
  id: string;
  username: string;
  isAdmin: boolean;
  isSuspended: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: JWTPayload;
    userRecord?: AuthUser;
  }
}

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
  const token = extractTokenFromHeader(request.headers.authorization) || request.cookies.accessToken;
  if (!token) {
    return reply.status(401).send({ error: 'Not authenticated' });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return reply.status(401).send({ error: 'Invalid token' });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, isAdmin: true, isSuspended: true },
  });

  if (!user || user.isSuspended) {
    return reply.status(401).send({ error: 'User not found or suspended' });
  }

  request.user = payload;
  request.userRecord = user;
}

export async function adminMiddleware(request: FastifyRequest, reply: FastifyReply) {
  await authMiddleware(request, reply);
  if (reply.sent) return;

  if (!request.user?.isAdmin) {
    return reply.status(403).send({ error: 'Admin access required' });
  }
}

export function optionalAuth(request: FastifyRequest, reply: FastifyReply, done: () => void) {
  const token = extractTokenFromHeader(request.headers.authorization) || request.cookies.accessToken;
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      request.user = payload;
    }
  }
  done();
}