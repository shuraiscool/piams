import { Complaint } from '../models/Complaint.js';
import { Asset } from '../models/Asset.js';
import { User } from '../models/User.js';
import { ROLES } from '../utils/constants.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateTicketId } from '../services/idService.js';
import { processUploadedFiles } from '../middleware/upload.js';
import { findPossibleDuplicates } from '../services/duplicateService.js';
import { createNotification, notifyAdmins } from '../services/notificationService.js';
import { logActivity } from '../services/activityService.js';
import { emitComplaintUpdated } from '../services/socketService.js';

function populateComplaintQuery(query) {
  return query
    .populate('reportedBy', 'name email phone role')
    .populate('assignedWorker', 'name email phone department')
    .populate('assetId', 'assetId name category location condition')
    .populate('possibleDuplicates.complaint', 'ticketId title status severity location createdAt');
}

export const createComplaint = asyncHandler(async (req, res) => {
  const {
    title,
    category,
    description,
    severity = 'Medium',
    location,
    lat,
    lng,
    assetId = '',
  } = req.body;

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
    return res.status(400).json({ message: 'Valid map coordinates (lat, lng) are required.' });
  }

  // Resolve optional associated Asset ID (accepts Mongo ObjectId or human-readable AST-... code)
  let linkedAsset = null;
  if (assetId && assetId.trim()) {
    const trimmed = assetId.trim();
    linkedAsset = /^[0-9a-fA-F]{24}$/.test(trimmed)
      ? await Asset.findById(trimmed)
      : await Asset.findOne({ assetId: trimmed.toUpperCase() });
  }

  const uploadedImages = await processUploadedFiles(req.files || [], 'piams/complaints', 'issue');
  const ticketId = await generateTicketId();

  // Duplicate complaint detection based on category & GPS proximity
  const duplicates = await findPossibleDuplicates({
    category,
    lat: parsedLat,
    lng: parsedLng,
  });

  const complaint = await Complaint.create({
    ticketId,
    title: title.trim(),
    category,
    description: description.trim(),
    severity,
    images: uploadedImages,
    location: location.trim(),
    coordinates: { lat: parsedLat, lng: parsedLng },
    reportedBy: req.user._id,
    assetId: linkedAsset ? linkedAsset._id : null,
    assetCode: linkedAsset ? linkedAsset.assetId : '',
    status: 'Reported',
    priority: severity,
    possibleDuplicates: duplicates.map((d) => ({
      complaint: d.complaint,
      ticketId: d.ticketId,
      distanceMeters: d.distanceMeters,
    })),
    statusHistory: [
      {
        status: 'Reported',
        note: 'Complaint submitted by citizen.',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        timestamp: new Date(),
      },
    ],
  });

  // Notify administrators about the new complaint
  await notifyAdmins({
    title: `New ${severity} Issue: ${ticketId}`,
    message: `${req.user.name} reported "${complaint.title}" in ${category} at ${complaint.location}.${
      duplicates.length > 0 ? ` (${duplicates.length} possible duplicate(s) nearby.)` : ''
    }`,
    type: 'complaint_submitted',
    relatedComplaint: complaint._id,
    ticketId,
  });

  await logActivity({
    actor: req.user,
    action: 'COMPLAINT_SUBMITTED',
    entityType: 'Complaint',
    entityId: ticketId,
    description: `Submitted complaint ${ticketId}: ${complaint.title} (${severity})`,
    metadata: { category, duplicateCount: duplicates.length },
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.status(201).json({
    message: `Complaint submitted successfully. Ticket ID: ${ticketId}`,
    complaint: populated,
    possibleDuplicates: duplicates,
  });
});

export const checkDuplicates = asyncHandler(async (req, res) => {
  const { category, lat, lng } = req.query;
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (!category || Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
    return res.json({ duplicates: [] });
  }
  const duplicates = await findPossibleDuplicates({
    category,
    lat: parsedLat,
    lng: parsedLng,
  });
  res.json({ duplicates });
});

export const listComplaints = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    status = '',
    severity = '',
    priority = '',
    from = '',
    to = '',
    overdue = 'false',
    duplicatesOnly = 'false',
    page = 1,
    limit = 12,
    all = 'false',
  } = req.query;

  const filter = {};

  // Strict backend role-based scoping
  if (req.user.role === ROLES.CITIZEN) {
    filter.reportedBy = req.user._id;
  } else if (req.user.role === ROLES.WORKER) {
    filter.assignedWorker = req.user._id;
  }

  if (category) filter.category = category;
  if (status) {
    filter.status = status.includes(',') ? { $in: status.split(',') } : status;
  }
  if (severity) filter.severity = severity;
  if (priority) filter.priority = priority;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (overdue === 'true') {
    filter.deadline = { $lt: new Date() };
    filter.status = { $in: ['Assigned', 'In Progress'] };
  }

  if (duplicatesOnly === 'true') {
    filter['possibleDuplicates.0'] = { $exists: true };
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { ticketId: regex },
      { title: regex },
      { description: regex },
      { location: regex },
      { assetCode: regex },
    ];
  }

  if (all === 'true') {
    const complaints = await populateComplaintQuery(
      Complaint.find(filter).sort({ createdAt: -1 })
    ).lean();
    return res.json({ complaints, total: complaints.length });
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [complaints, total] = await Promise.all([
    populateComplaintQuery(
      Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
    ).lean(),
    Complaint.countDocuments(filter),
  ]);

  res.json({
    complaints,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getComplaintById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = /^[0-9a-fA-F]{24}$/.test(id)
    ? { _id: id }
    : { ticketId: id.toUpperCase() };

  const complaint = await populateComplaintQuery(Complaint.findOne(query)).lean();
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  // Enforce ownership/assignment visibility on the backend
  const isOwner = complaint.reportedBy?._id?.toString() === req.user._id.toString();
  const isAssignedWorker =
    complaint.assignedWorker?._id?.toString() === req.user._id.toString();
  if (req.user.role === ROLES.CITIZEN && !isOwner) {
    return res.status(403).json({ message: 'You can only view your own complaints.' });
  }
  if (req.user.role === ROLES.WORKER && !isAssignedWorker) {
    return res.status(403).json({ message: 'You can only view tasks assigned to you.' });
  }

  res.json({ complaint });
});

/**
 * Public ticket lookup by unique ticket ID (safe summary fields only, no personal email/phone).
 */
export const trackByTicketId = asyncHandler(async (req, res) => {
  const ticketId = req.params.ticketId.trim().toUpperCase();
  const complaint = await Complaint.findOne({ ticketId })
    .populate('assetId', 'assetId name category')
    .select(
      'ticketId title category description severity status priority location coordinates assetCode createdAt updatedAt resolvedAt deadline statusHistory images repairProof repairNotes'
    )
    .lean();

  if (!complaint) {
    return res.status(404).json({
      message: `No complaint found with ticket ID "${ticketId}".`,
    });
  }

  res.json({ complaint });
});

export const verifyComplaint = asyncHandler(async (req, res) => {
  const { note = '', priority } = req.body;
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  if (!['Reported'].includes(complaint.status)) {
    return res.status(400).json({
      message: `Only "Reported" complaints can be verified. Current status: ${complaint.status}.`,
    });
  }

  complaint.status = 'Verified';
  if (priority) complaint.priority = priority;
  complaint.statusHistory.push({
    status: 'Verified',
    note: note.trim() || 'Complaint verified by administrator and ready for task assignment.',
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });
  await complaint.save();

  await createNotification({
    recipient: complaint.reportedBy,
    title: `Complaint Verified: ${complaint.ticketId}`,
    message: `Your complaint "${complaint.title}" has been verified and queued for maintenance assignment.`,
    type: 'complaint_verified',
    relatedComplaint: complaint._id,
    ticketId: complaint.ticketId,
  });

  await logActivity({
    actor: req.user,
    action: 'COMPLAINT_VERIFIED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `Verified complaint ${complaint.ticketId} (priority: ${complaint.priority})`,
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.json({ message: 'Complaint verified successfully.', complaint: populated });
});

export const rejectComplaint = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || !reason.trim()) {
    return res.status(400).json({ message: 'Please provide a reason for rejecting this complaint.' });
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  if (['Resolved', 'Rejected'].includes(complaint.status)) {
    return res.status(400).json({
      message: `Cannot reject a complaint that is already ${complaint.status}.`,
    });
  }

  complaint.status = 'Rejected';
  complaint.rejectionReason = reason.trim();
  complaint.statusHistory.push({
    status: 'Rejected',
    note: reason.trim(),
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });
  await complaint.save();

  await createNotification({
    recipient: complaint.reportedBy,
    title: `Complaint Rejected: ${complaint.ticketId}`,
    message: `Your complaint "${complaint.title}" was rejected. Reason: ${reason.trim()}`,
    type: 'complaint_rejected',
    relatedComplaint: complaint._id,
    ticketId: complaint.ticketId,
  });

  await logActivity({
    actor: req.user,
    action: 'COMPLAINT_REJECTED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `Rejected complaint ${complaint.ticketId}: ${reason.trim()}`,
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.json({ message: 'Complaint rejected.', complaint: populated });
});

export const assignComplaint = asyncHandler(async (req, res) => {
  const { workerId, priority, deadline, instructions = '' } = req.body;

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  if (!['Verified', 'Assigned'].includes(complaint.status)) {
    return res.status(400).json({
      message: `Only Verified or Assigned complaints can be assigned. Current status: ${complaint.status}.`,
    });
  }

  const worker = await User.findOne({ _id: workerId, role: ROLES.WORKER, isActive: true });
  if (!worker) {
    return res.status(404).json({ message: 'Active field worker not found.' });
  }

  complaint.assignedWorker = worker._id;
  complaint.assignedAt = new Date();
  complaint.status = 'Assigned';
  if (priority) complaint.priority = priority;
  if (deadline) complaint.deadline = new Date(deadline);
  if (instructions !== undefined) complaint.adminInstructions = instructions.trim();

  complaint.statusHistory.push({
    status: 'Assigned',
    note: `Assigned to field worker ${worker.name}${
      deadline ? ` (due ${new Date(deadline).toLocaleDateString()})` : ''
    }.${instructions.trim() ? ` Instructions: ${instructions.trim()}` : ''}`,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });
  await complaint.save();

  await Promise.all([
    createNotification({
      recipient: worker._id,
      title: `New Task Assigned: ${complaint.ticketId}`,
      message: `You have been assigned "${complaint.title}" (${complaint.priority} priority) at ${complaint.location}.`,
      type: 'task_assigned',
      relatedComplaint: complaint._id,
      ticketId: complaint.ticketId,
    }),
    createNotification({
      recipient: complaint.reportedBy,
      title: `Technician Assigned: ${complaint.ticketId}`,
      message: `Your complaint "${complaint.title}" has been assigned to ${worker.name}.`,
      type: 'task_assigned',
      relatedComplaint: complaint._id,
      ticketId: complaint.ticketId,
    }),
  ]);

  await logActivity({
    actor: req.user,
    action: 'TASK_ASSIGNED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `Assigned ${complaint.ticketId} to ${worker.name} (priority: ${complaint.priority})`,
    metadata: { workerId: worker._id.toString(), deadline: complaint.deadline },
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.json({ message: `Task assigned to ${worker.name}.`, complaint: populated });
});

export const acceptTask = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Task not found.' });
  }
  if (complaint.assignedWorker?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'You can only accept tasks assigned to you.' });
  }
  if (complaint.status !== 'Assigned') {
    return res.status(400).json({ message: `Cannot accept task in "${complaint.status}" status.` });
  }

  complaint.workerAcceptedAt = new Date();
  complaint.statusHistory.push({
    status: 'Assigned',
    note: `Work order accepted by field worker ${req.user.name}.`,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });
  await complaint.save();

  await notifyAdmins({
    title: `Work Order Accepted: ${complaint.ticketId}`,
    message: `${req.user.name} accepted maintenance task "${complaint.title}".`,
    type: 'task_accepted',
    relatedComplaint: complaint._id,
    ticketId: complaint.ticketId,
  });

  await logActivity({
    actor: req.user,
    action: 'TASK_ACCEPTED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `${req.user.name} accepted task ${complaint.ticketId}`,
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.json({ message: 'Work order accepted.', complaint: populated });
});

export const updateWorkerProgress = asyncHandler(async (req, res) => {
  const { status, repairNotes = '', conditionAfter = 'Good' } = req.body;
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  // Only assigned worker or admin may update progress
  const isAssignedWorker = complaint.assignedWorker?.toString() === req.user._id.toString();
  if (req.user.role === ROLES.WORKER && !isAssignedWorker) {
    return res.status(403).json({ message: 'You can only update tasks assigned to you.' });
  }
  if (req.user.role === ROLES.CITIZEN) {
    return res.status(403).json({ message: 'Citizens cannot update maintenance status.' });
  }

  const allowedTransitions = {
    Assigned: ['In Progress', 'Resolved'],
    'In Progress': ['In Progress', 'Resolved'],
  };

  const validNext = allowedTransitions[complaint.status] || [];
  if (!validNext.includes(status)) {
    return res.status(400).json({
      message: `Cannot move task from "${complaint.status}" to "${status}".`,
    });
  }

  // Handle optional before/after images from upload.fields
  const beforeFiles = req.files?.beforeImages || [];
  const afterFiles = req.files?.repairProof || [];
  const uploadedBefore = await processUploadedFiles(beforeFiles, 'piams/repair', 'before');
  const uploadedAfter = await processUploadedFiles(afterFiles, 'piams/repair', 'after');

  if (uploadedBefore.length > 0) {
    complaint.beforeImages.push(...uploadedBefore);
  }
  if (uploadedAfter.length > 0) {
    complaint.repairProof.push(...uploadedAfter);
  }

  if (repairNotes.trim()) {
    complaint.repairNotes = repairNotes.trim();
  }

  if (!complaint.workerAcceptedAt && req.user.role === ROLES.WORKER) {
    complaint.workerAcceptedAt = new Date();
  }

  const prevStatus = complaint.status;
  complaint.status = status;

  if (status === 'In Progress' && !complaint.startedAt) {
    complaint.startedAt = new Date();
  }

  if (status === 'Resolved') {
    complaint.resolvedAt = new Date();
    // Append maintenance history entry to linked asset if present
    if (complaint.assetId) {
      await Asset.findByIdAndUpdate(complaint.assetId, {
        $set: {
          lastMaintenanceDate: new Date(),
          condition: conditionAfter,
        },
        $push: {
          maintenanceHistory: {
            $each: [
              {
                date: new Date(),
                summary:
                  repairNotes.trim() || `Resolved complaint ${complaint.ticketId}: ${complaint.title}`,
                performedBy: req.user._id,
                performedByName: req.user.name,
                relatedComplaint: complaint._id,
                ticketId: complaint.ticketId,
                conditionAfter,
              },
            ],
            $position: 0,
          },
        },
      });
    }
  }

  const historyNote =
    repairNotes.trim() ||
    (status === 'Resolved'
      ? `Repair completed and marked Resolved by ${req.user.name}.`
      : prevStatus === 'Assigned'
      ? `Work started by ${req.user.name}.`
      : `Progress updated by ${req.user.name}.`);

  complaint.statusHistory.push({
    status,
    note: historyNote,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  // Real-time notifications
  if (uploadedAfter.length > 0) {
    await createNotification({
      recipient: complaint.reportedBy,
      title: `Repair Proof Uploaded: ${complaint.ticketId}`,
      message: `${req.user.name} uploaded ${uploadedAfter.length} repair photo(s) for "${complaint.title}".`,
      type: 'proof_uploaded',
      relatedComplaint: complaint._id,
      ticketId: complaint.ticketId,
    });
  }

  if (status === 'In Progress' && prevStatus !== 'In Progress') {
    await Promise.all([
      createNotification({
        recipient: complaint.reportedBy,
        title: `Repair In Progress: ${complaint.ticketId}`,
        message: `${req.user.name} has started work on "${complaint.title}".`,
        type: 'work_started',
        relatedComplaint: complaint._id,
        ticketId: complaint.ticketId,
      }),
      notifyAdmins({
        title: `Work Started: ${complaint.ticketId}`,
        message: `${req.user.name} moved "${complaint.title}" to In Progress.`,
        type: 'work_started',
        relatedComplaint: complaint._id,
        ticketId: complaint.ticketId,
      }),
    ]);
  }

  if (status === 'Resolved') {
    await Promise.all([
      createNotification({
        recipient: complaint.reportedBy,
        title: `Issue Resolved: ${complaint.ticketId}`,
        message: `Your complaint "${complaint.title}" has been resolved. View the resolution details and repair proof.`,
        type: 'complaint_resolved',
        relatedComplaint: complaint._id,
        ticketId: complaint.ticketId,
      }),
      notifyAdmins({
        title: `Task Completed: ${complaint.ticketId}`,
        message: `${req.user.name} marked "${complaint.title}" as Resolved.`,
        type: 'complaint_resolved',
        relatedComplaint: complaint._id,
        ticketId: complaint.ticketId,
      }),
    ]);
  }

  await logActivity({
    actor: req.user,
    action: status === 'Resolved' ? 'COMPLAINT_RESOLVED' : 'TASK_PROGRESS_UPDATED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `${req.user.name} updated ${complaint.ticketId} to ${status}${
      uploadedAfter.length ? ` with ${uploadedAfter.length} repair photo(s)` : ''
    }`,
  });

  const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
  emitComplaintUpdated(populated);

  res.json({
    message:
      status === 'Resolved'
        ? 'Complaint marked as Resolved.'
        : 'Task progress updated successfully.',
    complaint: populated,
  });
});

export const deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findByIdAndDelete(req.params.id);
  if (!complaint) {
    return res.status(404).json({ message: 'Complaint not found.' });
  }

  await logActivity({
    actor: req.user,
    action: 'COMPLAINT_DELETED',
    entityType: 'Complaint',
    entityId: complaint.ticketId,
    description: `Deleted complaint ${complaint.ticketId}: ${complaint.title}`,
  });

  res.json({ message: `Complaint ${complaint.ticketId} deleted.` });
});
