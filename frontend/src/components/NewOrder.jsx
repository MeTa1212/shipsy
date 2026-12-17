export default function NewOrder({ save, stores, busy }) {
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    for (const key of ['store_id', 'customer_lat', 'customer_lng', 'amount'])
      data[key] = Number(data[key]);
    save(data);
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <h3>New order</h3>
      <label>
        Pickup store
        <select name="store_id" required defaultValue="">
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
      <label>
        Customer name
        <input name="customer_name" required maxLength="120" pattern=".*\S.*" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Latitude
          <input
            name="customer_lat"
            required
            type="number"
            min="-90"
            max="90"
            step="any"
            placeholder="21.1458"
          />
        </label>
        <label>
          Longitude
          <input
            name="customer_lng"
            required
            type="number"
            min="-180"
            max="180"
            step="any"
            placeholder="79.0882"
          />
        </label>
      </div>
      <label>
        Amount (₹)
        <input
          name="amount"
          type="number"
          required
          min="0.01"
          max="99999999.99"
          step="0.01"
        />
      </label>
      <button className="primary w-full" disabled={busy}>
        Create order
      </button>
    </form>
  );
}
