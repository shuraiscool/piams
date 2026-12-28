import PDFDocument from 'pdfkit';
import { Complaint } from '../models/Complaint.js';
import { Asset } from '../models/Asset.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { toCsv } from '../utils/csvExport.js';

function buildComplaintFilter(query) {
  const { category = '', status = '', severity = '', from = '', to = '' } = query;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  return filter;
}

export const exportComplaintsCsv = asyncHandler(async (req, res) => {
  const filter = buildComplaintFilter(req.query);
  const complaints = await Complaint.find(filter)
    .populate('reportedBy', 'name email')
    .populate('assignedWorker', 'name department')
    .sort({ createdAt: -1 })
    .lean();

  const csv = toCsv(
    [
      { label: 'Ticket ID', key: 'ticketId' },
      { label: 'Title', key: 'title' },
      { label: 'Category', key: 'category' },
      { label: 'Severity', key: 'severity' },
      { label: 'Priority', key: 'priority' },
      { label: 'Status', key: 'status' },
      { label: 'Location', key: 'location' },
      { label: 'Asset Code', key: 'assetCode' },
      { label: 'Reported By', accessor: (r) => r.reportedBy?.name || '' },
      { label: 'Assigned Worker', accessor: (r) => r.assignedWorker?.name || '' },
      { label: 'Created At', accessor: (r) => (r.createdAt ? new Date(r.createdAt).toISOString() : '') },
      { label: 'Deadline', accessor: (r) => (r.deadline ? new Date(r.deadline).toISOString().slice(0, 10) : '') },
      { label: 'Resolved At', accessor: (r) => (r.resolvedAt ? new Date(r.resolvedAt).toISOString() : '') },
      { label: 'Repair Notes', key: 'repairNotes' },
    ],
    complaints
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="piams-complaints-${new Date().toISOString().slice(0, 10)}.csv"`
  );
  res.send(csv);
});

export const exportComplaintsPdf = asyncHandler(async (req, res) => {
  const filter = buildComplaintFilter(req.query);
  const [complaints, totalAssets] = await Promise.all([
    Complaint.find(filter)
      .populate('reportedBy', 'name')
      .populate('assignedWorker', 'name')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    Asset.countDocuments(),
  ]);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="piams-report-${new Date().toISOString().slice(0, 10)}.pdf"`
  );

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  // Header banner
  doc.rect(0, 0, doc.page.width, 82).fill('#102a43');
  doc.fillColor('#ffffff').fontSize(18).font('Helvetica-Bold').text('PIAMS', 40, 22);
  doc
    .fontSize(11)
    .font('Helvetica')
    .text('Public Infrastructure Asset Monitoring System — Complaints Report', 40, 46);
  doc
    .fontSize(9)
    .fillColor('#bcccdc')
    .text(`Generated: ${new Date().toLocaleString()}`, 40, 62);

  doc.moveDown(3);
  doc.fillColor('#102a43').fontSize(12).font('Helvetica-Bold').text('Executive Summary', 40, 100);

  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const activeCount = complaints.filter((c) =>
    ['Reported', 'Verified', 'Assigned', 'In Progress'].includes(c.status)
  ).length;
  const criticalCount = complaints.filter((c) => c.priority === 'Critical').length;

  doc.fontSize(10).font('Helvetica').fillColor('#334e68');
  doc.text(`Total Assets Registered: ${totalAssets}`, 40, 120);
  doc.text(`Complaints in Report: ${complaints.length}`, 220, 120);
  doc.text(`Active: ${activeCount}   |   Resolved: ${resolvedCount}   |   Critical: ${criticalCount}`, 40, 136);

  doc.moveTo(40, 158).lineTo(doc.page.width - 40, 158).strokeColor('#d9e2ec').stroke();

  let y = 172;
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#102a43');
  doc.text('Ticket ID', 40, y);
  doc.text('Issue Title', 120, y);
  doc.text('Category', 295, y);
  doc.text('Severity', 385, y);
  doc.text('Status', 445, y);
  doc.text('Worker', 505, y);
  y += 14;
  doc.moveTo(40, y).lineTo(doc.page.width - 40, y).strokeColor('#bcccdc').stroke();
  y += 8;

  doc.font('Helvetica').fontSize(8.2).fillColor('#243b53');
  for (const c of complaints) {
    if (y > doc.page.height - 60) {
      doc.addPage();
      y = 48;
    }
    const titleShort = c.title.length > 34 ? `${c.title.slice(0, 31)}...` : c.title;
    const catShort = c.category.length > 16 ? `${c.category.slice(0, 13)}...` : c.category;
    const workerShort = c.assignedWorker?.name
      ? c.assignedWorker.name.slice(0, 12)
      : 'Unassigned';

    doc.text(c.ticketId, 40, y, { width: 76 });
    doc.text(titleShort, 120, y, { width: 170 });
    doc.text(catShort, 295, y, { width: 85 });
    doc.text(c.severity, 385, y, { width: 55 });
    doc.text(c.status, 445, y, { width: 55 });
    doc.text(workerShort, 505, y, { width: 65 });
    y += 16;
  }

  if (complaints.length === 0) {
    doc.fillColor('#627d98').text('No complaints match the selected filter criteria.', 40, y + 10);
  }

  doc.end();
});

export const exportAssetsCsv = asyncHandler(async (_req, res) => {
  const assets = await Asset.find().sort({ assetId: 1 }).lean();
  const csv = toCsv(
    [
      { label: 'Asset ID', key: 'assetId' },
      { label: 'Name', key: 'name' },
      { label: 'Category', key: 'category' },
      { label: 'Condition', key: 'condition' },
      { label: 'Location', key: 'location' },
      { label: 'Ward', key: 'ward' },
      { label: 'Latitude', accessor: (r) => r.coordinates?.lat ?? '' },
      { label: 'Longitude', accessor: (r) => r.coordinates?.lng ?? '' },
      { label: 'Installation Date', accessor: (r) => (r.installationDate ? new Date(r.installationDate).toISOString().slice(0, 10) : '') },
      { label: 'Last Maintenance', accessor: (r) => (r.lastMaintenanceDate ? new Date(r.lastMaintenanceDate).toISOString().slice(0, 10) : '') },
      { label: 'Maintenance Entries', accessor: (r) => r.maintenanceHistory?.length || 0 },
    ],
    assets
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="piams-assets-${new Date().toISOString().slice(0, 10)}.csv"`
  );
  res.send(csv);
});
