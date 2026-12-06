import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  listTorrents,
  getTorrent,
  addTorrent,
  pauseTorrent,
  resumeTorrent,
  recheckTorrent,
  deleteTorrent,
  updateTorrentLimits,
} from '../controllers/torrents.controller.js';
import { AppError } from '../utils/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max .torrent file
  },
  fileFilter: (_req, file, cb) => {
    if (
      file.originalname.toLowerCase().endsWith('.torrent') ||
      file.mimetype === 'application/x-bittorrent'
    ) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'Only .torrent files are allowed', 'INVALID_FILE_TYPE'));
    }
  },
});

const router = Router();
router.use(requireAuth);

router.get('/', listTorrents);
router.post('/', upload.single('torrent'), addTorrent);
router.get('/:id', getTorrent);
router.post('/:id/pause', pauseTorrent);
router.post('/:id/resume', resumeTorrent);
router.post('/:id/recheck', recheckTorrent);
router.put('/:id/limits', updateTorrentLimits);
router.delete('/:id', deleteTorrent);

export default router;

