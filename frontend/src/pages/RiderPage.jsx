import Navbar from '../components/Navbar';
import { OrderDetail } from '../components/OrderColumn';
import useLive from '../hooks/useLive';
export default function RiderPage() {
  const { data, error, connected } = useLive(['/riders/me/orders']);
  const [orders = []] = data || [];
  const active = orders
    .filter((o) => o.status !== 'delivered')
    .sort((a, b) => a.assigned_at.localeCompare(b.assigned_at) || a.id - b.id);
  return (
    <>
      <Navbar />
      <main className="rider mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
        <h2>
          My deliveries
          {data && (
            <span className="rider-capacity">
              {active.length}/2 active
              <span className="sync-state" data-live={connected && !error}>
                {error ? 'Reconnecting' : connected ? 'Live' : 'Polling'}
              </span>
            </span>
          )}
        </h2>
        {error && <div role="alert">{error}</div>}
        {!data ? (
          'Loading deliveries…'
        ) : !active.length ? (
          'No active deliveries'
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((o, i) => (
              <section key={o.id} className="panel p-5">
                <b className="text-orange-700">
                  {i
                    ? 'Up next'
                    : o.status === 'picked_up'
                      ? 'On the way to customer'
                      : 'On the way to store'}
                </b>
                <OrderDetail order={o} />
              </section>
            ))}
          </div>
        )}
        <h3>Delivery history</h3>
        {orders
          .filter((o) => o.status === 'delivered')
          .map((o) => (
            <details className="panel p-4" key={o.id}>
              <summary>
                #{o.id} · {o.customer_name} · Delivered
              </summary>
              <OrderDetail order={o} />
            </details>
          ))}
      </main>
    </>
  );
}
