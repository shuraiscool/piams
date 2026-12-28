import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import SeverityBadge from '../../components/common/SeverityBadge';
import { formatDateTime } from '../../utils/formatters';

export default function WorkerHistoryPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/complaints', { params: { status: 'Resolved', all: 'true' } })
      .then((res) => setTasks(res.data.complaints || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Completed Maintenance History</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Archive of all repairs you have completed along with repair notes and proof photos.
        </p>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading completed history..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No completed tasks yet"
            description="Tasks you mark as Resolved will appear in your maintenance history."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 text-left">Ticket</th>
                  <th className="px-5 py-3.5 text-left">Task</th>
                  <th className="px-5 py-3.5 text-left">Category</th>
                  <th className="px-5 py-3.5 text-left">Priority</th>
                  <th className="px-5 py-3.5 text-left">Proof Photos</th>
                  <th className="px-5 py-3.5 text-left">Completed On</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-emerald-700 whitespace-nowrap">
                      {t.ticketId}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 max-w-xs truncate">{t.title}</p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">
                        {t.repairNotes || t.location}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{t.category}</td>
                    <td className="px-5 py-3.5"><SeverityBadge level={t.priority} /></td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {t.repairProof?.length || 0} photo(s)
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(t.resolvedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/complaints/${t._id}`}
                        className="text-xs font-semibold text-brand-600 hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
