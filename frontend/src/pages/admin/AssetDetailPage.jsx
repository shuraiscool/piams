import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Wrench, Plus, FileWarning } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConditionBadge from '../../components/common/ConditionBadge';
import StatusBadge from '../../components/common/StatusBadge';
import LocationPickerMap from '../../components/maps/LocationPickerMap';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { ASSET_CONDITIONS, ROLES } from '../../utils/constants';
import { extractErrorMessage, formatDate, resolveImageUrl } from '../../utils/formatters';

export default function AssetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [asset, setAsset] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [maintOpen, setMaintOpen] = useState(false);
  const [maintForm, setMaintForm] = useState({ summary: '', conditionAfter: 'Good', date: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/assets/${id}`);
      setAsset(data.asset);
      setComplaints(data.complaints || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddMaintenance(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/assets/${asset._id}/maintenance`, maintForm);
      toast.success('Maintenance entry logged.');
      setMaintOpen(false);
      setMaintForm({ summary: '', conditionAfter: 'Good', date: '' });
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading asset details..." />;
  if (!asset) return null;

  const isAdmin = user?.role === ROLES.ADMIN;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-700 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold text-navy-700 bg-navy-50 px-2.5 py-0.5 rounded border border-navy-200">
              {asset.assetId}
            </span>
            <ConditionBadge condition={asset.condition} />
          </div>
          <h1 className="text-2xl font-bold text-navy-900 mt-1">{asset.name}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{asset.category}</p>
        </div>

        {isAdmin && (
          <button type="button" onClick={() => setMaintOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Log Maintenance
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">Asset Specifications</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {asset.description || 'No description provided for this asset.'}
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Ward / Zone</p>
                <p className="font-semibold text-slate-900 mt-0.5">{asset.ward || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Installed Date</p>
                <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(asset.installationDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Maintenance</p>
                <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(asset.lastMaintenanceDate)}
                </p>
              </div>
            </div>
          </div>

          {/* Maintenance History */}
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">Maintenance History</h2>
            {(!asset.maintenanceHistory || asset.maintenanceHistory.length === 0) ? (
              <p className="text-sm text-slate-500">No maintenance entries recorded yet.</p>
            ) : (
              <ol className="relative border-l border-slate-200 ml-2.5 space-y-4">
                {asset.maintenanceHistory.map((m, idx) => (
                  <li key={m._id || idx} className="ml-5">
                    <span className="absolute -left-1.5 w-3 h-3 rounded-full bg-navy-600 border-2 border-white mt-1.5" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{formatDate(m.date)}</span>
                      <ConditionBadge condition={m.conditionAfter} />
                      {m.ticketId && (
                        <span className="font-mono text-xs text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded">
                          {m.ticketId}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 mt-1">{m.summary}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Performed by {m.performedByName || m.performedBy?.name || 'Staff'}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Linked Complaints */}
          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-brand-600" />
              <h2 className="text-base font-semibold text-navy-900">
                Associated Complaints ({complaints.length})
              </h2>
            </div>
            {complaints.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No complaints have been linked to this asset.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <div
                    key={c._id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-mono text-xs font-semibold text-brand-700">
                        {c.ticketId}
                      </span>
                      <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(c.createdAt)} · {c.reportedBy?.name || 'Citizen'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={c.status} />
                      {(isAdmin || c.reportedBy?._id === user?._id || c.assignedWorker?._id === user?._id) && (
                        <Link
                          to={`/complaints/${c._id}`}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          View →
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-navy-600" />
              Location
            </h3>
            <p className="text-sm text-slate-600">{asset.location}</p>
            <LocationPickerMap value={asset.coordinates} readOnly height="250px" />
            <p className="text-[11px] font-mono text-slate-400 text-center">
              {asset.coordinates?.lat}, {asset.coordinates?.lng}
            </p>
          </div>

          {asset.images?.length > 0 && (
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-navy-900">Asset Photographs</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {asset.images.map((img, i) => (
                  <a
                    key={i}
                    href={resolveImageUrl(img.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg overflow-hidden border border-slate-200 block"
                  >
                    <img
                      src={resolveImageUrl(img.url)}
                      alt={`${asset.name} ${i + 1}`}
                      className="w-full h-28 object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={maintOpen}
        onClose={() => setMaintOpen(false)}
        title={`Log Maintenance · ${asset.assetId}`}
        size="md"
      >
        <form onSubmit={handleAddMaintenance} className="space-y-4">
          <div>
            <label className="label">Maintenance Summary *</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={maintForm.summary}
              onChange={(e) => setMaintForm({ ...maintForm, summary: e.target.value })}
              placeholder="Describe inspection, repairs, or parts replaced..."
              className="input"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Condition After Maintenance</label>
              <select
                value={maintForm.conditionAfter}
                onChange={(e) => setMaintForm({ ...maintForm, conditionAfter: e.target.value })}
                className="input"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                value={maintForm.date}
                onChange={(e) => setMaintForm({ ...maintForm, date: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMaintOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
