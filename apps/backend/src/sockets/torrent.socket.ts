import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.middleware.js';
import { qbittorrentService } from '../services/qbittorrent.service.js';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function initTorrentSocket(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.frontendUrl,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const cookies = parseCookies(socket.handshake.headers.cookie);
    const token = cookies[AUTH_COOKIE_NAME];
    if (!token) {
      next(new Error('Authentication required'));
      return;
    }
    try {
      jwt.verify(token, env.jwtSecret);
      next();
    } catch {
      next(new Error('Invalid session'));
    }
  });

  let timer: NodeJS.Timeout | null = null;
  const completedHashes = new Set<string>();

  const startPolling = () => {
    if (timer) return;
    timer = setInterval(async () => {
      if (io.engine.clientsCount === 0) return;
      try {
        const [torrents, transfer] = await Promise.all([
          qbittorrentService.getTorrents(),
          qbittorrentService.getTransferInfo(),
        ]);

        for (const t of torrents) {
          if (t.progress >= 1 && !completedHashes.has(t.hash)) {
            completedHashes.add(t.hash);
            io.emit('torrent:completed', { hash: t.hash, name: t.name });
          }
        }

        io.emit('torrents:update', { torrents, transfer });
      } catch {
        // qBittorrent offline; skip this tick
      }
    }, 3000);
  };

  const stopPollingIfIdle = () => {
    if (io.engine.clientsCount === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  io.on('connection', (socket) => {
    startPolling();
    socket.on('disconnect', () => {
      stopPollingIfIdle();
    });
  });

  return io;
}

