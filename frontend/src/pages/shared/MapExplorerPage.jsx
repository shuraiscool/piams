import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import InfrastructureMap from '../../components/maps/InfrastructureMap';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ASSET_CATEGORIES, ASSET_CONDITIONS, ROLES } from '../../utils/constants';

export default function MapExplorerPage() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssets, setShowAssets] = useState(true);
  const [showComplaints, setShowComplaints] = useState(true);
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [assetRes, complaintRes] = await Promise.all([
          api.get('/assets', { params: { all: 'true', category, condition } }),
          api.get('/complaints', { params: { all: 'true', category } }),
        ]);
        setAssets(assetRes.data.assets || []);
        setComplaints(complaintRes.data.complaints || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [category, condition]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Infrastructure GIS Map</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {user?.role === ROLES.ADMIN
              ? 'Explore all registered public assets and reported citizen complaints across the municipality.'
              : user?.role === ROLES.WORKER
              ? 'View registered infrastructure assets and your assigned maintenance task locations.'
              : 'View public infrastructure assets and locations of your submitted complaints.'}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showAssets}
              onChange={(e) => setShowAssets(e.target.checked)}
              className="rounded border-slate-300 text-navy-700 focus:ring-navy-500"
            />
            Assets ({assets.length})
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showComplaints}
              onChange={(e) => setShowComplaints(e.target.checked)}
              className="rounded border-slate-300 text-red-600 focus:ring-red-500"
            />
            Complaints ({complaints.length})
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input py-1.5 w-auto"
          >
            <option value="">All Categories</option>
            {ASSET_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="input py-1.5 w-auto"
          >
            <option value="">All Conditions</option>
            {ASSET_CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card p-3">
        {loading ? (
          <LoadingSpinner label="Loading map markers..." />
        ) : (
          <InfrastructureMap
            assets={assets}
            complaints={complaints}
            showAssets={showAssets}
            showComplaints={showComplaints}
            height="560px"
          />
        )}
      </div>

      {/* Legend */}
      <div className="card px-5 py-3.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
        <span className="font-semibold text-slate-800">Asset Condition:</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Good</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Fair</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Poor</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-red-600" /> Critical</span>
        <span className="text-slate-300">|</span>
        <span className="font-semibold text-slate-800">Borders:</span>
        <span>Navy ring = Asset · White ring = Complaint</span>
      </div>
    </div>
  );
}
