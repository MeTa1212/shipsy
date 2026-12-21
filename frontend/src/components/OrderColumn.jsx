import { useEffect, useState } from 'react';

function Expiry({ created }) {
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.max(
    0,
    Math.ceil((Date.parse(created) + 120000 - now) / 1000),
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <small className="expiry" data-urgent={seconds <= 30} role="timer">
      {seconds
        ? 'Auto-cancels in ' +
          Math.floor(seconds / 60) +
          ':' +
          String(seconds % 60).padStart(2, '0')
        : 'Checking status…'}
    </small>
  );
}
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
        <a
          className="map-link"
          target="_blank"
          rel="noreferrer"
          href={
            'https://www.openstreetmap.org/?mlat=' +
            o.customer_lat +
            '&mlon=' +
            o.customer_lng +
            '#map=18/' +
            o.customer_lat +
            '/' +
            o.customer_lng
          }
        >
          View drop-off on map ↗
        </a>
      </div>
      {o.rider_name && (
        <div>
          <small>Rider</small>
          {o.rider_name} · {o.rider_lat.toFixed(5)}, {o.rider_lng.toFixed(5)}
        </div>
      )}
      <dl className="order-timeline">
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
              <div className="flex justify-between gap-2 py-2" key={k}>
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
export default function OrderColumn({ orders, expanded, expand, ...props }) {
  const [count, setCount] = useState(10);
  if (!orders.length)
    return <p className="empty p-8 text-center">No orders in this stage</p>;
  return (
    <div>
      {orders.slice(0, count).map((o, index) => (
        <div
          key={o.id}
          style={{ animationDelay: Math.min(index, 5) * 32 + 'ms' }}
          className="order-row flex flex-wrap items-center gap-3 border-t border-slate-200 py-4"
        >
          <button
            className="grid flex-1 basis-64 grid-cols-2 items-center gap-2 text-left hover:text-orange-700 md:grid-cols-4"
            aria-expanded={expanded === o.id}
            aria-controls={`details-${o.id}`}
            onClick={() => expand(expanded === o.id ? null : o.id)}
          >
            <span>
              {o.store_name} → {o.customer_name}
              <small>Order #{o.id}</small>
              {o.status === 'placed' && <Expiry created={o.created_at} />}
            </span>
            <mark data-state={o.status}>{o.status.replace('_', ' ')}</mark>
          </button>
          <div
            id={`details-${o.id}`}
            className="fold"
            inert={expanded !== o.id}
          >
            <div>
              <div className="parcel">
                {o.status !== 'cancelled' && (
                  <progress
                    max="5"
                    value={
                      [
                        'placed',
                        'accepted',
                        'rider_assigned',
                        'picked_up',
                        'delivered',
                      ].indexOf(o.status) + 1
                    }
                  />
                )}
                <div className="flex justify-between gap-2">
                  <span>
                    <small>Amount</small>
                    {money.format(o.amount)}
                  </span>
                  <span>
                    <small>Rider</small>
                    {o.rider_name || 'Unassigned'}
                  </span>
                </div>
                <Actions order={o} {...props} />
                <details>
                  <summary>Delivery history and details</summary>
                  <OrderDetail order={o} />
                </details>
              </div>
            </div>
          </div>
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
