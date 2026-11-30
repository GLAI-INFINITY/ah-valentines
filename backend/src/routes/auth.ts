import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { hashPassword, verifyPassword, createSession, verifyToken, extractTokenFromHeader } from '../utils/auth.js';
import { registerSchema, loginSchema } from '../utils/validation.js';

export async function authRoutes(fastify: FastifyInstance) {
  // Register
  fastify.post('/register', async (request, reply) => {
    const data = registerSchema.parse(request.body);

    // Check if username or email already exists
    const existing = await prisma.user.findFirst({
      where: { OR: [{ username: data.username }, { email: data.email }] },
    });

    if (existing) {
      return reply.status(400).send({ error: 'Username or email already exists' });
    }

    // Hash password and create user
    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
        displayName: data.displayName,
      },
      select: { id: true, username: true, email: true, isAdmin: true, createdAt: true },
    });

    // Create session
    const { accessToken, refreshToken } = await createSession(user.id);

    // Set cookies
    reply.setCookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });
    reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    });

    return { user, accessToken };
  });

  // Login
  fastify.post('/login', async (request, reply) => {
    const data = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (!user) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    if (user.isSuspended) {
      return reply.status(403).send({ error: 'Account suspended', reason: user.suspendedReason });
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = await createSession(user.id);

    reply.setCookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });
    reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return {
      user: { id: user.id, username: user.username, email: user.email, isAdmin: user.isAdmin },
      accessToken,
    };
  });

  // Logout
  fastify.post('/logout', async (request, reply) => {
    reply.clearCookie('accessToken', { path: '/' });
    reply.clearCookie('refreshToken', { path: '/' });
    return { success: true };
  });

  // Get current user
  fastify.get('/me', async (request, reply) => {
    const token = extractTokenFromHeader(request.headers.authorization) || request.cookies.accessToken;
    if (!token) return reply.status(401).send({ error: 'Not authenticated' });

    const payload = verifyToken(token);
    if (!payload) return reply.status(401).send({ error: 'Invalid token' });

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, username: true, email: true, displayName: true, isAdmin: true, isSuspended: true, createdAt: true, profile: true },
    });

    if (!user || user.isSuspended) return reply.status(401).send({ error: 'User not found' });

    return { user };
  });

  // Refresh token
  fastify.post('/refresh', async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (!refreshToken) return reply.status(401).send({ error: 'No refresh token' });

    const payload = verifyToken(refreshToken);
    if (!payload) return reply.status(401).send({ error: 'Invalid refresh token' });

    const { accessToken, refreshToken: newRefreshToken } = await createSession(payload.userId);

    reply.setCookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });
    reply.setCookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return { accessToken };
  });
}