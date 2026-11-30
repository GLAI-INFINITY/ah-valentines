import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { profileUpdateSchema } from '../utils/validation.js';
import { getProfile, updateProfile, getMatchedUsers, getProfileWithUser } from '../services/profile.js';

export async function userRoutes(fastify: FastifyInstance) {
  // Get own profile
  fastify.get('/me/profile', { preHandler: authMiddleware }, async (request) => {
    const profile = await getProfile(request.user!.userId);
    return { profile };
  });

  // Get own full user data
  fastify.get('/me', { preHandler: authMiddleware }, async (request) => {
    const user = await getProfileWithUser(request.user!.userId);
    return { user };
  });

  // Update profile
  fastify.patch('/me/profile', { preHandler: authMiddleware }, async (request) => {
    const data = profileUpdateSchema.parse(request.body);
    const profile = await updateProfile(request.user!.userId, data);
    return { profile };
  });

  // Get matched users (anonymous)
  fastify.get('/me/matches', { preHandler: authMiddleware }, async (request) => {
    const matches = await getMatchedUsers(request.user!.userId);
    return { matches };
  });

  // Get public profile by username
  fastify.get('/:username', async (request) => {
    const { username } = request.params as { username: string };
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, profile: true, createdAt: true },
    });

    if (!user) {
      return { user: null };
    }

    return { user };
  });
}