import { prisma } from '../utils/prisma.js';
import { MatchStatus } from '@prisma/client';

export async function sendMessage(matchId: string, senderId: string, content: string) {
  // Verify match exists and is active
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.status !== MatchStatus.ACTIVE) throw new Error('Chat not active');
  if (match.user1Id !== senderId && match.user2Id !== senderId) throw new Error('Not part of this match');

  // Check if users have blocked each other
  const otherUserId = match.user1Id === senderId ? match.user2Id : match.user1Id;
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: senderId, blockedId: otherUserId },
        { blockerId: otherUserId, blockedId: senderId },
      ],
    },
  });

  if (block) throw new Error('Cannot send message to this user');

  return prisma.message.create({
    data: { matchId, senderId, content },
    include: { sender: { select: { id: true, username: true } } },
  });
}

export async function getMessages(matchId: string, userId: string, limit: number = 50, before?: Date) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.user1Id !== userId && match.user2Id !== userId) throw new Error('Not part of this match');
  if (match.status !== MatchStatus.ACTIVE) throw new Error('Chat not active');

  return prisma.message.findMany({
    where: {
      matchId,
      createdAt: before ? { lt: before } : undefined,
    },
    include: { sender: { select: { id: true, username: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export async function markAsRead(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.user1Id !== userId && match.user2Id !== userId) throw new Error('Not part of this match');

  return prisma.message.updateMany({
    where: { matchId, senderId: { not: userId }, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function getUnreadCount(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      status: MatchStatus.ACTIVE,
    },
    select: { id: true },
  });

  const matchIds = matches.map(m => m.id);

  return prisma.message.count({
    where: { matchId: { in: matchIds }, senderId: { not: userId }, readAt: null },
  });
}