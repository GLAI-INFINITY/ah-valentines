import { prisma } from '../utils/prisma.js';
import { MatchStatus } from '@prisma/client';

export async function runMatching(eventId?: string): Promise<{ matched: number; unmatched: number }> {
  // Get all users who are not suspended and don't have an active match
  const users = await prisma.user.findMany({
    where: {
      isSuspended: false,
      matchesAsUser1: { none: { status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] } } },
      matchesAsUser2: { none: { status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] } } },
    },
    select: { id: true },
  });

  if (users.length < 2) {
    return { matched: 0, unmatched: users.length };
  }

  // Shuffle users randomly (Fisher-Yates shuffle)
  const shuffled = [...users].sort(() => Math.random() - 0.5);

  let matched = 0;
  const matchedUserIds = new Set<string>();

  for (let i = 0; i < shuffled.length - 1; i += 2) {
    const user1 = shuffled[i];
    const user2 = shuffled[i + 1];

    if (matchedUserIds.has(user1.id) || matchedUserIds.has(user2.id)) continue;

    // Check if they're already matched (shouldn't happen due to query, but safety check)
    const existingMatch = await prisma.match.findFirst({
      where: {
        OR: [
          { user1Id: user1.id, user2Id: user2.id },
          { user1Id: user2.id, user2Id: user1.id },
        ],
        status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
      },
    });

    if (existingMatch) continue;

    // Create the match
    await prisma.match.create({
      data: {
        user1Id: user1.id,
        user2Id: user2.id,
        status: MatchStatus.PENDING,
      },
    });

    matchedUserIds.add(user1.id);
    matchedUserIds.add(user2.id);
    matched += 2;
  }

  const unmatched = users.length - matched;
  return { matched, unmatched };
}

export async function resetAllMatches(): Promise<number> {
  const result = await prisma.match.updateMany({
    where: { status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] } },
    data: { status: MatchStatus.ENDED, endedAt: new Date(), endReason: 'Admin reset' },
  });
  return result.count;
}

export async function getUserMatch(userId: string) {
  return prisma.match.findFirst({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
    },
    include: {
      user1: { select: { id: true, username: true, profile: true } },
      user2: { select: { id: true, username: true, profile: true } },
    },
  });
}

export async function getMatchById(matchId: string) {
  return prisma.match.findUnique({
    where: { id: matchId },
    include: {
      user1: { select: { id: true, username: true, displayName: true, profile: true } },
      user2: { select: { id: true, username: true, displayName: true, profile: true } },
    },
  });
}

export async function endMatch(matchId: string, userId: string, reason?: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.status === MatchStatus.ENDED) throw new Error('Match already ended');

  // Verify user is part of this match
  if (match.user1Id !== userId && match.user2Id !== userId) {
    throw new Error('Not authorized to end this match');
  }

  return prisma.match.update({
    where: { id: matchId },
    data: {
      status: MatchStatus.ENDED,
      endedAt: new Date(),
      endedBy: userId,
      endReason: reason || 'User ended conversation',
    },
  });
}

export async function activateMatch(matchId: string) {
  return prisma.match.update({
    where: { id: matchId },
    data: { status: MatchStatus.ACTIVE },
  });
}