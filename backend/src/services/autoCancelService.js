import { query } from '../config/db.js';
import { AUTO_CANCEL_MS } from '../utils/constants.js';
export function expireOrders() {
  return query(
    `UPDATE orders SET status='cancelled',cancelled_at=clock_timestamp()
 WHERE status='placed' AND created_at<=clock_timestamp()- $1 * interval '1 millisecond'`,
    [AUTO_CANCEL_MS],
  );
}
