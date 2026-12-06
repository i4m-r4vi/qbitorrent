import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler } from './utils/errors.js';
import { qbittorrentService } from './services/qbittorrent.service.js';
import { apiRateLimiter } from './middleware/auth.middleware.js';
import { initTorrentSocket } from './sockets/torrent.socket.js';
import authRoutes from './routes/auth.routes.js';
import torrentsRoutes from './routes/torrents.routes.js';
import filesRoutes from './routes/files.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import systemRoutes from './routes/system.routes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', apiRateLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/torrents', torrentsRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/system', systemRoutes);

app.get('/api/health', async (_req, res) => {
  let qbittorrent: { connected: boolean; version?: string } = { connected: false };
  try {
    const version = await qbittorrentService.getVersion();
    qbittorrent = { connected: true, version: version.trim() };
  } catch {
    qbittorrent = { connected: false };
  }

  res.json({
    status: 'ok',
    service: 'torrent-cloud-backend',
    qbittorrent,
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

const httpServer = http.createServer(app);
initTorrentSocket(httpServer);

httpServer.listen(env.port, '127.0.0.1', () => {
  console.log(`[backend] listening on http://127.0.0.1:${env.port} (${env.nodeEnv})`);
});
