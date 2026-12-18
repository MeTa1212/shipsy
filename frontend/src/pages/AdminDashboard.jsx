import Reports from '../components/Reports';
import { useEffect, useState, useRef, lazy, Suspense } from 'react';
import { useAuth } from '../context/useAuth';
const RiderMap = lazy(() => import('../components/RiderMap'));
import OrderColumn, { Actions, OrderDetail } from '../components/OrderColumn';
import NewOrder from '../components/NewOrder';
import useLive from '../hooks/useLive';
import api from '../api/client';
const stages = ['Active', 'Delivered', 'Cancelled'];
export default function AdminDashboard() {
  const { data, error, refresh } = useLive(['/orders', '/riders', '/stores']);
  const [orders = [], riders = [], stores = []] = data || [];
  const [stage, setStage] = useState('Active'),
    [id, setId] = useState(null),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState('');
  const [receipt, setReceipt] = useState(null);
  useEffect(() => {
    if (!receipt) return;
    const timer = setTimeout(() => setReceipt(null), 4000);
    return () => clearTimeout(timer);
  }, [receipt]);
  const { logout, user } = useAuth();
  const [view, setView] = useState('Orders');
  const [selection, select] = useState();
  const [target, setTarget] = useState(null);
  const group = (status) =>
    status === 'delivered'
      ? 'Delivered'
      : status === 'cancelled'
        ? 'Cancelled'
        : 'Active';
  const list = orders.filter((o) => group(o.status) === stage);
  const current =
    view === 'Orders'
      ? selection === undefined
        ? list[0]
        : list.find((o) => o.id === selection)
      : null;
  const dialog = useRef(null);
  const order = orders.find((o) => o.id === id);
  function open(value) {
    setFailure('');
    setId(value);
    dialog.current.showModal();
  }
  async function mutate(request) {
    setFailure('');
    setReceipt(null);
    setBusy(true);
    try {
      const result = await request();
      setReceipt(result.data);
      setStage(group(result.data.status));
      select(result.data.id);
      setView('Orders');
      await refresh(true);
      if (id === 'new') dialog.current.close();
    } catch (e) {
      setFailure(
        e.response?.data?.message || 'Could not save. Check your connection.',
      );
    } finally {
      setBusy(false);
    }
  }
  const actions = {
    busy,
    act: (key, action) =>
      mutate(() => api.patch('/orders/' + key + '/' + action)),
  };
  const message = (failure || error) && (
    <div role="alert" className="my-2 rounded-lg bg-red-50 p-3 text-red-800">
      {failure || error}
    </div>
  );
  return (
    <>
      <main className="tracking">
        <aside>
          <nav>
            <strong title="BeRam Delivery">B</strong>
            {Object.entries({
              Orders: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M8 5l9 5',
              Riders: 'M4 20v-2a8 6 0 0116 0v2M16 6a4 4 0 11-8 0 4 4 0 018 0',
              Reports: 'M4 20V9m8 11V3m8 17v-7',
            }).map(([name, path]) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={view === name}
                onClick={() => setView(name)}
              >
                <svg viewBox="0 0 24 24">
                  <path d={path} />
                </svg>
              </button>
            ))}
            <button
              title={'Logout ' + user.name}
              aria-label="Logout"
              onClick={logout}
            >
              <svg viewBox="0 0 24 24">
                <path d="M14 4H4v16h10M10 12h12m-5-5 5 5-5 5" />
              </svg>
            </button>
          </nav>
          <article>
            <div className="flex items-center justify-between">
              <h2>{view}</h2>
              <button
                className="primary"
                disabled={!stores.length}
                onClick={() => open('new')}
              >
                + New order
              </button>
            </div>
            {message}
            <div role="status" className="feedback" hidden={!busy && !receipt}>
              {busy && !receipt
                ? 'Saving order…'
                : receipt && (
                    <button onClick={() => setReceipt(null)}>
                      ✓ Order #{receipt.id} {receipt.status.replace('_', ' ')} ×
                    </button>
                  )}
            </div>
            {!data && !error && 'Loading…'}
            {data && view === 'Orders' && (
              <>
                <div className="filters">
                  {stages.map((s) => (
                    <button
                      key={s}
                      aria-pressed={stage === s}
                      onClick={() => {
                        setStage(s);
                        select(undefined);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="scrollbox" key={stage}>
                  <OrderColumn
                    orders={list}
                    expanded={current?.id}
                    expand={select}
                    {...actions}
                  />
                </div>
              </>
            )}
            <div ref={setTarget} hidden={view !== 'Riders'} />
            {view === 'Reports' && <Reports orders={orders} riders={riders} />}
          </article>
        </aside>
        {data && (
          <Suspense fallback={null}>
            <RiderMap
              {...{ orders, riders, stores, open, target, current }}
              showFleet={() => setView('Riders')}
            />
          </Suspense>
        )}
        {current && (
          <section className="trip" key={current.id}>
            <div>
              <b>Order #{current.id}</b>
              <mark data-state={current.status}>
                {current.status.replace('_', ' ')}
              </mark>
              <button onClick={() => open(current.id)}>View details</button>
            </div>
            <div>
              {[
                ['Pickup', current.store_name],
                ['Customer', current.customer_name],
                ['Rider', current.rider_name || 'Unassigned'],
                [
                  'Placed',
                  new Date(current.created_at).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                ],
              ].map(([label, value]) => (
                <span key={label}>
                  <small>{label}</small>
                  {value}
                </span>
              ))}
            </div>
          </section>
        )}
        <dialog ref={dialog} onClose={() => setId(null)}>
          <button
            className="float-right px-2 text-xl"
            aria-label="Close"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
          {message}
          {id === 'new' ? (
            <NewOrder
              stores={stores}
              busy={busy}
              save={(body) => mutate(() => api.post('/orders', body))}
            />
          ) : (
            order && (
              <>
                <OrderDetail order={order} />
                <Actions order={order} {...actions} />
              </>
            )
          )}
        </dialog>
      </main>
    </>
  );
}
