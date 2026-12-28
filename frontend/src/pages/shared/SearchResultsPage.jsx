import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, FileWarning, Search } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import ConditionBadge from '../../components/common/ConditionBadge';

export default function SearchResultsPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [results, setResults] = useState({ assets: [], complaints: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return;
    setLoading(true);
    api
      .get('/search', { params: { q } })
      .then((res) => setResults(res.data))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Search Results</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Showing matches for <span className="font-semibold text-navy-800">"{q}"</span>
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Searching assets and complaints..." />
      ) : results.assets.length === 0 && results.complaints.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Search}
            title="No matching records found"
            description="Try searching by Ticket ID, Asset ID, street name, or category."
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-navy-600" />
              <h2 className="text-base font-semibold text-navy-900">
                Assets ({results.assets.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {results.assets.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">No matching assets.</p>
              ) : (
                results.assets.map((a) => (
                  <Link
                    key={a._id}
                    to={`/assets/${a._id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-semibold text-navy-600">
                        {a.assetId}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 truncate">{a.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {a.category} · {a.location}
                      </p>
                    </div>
                    <ConditionBadge condition={a.condition} />
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="card">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-brand-600" />
              <h2 className="text-base font-semibold text-navy-900">
                Complaints ({results.complaints.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {results.complaints.length === 0 ? (
                <p className="p-6 text-sm text-slate-500 text-center">No matching complaints.</p>
              ) : (
                results.complaints.map((c) => (
                  <Link
                    key={c._id}
                    to={`/complaints/${c._id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-mono font-semibold text-brand-700">
                        {c.ticketId}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {c.category} · {c.location}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
