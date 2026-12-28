import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import EmptyState from '../components/common/EmptyState';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { notifications, unreadCount, fetchNotifications, markAsRead, markAllAsRead } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  async function handleClick(n) {
    if (!n.isRead) {
      await markAsRead(n._id);
    }
    if (n.relatedComplaint) {
      navigate(`/complaints/${n.relatedComplaint}`);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time alerts for complaint updates, assignments, and repair completions.
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead} className="btn-secondary">
            <CheckCheck className="w-4 h-4" />
            Mark all read ({unreadCount})
          </button>
        )}
      </div>

      <div className="card divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You are all caught up"
            description="Notifications will appear here whenever complaints are submitted, verified, assigned, or resolved."
          />
        ) : (
          notifications.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => handleClick(n)}
              className={`w-full text-left p-5 hover:bg-slate-50 transition flex items-start gap-3.5 ${
                !n.isRead ? 'bg-blue-50/40' : ''
              }`}
            >
              <div className="mt-1.5 shrink-0">
                {!n.isRead ? (
                  <Circle className="w-2.5 h-2.5 fill-brand-600 text-brand-600" />
                ) : (
                  <Circle className="w-2.5 h-2.5 text-slate-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <span className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                {n.ticketId && (
                  <span className="inline-block mt-2 text-xs font-mono font-medium text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                    {n.ticketId}
                  </span>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
