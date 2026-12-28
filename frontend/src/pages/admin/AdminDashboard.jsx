import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  FileWarning,
  Clock,
  ShieldCheck,
  ClipboardList,
  Wrench,
  CheckCircle2,
  AlertOctagon,
  Timer,
  ArrowRight,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatRelativeTime } from '../../utils/formatters';

const CONDITION_COLORS = ['#059669', '#2563eb', '#d97706', '#dc2626'];

export default function AdminDashboard() {
  const { lastComplaintEvent } = useSocket();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/admin');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, lastComplaintEvent]);

  if (loading) return <LoadingSpinner label="Loading municipal analytics..." />;

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recentActivities = data?.recentActivities || [];
  const latestComplaints = data?.latestComplaints || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Administrator Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live municipal infrastructure statistics, complaint trends, and worker performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/reports" className="btn-secondary">
            <Download className="w-4 h-4" />
            Export Reports
          </Link>
          <Link to="/admin/assignments" className="btn-primary">
            <ClipboardList className="w-4 h-4" />
            Assign Tasks ({stats.verifiedComplaints || 0})
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Assets"
          value={stats.totalAssets ?? 0}
          icon={Building2}
          tone="navy"
          onClick={() => navigate('/admin/assets')}
        />
        <StatCard
          label="Total Complaints"
          value={stats.totalComplaints ?? 0}
          icon={FileWarning}
          tone="blue"
          onClick={() => navigate('/admin/complaints')}
        />
        <StatCard
          label="Pending Review"
          value={stats.pendingComplaints ?? 0}
          icon={Clock}
          tone="slate"
          onClick={() => navigate('/admin/complaints?status=Reported')}
        />
        <StatCard
          label="Verified"
          value={stats.verifiedComplaints ?? 0}
          icon={ShieldCheck}
          tone="blue"
          onClick={() => navigate('/admin/assignments')}
        />
        <StatCard
          label="Assigned Tasks"
          value={stats.assignedTasks ?? 0}
          icon={ClipboardList}
          tone="indigo"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgressIssues ?? 0}
          icon={Wrench}
          tone="amber"
        />
        <StatCard
          label="Resolved"
          value={stats.resolvedComplaints ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Critical Issues"
          value={stats.criticalIssues ?? 0}
          icon={AlertOctagon}
          tone="red"
          onClick={() => navigate('/admin/complaints?severity=Critical')}
        />
        <StatCard
          label="Overdue Tasks"
          value={stats.overdueTasks ?? 0}
          icon={Clock}
          tone="red"
        />
        <StatCard
          label="Avg Resolution"
          value={`${stats.avgResolutionHours ?? 0}h`}
          icon={Timer}
          tone="navy"
          subtitle="Mean hours to resolve"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-navy-900 mb-4">Monthly Complaint Trends</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="#102a43"
                  fill="#bcccdc"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#059669"
                  fill="#a7f3d0"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Complaints by Category
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.categoryDistribution || []}
                layout="vertical"
                margin={{ left: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={110}
                  tick={{ fontSize: 11, fill: '#334e68' }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-navy-900 mb-4">Asset Condition Overview</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.assetConditionStats || []}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(charts.assetConditionStats || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={CONDITION_COLORS[idx % CONDITION_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 card p-5">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Field Worker Performance
          </h2>
          {(charts.workerPerformance || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              No active field workers found yet.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.workerPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="inProgress" name="In Progress" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Assigned" fill="#334e68" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Latest Reported Complaints</h2>
            <Link
              to="/admin/complaints"
              className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
            >
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 text-left">Ticket</th>
                  <th className="px-5 py-3 text-left">Issue</th>
                  <th className="px-5 py-3 text-left">Severity</th>
                  <th className="px-5 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {latestComplaints.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-brand-700 whitespace-nowrap">
                      <Link to={`/complaints/${c._id}`} className="hover:underline">
                        {c.ticketId}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900 truncate max-w-[240px]">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.category} · {c.reportedBy?.name}</p>
                    </td>
                    <td className="px-5 py-3"><SeverityBadge level={c.severity} /></td>
                    <td className="px-5 py-3"><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-navy-900">Recent Activity</h2>
            <Link to="/admin/activity-logs" className="text-xs font-semibold text-brand-600 hover:underline">
              Full log
            </Link>
          </div>
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {recentActivities.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">No recent activity logged.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act._id} className="px-5 py-3.5">
                  <p className="text-xs font-semibold text-navy-800">{act.action.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{act.description}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {act.actorName} · {formatRelativeTime(act.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
