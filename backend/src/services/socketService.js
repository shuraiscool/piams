import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive user'));
      }
      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);

    socket.on('join:complaint', (ticketId) => {
      if (typeof ticketId === 'string' && ticketId.trim()) {
        socket.join(`complaint:${ticketId.trim().toUpperCase()}`);
      }
    });

    socket.on('leave:complaint', (ticketId) => {
      if (typeof ticketId === 'string' && ticketId.trim()) {
        socket.leave(`complaint:${ticketId.trim().toUpperCase()}`);
      }
    });

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically by Socket.IO
    });
  });

  return io;
}

export function getIO() {
  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
}

export function emitToRole(role, event, payload) {
  if (!io || !role) return;
  io.to(`role:${role}`).emit(event, payload);
}

export function emitToComplaintRoom(ticketId, event, payload) {
  if (!io || !ticketId) return;
  io.to(`complaint:${ticketId.toUpperCase()}`).emit(event, payload);
}

export function emitComplaintUpdated(complaint) {
  if (!io || !complaint) return;
  const payload = {
    _id: complaint._id,
    ticketId: complaint.ticketId,
    status: complaint.status,
    title: complaint.title,
    category: complaint.category,
    severity: complaint.severity,
    priority: complaint.priority,
    updatedAt: complaint.updatedAt,
  };
  emitToRole('admin', 'complaint:updated', payload);
  if (complaint.reportedBy) {
    const reporterId = complaint.reportedBy._id || complaint.reportedBy;
    emitToUser(reporterId, 'complaint:updated', payload);
  }
  if (complaint.assignedWorker) {
    const workerId = complaint.assignedWorker._id || complaint.assignedWorker;
    emitToUser(workerId, 'complaint:updated', payload);
  }
  emitToComplaintRoom(complaint.ticketId, 'complaint:updated', payload);
}
