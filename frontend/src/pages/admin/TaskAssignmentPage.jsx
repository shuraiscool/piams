import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, UserCheck, Calendar } from 'lucide-react';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import SeverityBadge from '../../components/common/SeverityBadge';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { PRIORITY_LEVELS } from '../../utils/constants';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

export default function TaskAssignmentPage() {
  const { lastComplaintEvent } = useSocket();
  const toast = useToast();
  const [verified, setVerified] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    workerId: '',
    priority: 'Medium',
    deadline: '',
    instructions: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cmpRes, wrkRes] = await Promise.all([
        api.get('/complaints', { params: { status: 'Verified', all: 'true' } }),
        api.get('/users/workers'),
      ]);
      setVerified(cmpRes.data.complaints || []);
      setWorkers(wrkRes.data.workers || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, lastComplaintEvent]);

  function openAssign(complaint) {
    setSelected(complaint);
    const defaultDeadline = new Date();
    defaultDeadline.setDate(defaultDeadline.getDate() + 3);
    setForm({
      workerId: workers[0]?._id || '',
      priority: complaint.priority || complaint.severity,
      deadline: defaultDeadline.toISOString().slice(0, 10),
      instructions: '',
    });
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await api.patch(`/complaints/${selected._id}/assign`, form);
      toast.success(`Assigned ${selected.ticketId} successfully.`);
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading assignment queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Maintenance Task Assignment</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Dispatch verified complaints to available field workers with priorities, deadlines, and instructions.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Verified Queue */}
        <div className="lg:col-span-2 card">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-brand-600" />
              Verified Complaints Awaiting Assignment ({verified.length})
            </h2>
          </div>

          {verified.length === 0 ? (
            <EmptyState
              title="All verified complaints are assigned"
              description="New complaints that you verify in Complaints Management will appear here for dispatch."
              action={
                <Link to="/admin/complaints?status=Reported" className="btn-secondary">
                  Review Pending Complaints
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {verified.map((c) => (
                <div
                  key={c._id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/complaints/${c._id}`}
                        className="font-mono text-xs font-bold text-brand-700 hover:underline"
                      >
                        {c.ticketId}
                      </Link>
                      <SeverityBadge level={c.severity} />
                      <span className="text-xs text-slate-500">{c.category}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500">
                      {c.location} · Verified {formatDate(c.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAssign(c)}
                    className="btn-primary shrink-0"
                  >
                    <UserCheck className="w-4 h-4" />
                    Assign Worker
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Worker Workload Sidebar */}
        <div className="card h-fit">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Active Field Workers</h2>
            <p className="text-xs text-slate-500 mt-0.5">Current open workload per technician</p>
          </div>
          {workers.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">
              No active field workers found. Create one in Users & Workers.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {workers.map((w) => (
                <div key={w._id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{w.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {w.department || 'General Maintenance'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      w.activeTasks >= 4
                        ? 'bg-red-50 text-red-700'
                        : w.activeTasks >= 2
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {w.activeTasks} active
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Dispatch Task · ${selected?.ticketId}`}
        subtitle={selected?.title}
        size="md"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="label">Field Worker *</label>
            <select
              required
              value={form.workerId}
              onChange={(e) => setForm({ ...form, workerId: e.target.value })}
              className="input"
            >
              <option value="">Select technician...</option>
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name} {w.department ? `(${w.department})` : ''} — {w.activeTasks} active
                </option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="input"
              >
                {PRIORITY_LEVELS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Deadline
              </label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Instructions</label>
            <textarea
              rows={3}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="Materials required, safety precautions, contact person..."
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSelected(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
