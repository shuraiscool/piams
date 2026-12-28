import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Landmark, MapPin, Calendar, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/common/StatusBadge';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusTimeline from '../components/common/StatusTimeline';
import LocationPickerMap from '../components/maps/LocationPickerMap';
import { extractErrorMessage, formatDateTime, getDashboardPath, resolveImageUrl } from '../utils/formatters';

export default function TrackTicketPage({ embedded = false }) {
  const { isAuthenticated, user } = useAuth();
  const [ticketInput, setTicketInput] = useState('');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch(e) {
    e.preventDefault();
    const code = ticketInput.trim().toUpperCase();
    if (!code) return;
    setLoading(true);
    setError('');
    setComplaint(null);
    try {
      const { data } = await api.get(`/complaints/track/${encodeURIComponent(code)}`);
      setComplaint(data.complaint);
    } catch (err) {
      setError(extractErrorMessage(err, 'Ticket not found. Please check the ID and try again.'));
    } finally {
      setLoading(false);
    }
  }

  const body = (
    <div className="space-y-6">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-navy-900">Track Complaint Status</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter your unique ticket ID (for example, <code className="font-mono text-navy-700 bg-slate-100 px-1.5 py-0.5 rounded">CMP-2026-0001</code>) to inspect live repair progress.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
              placeholder="Enter Ticket ID (e.g. CMP-2026-0001)"
              className="input pl-10 font-mono uppercase"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary px-6">
            {loading ? 'Searching...' : 'Track Ticket'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {complaint && (
        <div className="space-y-6">
          <div className="card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-mono font-semibold text-brand-600">
                  {complaint.ticketId}
                </p>
                <h2 className="text-xl font-bold text-navy-900 mt-0.5">{complaint.title}</h2>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                  <span>{complaint.category}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {complaint.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Reported {formatDateTime(complaint.createdAt)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <SeverityBadge level={complaint.severity} />
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>

            <StatusTimeline
              status={complaint.status}
              statusHistory={complaint.statusHistory}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {complaint.coordinates && (
              <div className="card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-navy-800">Reported Location</h3>
                <LocationPickerMap value={complaint.coordinates} readOnly height="240px" />
              </div>
            )}

            {(complaint.repairNotes || complaint.repairProof?.length > 0 || complaint.images?.length > 0) && (
              <div className="card p-5 space-y-4">
                <h3 className="text-sm font-semibold text-navy-800">Photos & Resolution Notes</h3>
                {complaint.repairNotes && (
                  <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                    <p className="font-semibold text-xs uppercase tracking-wide mb-1">Repair Notes</p>
                    {complaint.repairNotes}
                  </div>
                )}
                {complaint.repairProof?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-2">Repair Proof</p>
                    <div className="grid grid-cols-2 gap-2">
                      {complaint.repairProof.map((img, i) => (
                        <img
                          key={i}
                          src={resolveImageUrl(img.url)}
                          alt={`Repair proof ${i + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-slate-200"
                        />
                      ))}
                    </div>
                  </div>
                )}
                {complaint.images?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-2">Reported Issue Photos</p>
                    <div className="grid grid-cols-2 gap-2">
                      {complaint.images.map((img, i) => (
                        <img
                          key={i}
                          src={resolveImageUrl(img.url)}
                          alt={`Reported issue ${i + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-slate-200"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-slate-200 bg-white">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-navy-700 flex items-center justify-center text-white">
            <Landmark className="w-5 h-5" />
          </div>
          <span className="text-sm font-bold text-navy-800 tracking-wide">PIAMS</span>
        </Link>
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link to={getDashboardPath(user.role)} className="btn-primary py-2">
              Dashboard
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
      </header>
      <main className="max-w-5xl w-full mx-auto px-4 py-10 flex-1">{body}</main>
    </div>
  );
}
