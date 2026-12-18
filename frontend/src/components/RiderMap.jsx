import { createPortal } from 'react-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Tooltip,
  CircleMarker,
  useMap,
} from 'react-leaflet';
import { divIcon } from 'leaflet';
import { useState } from 'react';
function Fleet({ target, riders, orders, open }) {
  const map = useMap();
  const [selected, select] = useState(null);
  const rider = riders.find((r) => r.id === selected);
  const jobs = orders.filter(
    (o) =>
      o.rider_id === selected &&
      ['picked_up', 'rider_assigned'].includes(o.status),
  );
  function focus(r) {
    select(r.id);
    map.panTo([r.lat, r.lng]);
  }
  return (
    <>
      {riders.map((r) => (
        <Marker
          key={r.id}
          title={r.name}
          position={[r.lat, r.lng]}
          eventHandlers={{ click: () => focus(r) }}
          icon={divIcon({
            className: 'pin ' + (r.active_count ? 'busy' : ''),
            html: String(r.id),
            iconSize: [28, 28],
          })}
        >
          <Tooltip>{r.name}</Tooltip>
        </Marker>
      ))}
      {jobs.map((o) => (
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
          <div className="fleet">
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
export default function RiderMap({ stores, ...props }) {
  const [target, setTarget] = useState(null);
  return (
    <div className="map-panel panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
        <h3>Live fleet · Nagpur</h3>
        <div className="flex gap-3 text-xs">
          <span className="text-teal-700">● Idle</span>
          <span className="text-orange-700">● On duty</span>
          <span>◆ Store</span>
        </div>
      </div>
      <div className="grid min-[701px]:grid-cols-[1fr_280px]">
        <MapContainer
          center={[21.146, 79.082]}
          zoom={12}
          scrollWheelZoom={false}
          className="h-80"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {stores.map((s) => (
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
          <Fleet target={target} {...props} />
        </MapContainer>
        <div ref={setTarget} />
      </div>
    </div>
  );
}
