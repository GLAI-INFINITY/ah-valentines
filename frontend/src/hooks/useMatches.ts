import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function useMatchStatus() {
  return useQuery({
    queryKey: ['matchStatus'],
    queryFn: () => api.getMatchStatus(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// Alias for useMatchStatus
export const useMatches = useMatchStatus;

export function useMatchedUsers() {
  return useQuery({
    queryKey: ['matchedUsers'],
    queryFn: () => api.getMatchedUsers(),
    staleTime: 60 * 1000,
  });
}

export function useMatch(matchId: string) {
  return useQuery({
    queryKey: ['match', matchId],
    queryFn: () => api.getMatch(matchId),
    enabled: !!matchId,
    staleTime: 60 * 1000,
  });
}

export function useRequestMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.requestMatch(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

export function useEndMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ matchId, reason }: { matchId: string; reason?: string }) => api.endMatch(matchId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

export function useChatRequests() {
  return useQuery({
    queryKey: ['chatRequests'],
    queryFn: () => api.getPendingRequests(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useSentChatRequests() {
  return useQuery({
    queryKey: ['sentChatRequests'],
    queryFn: () => api.getSentRequests(),
    staleTime: 60 * 1000,
  });
}

export function useSendChatRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.sendChatRequest(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['sentChatRequests'] });
    },
  });
}

// Alias for useSendChatRequest
export const useRequestChat = useSendChatRequest;

export function useRespondToChatRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, accept }: { requestId: string; accept: boolean }) => api.respondToChatRequest(requestId, accept),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['sentChatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}