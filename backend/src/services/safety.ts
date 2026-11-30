import { prisma } from '../utils/prisma.js';
import { MatchStatus, ReportReason, ReportStatus, ChatRequestStatus } from '@prisma/client';

export async function blockUser(blockerId: string, blockedId: string, reason?: string) {
  if (blockerId === blockedId) throw new Error('Cannot block yourself');

  // Check if already blocked
  const existing = await prisma.block.findUnique({
    where: { blockerId_blockedId: { blockerId, blockedId } },
  });

  if (existing) return existing;

  // End any active match between them
  await prisma.match.updateMany({
    where: {
      OR: [
        { user1Id: blockerId, user2Id: blockedId },
        { user1Id: blockedId, user2Id: blockerId },
      ],
      status: { in: [MatchStatus.PENDING, MatchStatus.ACTIVE] },
    },
    data: { status: MatchStatus.ENDED, endedAt: new Date(), endedBy: blockerId, endReason: 'User blocked' },
  });

  // Delete any pending chat requests
  await prisma.chatRequest.deleteMany({
    where: {
      OR: [
        { fromUserId: blockerId, toUserId: blockedId },
        { fromUserId: blockedId, toUserId: blockerId },
      ],
      status: ChatRequestStatus.PENDING,
    },
  });

  return prisma.block.create({
    data: { blockerId, blockedId, reason },
  });
}

export async function unblockUser(blockerId: string, blockedId: string) {
  return prisma.block.delete({
    where: { blockerId_blockedId: { blockerId, blockedId } },
  });
}

export async function getBlockedUsers(userId: string) {
  return prisma.block.findMany({
    where: { blockerId: userId },
    include: { blocked: { select: { id: true, username: true, profile: true } } },
  });
}

export async function isBlocked(userId1: string, userId2: string): Promise<boolean> {
  const block = await prisma.block.findFirst({
    where: {
      OR: [
        { blockerId: userId1, blockedId: userId2 },
        { blockerId: userId2, blockedId: userId1 },
      ],
    },
  });
  return !!block;
}

export async function reportUser(reporterId: string, reportedId: string, reason: ReportReason, details?: string) {
  if (reporterId === reportedId) throw new Error('Cannot report yourself');

  return prisma.report.create({
    data: { reporterId, reportedId, reason, details },
  });
}

export async function getReports(filters: { status?: ReportStatus | 'all'; page: number; limit: number }) {
  const where = filters.status && filters.status !== 'all' ? { status: filters.status } : {};

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      where,
      include: {
        reporter: { select: { id: true, username: true, email: true } },
        reported: { select: { id: true, username: true, email: true, isSuspended: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.report.count({ where }),
  ]);

  return { reports, total, page: filters.page, limit: filters.limit };
}

export async function updateReportStatus(reportId: string, status: ReportStatus, adminId: string, resolution?: string) {
  return prisma.report.update({
    where: { id: reportId },
    data: { status, resolvedAt: new Date(), resolvedBy: adminId, resolution },
  });
}

export async function requestIdentityReveal(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.status !== MatchStatus.ACTIVE) throw new Error('Chat not active');
  if (match.user1Id !== userId && match.user2Id !== userId) throw new Error('Not part of this match');

  const existing = await prisma.revealConsent.findUnique({
    where: { matchId_userId: { matchId, userId } },
  });

  if (existing) {
    if (existing.consented) throw new Error('Already requested reveal');
    return existing;
  }

  return prisma.revealConsent.create({
    data: { matchId, userId, consented: true },
  });
}

export async function respondToRevealRequest(matchId: string, userId: string, consent: boolean) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.user1Id !== userId && match.user2Id !== userId) throw new Error('Not part of this match');

  const consentRecord = await prisma.revealConsent.findUnique({
    where: { matchId_userId: { matchId, userId } },
  });

  if (!consentRecord) throw new Error('No reveal request found');

  return prisma.revealConsent.update({
    where: { id: consentRecord.id },
    data: { consented: consent },
  });
}

export async function getRevealStatus(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) throw new Error('Match not found');
  if (match.user1Id !== userId && match.user2Id !== userId) throw new Error('Not part of this match');

  const [myConsent, otherConsent] = await Promise.all([
    prisma.revealConsent.findUnique({ where: { matchId_userId: { matchId, userId } } }),
    prisma.revealConsent.findFirst({
      where: { matchId, userId: { not: userId } },
    }),
  ]);

  return {
    requested: !!myConsent,
    myConsent: myConsent?.consented || false,
    otherConsent: otherConsent?.consented || false,
    bothConsented: !!myConsent?.consented && !!otherConsent?.consented,
  };
}

export async function getRevealedIdentity(matchId: string, userId: string) {
  const status = await getRevealStatus(matchId, userId);
  if (!status.bothConsented) throw new Error('Identity not revealed');

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      user1: { select: { id: true, displayName: true } },
      user2: { select: { id: true, displayName: true } },
    },
  });

  if (!match) throw new Error('Match not found');

  const otherUser = match.user1Id === userId ? match.user2 : match.user1;
  return { displayName: otherUser.displayName };
}

export async function endConversation(matchId: string, userId: string) {
  return prisma.match.update({
    where: { id: matchId },
    data: { status: MatchStatus.ENDED, endedAt: new Date(), endedBy: userId, endReason: 'User ended conversation' },
  });
}