import { Asset } from '../models/Asset.js';
import { Complaint } from '../models/Complaint.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateAssetId } from '../services/idService.js';
import { processUploadedFiles } from '../middleware/upload.js';
import { logActivity } from '../services/activityService.js';

export const listAssets = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    condition = '',
    location = '',
    page = 1,
    limit = 12,
    all = 'false',
  } = req.query;

  const filter = {};
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (location) {
    filter.location = { $regex: location.trim(), $options: 'i' };
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { assetId: regex },
      { name: regex },
      { location: regex },
      { ward: regex },
      { description: regex },
    ];
  }

  if (all === 'true') {
    const assets = await Asset.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ assets, total: assets.length });
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [assets, total] = await Promise.all([
    Asset.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Asset.countDocuments(filter),
  ]);

  // Attach complaint counts per asset
  const assetIds = assets.map((a) => a._id);
  const complaintCounts = await Complaint.aggregate([
    { $match: { assetId: { $in: assetIds } } },
    {
      $group: {
        _id: '$assetId',
        total: { $sum: 1 },
        active: {
          $sum: {
            $cond: [{ $in: ['$status', ['Reported', 'Verified', 'Assigned', 'In Progress']] }, 1, 0],
          },
        },
      },
    },
  ]);

  const countMap = new Map(complaintCounts.map((c) => [c._id.toString(), c]));
  const enriched = assets.map((asset) => {
    const stats = countMap.get(asset._id.toString()) || { total: 0, active: 0 };
    return { ...asset, complaintCount: stats.total, activeComplaintCount: stats.active };
  });

  res.json({
    assets: enriched,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getAssetById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { assetId: id.toUpperCase() };

  const asset = await Asset.findOne(query)
    .populate('createdBy', 'name email')
    .populate('maintenanceHistory.performedBy', 'name role')
    .lean();

  if (!asset) {
    return res.status(404).json({ message: 'Infrastructure asset not found.' });
  }

  const complaints = await Complaint.find({ assetId: asset._id })
    .populate('reportedBy', 'name email')
    .populate('assignedWorker', 'name department')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ asset, complaints });
});

export const createAsset = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    description = '',
    location,
    ward = '',
    lat,
    lng,
    installationDate,
    condition = 'Good',
    lastMaintenanceDate,
  } = req.body;

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
    return res.status(400).json({ message: 'Valid latitude and longitude coordinates are required.' });
  }

  const assetId = await generateAssetId(category);
  const uploadedImages = await processUploadedFiles(req.files || [], 'piams/assets', 'issue');

  const asset = await Asset.create({
    assetId,
    name: name.trim(),
    category,
    description: description.trim(),
    location: location.trim(),
    ward: ward.trim(),
    coordinates: { lat: parsedLat, lng: parsedLng },
    installationDate: installationDate ? new Date(installationDate) : null,
    condition,
    lastMaintenanceDate: lastMaintenanceDate ? new Date(lastMaintenanceDate) : null,
    images: uploadedImages.map((img) => ({
      url: img.url,
      publicId: img.publicId,
      storage: img.storage,
      uploadedAt: img.uploadedAt,
    })),
    createdBy: req.user._id,
  });

  await logActivity({
    actor: req.user,
    action: 'ASSET_CREATED',
    entityType: 'Asset',
    entityId: asset.assetId,
    description: `Registered new asset ${asset.assetId}: ${asset.name} (${asset.category})`,
  });

  res.status(201).json({
    message: 'Infrastructure asset registered successfully.',
    asset,
  });
});

export const updateAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.params.id);
  if (!asset) {
    return res.status(404).json({ message: 'Infrastructure asset not found.' });
  }

  const fields = ['name', 'category', 'description', 'location', 'ward', 'condition'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      asset[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
    }
  }

  if (req.body.lat !== undefined && req.body.lng !== undefined) {
    const parsedLat = Number(req.body.lat);
    const parsedLng = Number(req.body.lng);
    if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
      asset.coordinates = { lat: parsedLat, lng: parsedLng };
    }
  }

  if (req.body.installationDate !== undefined) {
    asset.installationDate = req.body.installationDate ? new Date(req.body.installationDate) : null;
  }
  if (req.body.lastMaintenanceDate !== undefined) {
    asset.lastMaintenanceDate = req.body.lastMaintenanceDate
      ? new Date(req.body.lastMaintenanceDate)
      : null;
  }

  if (req.files && req.files.length > 0) {
    const uploadedImages = await processUploadedFiles(req.files, 'piams/assets', 'issue');
    asset.images.push(
      ...uploadedImages.map((img) => ({
        url: img.url,
        publicId: img.publicId,
        storage: img.storage,
        uploadedAt: img.uploadedAt,
      }))
    );
  }

  await asset.save();

  await logActivity({
    actor: req.user,
    action: 'ASSET_UPDATED',
    entityType: 'Asset',
    entityId: asset.assetId,
    description: `Updated asset ${asset.assetId}: ${asset.name} (condition: ${asset.condition})`,
  });

  res.json({
    message: 'Asset updated successfully.',
    asset,
  });
});

export const addMaintenanceRecord = asyncHandler(async (req, res) => {
  const { summary, conditionAfter = 'Good', date } = req.body;
  const asset = await Asset.findById(req.params.id);
  if (!asset) {
    return res.status(404).json({ message: 'Infrastructure asset not found.' });
  }

  const maintenanceDate = date ? new Date(date) : new Date();
  asset.maintenanceHistory.unshift({
    date: maintenanceDate,
    summary: summary.trim(),
    performedBy: req.user._id,
    performedByName: req.user.name,
    conditionAfter,
  });
  asset.condition = conditionAfter;
  asset.lastMaintenanceDate = maintenanceDate;
  await asset.save();

  await logActivity({
    actor: req.user,
    action: 'ASSET_MAINTENANCE_LOGGED',
    entityType: 'Asset',
    entityId: asset.assetId,
    description: `Logged maintenance on ${asset.assetId}: ${summary.trim()}`,
  });

  res.status(201).json({
    message: 'Maintenance record added.',
    asset,
  });
});

export const deleteAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findById(req.params.id);
  if (!asset) {
    return res.status(404).json({ message: 'Infrastructure asset not found.' });
  }

  const linkedCount = await Complaint.countDocuments({ assetId: asset._id });
  if (linkedCount > 0) {
    // Unlink complaints instead of deleting citizen records
    await Complaint.updateMany(
      { assetId: asset._id },
      { $set: { assetId: null } }
    );
  }

  await asset.deleteOne();

  await logActivity({
    actor: req.user,
    action: 'ASSET_DELETED',
    entityType: 'Asset',
    entityId: asset.assetId,
    description: `Deleted asset ${asset.assetId}: ${asset.name}`,
    metadata: { unlinkedComplaints: linkedCount },
  });

  res.json({
    message: `Asset ${asset.assetId} deleted successfully.`,
    unlinkedComplaints: linkedCount,
  });
});
