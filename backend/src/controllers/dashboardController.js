import { Asset } from '../models/Asset.js';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { ROLES, ASSET_CATEGORIES, ASSET_CONDITIONS } from '../utils/constants.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getPublicStats = asyncHandler(async (_req, res) => {
  const [totalAssets, totalComplaints, resolvedComplaints, activeWorkers] = await Promise.all([
    Asset.countDocuments(),
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'Resolved' }),
    User.countDocuments({ role: ROLES.WORKER, isActive: true }),
  ]);

  res.json({
    totalAssets,
    totalComplaints,
    resolvedComplaints,
    activeWorkers,
  });
});

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalAssets,
    totalComplaints,
    statusCounts,
    criticalIssues,
    overdueTasks,
    categoryDist,
    assetConditions,
    resolutionAgg,
    monthlyTrends,
    workerStats,
    recentActivities,
    latestComplaints,
  ] = await Promise.all([
    Asset.countDocuments(),
    Complaint.countDocuments(),
    Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.countDocuments({
      priority: 'Critical',
      status: { $in: ['Reported', 'Verified', 'Assigned', 'In Progress'] },
    }),
    Complaint.countDocuments({
      deadline: { $lt: new Date() },
      status: { $in: ['Assigned', 'In Progress'] },
    }),
    Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Asset.aggregate([{ $group: { _id: '$condition', count: { $sum: 1 } } }]),
    Complaint.aggregate([
      { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
      {
        $project: {
          hours: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$hours' } } },
    ]),
    Complaint.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          reported: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      { $match: { role: ROLES.WORKER, isActive: true } },
      {
        $lookup: {
          from: 'complaints',
          localField: '_id',
          foreignField: 'assignedWorker',
          as: 'tasks',
        },
      },
      {
        $project: {
          name: 1,
          department: 1,
          totalAssigned: { $size: '$tasks' },
          completed: {
            $size: {
              $filter: {
                input: '$tasks',
                as: 't',
                cond: { $eq: ['$$t.status', 'Resolved'] },
              },
            },
          },
          inProgress: {
            $size: {
              $filter: {
                input: '$tasks',
                as: 't',
                cond: { $eq: ['$$t.status', 'In Progress'] },
              },
            },
          },
          pending: {
            $size: {
              $filter: {
                input: '$tasks',
                as: 't',
                cond: { $eq: ['$$t.status', 'Assigned'] },
              },
            },
          },
        },
      },
      { $sort: { completed: -1, totalAssigned: -1 } },
    ]),
    ActivityLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    Complaint.find()
      .populate('reportedBy', 'name')
      .populate('assignedWorker', 'name')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  const conditionMap = Object.fromEntries(assetConditions.map((c) => [c._id, c.count]));
  const categoryMap = Object.fromEntries(categoryDist.map((c) => [c._id, c.count]));

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formattedTrends = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const match = monthlyTrends.find(
      (m) => m._id.year === d.getFullYear() && m._id.month === d.getMonth() + 1
    );
    formattedTrends.push({
      month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      reported: match ? match.reported : 0,
      resolved: match ? match.resolved : 0,
    });
  }

  res.json({
    stats: {
      totalAssets,
      totalComplaints,
      pendingComplaints: statusMap.Reported || 0,
      verifiedComplaints: statusMap.Verified || 0,
      assignedTasks: statusMap.Assigned || 0,
      inProgressIssues: statusMap['In Progress'] || 0,
      resolvedComplaints: statusMap.Resolved || 0,
      rejectedComplaints: statusMap.Rejected || 0,
      criticalIssues,
      overdueTasks,
      avgResolutionHours: resolutionAgg[0]?.avgHours
        ? Number(resolutionAgg[0].avgHours.toFixed(1))
        : 0,
    },
    charts: {
      categoryDistribution: ASSET_CATEGORIES.map((cat) => ({
        name: cat,
        count: categoryMap[cat] || 0,
      })),
      monthlyTrends: formattedTrends,
      assetConditionStats: ASSET_CONDITIONS.map((cond) => ({
        name: cond,
        count: conditionMap[cond] || 0,
      })),
      workerPerformance: workerStats,
    },
    recentActivities,
    latestComplaints,
  });
});

export const getCitizenDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [statusCounts, recentComplaints, totalComplaints] = await Promise.all([
    Complaint.aggregate([
      { $match: { reportedBy: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.find({ reportedBy: userId })
      .populate('assignedWorker', 'name department')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Complaint.countDocuments({ reportedBy: userId }),
  ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  const pending =
    (statusMap.Reported || 0) +
    (statusMap.Verified || 0) +
    (statusMap.Assigned || 0) +
    (statusMap['In Progress'] || 0);

  res.json({
    stats: {
      totalSubmitted: totalComplaints,
      pending,
      inProgress: statusMap['In Progress'] || 0,
      resolved: statusMap.Resolved || 0,
      rejected: statusMap.Rejected || 0,
    },
    recentComplaints,
  });
});

export const getWorkerDashboard = asyncHandler(async (req, res) => {
  const workerId = req.user._id;
  const now = new Date();
  const [statusCounts, overdueCount, upcomingTasks, recentCompleted, totalAssigned] =
    await Promise.all([
      Complaint.aggregate([
        { $match: { assignedWorker: workerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.countDocuments({
        assignedWorker: workerId,
        deadline: { $lt: now },
        status: { $in: ['Assigned', 'In Progress'] },
      }),
      Complaint.find({
        assignedWorker: workerId,
        status: { $in: ['Assigned', 'In Progress'] },
      })
        .populate('reportedBy', 'name phone')
        .sort({ deadline: 1, priority: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      Complaint.find({
        assignedWorker: workerId,
        status: 'Resolved',
      })
        .sort({ resolvedAt: -1 })
        .limit(5)
        .lean(),
      Complaint.countDocuments({ assignedWorker: workerId }),
    ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));

  res.json({
    stats: {
      totalAssigned,
      pending: statusMap.Assigned || 0,
      inProgress: statusMap['In Progress'] || 0,
      completed: statusMap.Resolved || 0,
      overdue: overdueCount,
    },
    upcomingTasks,
    recentCompleted,
  });
});
