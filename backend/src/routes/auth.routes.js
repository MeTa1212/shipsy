import { Router } from 'express';
import { getMe, login } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFields } from '../middleware/validate.js';

const router = Router();

// Public
router.post('/login', requireFields(['email', 'password']), login);

// Authenticated
router.get('/me', requireAuth, getMe);

export default router;
