import { transaction } from '../config/db.js';
import { assignWaiting } from './assignmentService.js';
import { haversineDistanceKm } from '../utils/haversine.js';

const STEP_KM = 0.08;
export function moveRiders() {
  return transaction(async (db) => {
    const { rows } =
      await db.query(`SELECT DISTINCT ON (r.id) r.id,r.lat,r.lng,o.id AS job,o.status,
 s.lat store_lat,s.lng store_lng,o.customer_lat,o.customer_lng
 FROM riders r JOIN orders o ON o.rider_id=r.id JOIN stores s ON s.id=o.store_id
 WHERE o.status IN ('rider_assigned','picked_up')
 ORDER BY r.id,o.assigned_at,o.id`);
    for (const r of rows) {
      const pickup = r.status === 'rider_assigned';
      const lat = pickup ? r.store_lat : r.customer_lat;
      const lng = pickup ? r.store_lng : r.customer_lng;
      const distance = haversineDistanceKm(r.lat, r.lng, lat, lng);
      const fraction = distance <= STEP_KM ? 1 : STEP_KM / distance;
      await db.query('UPDATE riders SET lat=$1,lng=$2 WHERE id=$3', [
        fraction === 1 ? lat : r.lat + (lat - r.lat) * fraction,
        fraction === 1 ? lng : r.lng + (lng - r.lng) * fraction,
        r.id,
      ]);
      if (fraction === 1)
        await db.query(
          pickup
            ? "UPDATE orders SET status='picked_up',picked_up_at=clock_timestamp() WHERE id=$1 AND status='rider_assigned'"
            : "UPDATE orders SET status='delivered',delivered_at=clock_timestamp() WHERE id=$1 AND status='picked_up'",
          [r.job],
        );
    }
    const assigned = await assignWaiting(db);
    return { rowCount: rows.length + assigned };
  });
}
