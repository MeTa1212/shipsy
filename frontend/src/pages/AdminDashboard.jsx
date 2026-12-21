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
  const { data, error, refresh, connected } = useLive([
    '/orders',
    '/riders',
    '/stores',
  ]);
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
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [store, setStore] = useState('');
  const [filters, setFilters] = useState(false);
  const group = (status) =>
    status === 'delivered'
      ? 'Delivered'
      : status === 'cancelled'
        ? 'Cancelled'
        : 'Active';
  const search = query.trim().toLowerCase();
  const matches = orders.filter(
    (o) =>
      (!store || String(o.store_id) === store) &&
      (!search ||
        ['#' + o.id, o.customer_name, o.store_name, o.rider_name].some(
          (value) => value?.toLowerCase().includes(search),
        )),
  );
  const list = matches.filter(
    (o) => group(o.status) === stage && (!status || o.status === status),
  );
  function clearFilters() {
    setStatus('');
    setStore('');
    setQuery('');
    select(undefined);
  }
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
      if (id === 'new') clearFilters();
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
              <div>
                <h2>{view}</h2>
                <span className="sync-state" data-live={connected && !error}>
                  {error
                    ? 'Reconnecting'
                    : !data
                      ? 'Loading…'
                      : connected
                        ? 'Live'
                        : 'Polling'}
                </span>
              </div>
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
            {!data && !error && (
              <div className="loading-orders" aria-label="Loading orders">
                <i />
                <i />
                <i />
              </div>
            )}
            {data && view === 'Orders' && (
              <>
                <div className="order-tools">
                  <input
                    type="search"
                    value={query}
                    aria-label="Search orders"
                    placeholder="Order ID, customer or rider"
                    onChange={(e) => {
                      setQuery(e.target.value);
                      select(undefined);
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Filter orders"
                    title="Filter orders"
                    aria-expanded={filters}
                    data-filtered={!!(store || status)}
                    onClick={() => setFilters(!filters)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    >
                      <path d="M3 7h6m4 0h8M3 17h10m4 0h4" />
                      <circle cx="11" cy="7" r="2" />
                      <circle cx="15" cy="17" r="2" />
                    </svg>
                  </button>
                </div>
                {filters && (
                  <div className="order-filters">
                    <select
                      aria-label="Filter by store"
                      value={store}
                      onChange={(e) => {
                        setStore(e.target.value);
                        select(undefined);
                      }}
                    >
                      <option value="">All stores</option>
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    {stage === 'Active' && (
                      <select
                        aria-label="Filter by status"
                        value={status}
                        onChange={(e) => {
                          setStatus(e.target.value);
                          select(undefined);
                        }}
                      >
                        <option value="">All active</option>
                        <option value="placed">Placed</option>
                        <option value="accepted">Accepted</option>
                        <option value="rider_assigned">Rider assigned</option>
                        <option value="picked_up">Picked up</option>
                      </select>
                    )}
                    <button onClick={clearFilters}>Reset</button>
                  </div>
                )}
                <div className="filters">
                  {stages.map((s) => (
                    <button
                      key={s}
                      aria-pressed={stage === s}
                      onClick={() => {
                        setStage(s);
                        setStatus('');
                        select(undefined);
                      }}
                    >
                      {s}{' '}
                      <b>
                        {
                          matches.filter(
                            (o) =>
                              group(o.status) === s &&
                              (s !== 'Active' ||
                                !status ||
                                o.status === status),
                          ).length
                        }
                      </b>
                    </button>
                  ))}
                </div>
                <div
                  className="scrollbox"
                  key={stage + store + status + search}
                >
                  {!list.length && (search || store || status) ? (
                    <div className="empty">
                      No matches in {stage}.{' '}
                      <button className="underline" onClick={clearFilters}>
                        Clear filters
                      </button>
                    </div>
                  ) : (
                    <OrderColumn
                      orders={list}
                      expanded={current?.id}
                      expand={select}
                      {...actions}
                    />
                  )}
                </div>
                <div className="fleet-count">
                  <b>
                    {riders.filter((r) => r.available).length}/{riders.length}
                  </b>{' '}
                  riders available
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
        <dialog
          ref={dialog}
          aria-label={id === 'new' ? 'New order' : 'Order details'}
          onClose={() => setId(null)}
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <button
            className="float-right px-2 text-xl"
            aria-label="Close"
            disabled={busy}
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
