import { Asset } from '../models/Asset.js';
import { Complaint } from '../models/Complaint.js';
import { ROLES } from '../utils/constants.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    return res.json({ assets: [], complaints: [] });
  }

  const regex = new RegExp(q, 'i');
  const complaintFilter = {
    $or: [
      { ticketId: regex },
      { title: regex },
      { description: regex },
      { location: regex },
      { category: regex },
      { assetCode: regex },
    ],
  };

  // Scope complaint search results by role
  if (req.user.role === ROLES.CITIZEN) {
    complaintFilter.reportedBy = req.user._id;
  } else if (req.user.role === ROLES.WORKER) {
    complaintFilter.assignedWorker = req.user._id;
  }

  const [assets, complaints] = await Promise.all([
    Asset.find({
      $or: [
        { assetId: regex },
        { name: regex },
        { category: regex },
        { location: regex },
        { ward: regex },
      ],
    })
      .select('assetId name category location condition coordinates')
      .limit(15)
      .lean(),
    Complaint.find(complaintFilter)
      .select('ticketId title category severity status priority location createdAt')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  res.json({ query: q, assets, complaints });
});
