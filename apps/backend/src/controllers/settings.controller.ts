import type { Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../services/prisma.service.js';
import { qbittorrentService } from '../services/qbittorrent.service.js';
import { AppError } from '../utils/errors.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

const updateSettingsSchema = z.object({
  maxActiveDownloads: z.number().int().min(1).max(10).optional(),
  maxActiveSeeds: z.number().int().min(1).max(20).optional(),
  maxGlobalConnections: z.number().int().min(5).max(200).optional(),
  defaultDownloadLimitKb: z.number().int().min(0).optional(),
  defaultUploadLimitKb: z.number().int().min(0).optional(),
  defaultRatioLimit: z.number().min(0).max(50).optional(),
  defaultSeedingTimeMins: z.number().int().min(0).max(525600).optional(),
  reservedDiskMb: z.number().int().min(256).max(51200).optional(),
});

export async function getSettings(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await prisma.appSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'Invalid settings values', 'VALIDATION_ERROR');
    }

    const settings = await prisma.appSettings.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: { id: 1, ...parsed.data },
    });

    // Sync relevant limits to qBittorrent-nox if reachable
    try {
      await qbittorrentService.setPreferences({
        max_active_downloads: settings.maxActiveDownloads,
        max_active_uploads: settings.maxActiveSeeds,
        max_active_torrents: settings.maxActiveDownloads + settings.maxActiveSeeds,
        max_connec: settings.maxGlobalConnections,
        dl_limit: settings.defaultDownloadLimitKb * 1024,
        up_limit: settings.defaultUploadLimitKb * 1024,
      });
    } catch {
      // qBittorrent may be offline in local dev; SQLite settings are still saved
    }

    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

