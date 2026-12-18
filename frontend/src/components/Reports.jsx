export default function Reports({ orders, riders }) {
  const delivered = orders.filter((o) => o.delivered_at);
  const minutes =
    delivered.reduce(
      (total, o) =>
        total + Date.parse(o.delivered_at) - Date.parse(o.created_at),
      0,
    ) /
    60000 /
    delivered.length;
  const rate =
    (100 * orders.filter((o) => o.status === 'cancelled').length) /
    orders.length;
  return (
    <details open className="reports panel p-4">
      <summary className="font-semibold">Delivery reports</summary>
      <div className="my-4 flex flex-wrap gap-5">
        <div>
          <small>Average from placement to delivery</small>
          {delivered.length ? minutes.toFixed(1) + ' min' : '—'}
        </div>
        <div>
          <small>Cancellation rate</small>
          {orders.length ? rate.toFixed(1) + '%' : '—'}
        </div>
      </div>
      <small>Orders per rider · all time</small>
      <ul className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {riders.map((r) => (
          <li key={r.id}>
            {r.name} · <b>{orders.filter((o) => o.rider_id === r.id).length}</b>
          </li>
        ))}
      </ul>
    </details>
  );
}
