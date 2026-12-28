import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileWarning,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
  Search,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { lastComplaintEvent, notifications } = useSocket();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/citizen');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, lastComplaintEvent]);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const stats = data?.stats || { totalSubmitted: 0, pending: 0, inProgress: 0, resolved: 0 };
  const recent = data?.recentComplaints || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Report damaged public infrastructure and monitor resolution updates live.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/track" className="btn-secondary">
            <Search className="w-4 h-4" />
            Track Ticket
          </Link>
          <Link to="/citizen/report" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Report Issue
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Submitted"
          value={stats.totalSubmitted}
          icon={FileWarning}
          tone="navy"
          onClick={() => navigate('/citizen/complaints')}
        />
        <StatCard
          label="Pending Issues"
          value={stats.pending}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          icon={Wrench}
          tone="blue"
        />
        <StatCard
          label="Resolved Issues"
          value={stats.resolved}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent complaints */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Recent Complaints</h2>
            <Link
              to="/citizen/complaints"
              className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState
              title="No complaints submitted yet"
              description="Spotted a pothole, broken streetlight, or leaking pipeline? Report it in less than a minute."
              action={
                <Link to="/citizen/report" className="btn-primary">
                  <PlusCircle className="w-4 h-4" />
                  Submit First Complaint
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-brand-700">
                        {c.ticketId}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">{c.category}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {c.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {c.location} · Submitted {formatDate(c.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SeverityBadge level={c.severity} />
                    <StatusBadge status={c.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent notifications */}
        <div className="card flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Recent Updates</h2>
            <Link to="/notifications" className="text-xs font-semibold text-brand-600 hover:underline">
              See all
            </Link>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {notifications.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">
                No status updates yet. You will be notified in real time when your complaints progress.
              </p>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <div key={n._id} className={`px-5 py-3.5 ${!n.isRead ? 'bg-blue-50/30' : ''}`}>
                  <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{formatRelativeTime(n.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
