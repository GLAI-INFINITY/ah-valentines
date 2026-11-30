import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useCallback, useState } from 'react';
import { api } from '../lib/api';
import { socketManager } from '../lib/socket';
import { useAuthStore } from '../store/authStore';
import type { Message, RevealStatus, RevealedIdentity } from '../types';

type TimeoutId = ReturnType<typeof setTimeout>;

export function useMessages(matchId: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ['messages', matchId],
    queryFn: () => api.getMessages(matchId),
    enabled: enabled && !!matchId,
    staleTime: 10 * 1000,
    refetchInterval: false,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ matchId, content }: { matchId: string; content: string }) => api.sendMessage(matchId, content),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.matchId] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.markAsRead(matchId),
    onSuccess: (_, matchId) => {
      queryClient.invalidateQueries({ queryKey: ['messages', matchId] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    },
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['unreadCount'],
    queryFn: () => api.getUnreadCount(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

// Chat hook for REST-based chat (match details)
export function useChat(matchId: string) {
  return useQuery({
    queryKey: ['chat', matchId],
    queryFn: () => api.getMatch(matchId),
    enabled: !!matchId,
    staleTime: 60 * 1000,
  });
}

// Typing indicator hook
export function useTyping(matchId: string) {
  const sendTyping = useCallback((isTyping: boolean) => {
    socketManager.sendTyping(matchId, isTyping);
  }, [matchId]);

  return { sendTyping };
}

// Identity Reveal hook
export function useRevealIdentity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ matchId, consent }: { matchId: string; consent: boolean }) => api.respondToReveal(matchId, consent),
    onSuccess: (_, { matchId }) => {
      queryClient.invalidateQueries({ queryKey: ['revealStatus', matchId] });
      queryClient.invalidateQueries({ queryKey: ['chat', matchId] });
    },
  });
}

// End Chat hook
export function useEndChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.endConversation(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
      queryClient.invalidateQueries({ queryKey: ['matchedUsers'] });
    },
  });
}

// Chat Requests
export function useChatRequests() {
  return useQuery({
    queryKey: ['chatRequests'],
    queryFn: () => api.getPendingRequests(),
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  });
}

export function useRequestChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (matchId: string) => api.sendChatRequest(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRequests'] });
      queryClient.invalidateQueries({ queryKey: ['matchStatus'] });
    },
  });
}

// Socket-based real-time chat hook
export function useRealtimeChat(matchId: string | null) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [revealStatus, setRevealStatus] = useState<RevealStatus | null>(null);
  const [revealedIdentity, setRevealedIdentity] = useState<RevealedIdentity | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const messagesRef = useRef(messages);
  const typingTimeoutsRef = useRef<Map<string, TimeoutId>>(new Map());

  messagesRef.current = messages;

  // Fetch initial messages and reveal status
  const fetchInitialData = useCallback(async () => {
    if (!matchId || !user) return;
    try {
      const [messagesData, statusData] = await Promise.all([
        api.getMessages(matchId),
        api.getRevealStatus(matchId),
      ]);
      setMessages(messagesData.messages.reverse());
      setRevealStatus(statusData.status);
      if (statusData.status.bothConsented) {
        const identityData = await api.getRevealedIdentity(matchId);
        setRevealedIdentity(identityData.identity);
      }
    } catch (error) {
      console.error('Failed to fetch chat data:', error);
    }
  }, [matchId, user]);

  useEffect(() => {
    if (!matchId || !user) return;

    const token = localStorage.getItem('accessToken');
    if (!token) return;

    let mounted = true;

    const connectSocket = async () => {
      try {
        await socketManager.connect(token);
        if (!mounted) return;

        socketManager.joinMatch(matchId);
        setIsConnected(true);
        fetchInitialData();
      } catch (error) {
        console.error('Socket connection failed:', error);
      }
    };

    connectSocket();

    // Event handlers
    const handleMessage = (message: Message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };

    const handleTyping = (data: { userId: string; isTyping: boolean }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        if (data.isTyping) {
          next.add(data.userId);
        } else {
          next.delete(data.userId);
        }
        return next;
      });

      // Clear typing after 3 seconds
      const existingTimeout = typingTimeoutsRef.current.get(data.userId);
      if (existingTimeout) clearTimeout(existingTimeout);
      if (data.isTyping) {
        const timeout = setTimeout(() => {
          setTypingUsers(prev => {
            const next = new Set(prev);
            next.delete(data.userId);
            return next;
          });
        }, 3000);
        typingTimeoutsRef.current.set(data.userId, timeout);
      }
    };

    const handleRead = (_data: { userId: string }) => {
      // Messages marked as read by other user
    };

    const handleRevealStatus = (status: RevealStatus) => {
      setRevealStatus(status);
      if (status.bothConsented) {
        api.getRevealedIdentity(matchId).then(data => {
          setRevealedIdentity(data.identity);
        });
      }
    };

    const handleRevealRequest = (_data: { userId: string }) => {
      // Notification handled by reveal_status event
    };

    const handleRevealResponse = (_data: { userId: string; consent: boolean }) => {
      // Notification handled by reveal_status event
    };

    const handleUserJoined = (_data: { userId: string }) => {
      // Other user joined
    };

    const handleUserLeft = (_data: { userId: string }) => {
      // Other user left
    };

    const handleError = (error: { message: string }) => {
      console.error('Socket error:', error.message);
    };

    const handleDisconnect = (reason: string) => {
      setIsConnected(false);
      console.log('Disconnected:', reason);
    };

    socketManager.on('message', handleMessage);
    socketManager.on('typing', handleTyping);
    socketManager.on('read', handleRead);
    socketManager.on('reveal_status', handleRevealStatus);
    socketManager.on('reveal_request', handleRevealRequest);
    socketManager.on('reveal_response', handleRevealResponse);
    socketManager.on('user_joined', handleUserJoined);
    socketManager.on('user_left', handleUserLeft);
    socketManager.on('error', handleError);
    socketManager.on('disconnect', handleDisconnect);

    return () => {
      mounted = false;
      socketManager.leaveMatch(matchId);
      socketManager.off('message', handleMessage);
      socketManager.off('typing', handleTyping);
      socketManager.off('read', handleRead);
      socketManager.off('reveal_status', handleRevealStatus);
      socketManager.off('reveal_request', handleRevealRequest);
      socketManager.off('reveal_response', handleRevealResponse);
      socketManager.off('user_joined', handleUserJoined);
      socketManager.off('user_left', handleUserLeft);
      socketManager.off('error', handleError);
      socketManager.off('disconnect', handleDisconnect);
      typingTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
      typingTimeoutsRef.current.clear();
    };
  }, [matchId, user, fetchInitialData]);

  const sendMessage = useCallback((content: string) => {
    if (!matchId) return;
    socketManager.sendMessage(matchId, content);
  }, [matchId]);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (!matchId) return;
    socketManager.sendTyping(matchId, isTyping);
  }, [matchId]);

  const markAsRead = useCallback(() => {
    if (!matchId) return;
    socketManager.markAsRead(matchId);
  }, [matchId]);

  const requestReveal = useCallback(() => {
    if (!matchId) return;
    socketManager.requestReveal(matchId);
  }, [matchId]);

  const respondToReveal = useCallback((consent: boolean) => {
    if (!matchId) return;
    socketManager.respondToReveal(matchId, consent);
  }, [matchId]);

  return {
    messages,
    setMessages,
    typingUsers,
    revealStatus,
    revealedIdentity,
    isConnected,
    sendMessage,
    sendTyping,
    markAsRead,
    requestReveal,
    respondToReveal,
  };
}