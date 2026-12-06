import type { Response, NextFunction } from 'express';
import os from 'os';
import fs from 'fs/promises';
import { env } from '../config/env.js';
import { qbittorrentService } from '../services/qbittorrent.service.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export async function getSystemStats(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const loadAvg = os.loadavg();
    const cpuCount = os.cpus().length;

    let transferInfo = null;
    try {
      transferInfo = await qbittorrentService.getTransferInfo();
    } catch {
      transferInfo = null;
    }

    res.json({
      cpu: {
        cores: cpuCount,
        load1m: loadAvg[0] ?? 0,
        load5m: loadAvg[1] ?? 0,
        load15m: loadAvg[2] ?? 0,
      },
      memory: {
        totalBytes: totalMem,
        usedBytes: usedMem,
        freeBytes: freeMem,
        usagePercent: Math.round((usedMem / totalMem) * 100),
      },
      uptimeSeconds: Math.floor(os.uptime()),
      transfer: transferInfo,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStorageStats(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const targetDir = env.downloadDir;
    let totalBytes = 0;
    let freeBytes = 0;
    let availableBytes = 0;

    try {
      const stats = await fs.statfs(targetDir);
      totalBytes = Number(stats.blocks) * Number(stats.bsize);
      freeBytes = Number(stats.bfree) * Number(stats.bsize);
      availableBytes = Number(stats.bavail) * Number(stats.bsize);
    } catch {
      const fallbackStats = await fs.statfs(process.cwd());
      totalBytes = Number(fallbackStats.blocks) * Number(fallbackStats.bsize);
      freeBytes = Number(fallbackStats.bfree) * Number(fallbackStats.bsize);
      availableBytes = Number(fallbackStats.bavail) * Number(fallbackStats.bsize);
    }

    const usedBytes = Math.max(0, totalBytes - freeBytes);

    res.json({
      path: targetDir,
      totalBytes,
      usedBytes,
      availableBytes,
      reservedBytes: env.reservedDiskMb * 1024 * 1024,
      usagePercent: totalBytes > 0 ? Math.round((usedBytes / totalBytes) * 100) : 0,
    });
  } catch (err) {
    next(err);
  }
}

