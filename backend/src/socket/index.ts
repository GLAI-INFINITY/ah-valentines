import { Server as SocketIOServer, Socket } from 'socket.io';
import { FastifyInstance } from 'fastify';
import { verifyToken, JWTPayload } from '../utils/auth.js';
import { prisma } from '../utils/prisma.js';
import { MatchStatus } from '@prisma/client';

interface AuthenticatedSocket extends Socket {
  user?: JWTPayload;
  userId?: string;
}

const userSockets = new Map<string, Set<string>>(); // userId -> Set of socketIds
const matchRooms = new Map<string, Set<string>>(); // matchId -> Set of socketIds

export function setupSocketIO(fastify: FastifyInstance) {
  const io = new SocketIOServer(fastify.server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authentication middleware for Socket.io
  io.use(async (socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    if (!token) return next(new Error('Authentication required'));

    const payload = verifyToken(token);
    if (!payload) return next(new Error('Invalid token'));

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, isSuspended: true },
    });

    if (!user || user.isSuspended) return next(new Error('User not found or suspended'));

    socket.user = payload;
    socket.userId = payload.userId;
    next();
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User connected: ${socket.userId} (${socket.id})`);

    // Track user sockets
    if (!userSockets.has(socket.userId!)) {
      userSockets.set(socket.userId!, new Set());
    }
    userSockets.get(socket.userId!)!.add(socket.id);

    // Join match room
    socket.on('join_match', async (matchId: string) => {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
      });

      if (!match) {
        socket.emit('error', { message: 'Match not found' });
        return;
      }

      if (match.user1Id !== socket.userId && match.user2Id !== socket.userId) {
        socket.emit('error', { message: 'Not part of this match' });
        return;
      }

      if (match.status !== MatchStatus.ACTIVE) {
        socket.emit('error', { message: 'Chat not active' });
        return;
      }

      socket.join(`match:${matchId}`);

      if (!matchRooms.has(matchId)) {
        matchRooms.set(matchId, new Set());
      }
      matchRooms.get(matchId)!.add(socket.id);

      // Notify other user
      socket.to(`match:${matchId}`).emit('user_joined', { userId: socket.userId });

      // Send current reveal status
      const [myConsent, otherConsent] = await Promise.all([
        prisma.revealConsent.findUnique({ where: { matchId_userId: { matchId, userId: socket.userId! } } }),
        prisma.revealConsent.findFirst({ where: { matchId, userId: { not: socket.userId! } } }),
      ]);

      socket.emit('reveal_status', {
        requested: !!myConsent,
        myConsent: myConsent?.consented || false,
        otherConsent: otherConsent?.consented || false,
        bothConsented: !!myConsent?.consented && !!otherConsent?.consented,
      });
    });

    // Leave match room
    socket.on('leave_match', (matchId: string) => {
      socket.leave(`match:${matchId}`);
      matchRooms.get(matchId)?.delete(socket.id);
      socket.to(`match:${matchId}`).emit('user_left', { userId: socket.userId });
    });

    // Send message
    socket.on('message', async (data: { matchId: string; content: string }) => {
      const { matchId, content } = data;

      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match || match.status !== MatchStatus.ACTIVE) {
        socket.emit('error', { message: 'Chat not active' });
        return;
      }

      if (match.user1Id !== socket.userId && match.user2Id !== socket.userId) {
        socket.emit('error', { message: 'Not part of this match' });
        return;
      }

      // Check block
      const otherUserId = match.user1Id === socket.userId ? match.user2Id : match.user1Id;
      const block = await prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: socket.userId!, blockedId: otherUserId },
            { blockerId: otherUserId, blockedId: socket.userId! },
          ],
        },
      });

      if (block) {
        socket.emit('error', { message: 'Cannot send message' });
        return;
      }

      const message = await prisma.message.create({
        data: { matchId, senderId: socket.userId!, content },
        include: { sender: { select: { id: true, username: true } } },
      });

      // Emit to all in room
      io.to(`match:${matchId}`).emit('message', message);
    });

    // Typing indicator
    socket.on('typing', (data: { matchId: string; isTyping: boolean }) => {
      socket.to(`match:${data.matchId}`).emit('typing', { userId: socket.userId, isTyping: data.isTyping });
    });

    // Mark as read
    socket.on('read', async (data: { matchId: string }) => {
      await prisma.message.updateMany({
        where: { matchId: data.matchId, senderId: { not: socket.userId! }, readAt: null },
        data: { readAt: new Date() },
      });
      socket.to(`match:${data.matchId}`).emit('read', { userId: socket.userId });
    });

    // Request identity reveal
    socket.on('reveal_request', async (data: { matchId: string }) => {
      const { matchId } = data;

      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match || match.status !== MatchStatus.ACTIVE) {
        socket.emit('error', { message: 'Chat not active' });
        return;
      }

      if (match.user1Id !== socket.userId && match.user2Id !== socket.userId) {
        socket.emit('error', { message: 'Not part of this match' });
        return;
      }

      let consent = await prisma.revealConsent.findUnique({
        where: { matchId_userId: { matchId, userId: socket.userId! } },
      });

      if (!consent) {
        consent = await prisma.revealConsent.create({
          data: { matchId, userId: socket.userId!, consented: true },
        });
      } else if (!consent.consented) {
        consent = await prisma.revealConsent.update({
          where: { id: consent.id },
          data: { consented: true },
        });
      }

      // Notify other user
      socket.to(`match:${matchId}`).emit('reveal_request', { userId: socket.userId });

      // Send updated status
      const otherConsent = await prisma.revealConsent.findFirst({
        where: { matchId, userId: { not: socket.userId! } },
      });

      io.to(`match:${matchId}`).emit('reveal_status', {
        requested: true,
        myConsent: true,
        otherConsent: otherConsent?.consented || false,
        bothConsented: !!otherConsent?.consented,
      });
    });

    // Respond to reveal request
    socket.on('reveal_response', async (data: { matchId: string; consent: boolean }) => {
      const { matchId, consent } = data;

      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match) {
        socket.emit('error', { message: 'Match not found' });
        return;
      }

      if (match.user1Id !== socket.userId && match.user2Id !== socket.userId) {
        socket.emit('error', { message: 'Not part of this match' });
        return;
      }

      const consentRecord = await prisma.revealConsent.findUnique({
        where: { matchId_userId: { matchId, userId: socket.userId! } },
      });

      if (!consentRecord) {
        socket.emit('error', { message: 'No reveal request found' });
        return;
      }

      await prisma.revealConsent.update({
        where: { id: consentRecord.id },
        data: { consented: consent },
      });

      // Notify other user
      socket.to(`match:${matchId}`).emit('reveal_response', { userId: socket.userId, consent });

      // Send updated status to both
      const myConsent = await prisma.revealConsent.findUnique({
        where: { matchId_userId: { matchId, userId: socket.userId! } },
      });
      const otherConsent = await prisma.revealConsent.findFirst({
        where: { matchId, userId: { not: socket.userId! } },
      });

      io.to(`match:${matchId}`).emit('reveal_status', {
        requested: !!myConsent,
        myConsent: myConsent?.consented || false,
        otherConsent: otherConsent?.consented || false,
        bothConsented: !!myConsent?.consented && !!otherConsent?.consented,
      });
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId} (${socket.id})`);
      userSockets.get(socket.userId!)?.delete(socket.id);
      if (userSockets.get(socket.userId!)?.size === 0) {
        userSockets.delete(socket.userId!);
      }

      // Leave all match rooms
      matchRooms.forEach((sockets, matchId) => {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);
          socket.to(`match:${matchId}`).emit('user_left', { userId: socket.userId });
        }
      });
    });
  });

  return io;
}

// Helper to send notification to user across all their sockets
export function emitToUser(userId: string, event: string, data: any) {
  const sockets = userSockets.get(userId);
  if (sockets) {
    // This would need access to io instance - in practice, store io globally or pass it
  }
}