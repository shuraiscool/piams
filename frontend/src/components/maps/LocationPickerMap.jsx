import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { DEFAULT_CENTER } from '../../utils/constants';

// Fix default Leaflet marker icons under Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function ClickHandler({ onChange }) {
  useMapEvents({
    click(e) {
      onChange({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

function Recenter({ value }) {
  const map = useMap();
  useEffect(() => {
    if (value?.lat && value?.lng) {
      map.setView([value.lat, value.lng], map.getZoom(), { animate: true });
    }
  }, [value?.lat, value?.lng, map]);
  return null;
}

export default function LocationPickerMap({ value, onChange, height = '280px', readOnly = false }) {
  const center =
    value?.lat !== undefined && value?.lng !== undefined
      ? [Number(value.lat), Number(value.lng)]
      : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];

  return (
    <div className="rounded-xl overflow-hidden border border-slate-300" style={{ height }}>
      <MapContainer center={center} zoom={14} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {!readOnly && <ClickHandler onChange={onChange} />}
        <Recenter value={value} />
        {value?.lat !== undefined && value?.lng !== undefined && (
          <Marker
            position={[Number(value.lat), Number(value.lng)]}
            draggable={!readOnly}
            eventHandlers={
              !readOnly
                ? {
                    dragend(e) {
                      const pos = e.target.getLatLng();
                      onChange({
                        lat: Number(pos.lat.toFixed(6)),
                        lng: Number(pos.lng.toFixed(6)),
                      });
                    },
                  }
                : undefined
            }
          />
        )}
      </MapContainer>
    </div>
  );
}
