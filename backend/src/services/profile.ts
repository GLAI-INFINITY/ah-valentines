import { prisma } from '../utils/prisma.js';

export async function getProfile(userId: string) {
  return prisma.profile.findUnique({
    where: { userId },
  });
}

export async function getProfileWithUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      displayName: true,
      isAdmin: true,
      createdAt: true,
      profile: true,
    },
  });
}

export async function updateProfile(userId: string, data: { bio?: string; interests?: string[]; avatarUrl?: string }) {
  return prisma.profile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export async function getMatchedUsers(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
      status: { in: ['PENDING', 'ACTIVE'] },
    },
    include: {
      user1: { select: { id: true, username: true, profile: true } },
      user2: { select: { id: true, username: true, profile: true } },
    },
  });

  return matches.map(match => {
    const otherUser = match.user1Id === userId ? match.user2 : match.user1;
    return {
      matchId: match.id,
      status: match.status,
      matchedAt: match.matchedAt,
      user: otherUser,
    };
  });
}

export async function getPublicProfile(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      profile: true,
      createdAt: true,
    },
  });
}