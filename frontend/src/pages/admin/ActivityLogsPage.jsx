import { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { api } from '../../services/api';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/activity-logs', {
        params: { entityType, page, limit: 20 },
      });
      setLogs(data.logs || []);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [entityType, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Admin Activity Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Immutable audit trail of asset changes, complaint transitions, assignments, and account updates.
          </p>
        </div>
        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="input w-auto"
        >
          <option value="">All Entities</option>
          <option value="Complaint">Complaints</option>
          <option value="Asset">Assets</option>
          <option value="User">Users</option>
          <option value="System">System</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading audit logs..." />
        ) : logs.length === 0 ? (
          <EmptyState icon={History} title="No activity logs found" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 text-left">Timestamp</th>
                    <th className="px-5 py-3.5 text-left">Action</th>
                    <th className="px-5 py-3.5 text-left">Entity</th>
                    <th className="px-5 py-3.5 text-left">Description</th>
                    <th className="px-5 py-3.5 text-left">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold text-navy-800 whitespace-nowrap">
                        {log.action.replace(/_/g, ' ')}
                      </td>
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {log.entityType}
                        </span>
                        {log.entityId && (
                          <span className="ml-1.5 font-mono text-slate-500">{log.entityId}</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-700">{log.description}</td>
                      <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {log.actorName} ({log.actorRole})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
