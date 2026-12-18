import { Router } from 'express';
import {
  getMyOrders,
  getRiderOrders,
  listRiders,
} from '../controllers/riders.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validatePositiveIntParam } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireRole('admin'), listRiders);

// Placed before /:id/orders so "me" is not matched as :id
router.get('/me/orders', requireRole('rider'), getMyOrders);

router.get(
  '/:id/orders',
  requireRole('admin'),
  validatePositiveIntParam('id'),
  getRiderOrders
);

export default router;
