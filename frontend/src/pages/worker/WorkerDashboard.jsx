import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, isOverdue } from '../../utils/formatters';

export default function WorkerDashboard() {
  const { user } = useAuth();
  const { lastComplaintEvent } = useSocket();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/worker');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, lastComplaintEvent]);

  if (loading) return <LoadingSpinner label="Loading field worker dashboard..." />;

  const stats = data?.stats || {};
  const upcoming = data?.upcomingTasks || [];
  const completed = data?.recentCompleted || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {user?.department ? `${user.department} Department · ` : ''}
            View assigned maintenance work orders, priorities, and upcoming deadlines.
          </p>
        </div>
        <Link to="/worker/tasks" className="btn-primary">
          <ClipboardList className="w-4 h-4" />
          Open Task Queue
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Assigned"
          value={stats.totalAssigned ?? 0}
          icon={ClipboardList}
          tone="navy"
          onClick={() => navigate('/worker/tasks')}
        />
        <StatCard
          label="Pending Tasks"
          value={stats.pending ?? 0}
          icon={Clock}
          tone="indigo"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress ?? 0}
          icon={Wrench}
          tone="amber"
        />
        <StatCard
          label="Completed"
          value={stats.completed ?? 0}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/worker/history')}
        />
        <StatCard
          label="Overdue"
          value={stats.overdue ?? 0}
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">
              Active Work Orders & Upcoming Deadlines
            </h2>
            <Link
              to="/worker/tasks"
              className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              title="No active work orders"
              description="New maintenance assignments from the administrator will appear here immediately."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((task) => {
                const overdue = isOverdue(task);
                return (
                  <Link
                    key={task._id}
                    to={`/complaints/${task._id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-700">
                          {task.ticketId}
                        </span>
                        <span className="text-xs text-slate-500">{task.category}</span>
                        {overdue && (
                          <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-semibold">
                            OVERDUE
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">{task.title}</p>
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                        <span>{task.location}</span>
                        {task.deadline && (
                          <span className={`inline-flex items-center gap-1 ${overdue ? 'text-red-600 font-semibold' : ''}`}>
                            <Calendar className="w-3 h-3" />
                            Due {formatDate(task.deadline)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <SeverityBadge level={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Recently Completed</h2>
            <Link to="/worker/history" className="text-xs font-semibold text-brand-600 hover:underline">
              History
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {completed.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">No completed tasks yet.</p>
            ) : (
              completed.map((t) => (
                <Link
                  key={t._id}
                  to={`/complaints/${t._id}`}
                  className="block px-5 py-3.5 hover:bg-slate-50 transition"
                >
                  <span className="font-mono text-xs font-semibold text-emerald-700">
                    {t.ticketId}
                  </span>
                  <p className="text-sm font-medium text-slate-900 truncate mt-0.5">{t.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Completed {formatDate(t.resolvedAt)}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
