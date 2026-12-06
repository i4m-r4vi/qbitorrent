import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getSystemStats, getStorageStats } from '../controllers/system.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/stats', getSystemStats);
router.get('/storage', getStorageStats);

export default router;

