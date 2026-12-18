import { query, transaction } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ALLOWED_TRANSITIONS,
  ORDER_STATUS,
  AUTO_CANCEL_MS,
} from '../utils/constants.js';
import { assignWaiting } from './assignmentService.js';

export async function findOrders({ status, id, user, rider } = {}) {
  if (status !== undefined && !Object.values(ORDER_STATUS).includes(status))
    throw new AppError('Invalid status', 400);
  return (
    await query(
      `SELECT o.*,s.name store_name,s.address,s.lat store_lat,s.lng store_lng,
 u.name rider_name,r.lat rider_lat,r.lng rider_lng
 FROM orders o JOIN stores s ON s.id=o.store_id LEFT JOIN riders r ON r.id=o.rider_id LEFT JOIN users u ON u.id=r.user_id
 WHERE ($1::int IS NULL OR o.id=$1) AND ($2::int IS NULL OR r.user_id=$2)
 AND ($3::int IS NULL OR r.id=$3) AND ($4::text IS NULL OR o.status=$4)
 ORDER BY o.id DESC`,
      [id, user, rider, status],
    )
  ).rows;
}

export async function createOrder({
  store_id,
  customer_name,
  customer_lat,
  customer_lng,
  amount,
}) {
  if (!Number.isInteger(store_id) || store_id < 1 || store_id > 2147483647)
    throw new AppError('Invalid store', 400);
  if (
    typeof customer_name !== 'string' ||
    !customer_name.trim() ||
    customer_name.length > 120 ||
    customer_name.includes('\0')
  )
    throw new AppError('Invalid customer name', 400);
  if (
    !Number.isFinite(customer_lat) ||
    Math.abs(customer_lat) > 90 ||
    !Number.isFinite(customer_lng) ||
    Math.abs(customer_lng) > 180
  )
    throw new AppError('Invalid coordinates', 400);
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount >= 1e8 ||
    Math.round(amount * 100) / 100 !== amount
  )
    throw new AppError('Enter a positive amount with up to two decimals', 400);
  return (
    await query(
      `INSERT INTO orders(store_id,customer_name,customer_lat,customer_lng,amount)
 VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [store_id, customer_name.trim(), customer_lat, customer_lng, amount],
    )
  ).rows[0];
}

export function canTransition(current, next) {
  return ALLOWED_TRANSITIONS[current]?.includes(next) ?? false;
}

export async function changeOrder(id, next) {
  const order = await transaction(async (db) => {
    const {
      rows: [current],
    } = await db.query('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [
      id,
    ]);
    if (!current) throw new AppError('Order not found', 404);
    if (
      !['accepted', 'cancelled'].includes(next) ||
      !canTransition(current.status, next)
    )
      throw new AppError('Order can no longer be changed', 409);
    if (next === 'cancelled')
      return (
        await db.query(
          "UPDATE orders SET status='cancelled',cancelled_at=clock_timestamp() WHERE id=$1 RETURNING *",
          [id],
        )
      ).rows[0];
    const result = await db.query(
      `UPDATE orders SET status='accepted',accepted_at=clock_timestamp()
 WHERE id=$1 AND created_at+ $2 * interval '1 millisecond'>clock_timestamp()`,
      [id, AUTO_CANCEL_MS],
    );
    if (!result.rowCount) {
      await db.query(
        "UPDATE orders SET status='cancelled',cancelled_at=clock_timestamp() WHERE id=$1",
        [id],
      );
      return null;
    }
    await assignWaiting(db);
    return (await db.query('SELECT * FROM orders WHERE id=$1', [id])).rows[0];
  });
  if (!order) throw new AppError('Order expired', 409);
  return order;
}
