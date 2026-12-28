import { useState } from 'react';
import { Download, FileText, Building2 } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ASSET_CATEGORIES, COMPLAINT_STATUSES, SEVERITY_LEVELS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export default function ReportsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    severity: '',
    from: '',
    to: '',
  });
  const [downloading, setDownloading] = useState('');

  async function download(endpoint, filename) {
    setDownloading(filename);
    try {
      const res = await api.get(endpoint, { params: filters, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to generate report.'));
    } finally {
      setDownloading('');
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Reports & Data Export</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Generate downloadable municipal complaints reports in CSV or PDF format, plus full asset inventory exports.
        </p>
      </div>

      <div className="card p-6 space-y-5">
        <h2 className="text-base font-semibold text-navy-900">Filter Complaints Report</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="input"
            >
              <option value="">All Categories</option>
              {ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="input"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Severity</label>
            <select
              value={filters.severity}
              onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
              className="input"
            >
              <option value="">All Severities</option>
              {SEVERITY_LEVELS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">From Date</label>
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label">To Date</label>
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              className="input"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => download('/reports/complaints/csv', `piams-complaints-${today}.csv`)}
            className="btn-secondary"
          >
            <Download className="w-4 h-4" />
            Download Complaints CSV
          </button>
          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() => download('/reports/complaints/pdf', `piams-report-${today}.pdf`)}
            className="btn-primary"
          >
            <FileText className="w-4 h-4" />
            Download Complaints PDF
          </button>
        </div>
      </div>

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-navy-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-navy-700" />
            Asset Registry Export
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Export all registered public infrastructure assets, GPS coordinates, conditions, and maintenance counts.
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(downloading)}
          onClick={() => download('/reports/assets/csv', `piams-assets-${today}.csv`)}
          className="btn-secondary shrink-0"
        >
          <Download className="w-4 h-4" />
          Export Assets CSV
        </button>
      </div>
    </div>
  );
}
