import { Router } from 'express';
import { listStores } from '../controllers/stores.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireRole('admin'), listStores);

export default router;
