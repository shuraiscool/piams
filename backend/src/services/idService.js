import { Counter } from '../models/Counter.js';
import { CATEGORY_CODES } from '../utils/constants.js';

async function nextSequence(key) {
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
}

export async function generateTicketId() {
  const year = new Date().getFullYear();
  const seq = await nextSequence(`complaint_${year}`);
  return `CMP-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateAssetId(category) {
  const code = CATEGORY_CODES[category] || 'IN';
  const seq = await nextSequence(`asset_${code}`);
  return `AST-${code}-${String(seq).padStart(4, '0')}`;
}
