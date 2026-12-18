import { respond } from './respond.js';
import * as orders from '../services/orderService.js';
import { AppError } from '../middleware/errorHandler.js';
export const listOrders = respond((req) =>
  orders.findOrders({ status: req.query.status }),
);
export const getOrderById = respond(async (req) => {
  const [order] = await orders.findOrders({
    id: req.params.id,
    user: req.user.role === 'rider' ? req.user.id : null,
  });
  if (!order) throw new AppError('Order not found', 404);
  return order;
});
export const createOrder = respond((req) => orders.createOrder(req.body), 201);
export const acceptOrder = respond((req) =>
  orders.changeOrder(req.params.id, 'accepted'),
);
export const cancelOrder = respond((req) =>
  orders.changeOrder(req.params.id, 'cancelled'),
);
