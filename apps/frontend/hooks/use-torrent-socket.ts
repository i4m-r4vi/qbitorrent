'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { API_URL } from '@/lib/api';
import type { Torrent } from '@/types';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || API_URL;

export function useTorrentSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('torrents:update', (payload: { torrents: Torrent[] }) => {
      queryClient.setQueryData(['torrents'], { torrents: payload.torrents });
    });

    return () => {
      socket.disconnect();
    };
  }, [queryClient]);
}

