import { Router } from 'express';
import {
  acceptOrder,
  cancelOrder,
  createOrder,
  getOrderById,
  listOrders,
} from '../controllers/orders.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validatePositiveIntParam } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireRole('admin'), createOrder);
router.get('/', requireRole('admin'), listOrders);
router.get(
  '/:id',
  requireRole('admin', 'rider'),
  validatePositiveIntParam('id'),
  getOrderById
);
router.patch(
  '/:id/accept',
  requireRole('admin'),
  validatePositiveIntParam('id'),
  acceptOrder
);
router.patch(
  '/:id/cancel',
  requireRole('admin'),
  validatePositiveIntParam('id'),
  cancelOrder
);

export default router;
