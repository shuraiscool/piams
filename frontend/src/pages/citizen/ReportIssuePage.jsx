import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Crosshair,
  X,
  ArrowRight,
  Copy,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LocationPickerMap from '../../components/maps/LocationPickerMap';
import StatusBadge from '../../components/common/StatusBadge';
import {
  ASSET_CATEGORIES,
  DEFAULT_CENTER,
  SEVERITY_LEVELS,
} from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export default function ReportIssuePage() {
  const toast = useToast();
  const [form, setForm] = useState({
    title: '',
    category: 'Roads',
    description: '',
    severity: 'Medium',
    location: '',
    assetId: '',
  });
  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [assets, setAssets] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    api
      .get('/assets?all=true')
      .then((res) => setAssets(res.data.assets || []))
      .catch(() => {});
  }, []);

  // Live duplicate check when category or coordinates change
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!form.category || !coords?.lat || !coords?.lng) return;
      try {
        const { data } = await api.get('/complaints/check-duplicates', {
          params: { category: form.category, lat: coords.lat, lng: coords.lng },
        });
        setDuplicates(data.duplicates || []);
      } catch {
        setDuplicates([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [form.category, coords]);

  function handleAssetSelect(e) {
    const selectedId = e.target.value;
    setForm((prev) => ({ ...prev, assetId: selectedId }));
    const match = assets.find((a) => a._id === selectedId);
    if (match) {
      setForm((prev) => ({
        ...prev,
        assetId: selectedId,
        category: match.category,
        location: prev.location || match.location,
      }));
      if (match.coordinates?.lat && match.coordinates?.lng) {
        setCoords({ lat: match.coordinates.lat, lng: match.coordinates.lng });
      }
    }
  }

  function handleFileChange(e) {
    const chosen = Array.from(e.target.files || []).slice(0, 5);
    setFiles(chosen);
    previews.forEach((p) => URL.revokeObjectURL(p));
    setPreviews(chosen.map((f) => URL.createObjectURL(f)));
  }

  function removeFile(idx) {
    const nextFiles = files.filter((_, i) => i !== idx);
    URL.revokeObjectURL(previews[idx]);
    setFiles(nextFiles);
    setPreviews(previews.filter((_, i) => i !== idx));
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        toast.success('Map pin updated to your current GPS location.');
      },
      () => toast.error('Could not retrieve your location. Please click on the map instead.')
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      fd.append('description', form.description.trim());
      fd.append('severity', form.severity);
      fd.append('location', form.location.trim());
      fd.append('lat', String(coords.lat));
      fd.append('lng', String(coords.lng));
      if (form.assetId) fd.append('assetId', form.assetId);
      files.forEach((file) => fd.append('images', file));

      const { data } = await api.post('/complaints', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setCreatedTicket(data.complaint);
      toast.success(`Complaint submitted! Ticket ID: ${data.complaint.ticketId}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (createdTicket) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="card p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Complaint Submitted</h1>
            <p className="text-sm text-slate-600 mt-1">
              Your report has been saved and municipal administrators have been notified in real time.
            </p>
          </div>
          <div className="rounded-xl bg-navy-50 border border-navy-200 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-navy-500">
              Your Unique Ticket ID
            </p>
            <div className="flex items-center justify-center gap-2 mt-1.5">
              <span className="text-2xl font-mono font-extrabold text-navy-800 tracking-wide">
                {createdTicket.ticketId}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdTicket.ticketId);
                  toast.success('Ticket ID copied to clipboard.');
                }}
                className="p-1.5 rounded-lg text-navy-600 hover:bg-navy-100"
                title="Copy ticket ID"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Initial status: <strong className="text-navy-700">{createdTicket.status}</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link to={`/complaints/${createdTicket._id}`} className="btn-primary">
              Track This Complaint
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setCreatedTicket(null);
                setForm({
                  title: '',
                  category: 'Roads',
                  description: '',
                  severity: 'Medium',
                  location: '',
                  assetId: '',
                });
                setFiles([]);
                setPreviews([]);
              }}
              className="btn-secondary"
            >
              Report Another Issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Report Infrastructure Issue</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Provide issue details, select the exact location on the map, and attach photographs to help maintenance teams respond quickly.
        </p>
      </div>

      {duplicates.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
          <div className="flex items-start gap-2.5 text-amber-900">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="text-sm font-semibold">
                {duplicates.length} similar active report{duplicates.length > 1 ? 's' : ''} found nearby
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                You can still submit if this is a distinct issue, or check these tickets first:
              </p>
            </div>
          </div>
          <div className="pl-7 space-y-1.5">
            {duplicates.slice(0, 3).map((d) => (
              <div
                key={d.ticketId}
                className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/80 rounded-lg px-3 py-2 border border-amber-200/70"
              >
                <span className="font-medium text-slate-800">
                  <span className="font-mono text-navy-700 mr-2">{d.ticketId}</span>
                  {d.title} ({d.distanceMeters}m away)
                </span>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 sm:p-7 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="label">
              1. Issue Title *
            </label>
            <input
              id="title"
              type="text"
              required
              minLength={5}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Non-functional streetlight near bus stop"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="category" className="label">
              2. Infrastructure Category *
            </label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input"
            >
              {ASSET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="severity" className="label">
              4. Severity Level *
            </label>
            <select
              id="severity"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="input"
            >
              {SEVERITY_LEVELS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="description" className="label">
              3. Issue Description *
            </label>
            <textarea
              id="description"
              rows={4}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the damage, safety risks, how long it has been present, and nearby landmarks..."
              className="input"
            />
          </div>

          <div>
            <label htmlFor="location" className="label">
              6. Location / Address *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="location"
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Street name, junction, ward number"
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="assetId" className="label">
              8. Associated Asset ID (Optional)
            </label>
            <select
              id="assetId"
              value={form.assetId}
              onChange={handleAssetSelect}
              className="input"
            >
              <option value="">— Not linked to a specific asset —</option>
              {assets.map((asset) => (
                <option key={asset._id} value={asset._id}>
                  {asset.assetId} — {asset.name} ({asset.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Map picker */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="label mb-0">7. Pin Exact Location on Map *</label>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500">
                {coords.lat}, {coords.lng}
              </span>
              <button
                type="button"
                onClick={useCurrentLocation}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
              >
                <Crosshair className="w-3.5 h-3.5" />
                Use my GPS
              </button>
            </div>
          </div>
          <LocationPickerMap value={coords} onChange={setCoords} height="300px" />
          <p className="text-xs text-slate-500">
            Click anywhere on the map or drag the pin to set the exact coordinates of the damage.
          </p>
        </div>

        {/* Photo upload */}
        <div className="space-y-3">
          <label className="label mb-0">5. Upload Photographs (Up to 5 images, max 5 MB each)</label>
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/70 transition px-6 py-7 cursor-pointer text-center">
            <Camera className="w-7 h-7 text-navy-600 mb-2" />
            <span className="text-sm font-medium text-slate-700">
              Click to select damage photographs
            </span>
            <span className="text-xs text-slate-500 mt-0.5">JPEG, PNG, or WebP</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          {previews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {previews.map((src, idx) => (
                <div key={src} className="relative rounded-lg overflow-hidden border border-slate-200 h-24">
                  <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-navy-900/75 text-white hover:bg-red-600 transition"
                    aria-label="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Link to="/citizen/dashboard" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            {submitting ? 'Submitting Report...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
