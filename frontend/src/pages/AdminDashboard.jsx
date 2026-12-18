import Reports from '../components/Reports';
import { useState, useRef, lazy, Suspense } from 'react';
import Navbar from '../components/Navbar';
const RiderMap = lazy(() => import('../components/RiderMap'));
import OrderColumn, { Actions, OrderDetail } from '../components/OrderColumn';
import NewOrder from '../components/NewOrder';
import useLive from '../hooks/useLive';
import api from '../api/client';
const stages = [
  'placed',
  'accepted',
  'rider_assigned',
  'picked_up',
  'delivered',
  'cancelled',
];
export default function AdminDashboard() {
  const { data, error, refresh } = useLive(['/orders', '/riders', '/stores']);
  const [orders = [], riders = [], stores = []] = data || [];
  const [stage, setStage] = useState('placed'),
    [id, setId] = useState(null),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState('');
  const dialog = useRef(null);
  const order = orders.find((o) => o.id === id);
  function open(value) {
    setFailure('');
    setId(value);
    dialog.current.showModal();
  }
  async function mutate(request) {
    setFailure('');
    setBusy(true);
    try {
      const result = await request();
      setStage(result.data.status);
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
      <Navbar />
      <main className="dispatch mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div className="masthead flex items-center justify-between gap-2">
          <h2>Dispatch overview</h2>
          <button
            className="primary"
            disabled={!stores.length}
            onClick={() => open('new')}
          >
            + New order
          </button>
        </div>
        {message}
        {!data ? (
          !error && 'Loading fleet and orders…'
        ) : (
          <>
            <Suspense
              fallback={<div className="panel h-80 p-4">Loading map…</div>}
            >
              <RiderMap {...{ orders, riders, stores, open }} />
            </Suspense>
            <section className="board panel p-4">
              <div className="stages mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {stages.map((s) => (
                  <button
                    key={s}
                    aria-pressed={stage === s}
                    onClick={() => setStage(s)}
                    className="stage"
                  >
                    <span>{s.replace('_', ' ')}</span>
                    <b>{orders.filter((o) => o.status === s).length}</b>
                  </button>
                ))}
              </div>
              <OrderColumn
                key={stage}
                orders={orders.filter((o) => o.status === stage)}
                open={open}
                {...actions}
              />
            </section>
            <Reports orders={orders} riders={riders} />
          </>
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
