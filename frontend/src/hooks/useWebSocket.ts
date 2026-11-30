import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseSocketOptions {
  autoConnect?: boolean;
}

export function useSocket(matchId?: string, options: UseSocketOptions = {}) {
  const { autoConnect = true } = options;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const matchIdRef = useRef(matchId);

  // Update matchId ref when it changes
  useEffect(() => {
    matchIdRef.current = matchId;
  }, [matchId]);

  useEffect(() => {
    if (!autoConnect) return;

    const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:3001';
    const token = localStorage.getItem('accessToken');
    const newSocket = io(wsUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      // Join match room if matchId is provided
      if (matchIdRef.current) {
        newSocket.emit('join_match', matchIdRef.current);
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [autoConnect]);

  // Join/leave match room when matchId changes
  useEffect(() => {
    if (socket && isConnected && matchId) {
      socket.emit('join_match', matchId);
      return () => {
        socket.emit('leave_match', matchId);
      };
    }
  }, [socket, isConnected, matchId]);

  return { socket, isConnected };
}

// Hook for global socket (not tied to a specific match)
export function useGlobalSocket(options: UseSocketOptions = {}) {
  return useSocket(undefined, options);
}