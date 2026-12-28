import { Complaint } from '../models/Complaint.js';
import { env } from '../config/env.js';
import { ACTIVE_COMPLAINT_STATUSES } from '../utils/constants.js';

const EARTH_RADIUS_METERS = 6371000;

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Finds active complaints in the same category within radiusMeters.
 */
export async function findPossibleDuplicates({
  category,
  lat,
  lng,
  excludeId = null,
  radiusMeters = env.duplicateRadiusMeters,
}) {
  // Coarse bounding box (~0.002 deg is ~220m at equator)
  const latDelta = Math.max(radiusMeters / 111000, 0.002) * 1.5;
  const lngDelta = latDelta / Math.max(Math.cos((lat * Math.PI) / 180), 0.2);

  const filter = {
    category,
    status: { $in: ACTIVE_COMPLAINT_STATUSES },
    'coordinates.lat': { $gte: lat - latDelta, $lte: lat + latDelta },
    'coordinates.lng': { $gte: lng - lngDelta, $lte: lng + lngDelta },
  };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const candidates = await Complaint.find(filter)
    .select('_id ticketId title status severity location coordinates createdAt')
    .limit(25)
    .lean();

  return candidates
    .map((candidate) => ({
      complaint: candidate._id,
      ticketId: candidate.ticketId,
      title: candidate.title,
      status: candidate.status,
      severity: candidate.severity,
      location: candidate.location,
      createdAt: candidate.createdAt,
      distanceMeters: haversineDistanceMeters(
        lat,
        lng,
        candidate.coordinates.lat,
        candidate.coordinates.lng
      ),
    }))
    .filter((item) => item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}
