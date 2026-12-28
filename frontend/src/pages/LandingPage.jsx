import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  ArrowRight,
  Building2,
  ClipboardCheck,
  Radio,
  ShieldCheck,
  MapPin,
  FileWarning,
  Wrench,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/formatters';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard/public')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null));
  }, []);

  const features = [
    {
      icon: Building2,
      title: 'Centralized Asset Registry',
      desc: 'Maintain a complete digital inventory of roads, streetlights, pipelines, bridges, drainage, parks, signals, and public buildings with GPS coordinates and maintenance logs.',
    },
    {
      icon: FileWarning,
      title: 'Simplified Issue Reporting',
      desc: 'Citizens report infrastructure damage in seconds with category selection, severity levels, photographs, and interactive map location picking.',
    },
    {
      icon: Radio,
      title: 'Real-Time Status Tracking',
      desc: 'Track every complaint live from Reported to Verified, Assigned, In Progress, and Resolved with instant Socket.IO notifications and activity timelines.',
    },
    {
      icon: ShieldCheck,
      title: 'Role-Based Access Control',
      desc: 'Dedicated dashboards and backend-enforced permissions for Citizens, Municipal Administrators, and Field Maintenance Workers.',
    },
    {
      icon: ClipboardCheck,
      title: 'Smart Task Assignment',
      desc: 'Administrators verify complaints, detect nearby duplicates automatically, set priorities and deadlines, and dispatch technicians efficiently.',
    },
    {
      icon: MapPin,
      title: 'Interactive GIS Mapping',
      desc: 'Visualize municipal assets and reported damages across an OpenStreetMap explorer with condition and severity indicators.',
    },
  ];

  const steps = [
    {
      num: '01',
      icon: FileWarning,
      title: 'Citizen Reports Damage',
      desc: 'Submit issue details, photos, severity, and exact map coordinates to receive a unique ticket ID.',
    },
    {
      num: '02',
      icon: ShieldCheck,
      title: 'Admin Verifies & Assigns',
      desc: 'Review submitted issues, check for nearby duplicates, set deadlines, and assign a field worker.',
    },
    {
      num: '03',
      icon: Wrench,
      title: 'Technician Repairs',
      desc: 'Field worker accepts the work order, updates status to In Progress, and uploads before/after repair proof.',
    },
    {
      num: '04',
      icon: CheckCircle2,
      title: 'Verified Resolution',
      desc: 'Citizens and admins receive real-time confirmation with full timeline history and updated asset records.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-navy-700 flex items-center justify-center text-white">
              <Landmark className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-navy-800 tracking-wide">PIAMS</span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                Municipal Platform
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-navy-700 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-navy-700 transition">
              How It Works
            </a>
            <Link to="/track" className="hover:text-navy-700 transition inline-flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              Track Ticket
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={getDashboardPath(user.role)} className="btn-primary">
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2">
                  Log In
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-navy-800 text-white border-b border-navy-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-700 text-navy-100 text-xs font-medium border border-navy-600 mb-6">
              Public Infrastructure Management Portal
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Public Infrastructure Asset Monitoring System
            </h1>
            <p className="mt-5 text-base sm:text-lg text-navy-200 leading-relaxed max-w-2xl">
              A centralized civic platform connecting citizens, municipal administrators, and field
              maintenance teams to register public assets, report infrastructure damages, dispatch
              work orders, and track repairs in real time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={isAuthenticated ? getDashboardPath(user.role) : '/register'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold transition"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Report an Issue as Citizen'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-navy-700 hover:bg-navy-600 text-white border border-navy-500 text-sm font-semibold transition"
              >
                <Search className="w-4 h-4" />
                Track Existing Ticket
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Registered Assets', value: stats ? stats.totalAssets : '—' },
              { label: 'Complaints Logged', value: stats ? stats.totalComplaints : '—' },
              { label: 'Issues Resolved', value: stats ? stats.resolvedComplaints : '—' },
              { label: 'Active Field Workers', value: stats ? stats.activeWorkers : '—' },
            ].map((item) => (
              <div key={item.label} className="card p-5 text-center">
                <p className="text-3xl font-extrabold text-navy-800 tabular-nums">{item.value}</p>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mt-1.5">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
          {!stats && (
            <p className="text-center text-xs text-slate-400 mt-3">
              Live database statistics appear when the backend server is connected.
            </p>
          )}
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-navy-900">
            Built for transparent municipal operations
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Every workflow from citizen reporting to field repair verification is backed by
            persistent MongoDB storage, strict RBAC, and real-time updates.
          </p>
        </div>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card p-6 hover:shadow-card-hover transition">
                <div className="w-11 h-11 rounded-xl bg-navy-50 text-navy-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-navy-900">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
              End-to-End Workflow
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-navy-900">
              How PIAMS manages repairs
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="card p-6 relative">
                  <span className="text-xs font-bold text-brand-600 tracking-wider">
                    STEP {step.num}
                  </span>
                  <div className="w-10 h-10 rounded-lg bg-navy-700 text-white flex items-center justify-center mt-3 mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-navy-900">{step.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-2xl bg-navy-800 px-6 sm:px-12 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-white">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold">Help keep public infrastructure safe and reliable</h2>
            <p className="mt-2 text-sm text-navy-200">
              Create a free citizen account to report issues, attach photos, and follow repair
              progress live.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="px-5 py-2.5 rounded-lg bg-white text-navy-800 text-sm font-semibold hover:bg-slate-100 transition">
              Create Citizen Account
            </Link>
            <Link to="/login" className="px-5 py-2.5 rounded-lg border border-navy-400 text-white text-sm font-semibold hover:bg-navy-700 transition">
              Staff / Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PIAMS — Public Infrastructure Asset Monitoring System.</p>
          <p>Department of Computer Science & Engineering · Community Project</p>
        </div>
      </footer>
    </div>
  );
}
