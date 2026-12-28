import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ROLES } from '../utils/constants.js';
import { emitToUser } from './socketService.js';

export async function createNotification({
  recipient,
  title,
  message,
  type = 'system',
  relatedComplaint = null,
  ticketId = '',
}) {
  if (!recipient) return null;
  const notification = await Notification.create({
    recipient,
    title,
    message,
    type,
    relatedComplaint,
    ticketId,
  });

  emitToUser(recipient, 'notification:new', notification);
  return notification;
}

export async function notifyAdmins({
  title,
  message,
  type = 'system',
  relatedComplaint = null,
  ticketId = '',
}) {
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id');
  if (admins.length === 0) return [];
  const docs = admins.map((admin) => ({
    recipient: admin._id,
    title,
    message,
    type,
    relatedComplaint,
    ticketId,
  }));
  const created = await Notification.insertMany(docs);
  for (const notif of created) {
    emitToUser(notif.recipient, 'notification:new', notif);
  }
  return created;
}
