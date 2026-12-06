import type { Response, NextFunction } from 'express';
import fs from 'fs/promises';
import { z } from 'zod';
import { qbittorrentService } from '../services/qbittorrent.service.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

const hashSchema = z.string().regex(/^[a-fA-F0-9]{40}$|^[a-zA-Z2-7]{32}$/, 'Invalid torrent hash');

const addMagnetSchema = z.object({
  magnets: z
    .array(
      z
        .string()
        .trim()
        .refine((v) => v.startsWith('magnet:?xt=urn:btih:'), 'Invalid magnet link')
    )
    .min(1)
    .max(20),
  paused: z.boolean().optional(),
  sequentialDownload: z.boolean().optional(),
  dlLimitKb: z.number().int().min(0).optional(),
  upLimitKb: z.number().int().min(0).optional(),
});

const limitsSchema = z.object({
  dlLimitKb: z.number().int().min(0).optional(),
  upLimitKb: z.number().int().min(0).optional(),
  ratioLimit: z.number().min(-1).max(100).optional(),
  seedingTimeLimitMins: z.number().int().min(-1).max(525600).optional(),
});

async function ensureDiskSpaceAvailable(): Promise<void> {
  try {
    const stats = await fs.statfs(env.downloadDir);
    const availableMb = (Number(stats.bavail) * Number(stats.bsize)) / (1024 * 1024);
    if (availableMb < env.reservedDiskMb) {
      throw new AppError(
        507,
        `Insufficient disk space: ${Math.floor(availableMb)} MB available, ${env.reservedDiskMb} MB reserved.`,
        'INSUFFICIENT_STORAGE'
      );
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    // If downloadDir doesn't exist yet in local dev, skip blocking
  }
}

export async function listTorrents(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter = typeof req.query.filter === 'string' ? req.query.filter : undefined;
    const torrents = await qbittorrentService.getTorrents(filter);
    res.json({ torrents });
  } catch (err) {
    next(err);
  }
}

export async function getTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    const torrent = await qbittorrentService.getTorrent(hash);
    if (!torrent) {
      throw new AppError(404, 'Torrent not found', 'TORRENT_NOT_FOUND');
    }
    const files = await qbittorrentService.getTorrentFiles(hash);
    res.json({ torrent, files });
  } catch (err) {
    if (err instanceof z.ZodError) {
      next(new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR'));
      return;
    }
    next(err);
  }
}

export async function addTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await ensureDiskSpaceAvailable();

    if (req.file) {
      await qbittorrentService.addTorrentFile(req.file.buffer, req.file.originalname, {
        savepath: env.downloadDir,
        paused: req.body.paused === 'true',
        sequentialDownload: req.body.sequentialDownload === 'true',
      });
      res.status(201).json({ message: 'Torrent file added' });
      return;
    }

    const bodyInput =
      typeof req.body.magnet === 'string'
        ? { ...req.body, magnets: [req.body.magnet] }
        : req.body;

    const parsed = addMagnetSchema.safeParse(bodyInput);
    if (!parsed.success) {
      throw new AppError(400, 'Provide valid magnet link(s) or a .torrent file', 'VALIDATION_ERROR');
    }

    const { magnets, paused, sequentialDownload, dlLimitKb, upLimitKb } = parsed.data;
    await qbittorrentService.addMagnet(magnets, {
      savepath: env.downloadDir,
      paused,
      sequentialDownload,
      dlLimit: dlLimitKb !== undefined ? dlLimitKb * 1024 : undefined,
      upLimit: upLimitKb !== undefined ? upLimitKb * 1024 : undefined,
    });

    res.status(201).json({ message: `Added ${magnets.length} magnet(s)` });
  } catch (err) {
    next(err);
  }
}

export async function pauseTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    await qbittorrentService.pauseTorrents([hash]);
    res.json({ message: 'Torrent paused' });
  } catch (err) {
    next(err instanceof z.ZodError ? new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR') : err);
  }
}

export async function resumeTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    await qbittorrentService.resumeTorrents([hash]);
    res.json({ message: 'Torrent resumed' });
  } catch (err) {
    next(err instanceof z.ZodError ? new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR') : err);
  }
}

export async function recheckTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    await qbittorrentService.recheckTorrents([hash]);
    res.json({ message: 'Torrent recheck started' });
  } catch (err) {
    next(err instanceof z.ZodError ? new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR') : err);
  }
}

export async function deleteTorrent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    const deleteFiles = req.query.deleteFiles === 'true';
    await qbittorrentService.deleteTorrents([hash], deleteFiles);
    res.json({ message: deleteFiles ? 'Torrent and files deleted' : 'Torrent removed' });
  } catch (err) {
    next(err instanceof z.ZodError ? new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR') : err);
  }
}

export async function updateTorrentLimits(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const hash = hashSchema.parse(req.params.id);
    const parsed = limitsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'Invalid limit values', 'VALIDATION_ERROR');
    }

    const { dlLimitKb, upLimitKb, ratioLimit, seedingTimeLimitMins } = parsed.data;
    if (dlLimitKb !== undefined) {
      await qbittorrentService.setDownloadLimit([hash], dlLimitKb * 1024);
    }
    if (upLimitKb !== undefined) {
      await qbittorrentService.setUploadLimit([hash], upLimitKb * 1024);
    }
    if (ratioLimit !== undefined || seedingTimeLimitMins !== undefined) {
      await qbittorrentService.setShareLimits(
        [hash],
        ratioLimit ?? -1,
        seedingTimeLimitMins ?? -1
      );
    }

    res.json({ message: 'Torrent limits updated' });
  } catch (err) {
    next(err instanceof z.ZodError ? new AppError(400, 'Invalid torrent hash', 'VALIDATION_ERROR') : err);
  }
}

