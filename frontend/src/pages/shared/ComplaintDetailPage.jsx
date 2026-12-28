import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Upload,
  Clock,
  Building2,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import SeverityBadge from '../../components/common/SeverityBadge';
import StatusTimeline from '../../components/common/StatusTimeline';
import BeforeAfterCompare from '../../components/common/BeforeAfterCompare';
import LocationPickerMap from '../../components/maps/LocationPickerMap';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { ASSET_CONDITIONS, PRIORITY_LEVELS, ROLES } from '../../utils/constants';
import {
  extractErrorMessage,
  formatDate,
  formatDateTime,
  isOverdue,
  resolveImageUrl,
} from '../../utils/formatters';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, lastComplaintEvent } = useSocket();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [workers, setWorkers] = useState([]);

  // Admin modals
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [verifyForm, setVerifyForm] = useState({ priority: 'Medium', note: '' });
  const [rejectReason, setRejectReason] = useState('');
  const [assignForm, setAssignForm] = useState({
    workerId: '',
    priority: 'Medium',
    deadline: '',
    instructions: '',
  });

  // Worker progress form
  const [progressForm, setProgressForm] = useState({
    status: 'In Progress',
    repairNotes: '',
    conditionAfter: 'Good',
  });
  const [beforeFiles, setBeforeFiles] = useState([]);
  const [afterFiles, setAfterFiles] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  const loadComplaint = useCallback(async () => {
    try {
      const { data } = await api.get(`/complaints/${id}`);
      const c = data.complaint;
      setComplaint(c);
      setVerifyForm({ priority: c.priority || c.severity, note: '' });
      setAssignForm({
        workerId: c.assignedWorker?._id || '',
        priority: c.priority || c.severity,
        deadline: c.deadline ? new Date(c.deadline).toISOString().slice(0, 10) : '',
        instructions: c.adminInstructions || '',
      });
      setProgressForm((prev) => ({
        ...prev,
        status: c.status === 'Assigned' ? 'In Progress' : 'Resolved',
        repairNotes: c.repairNotes || '',
      }));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to load complaint details.'));
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    if (lastComplaintEvent && complaint && lastComplaintEvent.ticketId === complaint.ticketId) {
      loadComplaint();
    }
  }, [lastComplaintEvent, complaint, loadComplaint]);

  // Join socket room for this complaint
  useEffect(() => {
    if (!socket || !complaint?.ticketId) return;
    socket.emit('join:complaint', complaint.ticketId);
    return () => {
      socket.emit('leave:complaint', complaint.ticketId);
    };
  }, [socket, complaint?.ticketId]);

  useEffect(() => {
    if (user?.role === ROLES.ADMIN) {
      api
        .get('/users/workers')
        .then((res) => setWorkers(res.data.workers || []))
        .catch(() => {});
    }
  }, [user?.role]);

  async function handleVerify(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.patch(`/complaints/${complaint._id}/verify`, verifyForm);
      toast.success('Complaint verified.');
      setVerifyOpen(false);
      await loadComplaint();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.patch(`/complaints/${complaint._id}/reject`, { reason: rejectReason });
      toast.success('Complaint rejected.');
      setRejectOpen(false);
      await loadComplaint();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.patch(`/complaints/${complaint._id}/assign`, assignForm);
      toast.success('Maintenance task assigned.');
      setAssignOpen(false);
      await loadComplaint();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAcceptTask() {
    setActionLoading(true);
    try {
      await api.patch(`/complaints/${complaint._id}/accept`);
      toast.success('Work order accepted.');
      await loadComplaint();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleWorkerProgress(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      const fd = new FormData();
      fd.append('status', progressForm.status);
      fd.append('repairNotes', progressForm.repairNotes);
      fd.append('conditionAfter', progressForm.conditionAfter);
      beforeFiles.forEach((f) => fd.append('beforeImages', f));
      afterFiles.forEach((f) => fd.append('repairProof', f));

      await api.patch(`/complaints/${complaint._id}/progress`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(
        progressForm.status === 'Resolved'
          ? 'Work completed and complaint marked as Resolved!'
          : 'Progress updated successfully.'
      );
      setBeforeFiles([]);
      setAfterFiles([]);
      await loadComplaint();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading complaint details..." />;
  if (!complaint) return null;

  const isAdmin = user?.role === ROLES.ADMIN;
  const isAssignedWorker =
    user?.role === ROLES.WORKER &&
    complaint.assignedWorker?._id === user?._id;
  const overdue = isOverdue(complaint);
  const beforeCompareUrl = complaint.beforeImages?.[0]?.url || complaint.images?.[0]?.url;
  const afterCompareUrl = complaint.repairProof?.[0]?.url;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-700 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-mono font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md border border-brand-100">
              {complaint.ticketId}
            </span>
            <SeverityBadge level={complaint.severity} />
            <StatusBadge status={complaint.status} />
            {overdue && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                <Clock className="w-3 h-3" />
                Overdue
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-navy-900 pt-1">{complaint.title}</h1>
        </div>

        {/* Role-based Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && complaint.status === 'Reported' && (
            <>
              <button type="button" onClick={() => setVerifyOpen(true)} className="btn-primary">
                <CheckCircle2 className="w-4 h-4" />
                Verify
              </button>
              <button type="button" onClick={() => setRejectOpen(true)} className="btn-danger">
                <XCircle className="w-4 h-4" />
                Reject
              </button>
            </>
          )}
          {isAdmin && ['Verified', 'Assigned'].includes(complaint.status) && (
            <button type="button" onClick={() => setAssignOpen(true)} className="btn-primary">
              <Wrench className="w-4 h-4" />
              {complaint.status === 'Assigned' ? 'Reassign Worker' : 'Assign Worker'}
            </button>
          )}
          {isAssignedWorker &&
            complaint.status === 'Assigned' &&
            !complaint.workerAcceptedAt && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleAcceptTask}
                className="btn-primary"
              >
                <CheckCircle2 className="w-4 h-4" />
                Accept Work Order
              </button>
            )}
        </div>
      </div>

      {/* Duplicate Warning (Admin) */}
      {isAdmin && complaint.possibleDuplicates?.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Possible Duplicate Complaints Detected
          </div>
          <div className="flex flex-wrap gap-2">
            {complaint.possibleDuplicates.map((d, idx) => (
              <Link
                key={idx}
                to={`/complaints/${d.complaint?._id || d.complaint}`}
                className="text-xs font-medium bg-white border border-amber-200 rounded-lg px-3 py-1.5 text-slate-800 hover:border-amber-400"
              >
                <span className="font-mono text-navy-700 font-semibold mr-1.5">{d.ticketId}</span>
                {d.distanceMeters}m away
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Details card */}
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">Issue Details</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {complaint.description}
            </p>
            {complaint.adminInstructions && (
              <div className="rounded-lg bg-navy-50 border border-navy-100 p-3.5 text-sm text-navy-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-600 mb-1">
                  Administrator Instructions
                </p>
                {complaint.adminInstructions}
              </div>
            )}
            {complaint.repairNotes && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-1">
                  Repair Notes
                </p>
                {complaint.repairNotes}
              </div>
            )}
          </div>

          {/* Real-time status tracking timeline */}
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">Real-Time Status Tracker</h2>
            <StatusTimeline
              status={complaint.status}
              statusHistory={complaint.statusHistory}
              rejectionReason={complaint.rejectionReason}
            />
          </div>

          {/* Before & After Comparison */}
          {beforeCompareUrl && afterCompareUrl && (
            <div className="card p-6 space-y-4">
              <h2 className="text-base font-semibold text-navy-900">
                Before & After Repair Comparison
              </h2>
              <BeforeAfterCompare beforeUrl={beforeCompareUrl} afterUrl={afterCompareUrl} />
            </div>
          )}

          {/* Worker Progress Update Form */}
          {(isAssignedWorker || isAdmin) &&
            ['Assigned', 'In Progress'].includes(complaint.status) && (
              <div className="card p-6 space-y-4 border-brand-200">
                <div className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-brand-600" />
                  <h2 className="text-base font-semibold text-navy-900">
                    Update Maintenance Progress
                  </h2>
                </div>
                <form onSubmit={handleWorkerProgress} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Update Status</label>
                      <select
                        value={progressForm.status}
                        onChange={(e) =>
                          setProgressForm({ ...progressForm, status: e.target.value })
                        }
                        className="input"
                      >
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved (Work Complete)</option>
                      </select>
                    </div>
                    {progressForm.status === 'Resolved' && complaint.assetId && (
                      <div>
                        <label className="label">Asset Condition After Repair</label>
                        <select
                          value={progressForm.conditionAfter}
                          onChange={(e) =>
                            setProgressForm({ ...progressForm, conditionAfter: e.target.value })
                          }
                          className="input"
                        >
                          {ASSET_CONDITIONS.map((cond) => (
                            <option key={cond} value={cond}>{cond}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="label">Repair Notes</label>
                    <textarea
                      rows={3}
                      value={progressForm.repairNotes}
                      onChange={(e) =>
                        setProgressForm({ ...progressForm, repairNotes: e.target.value })
                      }
                      placeholder="Describe actions taken, materials replaced, or current field status..."
                      className="input"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Before Repair Photos (Optional)</label>
                      <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-medium text-slate-700">
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span>
                          {beforeFiles.length > 0
                            ? `${beforeFiles.length} photo(s) selected`
                            : 'Select before photos'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setBeforeFiles(Array.from(e.target.files || []).slice(0, 3))}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div>
                      <label className="label">After Repair Proof Photos</label>
                      <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer text-xs font-medium text-emerald-800">
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <span>
                          {afterFiles.length > 0
                            ? `${afterFiles.length} proof photo(s) selected`
                            : 'Upload repair proof'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setAfterFiles(Array.from(e.target.files || []).slice(0, 4))}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <button type="submit" disabled={actionLoading} className="btn-primary">
                    {actionLoading
                      ? 'Saving update...'
                      : progressForm.status === 'Resolved'
                      ? 'Mark as Resolved & Save Proof'
                      : 'Update to In Progress'}
                  </button>
                </form>
              </div>
            )}

          {/* Photo Gallery */}
          {(complaint.images?.length > 0 ||
            complaint.beforeImages?.length > 0 ||
            complaint.repairProof?.length > 0) && (
            <div className="card p-6 space-y-5">
              <h2 className="text-base font-semibold text-navy-900">Photographic Evidence</h2>
              {complaint.images?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Reported Issue Photos
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.images.map((img, idx) => (
                      <a
                        key={idx}
                        href={resolveImageUrl(img.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-slate-200 hover:opacity-90 transition"
                      >
                        <img
                          src={resolveImageUrl(img.url)}
                          alt={`Issue ${idx + 1}`}
                          className="w-full h-36 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {complaint.repairProof?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
                    Repair Proof Photos
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.repairProof.map((img, idx) => (
                      <a
                        key={idx}
                        href={resolveImageUrl(img.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-lg overflow-hidden border border-emerald-200 hover:opacity-90 transition"
                      >
                        <img
                          src={resolveImageUrl(img.url)}
                          alt={`Repair proof ${idx + 1}`}
                          className="w-full h-36 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Metadata Column */}
        <div className="space-y-6">
          <div className="card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-navy-900">Summary</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-900 text-right">{complaint.category}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Priority</dt>
                <dd><SeverityBadge level={complaint.priority} /></dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Reporter
                </dt>
                <dd className="font-medium text-slate-900 text-right">
                  {complaint.reportedBy?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5" /> Assigned To
                </dt>
                <dd className="font-medium text-slate-900 text-right">
                  {complaint.assignedWorker?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Submitted
                </dt>
                <dd className="text-slate-700 text-right text-xs">
                  {formatDateTime(complaint.createdAt)}
                </dd>
              </div>
              {complaint.deadline && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Deadline</dt>
                  <dd className={`text-right font-medium ${overdue ? 'text-red-600' : 'text-slate-900'}`}>
                    {formatDate(complaint.deadline)}
                  </dd>
                </div>
              )}
              {complaint.resolvedAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Resolved On</dt>
                  <dd className="text-emerald-700 text-right text-xs font-medium">
                    {formatDateTime(complaint.resolvedAt)}
                  </dd>
                </div>
              )}
              {complaint.assetId && (
                <div className="pt-2 border-t border-slate-100">
                  <Link
                    to={`/assets/${complaint.assetId._id}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-navy-300 transition"
                  >
                    <Building2 className="w-4 h-4 text-navy-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-bold text-navy-700">
                        {complaint.assetId.assetId}
                      </p>
                      <p className="text-xs font-medium text-slate-800 truncate">
                        {complaint.assetId.name}
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </dl>
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-navy-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-navy-600" />
              Location
            </h3>
            <p className="text-sm text-slate-600">{complaint.location}</p>
            <LocationPickerMap value={complaint.coordinates} readOnly height="240px" />
            <p className="text-[11px] font-mono text-slate-400 text-center">
              {complaint.coordinates?.lat}, {complaint.coordinates?.lng}
            </p>
          </div>
        </div>
      </div>

      {/* Admin Verify Modal */}
      <Modal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        title={`Verify Complaint ${complaint.ticketId}`}
        size="md"
      >
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="label">Priority Level</label>
            <select
              value={verifyForm.priority}
              onChange={(e) => setVerifyForm({ ...verifyForm, priority: e.target.value })}
              className="input"
            >
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Verification Note (Optional)</label>
            <textarea
              rows={3}
              value={verifyForm.note}
              onChange={(e) => setVerifyForm({ ...verifyForm, note: e.target.value })}
              placeholder="Add verification remarks..."
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setVerifyOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={actionLoading} className="btn-primary">
              {actionLoading ? 'Verifying...' : 'Verify Complaint'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Reject Modal */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject Complaint ${complaint.ticketId}`}
        size="md"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="label">Reason for Rejection *</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why this complaint is invalid, duplicated, or outside municipal scope..."
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRejectOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={actionLoading} className="btn-danger">
              {actionLoading ? 'Rejecting...' : 'Reject Complaint'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Assign Modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign Maintenance Task · ${complaint.ticketId}`}
        size="md"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="label">Select Field Worker *</label>
            <select
              required
              value={assignForm.workerId}
              onChange={(e) => setAssignForm({ ...assignForm, workerId: e.target.value })}
              className="input"
            >
              <option value="">Choose a field worker...</option>
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name} {w.department ? `(${w.department})` : ''} — {w.activeTasks} active task(s)
                </option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Task Priority</label>
              <select
                value={assignForm.priority}
                onChange={(e) => setAssignForm({ ...assignForm, priority: e.target.value })}
                className="input"
              >
                {PRIORITY_LEVELS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Expected Completion Date</label>
              <input
                type="date"
                value={assignForm.deadline}
                onChange={(e) => setAssignForm({ ...assignForm, deadline: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Instructions for Field Worker</label>
            <textarea
              rows={3}
              value={assignForm.instructions}
              onChange={(e) => setAssignForm({ ...assignForm, instructions: e.target.value })}
              placeholder="Equipment needed, safety notes, contact info..."
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={actionLoading} className="btn-primary">
              {actionLoading ? 'Assigning...' : 'Assign Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
