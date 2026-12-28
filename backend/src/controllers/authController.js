import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ROLES } from '../utils/constants.js';
import { signToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../services/activityService.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '', address = '' } = req.body;

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Public registration always assigns the citizen role.
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: ROLES.CITIZEN,
    phone: phone.trim(),
    address: address.trim(),
    lastLoginAt: new Date(),
  });

  const token = signToken(user);

  await logActivity({
    actor: user,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id.toString(),
    description: `Citizen account registered: ${user.name} (${user.email})`,
  });

  res.status(201).json({
    message: 'Registration successful.',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  if (!user.isActive) {
    return res.status(403).json({
      message: 'Your account has been deactivated. Please contact the administrator.',
    });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);

  await logActivity({
    actor: user,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id.toString(),
    description: `${user.role} logged in: ${user.email}`,
  });

  res.json({
    message: 'Login successful.',
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address, department } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  if (name !== undefined) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (address !== undefined) user.address = address.trim();
  if (department !== undefined && user.role !== ROLES.CITIZEN) {
    user.department = department.trim();
  }

  await user.save();

  res.json({
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }

  const salt = await bcrypt.genSalt(10);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  await user.save();

  await logActivity({
    actor: user,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id.toString(),
    description: `Password updated for ${user.email}`,
  });

  res.json({ message: 'Password changed successfully.' });
});
