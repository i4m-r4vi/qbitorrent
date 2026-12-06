import type { Response, NextFunction } from 'express';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

const MIME_MAP: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.srt': 'text/plain; charset=utf-8',
  '.vtt': 'text/vtt; charset=utf-8',
};

function resolveSafePath(relativePath: string): string {
  const root = path.resolve(env.downloadDir);
  const cleaned = relativePath.replace(/^[/\\]+/, '');
  const target = path.resolve(root, cleaned);
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new AppError(403, 'Access denied: invalid path', 'PATH_TRAVERSAL');
  }
  return target;
}

function decodeFileId(id: string): string {
  try {
    return Buffer.from(id, 'base64url').toString('utf8');
  } catch {
    throw new AppError(400, 'Invalid file identifier', 'INVALID_FILE_ID');
  }
}

export async function listFiles(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rel = typeof req.query.path === 'string' ? req.query.path : '';
    const targetDir = resolveSafePath(rel);

    let entries;
    try {
      entries = await fsp.readdir(targetDir, { withFileTypes: true });
    } catch {
      res.json({ path: rel, items: [] });
      return;
    }

    const downloadToken = jwt.sign(
      { userId: req.user?.userId, username: req.user?.username, scope: 'file-download' },
      env.jwtSecret,
      { expiresIn: '24h' }
    );

    const items = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(targetDir, entry.name);
        const itemRelPath = rel ? `${rel}/${entry.name}` : entry.name;
        const stat = await fsp.stat(fullPath).catch(() => null);
        return {
          id: Buffer.from(itemRelPath, 'utf8').toString('base64url'),
          name: entry.name,
          path: itemRelPath,
          isDirectory: entry.isDirectory(),
          size: stat?.size ?? 0,
          modifiedAt: stat?.mtime.toISOString() ?? null,
          downloadToken: entry.isDirectory() ? null : downloadToken,
        };
      })
    );

    items.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    res.json({ path: rel, items });
  } catch (err) {
    next(err);
  }
}

export async function downloadFile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const relPath = decodeFileId(id);
    const fullPath = resolveSafePath(relPath);

    const stat = await fsp.stat(fullPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new AppError(404, 'File not found', 'FILE_NOT_FOUND');
    }

    const filename = path.basename(fullPath);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    const stream = fs.createReadStream(fullPath);
    stream.on('error', next);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function streamFile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const relPath = decodeFileId(id);
    const fullPath = resolveSafePath(relPath);

    const stat = await fsp.stat(fullPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      throw new AppError(404, 'File not found', 'FILE_NOT_FOUND');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';
    const fileSize = stat.size;
    const range = req.headers.range;

    if (!range) {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    const match = range.match(/bytes=(\d+)-(\d*)/);
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    const start = parseInt(match[1], 10);
    const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : Math.min(start + 1024 * 1024 - 1, fileSize - 1);

    if (start >= fileSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
      return;
    }

    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
    });

    const stream = fs.createReadStream(fullPath, { start, end });
    stream.on('error', next);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function deleteFile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    const relPath = decodeFileId(id);
    const fullPath = resolveSafePath(relPath);

    if (fullPath === path.resolve(env.downloadDir)) {
      throw new AppError(403, 'Cannot delete root download directory', 'FORBIDDEN');
    }

    await fsp.rm(fullPath, { recursive: true, force: false });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
}

