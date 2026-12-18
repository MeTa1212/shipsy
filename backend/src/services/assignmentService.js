import { MAX_RIDER_ORDERS } from '../utils/constants.js';
import { haversineDistanceKm } from '../utils/haversine.js';

// Called only inside the dispatch transaction, including after deliveries.
export async function assignWaiting(db) {
  const { rows: waiting } =
    await db.query(`SELECT o.id,s.lat,s.lng FROM orders o JOIN stores s ON s.id=o.store_id
 WHERE o.status='accepted' ORDER BY o.accepted_at,o.id FOR UPDATE OF o`);
  if (!waiting.length) return 0;
  const { rows: riders } =
    await db.query(`SELECT r.*,(SELECT count(*)::int FROM orders WHERE rider_id=r.id AND status IN ('rider_assigned','picked_up')) AS load
 FROM riders r ORDER BY id FOR UPDATE`);
  let assigned = 0;
  for (const order of waiting) {
    let nearest,
      best = Infinity;
    for (const rider of riders) {
      if (rider.load >= MAX_RIDER_ORDERS) continue;
      const distance = haversineDistanceKm(
        order.lat,
        order.lng,
        rider.lat,
        rider.lng,
      );
      if (distance < best) {
        nearest = rider;
        best = distance;
      }
    }
    if (!nearest) break;
    await db.query(
      `UPDATE orders SET rider_id=$1,status='rider_assigned',assigned_at=clock_timestamp() WHERE id=$2`,
      [nearest.id, order.id],
    );
    nearest.load++;
    assigned++;
  }
  return assigned;
}
