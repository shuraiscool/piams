import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Download, MapPin } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ConditionBadge from '../../components/common/ConditionBadge';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import LocationPickerMap from '../../components/maps/LocationPickerMap';
import {
  ASSET_CATEGORIES,
  ASSET_CONDITIONS,
  DEFAULT_CENTER,
} from '../../utils/constants';
import { extractErrorMessage, formatDate } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  category: 'Roads',
  description: '',
  location: '',
  ward: '',
  installationDate: '',
  lastMaintenanceDate: '',
  condition: 'Good',
};

export default function AssetsPage() {
  const toast = useToast();
  const [assets, setAssets] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', category: '', condition: '', page: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/assets', { params: { ...filters, limit: 10 } });
      setAssets(data.assets || []);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  function openCreate() {
    setEditingAsset(null);
    setForm(EMPTY_FORM);
    setCoords(DEFAULT_CENTER);
    setFiles([]);
    setModalOpen(true);
  }

  function openEdit(asset) {
    setEditingAsset(asset);
    setForm({
      name: asset.name || '',
      category: asset.category || 'Roads',
      description: asset.description || '',
      location: asset.location || '',
      ward: asset.ward || '',
      installationDate: asset.installationDate
        ? new Date(asset.installationDate).toISOString().slice(0, 10)
        : '',
      lastMaintenanceDate: asset.lastMaintenanceDate
        ? new Date(asset.lastMaintenanceDate).toISOString().slice(0, 10)
        : '',
      condition: asset.condition || 'Good',
    });
    setCoords(asset.coordinates || DEFAULT_CENTER);
    setFiles([]);
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, v);
      });
      fd.append('lat', String(coords.lat));
      fd.append('lng', String(coords.lng));
      files.forEach((f) => fd.append('images', f));

      if (editingAsset) {
        await api.put(`/assets/${editingAsset._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(`Asset ${editingAsset.assetId} updated.`);
      } else {
        const { data } = await api.post('/assets', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(`Asset ${data.asset.assetId} registered.`);
      }
      setModalOpen(false);
      await loadAssets();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/assets/${deleteTarget._id}`);
      toast.success(`Deleted asset ${deleteTarget.assetId}.`);
      setDeleteTarget(null);
      await loadAssets();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  async function exportCsv() {
    try {
      const res = await api.get('/reports/assets/csv', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `piams-assets-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export CSV.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Centralized Asset Registry</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Register, monitor, edit, and track maintenance history for all municipal infrastructure assets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={exportCsv} className="btn-secondary">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Asset
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 grid sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Asset ID, name, ward, or location..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            className="input pl-9 py-2"
          />
        </div>
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
          className="input py-2"
        >
          <option value="">All Categories</option>
          {ASSET_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={filters.condition}
          onChange={(e) => setFilters({ ...filters, condition: e.target.value, page: 1 })}
          className="input py-2"
        >
          <option value="">All Conditions</option>
          {ASSET_CONDITIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading asset registry..." />
        ) : assets.length === 0 ? (
          <EmptyState
            title="No infrastructure assets found"
            description="Register municipal assets or adjust your search filters."
            action={
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="w-4 h-4" /> Add First Asset
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 text-left">Asset ID</th>
                    <th className="px-5 py-3.5 text-left">Asset Name</th>
                    <th className="px-5 py-3.5 text-left">Category</th>
                    <th className="px-5 py-3.5 text-left">Condition</th>
                    <th className="px-5 py-3.5 text-left">Complaints</th>
                    <th className="px-5 py-3.5 text-left">Last Maint.</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assets.map((asset) => (
                    <tr key={asset._id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-navy-700 whitespace-nowrap">
                        <Link to={`/assets/${asset._id}`} className="hover:underline">
                          {asset.assetId}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/assets/${asset._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-700 block max-w-xs truncate"
                        >
                          {asset.name}
                        </Link>
                        <p className="text-xs text-slate-500 flex items-center gap-1 max-w-xs truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {asset.location}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{asset.category}</td>
                      <td className="px-5 py-3.5"><ConditionBadge condition={asset.condition} /></td>
                      <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                        <span className="font-semibold">{asset.activeComplaintCount || 0}</span> active /{' '}
                        {asset.complaintCount || 0} total
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {formatDate(asset.lastMaintenanceDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(asset)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-700"
                            title="Edit asset"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(asset)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete asset"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <Pagination
                pagination={pagination}
                onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              />
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Asset Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAsset ? `Edit Asset · ${editingAsset.assetId}` : 'Register New Infrastructure Asset'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Asset Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., MG Road LED Streetlight Pole #142"
                className="input"
              />
            </div>
            <div>
              <label className="label">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input"
              >
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Current Condition *</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="input"
              >
                {ASSET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Location / Address *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Full street address or landmark"
                className="input"
              />
            </div>
            <div>
              <label className="label">Ward / Zone</label>
              <input
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                placeholder="e.g., Ward 14 - Central"
                className="input"
              />
            </div>
            <div>
              <label className="label">Installation Date</label>
              <input
                type="date"
                value={form.installationDate}
                onChange={(e) => setForm({ ...form, installationDate: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Last Maintenance Date</label>
              <input
                type="date"
                value={form.lastMaintenanceDate}
                onChange={(e) => setForm({ ...form, lastMaintenanceDate: e.target.value })}
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Technical specifications, material details, capacity..."
                className="input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="label mb-0">GPS Coordinates (Click map to place pin)</label>
              <span className="text-xs font-mono text-slate-500">
                {coords.lat}, {coords.lng}
              </span>
            </div>
            <LocationPickerMap value={coords} onChange={setCoords} height="240px" />
          </div>

          <div>
            <label className="label">Upload Asset Photos (Optional)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
              className="input py-2"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingAsset ? 'Update Asset' : 'Register Asset'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete Asset ${deleteTarget?.assetId}?`}
        message={`Are you sure you want to permanently remove "${deleteTarget?.name}" from the registry? Associated citizen complaints will be preserved but unlinked.`}
        confirmLabel="Delete Asset"
        danger
        loading={deleting}
      />
    </div>
  );
}
