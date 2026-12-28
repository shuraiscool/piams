import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({
  actor = null,
  action,
  entityType = 'System',
  entityId = '',
  description,
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      actor: actor?._id || actor?.id || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId: String(entityId || ''),
      description,
      metadata,
    });
  } catch (err) {
    // Non-fatal: logging must not break primary transaction
    console.error('Failed to write activity log:', err.message);
  }
}
