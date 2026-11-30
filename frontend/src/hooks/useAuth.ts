import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';

export function useCurrentUser() {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  const { data, isLoading: queryLoading, refetch } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => api.getMe(),
    enabled: isAuthenticated && !user,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  return {
    user: data?.user || user,
    isLoading: isLoading || queryLoading,
    isAuthenticated,
    refetch,
  };
}

export function useLogin() {
  const { login } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) => login(username, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
}

export function useRegister() {
  const { register } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { username: string; email: string; password: string; displayName?: string }) => register(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
}

export function useLogout() {
  const { logout } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export function useUpdateProfile() {
  const { updateProfile } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { bio?: string; interests?: string[]; avatarUrl?: string }) => updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
}

export function useMatchedUsers() {
  return useQuery({
    queryKey: ['matchedUsers'],
    queryFn: () => api.getMatchedUsers(),
    staleTime: 60 * 1000,
  });
}