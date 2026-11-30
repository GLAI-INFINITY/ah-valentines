import { prisma } from '../utils/prisma.js';
import { ChatRequestStatus, MatchStatus } from '@prisma/client';

async function getMatchBetweenUsers(userId1: string, userId2: string) {
  return prisma.match.findFirst({
    where: {
      OR: [
        { user1Id: userId1, user2Id: userId2 },
        { user1Id: userId2, user2Id: userId1 },
      ],
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
    },
  });
}

export async function sendChatRequest(fromUserId: string, matchId: string) {
  // Verify match exists and user is part of it
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.status !== MatchStatus.PENDING && match.status !== MatchStatus.ACTIVE) {
    throw new Error('Match is not active');
  }

  // Determine the other user
  const toUserId = match.user1Id === fromUserId ? match.user2Id : match.user1Id;
  if (match.user1Id !== fromUserId && match.user2Id !== fromUserId) {
    throw new Error('Not part of this match');
  }

  // Check if request already exists
  const existingRequest = await prisma.chatRequest.findUnique({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
  });

  if (existingRequest) {
    if (existingRequest.status === ChatRequestStatus.PENDING) {
      throw new Error('Chat request already pending');
    }
    // If previous was declined/expired, allow new request
    if (existingRequest.status === ChatRequestStatus.DECLINED || existingRequest.status === ChatRequestStatus.EXPIRED) {
      return prisma.chatRequest.update({
        where: { id: existingRequest.id },
        data: { status: ChatRequestStatus.PENDING, createdAt: new Date(), respondedAt: null },
      });
    }
    throw new Error('Chat already active');
  }

  // Check if users have blocked each other
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: fromUserId, blockedId: toUserId },
        { blockerId: toUserId, blockedId: fromUserId },
      ],
    },
  });

  if (block) throw new Error('Cannot send request to this user');

  // Create chat request
  return prisma.chatRequest.create({
    data: { fromUserId, toUserId, status: ChatRequestStatus.PENDING },
    include: { fromUser: { select: { id: true, username: true, profile: true } } },
  });
}

export async function respondToChatRequest(requestId: string, userId: string, accept: boolean) {
  const request = await prisma.chatRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) throw new Error('Chat request not found');
  if (request.toUserId !== userId) throw new Error('Not authorized');
  if (request.status !== ChatRequestStatus.PENDING) throw new Error('Request already responded to');

  // Find the match between these users
  const match = await getMatchBetweenUsers(request.fromUserId, request.toUserId);
  if (!match) throw new Error('Match not found');

  if (accept) {
    // Activate the match if pending
    if (match.status === MatchStatus.PENDING) {
      await prisma.match.update({
        where: { id: match.id },
        data: { status: MatchStatus.ACTIVE },
      });
    }

    const updatedRequest = await prisma.chatRequest.update({
      where: { id: requestId },
      data: { status: ChatRequestStatus.ACCEPTED, respondedAt: new Date() },
    });
    return { ...updatedRequest, match: { id: match.id, status: match.status } };
  } else {
    return prisma.chatRequest.update({
      where: { id: requestId },
      data: { status: ChatRequestStatus.DECLINED, respondedAt: new Date() },
    });
  }
}

export async function getPendingRequests(userId: string) {
  const requests = await prisma.chatRequest.findMany({
    where: { toUserId: userId, status: ChatRequestStatus.PENDING },
    include: {
      fromUser: { select: { id: true, username: true, profile: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Add match info for each request
  const requestsWithMatch = await Promise.all(
    requests.map(async (req) => {
      const match = await getMatchBetweenUsers(req.fromUserId, req.toUserId);
      return { ...req, match: match ? { id: match.id, status: match.status } : null };
    })
  );

  return requestsWithMatch;
}

export async function getSentRequests(userId: string) {
  const requests = await prisma.chatRequest.findMany({
    where: { fromUserId: userId },
    include: {
      toUser: { select: { id: true, username: true, profile: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Add match info for each request
  const requestsWithMatch = await Promise.all(
    requests.map(async (req) => {
      const match = await getMatchBetweenUsers(req.fromUserId, req.toUserId);
      return { ...req, match: match ? { id: match.id, status: match.status } : null };
    })
  );

  return requestsWithMatch;
}

export async function expireOldRequests(expiryHours: number = 24) {
  const cutoff = new Date(Date.now() - expiryHours * 60 * 60 * 1000);
  return prisma.chatRequest.updateMany({
    where: { status: ChatRequestStatus.PENDING, createdAt: { lt: cutoff } },
    data: { status: ChatRequestStatus.EXPIRED },
  });
}