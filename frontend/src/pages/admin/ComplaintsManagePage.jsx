import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Download, FileText, AlertTriangle, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import {
  ASSET_CATEGORIES,
  COMPLAINT_STATUSES,
  SEVERITY_LEVELS,
} from '../../utils/constants';
import { extractErrorMessage, formatDate, isOverdue } from '../../utils/formatters';

export default function ComplaintsManagePage() {
  const [searchParams] = useSearchParams();
  const { lastComplaintEvent } = useSocket();
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: searchParams.get('status') || '',
    severity: searchParams.get('severity') || '',
    from: '',
    to: '',
    duplicatesOnly: false,
    overdue: false,
    page: 1,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: {
          ...filters,
          duplicatesOnly: filters.duplicatesOnly ? 'true' : '',
          overdue: filters.overdue ? 'true' : '',
          limit: 12,
        },
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load, lastComplaintEvent]);

  async function downloadFile(type) {
    try {
      const res = await api.get(`/reports/complaints/${type}`, {
        params: {
          category: filters.category,
          status: filters.status,
          severity: filters.severity,
          from: filters.from,
          to: filters.to,
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `piams-complaints-${new Date().toISOString().slice(0, 10)}.${type}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, `Failed to export ${type.toUpperCase()}.`));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Complaints Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Verify or reject citizen complaints, detect duplicates, and monitor maintenance progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => downloadFile('csv')} className="btn-secondary">
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button type="button" onClick={() => downloadFile('pdf')} className="btn-primary">
            <FileText className="w-4 h-4" />
            PDF Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ticket, title, location..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="input pl-9 py-2"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="input py-2"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="input py-2"
          >
            <option value="">All Categories</option>
            {ASSET_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={filters.severity}
            onChange={(e) => setFilters({ ...filters, severity: e.target.value, page: 1 })}
            className="input py-2"
          >
            <option value="">All Severities</option>
            {SEVERITY_LEVELS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.duplicatesOnly}
                onChange={(e) =>
                  setFilters({ ...filters, duplicatesOnly: e.target.checked, page: 1 })
                }
                className="rounded border-slate-300"
              />
              Possible duplicates only
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.overdue}
                onChange={(e) => setFilters({ ...filters, overdue: e.target.checked, page: 1 })}
                className="rounded border-slate-300"
              />
              Overdue tasks only
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Date:</span>
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5"
            />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading complaints..." />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints match these filters"
            description="Adjust or clear your filter criteria to see more records."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 text-left">Ticket</th>
                    <th className="px-5 py-3.5 text-left">Issue & Flags</th>
                    <th className="px-5 py-3.5 text-left">Category</th>
                    <th className="px-5 py-3.5 text-left">Severity</th>
                    <th className="px-5 py-3.5 text-left">Status</th>
                    <th className="px-5 py-3.5 text-left">Worker</th>
                    <th className="px-5 py-3.5 text-left">Submitted</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.map((c) => {
                    const overdue = isOverdue(c);
                    return (
                      <tr key={c._id} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-700 whitespace-nowrap">
                          {c.ticketId}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900 max-w-xs truncate">{c.title}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-slate-500 truncate max-w-[200px]">
                              {c.location}
                            </span>
                            {c.possibleDuplicates?.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {c.possibleDuplicates.length} dup
                              </span>
                            )}
                            {overdue && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold">
                                <Clock className="w-2.5 h-2.5" />
                                Overdue
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{c.category}</td>
                        <td className="px-5 py-3.5"><SeverityBadge level={c.severity} /></td>
                        <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {c.assignedWorker?.name || <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(c.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="text-xs font-semibold text-brand-600 hover:underline"
                          >
                            Review →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <Pagination
                pagination={pagination}
                onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
