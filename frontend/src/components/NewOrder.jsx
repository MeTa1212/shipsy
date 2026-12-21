import { lazy, Suspense, useState } from 'react';
const DropLocation = lazy(() => import('./DropLocation'));

export default function NewOrder({ save, stores, busy }) {
  const [storeId, setStoreId] = useState('');
  const [drop, setDrop] = useState(null);
  const [warning, setWarning] = useState('');
  const store = stores.find((s) => s.id === Number(storeId));

  function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!drop) {
      setWarning('Choose a drop-off on the map before creating the order.');
      return;
    }
    const fields = new FormData(e.currentTarget);
    save({
      store_id: Number(storeId),
      customer_name: fields.get('customer_name').trim(),
      amount: Number(fields.get('amount')),
      customer_lat: drop.lat,
      customer_lng: drop.lng,
    });
  }

  return (
    <form onSubmit={submit} className="dispatch-form">
      <h3>New order</h3>
      <div className="dispatch-body">
        <section className="dispatch-fields">
          <label>
            Pickup store
            <select
              name="store_id"
              required
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
            >
              <option value="" disabled>
                Select store
              </option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.address}
                </option>
              ))}
            </select>
          </label>
          {store && <p className="pickup-address">{store.address}</p>}
          <div className="customer-fields">
            <label>
              Customer name
              <input
                name="customer_name"
                placeholder="Full name"
                required
                maxLength="120"
                pattern=".*\S.*"
              />
            </label>
            <label>
              Amount (₹)
              <input
                name="amount"
                placeholder="0.00"
                type="number"
                inputMode="decimal"
                required
                min="0.01"
                max="99999999.99"
                step="0.01"
              />
            </label>
          </div>
        </section>
        <Suspense fallback={<p>Loading drop-off map…</p>}>
          <DropLocation
            store={store}
            drop={drop}
            onChange={(point) => {
              setDrop(point);
              setWarning('');
            }}
          />
        </Suspense>
      </div>
      <footer>
        {warning ? (
          <p role="alert">{warning}</p>
        ) : (
          <span>
            {drop ? 'Drop-off selected' : 'Choose a drop-off to continue'}
          </span>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Creating…' : 'Create order'}
        </button>
      </footer>
    </form>
  );
}
