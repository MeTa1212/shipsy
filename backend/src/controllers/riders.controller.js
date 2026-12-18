import { query } from '../config/db.js';
import { respond } from './respond.js';
import { findOrders } from '../services/orderService.js';
import { MAX_RIDER_ORDERS } from '../utils/constants.js';
export const listRiders = respond(
  async () =>
    (
      await query(
        `SELECT r.*,u.name,u.email,count(o.id)::int active_count,
 count(o.id)<$1::int available FROM riders r JOIN users u ON u.id=r.user_id
 LEFT JOIN orders o ON o.rider_id=r.id AND o.status IN ('rider_assigned','picked_up')
 GROUP BY r.id,u.id ORDER BY r.id`,
        [MAX_RIDER_ORDERS],
      )
    ).rows,
);
export const getMyOrders = respond((req) => findOrders({ user: req.user.id }));
export const getRiderOrders = respond((req) =>
  findOrders({ rider: req.params.id }),
);
