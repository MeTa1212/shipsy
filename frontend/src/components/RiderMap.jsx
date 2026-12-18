import { createPortal } from 'react-dom';
import {
  MapContainer,
  Polyline,
  ZoomControl,
  TileLayer,
  Marker,
  Tooltip,
  CircleMarker,
  useMap,
} from 'react-leaflet';
import { divIcon, DomEvent } from 'leaflet';
import { useState, useEffect, useRef, useCallback } from 'react';
function bounceAtEdge(event) {
  const list = event.currentTarget;
  const delta = event.deltaY;
  const limit = list.scrollHeight - list.clientHeight;
  if (
    !limit ||
    !delta ||
    event.ctrlKey ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;
  if (delta < 0 ? list.scrollTop > 0 : list.scrollTop < limit - 1) return;
  if (list.getAnimations().length) return;
  const offset =
    -Math.sign(delta) * Math.min(12, Math.sqrt(Math.abs(delta)) * 2);
  list.animate(
    [
      { translate: '0' },
      { translate: '0 ' + offset + 'px', offset: 0.25 },
      { translate: '0' },
    ],
    { duration: 320, easing: 'ease-out' },
  );
}

function Fleet({ current, context, target, riders, orders, open, showFleet }) {
  const map = useMap();
  const [selected, select] = useState(null);
  const rider = riders.find((r) => r.id === selected);
  const jobs = orders.filter(
    (o) =>
      o.rider_id === selected &&
      ['picked_up', 'rider_assigned'].includes(o.status),
  );
  function focus(r) {
    showFleet();
    select(r.id);
    const point = map.project([r.lat, r.lng]);
    if (window.innerWidth > 760) point.x -= 206;
    map.panTo(map.unproject(point), {
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }
  return (
    <>
      {riders
        .filter(
          (r) => context || (inProgress(current) && current.rider_id === r.id),
        )
        .map((r) => (
          <Marker
            key={r.id}
            zIndexOffset={current?.rider_id === r.id ? 1000 : 0}
            title={r.name}
            position={[r.lat, r.lng]}
            eventHandlers={{ click: () => focus(r) }}
            icon={divIcon({
              className:
                'pin ' +
                (r.active_count ? 'busy ' : '') +
                (current?.rider_id === r.id && inProgress(current)
                  ? 'tracked'
                  : ''),

              html: String(r.id),
              iconSize: [28, 28],
            })}
          >
            <Tooltip>{r.name}</Tooltip>
          </Marker>
        ))}
      {!current &&
        jobs.map((o) => (
          <CircleMarker
            key={o.id}
            center={[o.customer_lat, o.customer_lng]}
            radius={6}
            color="#7745c9"
          >
            <Tooltip>Drop-off #{o.id}</Tooltip>
          </CircleMarker>
        ))}
      {target &&
        createPortal(
          <div className="fleet" onWheel={bounceAtEdge}>
            {rider ? (
              <>
                <button onClick={() => select(null)}>← All riders</button>
                <h3 className="mt-3">{rider.name}</h3>
                {rider.available ? 'Available' : 'At capacity'} ·{' '}
                {rider.active_count}/2 active
                {jobs.map((o) => (
                  <button
                    key={o.id}
                    className="block w-full border-t border-slate-200 py-3 text-left"
                    onClick={() => open(o.id)}
                  >
                    #{o.id} · {o.store_name}
                    <p>
                      {o.status === 'picked_up'
                        ? 'Out for delivery'
                        : 'Assigned for pickup'}{' '}
                      · {o.customer_name}
                    </p>
                  </button>
                ))}
                {!jobs.length && <p>No active orders</p>}
              </>
            ) : (
              <>
                <h3>Riders · {riders.length}</h3>
                {riders.map((r) => (
                  <button
                    key={r.id}
                    className="flex w-full items-center gap-3 border-b border-slate-100 py-2 hover:text-orange-700"
                    onClick={() => focus(r)}
                  >
                    <b className={'pin ' + (r.active_count ? 'busy' : '')}>
                      {r.id}
                    </b>
                    {r.name}
                    <span className="ml-auto">{r.active_count}/2</span>
                  </button>
                ))}
              </>
            )}
          </div>,
          target,
        )}
    </>
  );
}
function inProgress(order) {
  return ['rider_assigned', 'picked_up'].includes(order?.status);
}

function locations(order) {
  const stops = [
    [order.store_lat, order.store_lng],
    [order.customer_lat, order.customer_lng],
  ];
  if (inProgress(order) && order.rider_lat != null && order.rider_lng != null)
    stops.splice(1, 0, [order.rider_lat, order.rider_lng]);
  return stops;
}

function MapTools({ current, stores, riders, context, toggle }) {
  const map = useMap();
  const toolbar = useRef(null);
  const bounds = useRef([]);
  useEffect(() => {
    bounds.current = current
      ? locations(current)
      : [...stores, ...riders].map((p) => [p.lat, p.lng]);
  }, [current, stores, riders]);
  const hasOrder = Boolean(current);
  const frame = useCallback(() => {
    if (!bounds.current.length) return;
    const wide = map.getSize().x > 760;
    map.fitBounds(bounds.current, {
      paddingTopLeft: [wide ? 503 : 60, wide ? 90 : 125],
      paddingBottomRight: [wide ? 152 : 114, wide && hasOrder ? 220 : 46],
      maxZoom: 16,
      animate: false,
    });
  }, [map, hasOrder]);
  useEffect(() => {
    const el = toolbar.current;
    DomEvent.disableClickPropagation(el);
    DomEvent.disableScrollPropagation(el);
    return () => DomEvent.off(el);
  }, []);
  useEffect(() => {
    frame();
    map.on('resize', frame);
    return () => map.off('resize', frame);
  }, [map, frame, current?.id, current?.status]);
  const label = current ? 'Fit delivery to map' : 'Fit fleet to map';
  return (
    <div ref={toolbar} className="map-tools">
      {current && (
        <button
          aria-pressed={context}
          onClick={() => toggle(!context)}
          title="Show other riders and stores"
        >
          <svg viewBox="0 0 24 24">
            <path d="M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5" />
          </svg>
          Fleet
        </button>
      )}
      <button title={label} aria-label={label} onClick={frame}>
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 1v4m0 14v4M1 12h4m14 0h4" />
        </svg>
      </button>
    </div>
  );
}

function Route({ order }) {
  const points = locations(order);
  const pickup = points[0],
    drop = points.at(-1);
  const solid = order.status === 'delivered';
  return (
    <>
      <Polyline
        positions={points}
        pathOptions={{ color: 'white', opacity: 0.9, weight: 8 }}
      />
      <Polyline
        positions={points}
        pathOptions={{
          color: '#20241f',
          dashArray: solid ? null : '4 9',
          weight: 3.5,
        }}
      />
      {points.length === 3 && order.status === 'picked_up' && (
        <Polyline
          positions={points.slice(0, 2)}
          pathOptions={{ color: '#20241f', weight: 3.5 }}
        />
      )}
      {[pickup, drop].map((p, i) => (
        <Marker
          key={i}
          position={p}
          interactive={false}
          keyboard={false}
          icon={divIcon({
            className: 'stop ' + (i ? 'destination' : 'origin'),
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            html: i
              ? '<span></span>'
              : '<svg viewBox="0 0 24 24"><path d="M3 9l2-5h14l2 5v3H3zM5 12v8h14v-8M10 20v-5h4v5"/></svg>',
          })}
        >
          <Tooltip
            permanent
            direction="top"
            offset={[0, -18]}
            className="place-label"
          >
            <small>{i ? 'Drop-off' : 'Pickup'}</small>
            {i ? order.customer_name : order.store_name}
          </Tooltip>
        </Marker>
      ))}
    </>
  );
}
export default function RiderMap({ stores, target, current, ...props }) {
  const [layers, setLayers] = useState(false);
  const context = !current || layers;
  return (
    <MapContainer
      zoomControl={false}
      center={[21.146, 79.082]}
      zoom={12}
      scrollWheelZoom
      zoomSnap={0.25}
      className="atlas"
    >
      <MapTools
        {...{ current, stores, riders: props.riders, context }}
        toggle={setLayers}
      />
      <ZoomControl position="topright" />
      {current && <Route order={current} />}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {context &&
        stores
          .filter((s) => s.id !== current?.store_id)
          .map((s) => (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={divIcon({
                className: 'shop',
                html: '◆',
                iconSize: [18, 18],
              })}
            >
              <Tooltip>{s.name}</Tooltip>
            </Marker>
          ))}
      <Fleet current={current} context={context} target={target} {...props} />
    </MapContainer>
  );
}
