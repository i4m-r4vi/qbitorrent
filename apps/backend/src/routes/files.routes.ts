import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  listFiles,
  downloadFile,
  streamFile,
  deleteFile,
} from '../controllers/files.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', listFiles);
router.get('/:id/download', downloadFile);
router.get('/:id/stream', streamFile);
router.delete('/:id', deleteFile);

export default router;

