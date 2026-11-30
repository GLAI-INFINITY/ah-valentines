import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { EventSettings } from '../types';

export function useAdminStats() {
  return useQuery({
    queryKey: ['adminStats'],
    queryFn: () => api.getAdminStats(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useAdminUsers(params: { page: number; limit: number; search?: string; status?: string }) {
  return useQuery({
    queryKey: ['adminUsers', params],
    queryFn: () => api.getAdminUsers(params),
    staleTime: 30 * 1000,
  });
}

export function useAdminUserDetails(userId: string) {
  return useQuery({
    queryKey: ['adminUser', userId],
    queryFn: () => api.getAdminUserDetails(userId),
    enabled: !!userId,
    staleTime: 60 * 1000,
  });
}

export function useSuspendUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) => api.suspendUser(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });
}

export function useUnsuspendUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => api.unsuspendUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });
}

export function useAdminMatches(params: { page: number; limit: number; status?: string }) {
  return useQuery({
    queryKey: ['adminMatches', params],
    queryFn: () => api.getAdminMatches(params),
    staleTime: 30 * 1000,
  });
}

export function useEndMatchAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ matchId, reason }: { matchId: string; reason: string }) => api.endMatchAdmin(matchId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMatches'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });
}

export function useAdminReports(params: { page: number; limit: number; status?: string }) {
  return useQuery({
    queryKey: ['adminReports', params],
    queryFn: () => api.getAdminReports(params),
    staleTime: 30 * 1000,
  });
}

export function useUpdateReportStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, status, resolution }: { reportId: string; status: string; resolution?: string }) =>
      api.updateReportStatus(reportId, status, resolution),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminReports'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ['adminSettings'],
    queryFn: () => api.getAdminSettings(),
    staleTime: 60 * 1000,
  });
}

export function useUpdateAdminSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<EventSettings>) => api.updateAdminSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminSettings'] });
    },
  });
}

export function useRunMatching() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.runMatching(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      queryClient.invalidateQueries({ queryKey: ['adminMatches'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

// Aliases for admin pages
export const useEndMatch = useEndMatchAdmin;
export const useUpdateReport = useUpdateReportStatus;