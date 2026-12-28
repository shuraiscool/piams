import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  FileWarning,
  ClipboardList,
  Users,
  BarChart3,
  History,
  MapPin,
  PlusCircle,
  Search,
  Bell,
  UserCircle,
  CheckSquare,
  X,
  Landmark,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';

const NAV_BY_ROLE = {
  [ROLES.ADMIN]: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Asset Registry', to: '/admin/assets', icon: Building2 },
    { label: 'Complaints', to: '/admin/complaints', icon: FileWarning },
    { label: 'Task Assignment', to: '/admin/assignments', icon: ClipboardList },
    { label: 'Interactive Map', to: '/map', icon: MapPin },
    { label: 'Users & Workers', to: '/admin/users', icon: Users },
    { label: 'Reports & Export', to: '/admin/reports', icon: BarChart3 },
    { label: 'Activity Logs', to: '/admin/activity-logs', icon: History },
  ],
  [ROLES.CITIZEN]: [
    { label: 'Dashboard', to: '/citizen/dashboard', icon: LayoutDashboard },
    { label: 'Report Issue', to: '/citizen/report', icon: PlusCircle },
    { label: 'My Complaints', to: '/citizen/complaints', icon: FileWarning },
    { label: 'Track Ticket', to: '/track', icon: Search },
    { label: 'Asset Map', to: '/map', icon: MapPin },
  ],
  [ROLES.WORKER]: [
    { label: 'Dashboard', to: '/worker/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Tasks', to: '/worker/tasks', icon: ClipboardList },
    { label: 'Completed History', to: '/worker/history', icon: CheckSquare },
    { label: 'Asset Map', to: '/map', icon: MapPin },
  ],
};

const COMMON_NAV = [
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Profile', to: '/profile', icon: UserCircle },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const items = NAV_BY_ROLE[user?.role] || [];

  const content = (
    <div className="flex flex-col h-full bg-navy-800 text-slate-200 w-64">
      {/* Brand */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-navy-700/80">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white shadow-sm">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-white tracking-wide">PIAMS</span>
            <span className="block text-[10px] uppercase tracking-wider text-navy-300">
              Civic Infrastructure
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-navy-300 hover:text-white hover:bg-navy-700"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-navy-400">
          Workspace
        </p>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-navy-600 text-white shadow-sm'
                    : 'text-navy-200 hover:bg-navy-700/70 hover:text-white'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-5 mt-5 border-t border-navy-700/80 space-y-1">
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-navy-400">
            Account
          </p>
          {COMMON_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-navy-600 text-white shadow-sm'
                      : 'text-navy-200 hover:bg-navy-700/70 hover:text-white'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Role indicator */}
      <div className="p-4 border-t border-navy-700/80 bg-navy-900/40">
        <p className="text-xs text-navy-300">Signed in as</p>
        <p className="text-sm font-semibold text-white truncate mt-0.5">{user?.name}</p>
        <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-navy-700 text-navy-100">
          {user?.role}
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-900/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
