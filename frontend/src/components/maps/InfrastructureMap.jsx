import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { DEFAULT_CENTER } from '../../utils/constants';
import StatusBadge from '../common/StatusBadge';
import ConditionBadge from '../common/ConditionBadge';

const CONDITION_COLORS = {
  Good: '#059669',
  Fair: '#2563eb',
  Poor: '#d97706',
  Critical: '#dc2626',
};

const SEVERITY_COLORS = {
  Low: '#64748b',
  Medium: '#0284c7',
  High: '#ea580c',
  Critical: '#dc2626',
};

export default function InfrastructureMap({
  assets = [],
  complaints = [],
  showAssets = true,
  showComplaints = true,
  height = '520px',
  center,
  zoom = 13,
}) {
  const initialCenter = center || [
    assets[0]?.coordinates?.lat || complaints[0]?.coordinates?.lat || DEFAULT_CENTER.lat,
    assets[0]?.coordinates?.lng || complaints[0]?.coordinates?.lng || DEFAULT_CENTER.lng,
  ];

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200" style={{ height }}>
      <MapContainer center={initialCenter} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {showAssets &&
          assets.map((asset) => {
            if (!asset.coordinates?.lat || !asset.coordinates?.lng) return null;
            const color = CONDITION_COLORS[asset.condition] || '#102a43';
            return (
              <CircleMarker
                key={`asset-${asset._id}`}
                center={[asset.coordinates.lat, asset.coordinates.lng]}
                radius={8}
                pathOptions={{
                  color: '#102a43',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-1.5 text-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-navy-700">
                        Asset · {asset.assetId}
                      </span>
                      <ConditionBadge condition={asset.condition} />
                    </div>
                    <p className="text-sm font-semibold">{asset.name}</p>
                    <p className="text-xs text-slate-600">{asset.category}</p>
                    <p className="text-xs text-slate-500">{asset.location}</p>
                    <Link
                      to={`/assets/${asset._id}`}
                      className="inline-block text-xs font-semibold text-brand-600 hover:underline pt-1"
                    >
                      View asset details →
                    </Link>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

        {showComplaints &&
          complaints.map((complaint) => {
            if (!complaint.coordinates?.lat || !complaint.coordinates?.lng) return null;
            const color = SEVERITY_COLORS[complaint.severity] || '#dc2626';
            return (
              <CircleMarker
                key={`cmp-${complaint._id}`}
                center={[complaint.coordinates.lat, complaint.coordinates.lng]}
                radius={complaint.severity === 'Critical' ? 10 : 7}
                pathOptions={{
                  color: '#ffffff',
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.85,
                }}
              >
                <Popup>
                  <div className="min-w-[210px] space-y-1.5 text-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-red-700">
                        {complaint.ticketId}
                      </span>
                      <StatusBadge status={complaint.status} />
                    </div>
                    <p className="text-sm font-semibold">{complaint.title}</p>
                    <p className="text-xs text-slate-600">
                      {complaint.category} · {complaint.severity} severity
                    </p>
                    <p className="text-xs text-slate-500">{complaint.location}</p>
                    <Link
                      to={`/complaints/${complaint._id}`}
                      className="inline-block text-xs font-semibold text-brand-600 hover:underline pt-1"
                    >
                      View complaint →
                    </Link>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
      </MapContainer>
    </div>
  );
}
