import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-production',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || '',
  qbittorrentUrl: (process.env.QBITTORRENT_URL || 'http://127.0.0.1:8080').replace(/\/+$/, ''),
  qbittorrentUsername: process.env.QBITTORRENT_USERNAME || 'admin',
  qbittorrentPassword: process.env.QBITTORRENT_PASSWORD || 'adminadmin',
  downloadDir: process.env.DOWNLOAD_DIR || '/var/lib/torrent-cloud/downloads',
  tempUploadDir: process.env.TEMP_UPLOAD_DIR || '/var/lib/torrent-cloud/tmp',
  reservedDiskMb: parseInt(process.env.RESERVED_DISK_MB || '1024', 10),
} as const;
