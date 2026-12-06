import { Router } from 'express';
import { login, logout, me } from '../controllers/auth.controller.js';
import { loginRateLimiter, requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login', loginRateLimiter, login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);

export default router;

