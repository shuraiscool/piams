import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { ROLES } from '../utils/constants.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../services/activityService.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { role = '', search = '', active = '' } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (active === 'true') filter.isActive = true;
  if (active === 'false') filter.isActive = false;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();

  // Attach complaint counts for context
  const [workerLoads, citizenCounts] = await Promise.all([
    Complaint.aggregate([
      { $match: { assignedWorker: { $ne: null } } },
      {
        $group: {
          _id: '$assignedWorker',
          assigned: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $in: ['$status', ['Assigned', 'In Progress']] }, 1, 0] },
          },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
    ]),
    Complaint.aggregate([
      { $group: { _id: '$reportedBy', reported: { $sum: 1 } } },
    ]),
  ]);

  const workerMap = new Map(workerLoads.map((w) => [w._id.toString(), w]));
  const citizenMap = new Map(citizenCounts.map((c) => [c._id.toString(), c]));

  const enriched = users.map((u) => {
    const id = u._id.toString();
    return {
      ...u,
      stats:
        u.role === ROLES.WORKER
          ? workerMap.get(id) || { assigned: 0, active: 0, completed: 0 }
          : citizenMap.get(id) || { reported: 0 },
    };
  });

  res.json({ users: enriched });
});

export const listWorkers = asyncHandler(async (_req, res) => {
  const workers = await User.find({ role: ROLES.WORKER, isActive: true })
    .select('name email phone department')
    .sort({ name: 1 })
    .lean();

  const loads = await Complaint.aggregate([
    { $match: { assignedWorker: { $ne: null }, status: { $in: ['Assigned', 'In Progress'] } } },
    { $group: { _id: '$assignedWorker', activeTasks: { $sum: 1 } } },
  ]);
  const loadMap = new Map(loads.map((l) => [l._id.toString(), l.activeTasks]));

  res.json({
    workers: workers.map((w) => ({
      ...w,
      activeTasks: loadMap.get(w._id.toString()) || 0,
    })),
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone = '', department = '', address = '' } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ message: 'A user with this email already exists.' });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    phone: phone.trim(),
    department: department.trim(),
    address: address.trim(),
  });

  await logActivity({
    actor: req.user,
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: user._id.toString(),
    description: `Admin created ${user.role} account: ${user.name} (${user.email})`,
  });

  res.status(201).json({
    message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
    user: user.toJSON(),
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive, role, department, phone } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  // Prevent admin from deactivating themselves
  if (user._id.toString() === req.user._id.toString() && isActive === false) {
    return res.status(400).json({ message: 'You cannot deactivate your own account.' });
  }

  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (role && Object.values(ROLES).includes(role)) user.role = role;
  if (department !== undefined) user.department = department.trim();
  if (phone !== undefined) user.phone = phone.trim();

  await user.save();

  await logActivity({
    actor: req.user,
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: user._id.toString(),
    description: `Updated account ${user.email} (active: ${user.isActive}, role: ${user.role})`,
  });

  res.json({ message: 'User account updated.', user: user.toJSON() });
});
