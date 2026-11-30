import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useBlockedUsers() {
  return useQuery({
    queryKey: ['blockedUsers'],
    queryFn: () => api.getBlockedUsers(),
    staleTime: 60 * 1000,
  });
}

export function useBlockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason?: string }) => api.blockUser(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => api.unblockUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] });
    },
  });
}

export function useCheckBlocked(userId: string) {
  return useQuery({
    queryKey: ['checkBlocked', userId],
    queryFn: () => api.checkBlocked(userId),
    enabled: !!userId,
    staleTime: 60 * 1000,
  });
}

export function useReportUser() {
  return useMutation({
    mutationFn: ({ reportedUserId, reason, details }: { reportedUserId: string; reason: string; details?: string }) =>
      api.reportUser(reportedUserId, reason, details),
  });
}

// Identity Reveal
export function useRevealStatus(matchId: string) {
  return useQuery({
    queryKey: ['revealStatus', matchId],
    queryFn: () => api.getRevealStatus(matchId),
    enabled: !!matchId,
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useRequestReveal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.requestReveal(matchId),
    onSuccess: (_, matchId) => {
      queryClient.invalidateQueries({ queryKey: ['revealStatus', matchId] });
    },
  });
}

export function useRespondToReveal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ matchId, consent }: { matchId: string; consent: boolean }) => api.respondToReveal(matchId, consent),
    onSuccess: (_, { matchId }) => {
      queryClient.invalidateQueries({ queryKey: ['revealStatus', matchId] });
    },
  });
}

export function useEndConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.endConversation(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}