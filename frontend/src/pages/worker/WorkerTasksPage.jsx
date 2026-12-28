import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { extractErrorMessage, formatDate, isOverdue } from '../../utils/formatters';

export default function WorkerTasksPage() {
  const { lastComplaintEvent } = useSocket();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Assigned,In Progress');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: { status: statusFilter, all: 'true' },
      });
      setTasks(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load, lastComplaintEvent]);

  async function acceptTask(taskId) {
    setBusyId(taskId);
    try {
      await api.patch(`/complaints/${taskId}/accept`);
      toast.success('Work order accepted.');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Assigned Maintenance Tasks</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Accept work orders, inspect issue locations and photos, and submit repair proof.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input w-auto"
        >
          <option value="Assigned,In Progress">Active (Assigned & In Progress)</option>
          <option value="Assigned">Assigned Only</option>
          <option value="In Progress">In Progress Only</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading assigned tasks..." />
      ) : tasks.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No tasks in this view"
            description="Check another filter or wait for new maintenance assignments."
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {tasks.map((task) => {
            const overdue = isOverdue(task);
            return (
              <div key={task._id} className="card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-700">
                      {task.ticketId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge level={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-navy-900">{task.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{task.description}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {task.location}
                    </span>
                    {task.deadline && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? 'text-red-600 font-semibold' : ''
                        }`}
                      >
                        {overdue ? <Clock className="w-3.5 h-3.5" /> : <Calendar className="w-3.5 h-3.5" />}
                        Due {formatDate(task.deadline)} {overdue ? '(Overdue)' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  {task.status === 'Assigned' && !task.workerAcceptedAt ? (
                    <button
                      type="button"
                      disabled={busyId === task._id}
                      onClick={() => acceptTask(task._id)}
                      className="btn-secondary py-2 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {busyId === task._id ? 'Accepting...' : 'Accept Work Order'}
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-700 font-medium">
                      {task.status === 'Resolved'
                        ? 'Completed'
                        : task.workerAcceptedAt
                        ? 'Accepted'
                        : ''}
                    </span>
                  )}
                  <Link to={`/complaints/${task._id}`} className="btn-primary py-2 text-xs">
                    {task.status === 'Resolved' ? 'View Details' : 'Update Progress →'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
