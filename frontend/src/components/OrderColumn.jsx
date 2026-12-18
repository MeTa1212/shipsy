import { useState } from 'react';
const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});
const date = (value) => new Date(value).toLocaleString('en-IN');
export function OrderDetail({ order: o }) {
  return (
    <div className="space-y-4">
      <div>
        <h3>
          #{o.id} · {o.customer_name}
        </h3>
        {money.format(o.amount)} ·{' '}
        <strong className="capitalize">{o.status.replace('_', ' ')}</strong>
      </div>
      <div>
        <small>Pickup</small>
        {o.store_name} · {o.address}
        <p>
          {o.store_lat}, {o.store_lng}
        </p>
      </div>
      <div>
        <small>Drop-off</small>
        {o.customer_lat}, {o.customer_lng}
      </div>
      {o.rider_name && (
        <div>
          <small>Rider</small>
          {o.rider_name} · {o.rider_lat.toFixed(5)}, {o.rider_lng.toFixed(5)}
        </div>
      )}
      <dl>
        {[
          'created',
          'accepted',
          'assigned',
          'picked_up',
          'delivered',
          'cancelled',
        ].map(
          (k) =>
            o[k + '_at'] && (
              <div
                className="flex justify-between border-t border-slate-100 py-2"
                key={k}
              >
                <dt className="capitalize">{k.replace('_', ' ')}</dt>
                <dd>{date(o[k + '_at'])}</dd>
              </div>
            ),
        )}
      </dl>
    </div>
  );
}
export function Actions({ order: o, act, busy }) {
  return (
    <div className="flex gap-2">
      {o.status === 'placed' && (
        <button
          className="primary"
          disabled={busy}
          onClick={() => act(o.id, 'accept')}
        >
          Accept
        </button>
      )}
      {['placed', 'accepted'].includes(o.status) && (
        <button
          className="secondary text-red-700"
          disabled={busy}
          onClick={() => act(o.id, 'cancel')}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
export default function OrderColumn({ orders, open, ...props }) {
  const [count, setCount] = useState(10);
  if (!orders.length)
    return (
      <p className="empty p-8 text-center">No orders in this stage</p>
    );
  return (
    <div>
      {orders.slice(0, count).map((o) => (
        <div
          key={o.id}
          className="order-row flex flex-wrap items-center gap-3 border-t border-slate-200 py-4"
        >
          <button
            className="grid flex-1 basis-64 grid-cols-2 items-center gap-2 text-left hover:text-orange-700 md:grid-cols-4"
            onClick={() => open(o.id)}
          >
            <div>
              <b>
                #{o.id} · {o.customer_name}
              </b>
              <p>{date(o.created_at)}</p>
            </div>
            <div>
              {o.store_name}
              <p>{o.address}</p>
            </div>
            <span>
              {o.rider_name ||
                (o.status === 'accepted' ? 'Waiting for rider' : 'Unassigned')}
            </span>
            <b>{money.format(o.amount)}　›</b>
          </button>
          <Actions order={o} {...props} />
        </div>
      ))}
      {orders.length > count && (
        <button className="secondary" onClick={() => setCount(count + 20)}>
          Show more
        </button>
      )}
    </div>
  );
}
