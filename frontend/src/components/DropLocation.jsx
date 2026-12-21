import { useEffect, useRef, useState } from 'react';
import { divIcon, latLng } from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMapEvents,
} from 'react-leaflet';

const nagpur = [21.146, 79.082];
const pickupIcon = divIcon({
  className: 'pickup-dot',
  iconSize: [26, 26],
  html: '<svg viewBox="0 0 24 24"><path d="M3 10l2-6h14l2 6v2H3zM5 12v8h14v-8M10 20v-5h4v5"/></svg>',
});
const dropIcon = divIcon({
  className: 'drop-pin',
  iconSize: [34, 42],
  iconAnchor: [17, 42],
  html: '<svg viewBox="0 0 34 42"><path d="M17 41C14 37 1 25 1 17a16 16 0 0 1 32 0c0 8-13 20-16 24z" fill="#cafa37" stroke="#20231c" stroke-width="2"/><circle cx="17" cy="17" r="6" fill="#20231c"/></svg>',
});

function MapEvents({ select }) {
  const map = useMapEvents({ click: (e) => select(e.latlng.wrap()) });
  useEffect(() => {
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ pan: false }),
    );
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function readPoint(value) {
  const parts = value.split(',').map((v) => v.trim());
  if (
    parts.length !== 2 ||
    !parts.every((v) => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v))
  )
    return null;
  const [lat, lng] = parts.map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export default function DropLocation({ store, drop, onChange }) {
  const map = useRef(null);
  const pending = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');
  const [searching, setSearching] = useState(false);
  const [tileError, setTileError] = useState(false);
  const { lat, lng } = store || {};
  const hasDrop = Boolean(drop);
  useEffect(() => {
    if (!hasDrop && lat != null)
      map.current?.setView([lat, lng], 15, { animate: false });
  }, [lat, lng, hasDrop]);
  useEffect(() => () => pending.current?.abort(), []);

  function resetSearch() {
    pending.current?.abort();
    setSearching(false);
    setResults([]);
    setMessage('');
  }
  function choose(point, label = '', focus = false) {
    resetSearch();
    setQuery(label);
    if (!point) {
      onChange(null);
      return;
    }
    const { lat, lng } = point;
    onChange({ lat, lng });
    if (focus) map.current?.setView([lat, lng], 16, { animate: false });
  }
  async function search() {
    resetSearch();
    const q = query.trim();
    if (!q) return;
    const coords = readPoint(q);
    if (coords) {
      choose(coords, '', true);
      return;
    }
    if (/^[\d.,+\s-]+$/.test(q)) {
      setMessage('Enter latitude, longitude within ±90 and ±180.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort('timeout'), 8000);
    setSearching(true);
    try {
      const params = new URLSearchParams({
        q,
        lat: nagpur[0],
        lon: nagpur[1],
        limit: 5,
        lang: 'en',
      });
      const base =
        import.meta.env.VITE_PHOTON_URL || 'https://photon.komoot.io/api/';
      const res = await fetch(base + '?' + params, {
        signal: controller.signal,
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) throw Error();
      const { features } = await res.json();
      if (controller.signal.aborted) return;
      const places = features
        .map(({ geometry, properties: p }) => {
          const [lng, lat] = geometry.coordinates;
          const label = [
            ...new Set(
              [p.name, p.street, p.district, p.city, p.state, p.country].filter(
                Boolean,
              ),
            ),
          ].join(', ');
          return { lat, lng, label };
        })
        .filter(
          (p) => p.label && Number.isFinite(p.lat) && Number.isFinite(p.lng),
        );
      setResults(places);
      if (!places.length)
        setMessage('No matches. Add the city or tap the map.');
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout')
        setMessage('Search is unavailable. Tap the map or paste coordinates.');
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) setSearching(false);
    }
  }
  const distance = store && drop ? latLng(lat, lng).distanceTo(drop) : null;
  return (
    <section className="drop-location" aria-label="Drop-off location">
      <div className="drop-heading">
        <label htmlFor="drop-query">Drop-off location</label>
        {drop && (
          <button type="button" onClick={() => choose(null)}>
            Clear pin
          </button>
        )}
      </div>
      <div className="place-search">
        <input
          id="drop-query"
          autoComplete="off"
          maxLength={160}
          placeholder="Place or coordinates"
          value={query}
          onChange={(e) => {
            resetSearch();
            setQuery(e.target.value);
            if (drop) onChange(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (!searching) search();
            }
            if (e.key === 'Escape' && results.length) {
              e.preventDefault();
              resetSearch();
            }
          }}
        />
        <button
          type="button"
          disabled={!query.trim() || searching}
          onClick={search}
        >
          {searching ? 'Finding…' : 'Find'}
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {results.length > 0 && (
        <ul className="place-results" aria-label="Matching locations">
          {results.map((p, i) => (
            <li key={i}>
              <button type="button" onClick={() => choose(p, p.label, true)}>
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MapContainer
        ref={map}
        center={nagpur}
        zoom={13}
        className="drop-map"
        scrollWheelZoom={false}
        doubleClickZoom={false}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{
            tileerror: () => setTileError(true),
            tileload: () => setTileError(false),
          }}
        />
        <MapEvents select={choose} />
        {store && (
          <Marker
            position={[lat, lng]}
            icon={pickupIcon}
            title={store.name}
            eventHandlers={{ click: () => choose({ lat, lng }) }}
          >
            <Tooltip>Pickup · {store.name}</Tooltip>
          </Marker>
        )}
        {drop && (
          <Marker
            position={drop}
            icon={dropIcon}
            draggable
            title="Drag to adjust drop-off"
            eventHandlers={{
              dragend: (e) => choose(e.target.getLatLng().wrap()),
            }}
          />
        )}
        {distance != null && (
          <Polyline
            positions={[[lat, lng], drop]}
            interactive={false}
            pathOptions={{ color: '#272823', weight: 3, dashArray: '5 7' }}
          />
        )}
      </MapContainer>
      {tileError && (
        <p role="status">
          Map tiles unavailable. Find a place or paste coordinates above.
        </p>
      )}
      <div className="drop-info" aria-live="polite">
        {drop ? (
          <>
            <strong>
              {distance != null
                ? (distance < 1000
                    ? Math.round(distance) + ' m'
                    : (distance / 1000).toFixed(1) + ' km') +
                  ' straight line from pickup'
                : 'Pin placed'}
            </strong>
            {store && (
              <button
                type="button"
                onClick={() =>
                  map.current.fitBounds([[lat, lng], drop], {
                    padding: [46, 46],
                    maxZoom: 16,
                    animate: false,
                  })
                }
              >
                See both
              </button>
            )}
            <button
              type="button"
              onClick={() => map.current.setView(drop, 16, { animate: false })}
            >
              Show pin
            </button>
          </>
        ) : (
          <span>Tap the map to drop a pin. Drag to adjust.</span>
        )}
      </div>
      <small>
        {drop
          ? 'Drag to adjust · ' +
            drop.lat.toFixed(6) +
            ', ' +
            drop.lng.toFixed(6)
          : 'Search for a public place with Photon, e.g. Sitabuldi, Nagpur.'}
      </small>
    </section>
  );
}
