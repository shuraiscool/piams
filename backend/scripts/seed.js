import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Asset } from '../src/models/Asset.js';
import { Complaint } from '../src/models/Complaint.js';
import { Notification } from '../src/models/Notification.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Counter } from '../src/models/Counter.js';
import { ROLES } from '../src/utils/constants.js';

if (env.nodeEnv === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
  console.error('Refusing to run demo seed script in production mode.');
  process.exit(1);
}

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  console.log('Clearing existing development collections...');
  await Promise.all([
    User.deleteMany({}),
    Asset.deleteMany({}),
    Complaint.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const salt = await bcrypt.genSalt(10);
  const devPassword = process.env.SEED_DEFAULT_PASSWORD || 'Piams@123';
  const hash = await bcrypt.hash(devPassword, salt);

  const [admin, worker1, worker2, citizen1, citizen2] = await User.insertMany([
    {
      name: 'Dr. Kavita Rao',
      email: 'admin@piams.local',
      passwordHash: hash,
      role: ROLES.ADMIN,
      phone: '+91 98000 10001',
      department: 'Municipal Administration',
      address: 'City Civic Center, Ward 1',
    },
    {
      name: 'Ramesh Kumar',
      email: 'ramesh.worker@piams.local',
      passwordHash: hash,
      role: ROLES.WORKER,
      phone: '+91 98000 20001',
      department: 'Electrical & Lighting',
      address: 'Maintenance Depot East',
    },
    {
      name: 'Suresh Nair',
      email: 'suresh.worker@piams.local',
      passwordHash: hash,
      role: ROLES.WORKER,
      phone: '+91 98000 20002',
      department: 'Roads & Water Works',
      address: 'Maintenance Depot Central',
    },
    {
      name: 'Ananya Sharma',
      email: 'ananya.citizen@piams.local',
      passwordHash: hash,
      role: ROLES.CITIZEN,
      phone: '+91 98000 30001',
      address: 'Indiranagar 100ft Road, Ward 12',
    },
    {
      name: 'Vikram Patel',
      email: 'vikram.citizen@piams.local',
      passwordHash: hash,
      role: ROLES.CITIZEN,
      phone: '+91 98000 30002',
      address: 'MG Road Layout, Ward 14',
    },
  ]);

  const assets = await Asset.insertMany([
    {
      assetId: 'AST-RD-0001',
      name: 'MG Road Arterial Stretch (Km 1–3)',
      category: 'Roads',
      description: 'Four-lane asphalt carriageway serving central commercial corridor with pedestrian crossings.',
      location: 'MG Road near Metro Station, Central Zone',
      ward: 'Ward 14',
      coordinates: { lat: 12.9756, lng: 77.6066 },
      installationDate: new Date('2019-06-15'),
      condition: 'Poor',
      lastMaintenanceDate: daysAgo(120),
      createdBy: admin._id,
      maintenanceHistory: [
        {
          date: daysAgo(120),
          summary: 'Routine pothole patching and lane repainting completed.',
          performedBy: worker2._id,
          performedByName: worker2.name,
          conditionAfter: 'Fair',
        },
      ],
    },
    {
      assetId: 'AST-SL-0001',
      name: 'Indiranagar 12th Main LED Pole #18',
      category: 'Streetlights',
      description: '9-meter galvanized pole fitted with 120W smart LED luminaire and dusk-to-dawn sensor.',
      location: '12th Main Road, Near Bus Stop, Indiranagar',
      ward: 'Ward 12',
      coordinates: { lat: 12.9708, lng: 77.6382 },
      installationDate: new Date('2022-03-10'),
      condition: 'Poor',
      lastMaintenanceDate: daysAgo(180),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-WP-0001',
      name: 'Koramangala Main Feeder Pipeline Sector B',
      category: 'Water pipelines',
      description: '300mm ductile iron potable water distribution pipeline supplying 450 households.',
      location: '80 Feet Road Junction, Koramangala',
      ward: 'Ward 18',
      coordinates: { lat: 12.9352, lng: 77.6245 },
      installationDate: new Date('2017-11-04'),
      condition: 'Critical',
      lastMaintenanceDate: daysAgo(210),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-DR-0001',
      name: 'Richmond Circle Stormwater Drain Channel',
      category: 'Drainage systems',
      description: 'Reinforced concrete box culvert handling monsoon stormwater runoff.',
      location: 'Richmond Circle North Side',
      ward: 'Ward 10',
      coordinates: { lat: 12.9665, lng: 77.5991 },
      installationDate: new Date('2018-08-22'),
      condition: 'Poor',
      lastMaintenanceDate: daysAgo(90),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-PK-0001',
      name: 'Cubbon Community Park Children Play Zone',
      category: 'Public parks',
      description: 'Public park playground featuring swings, slides, rubber flooring, and seating benches.',
      location: 'Cubbon Park West Gate Lawn',
      ward: 'Ward 9',
      coordinates: { lat: 12.9763, lng: 77.5929 },
      installationDate: new Date('2021-01-15'),
      condition: 'Fair',
      lastMaintenanceDate: daysAgo(60),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-BR-0001',
      name: 'KR Market Pedestrian Overpass Bridge',
      category: 'Bridges',
      description: 'Steel truss pedestrian bridge connecting transit hub and municipal market.',
      location: 'KR Market Junction',
      ward: 'Ward 6',
      coordinates: { lat: 12.9628, lng: 77.5761 },
      installationDate: new Date('2016-05-01'),
      condition: 'Good',
      lastMaintenanceDate: daysAgo(40),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-TS-0001',
      name: 'Trinity Circle Adaptive Traffic Signal',
      category: 'Traffic signals',
      description: 'Solar-backed automated 4-way traffic signal controller with pedestrian countdown timer.',
      location: 'Trinity Circle Intersection',
      ward: 'Ward 14',
      coordinates: { lat: 12.9726, lng: 77.6171 },
      installationDate: new Date('2023-02-14'),
      condition: 'Good',
      lastMaintenanceDate: daysAgo(30),
      createdBy: admin._id,
    },
    {
      assetId: 'AST-PB-0001',
      name: 'Ward 12 Public Library & Civic Center',
      category: 'Public buildings',
      description: 'Two-story municipal building housing community library, bill desk, and meeting hall.',
      location: 'CMH Road, Indiranagar',
      ward: 'Ward 12',
      coordinates: { lat: 12.9784, lng: 77.6408 },
      installationDate: new Date('2015-09-20'),
      condition: 'Good',
      lastMaintenanceDate: daysAgo(55),
      createdBy: admin._id,
    },
  ]);

  const year = new Date().getFullYear();

  const complaints = await Complaint.insertMany([
    {
      ticketId: `CMP-${year}-0001`,
      title: 'Deep pothole on MG Road main carriageway',
      category: 'Roads',
      description: 'A wide, deep pothole (~1m across) has formed in the left lane near the Metro exit, causing sudden braking and two-wheeler skids.',
      severity: 'High',
      priority: 'High',
      location: 'MG Road near Metro Station',
      coordinates: { lat: 12.9756, lng: 77.6066 },
      reportedBy: citizen2._id,
      assetId: assets[0]._id,
      assetCode: assets[0].assetId,
      status: 'Assigned',
      assignedWorker: worker2._id,
      assignedAt: daysAgo(3),
      deadline: daysFromNow(2),
      adminInstructions: 'Use hot-mix asphalt patch and place reflective barricades until cured.',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
      statusHistory: [
        { status: 'Reported', note: 'Complaint submitted by citizen.', updatedBy: citizen2._id, updatedByName: citizen2.name, updatedByRole: citizen2.role, timestamp: daysAgo(6) },
        { status: 'Verified', note: 'Verified via field inspection photo.', updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(4) },
        { status: 'Assigned', note: `Assigned to ${worker2.name}.`, updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(3) },
      ],
    },
    {
      ticketId: `CMP-${year}-0002`,
      title: 'Non-functional streetlight near Indiranagar bus stop',
      category: 'Streetlights',
      description: 'LED streetlight pole #18 has been completely dark for four nights, creating poor visibility for commuters and pedestrians.',
      severity: 'Medium',
      priority: 'Medium',
      location: '12th Main Road, Near Bus Stop, Indiranagar',
      coordinates: { lat: 12.9708, lng: 77.6382 },
      reportedBy: citizen1._id,
      assetId: assets[1]._id,
      assetCode: assets[1].assetId,
      status: 'Verified',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
      statusHistory: [
        { status: 'Reported', note: 'Complaint submitted by citizen.', updatedBy: citizen1._id, updatedByName: citizen1.name, updatedByRole: citizen1.role, timestamp: daysAgo(2) },
        { status: 'Verified', note: 'Confirmed power fault reported in sector. Ready for assignment.', updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(1) },
      ],
    },
    {
      ticketId: `CMP-${year}-0003`,
      title: 'Major water pipeline leakage flooding intersection',
      category: 'Water pipelines',
      description: 'Continuous potable water gushing out from an underground feeder joint, wasting water and submerging the pedestrian crossing.',
      severity: 'Critical',
      priority: 'Critical',
      location: '80 Feet Road Junction, Koramangala',
      coordinates: { lat: 12.9352, lng: 77.6245 },
      reportedBy: citizen1._id,
      assetId: assets[2]._id,
      assetCode: assets[2].assetId,
      status: 'In Progress',
      assignedWorker: worker2._id,
      assignedAt: daysAgo(4),
      workerAcceptedAt: daysAgo(4),
      startedAt: daysAgo(3),
      deadline: daysAgo(1), // Intentionally overdue for demo indicator
      adminInstructions: 'Shut off Sector B valve temporarily before welding replacement sleeve.',
      repairNotes: 'Excavation completed; faulty rubber gasket isolated and replacement coupling ordered.',
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
      statusHistory: [
        { status: 'Reported', note: 'Urgent leakage reported by citizen.', updatedBy: citizen1._id, updatedByName: citizen1.name, updatedByRole: citizen1.role, timestamp: daysAgo(5) },
        { status: 'Verified', note: 'Escalated to Critical priority.', updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(4) },
        { status: 'Assigned', note: `Assigned to ${worker2.name}.`, updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(4) },
        { status: 'In Progress', note: 'Excavation crew on site isolating leak.', updatedBy: worker2._id, updatedByName: worker2.name, updatedByRole: worker2.role, timestamp: daysAgo(3) },
      ],
    },
    {
      ticketId: `CMP-${year}-0004`,
      title: 'Blocked drainage system causing waterlogging',
      category: 'Drainage systems',
      description: 'Stormwater drain grate is fully choked with plastic debris and silt, causing stagnant water across half the road after light rain.',
      severity: 'High',
      priority: 'High',
      location: 'Richmond Circle North Side',
      coordinates: { lat: 12.9665, lng: 77.5991 },
      reportedBy: citizen2._id,
      assetId: assets[3]._id,
      assetCode: assets[3].assetId,
      status: 'Reported',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      statusHistory: [
        { status: 'Reported', note: 'Complaint submitted by citizen.', updatedBy: citizen2._id, updatedByName: citizen2.name, updatedByRole: citizen2.role, timestamp: daysAgo(1) },
      ],
    },
    {
      ticketId: `CMP-${year}-0005`,
      title: 'Damaged swing chains in public park play area',
      category: 'Public parks',
      description: 'Two swing chains are rusted and snapped at the top hook, posing an injury hazard for children using the playground.',
      severity: 'Medium',
      priority: 'Medium',
      location: 'Cubbon Park West Gate Lawn',
      coordinates: { lat: 12.9763, lng: 77.5929 },
      reportedBy: citizen1._id,
      assetId: assets[4]._id,
      assetCode: assets[4].assetId,
      status: 'Resolved',
      assignedWorker: worker1._id,
      assignedAt: daysAgo(14),
      workerAcceptedAt: daysAgo(13),
      startedAt: daysAgo(12),
      resolvedAt: daysAgo(10),
      repairNotes: 'Replaced both rusted chains with galvanized steel links and inspected all swing bearings.',
      createdAt: daysAgo(16),
      updatedAt: daysAgo(10),
      statusHistory: [
        { status: 'Reported', note: 'Complaint submitted by citizen.', updatedBy: citizen1._id, updatedByName: citizen1.name, updatedByRole: citizen1.role, timestamp: daysAgo(16) },
        { status: 'Verified', note: 'Verified with park supervisor.', updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(15) },
        { status: 'Assigned', note: `Assigned to ${worker1.name}.`, updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(14) },
        { status: 'In Progress', note: 'Dismantling worn chains.', updatedBy: worker1._id, updatedByName: worker1.name, updatedByRole: worker1.role, timestamp: daysAgo(12) },
        { status: 'Resolved', note: 'Replaced chains and tested load safety.', updatedBy: worker1._id, updatedByName: worker1.name, updatedByRole: worker1.role, timestamp: daysAgo(10) },
      ],
    },
    {
      ticketId: `CMP-${year}-0006`,
      title: 'Flickering pedestrian signal timer at Trinity Circle',
      category: 'Traffic signals',
      description: 'The red/green pedestrian crossing countdown timer resets intermittently during peak morning hours.',
      severity: 'Low',
      priority: 'Low',
      location: 'Trinity Circle Intersection',
      coordinates: { lat: 12.9726, lng: 77.6171 },
      reportedBy: citizen2._id,
      assetId: assets[6]._id,
      assetCode: assets[6].assetId,
      status: 'Resolved',
      assignedWorker: worker1._id,
      assignedAt: daysAgo(35),
      workerAcceptedAt: daysAgo(34),
      startedAt: daysAgo(33),
      resolvedAt: daysAgo(31),
      repairNotes: 'Replaced loose power connector in solar junction box and calibrated controller timing.',
      createdAt: daysAgo(38),
      updatedAt: daysAgo(31),
      statusHistory: [
        { status: 'Reported', note: 'Reported by commuter.', updatedBy: citizen2._id, updatedByName: citizen2.name, updatedByRole: citizen2.role, timestamp: daysAgo(38) },
        { status: 'Verified', note: 'Verified.', updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(36) },
        { status: 'Assigned', note: `Assigned to ${worker1.name}.`, updatedBy: admin._id, updatedByName: admin.name, updatedByRole: admin.role, timestamp: daysAgo(35) },
        { status: 'In Progress', note: 'Inspecting controller cabinet.', updatedBy: worker1._id, updatedByName: worker1.name, updatedByRole: worker1.role, timestamp: daysAgo(33) },
        { status: 'Resolved', note: 'Connector replaced and verified stable.', updatedBy: worker1._id, updatedByName: worker1.name, updatedByRole: worker1.role, timestamp: daysAgo(31) },
      ],
    },
  ]);

  // Add resolved park complaint to park asset maintenance history
  await Asset.findByIdAndUpdate(assets[4]._id, {
    $push: {
      maintenanceHistory: {
        $each: [
          {
            date: daysAgo(10),
            summary: 'Replaced snapped swing chains with galvanized links.',
            performedBy: worker1._id,
            performedByName: worker1.name,
            relatedComplaint: complaints[4]._id,
            ticketId: complaints[4].ticketId,
            conditionAfter: 'Good',
          },
        ],
        $position: 0,
      },
    },
  });

  // Seed a near-duplicate report for MG Road pothole so admins can see duplicate detection UI
  await Complaint.create({
    ticketId: `CMP-${year}-0007`,
    title: 'Road crater outside MG Road Metro exit',
    category: 'Roads',
    description: 'Large pothole near the MG Road Metro exit causing traffic congestion during rush hour.',
    severity: 'High',
    priority: 'High',
    location: 'MG Road Metro Gate 2',
    coordinates: { lat: 12.9759, lng: 77.6069 },
    reportedBy: citizen1._id,
    assetId: assets[0]._id,
    assetCode: assets[0].assetId,
    status: 'Reported',
    possibleDuplicates: [
      {
        complaint: complaints[0]._id,
        ticketId: complaints[0].ticketId,
        distanceMeters: 47,
      },
    ],
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    statusHistory: [
      {
        status: 'Reported',
        note: 'Complaint submitted by citizen.',
        updatedBy: citizen1._id,
        updatedByName: citizen1.name,
        updatedByRole: citizen1.role,
        timestamp: daysAgo(1),
      },
    ],
  });

  // Initialize counters past seeded IDs
  await Counter.insertMany([
    { key: `complaint_${year}`, seq: 7 },
    { key: 'asset_RD', seq: 1 },
    { key: 'asset_SL', seq: 1 },
    { key: 'asset_WP', seq: 1 },
    { key: 'asset_DR', seq: 1 },
    { key: 'asset_PK', seq: 1 },
    { key: 'asset_BR', seq: 1 },
    { key: 'asset_TS', seq: 1 },
    { key: 'asset_PB', seq: 1 },
  ]);

  await Notification.insertMany([
    {
      recipient: admin._id,
      title: `New High Issue: CMP-${year}-0004`,
      message: 'Vikram Patel reported "Blocked drainage system causing waterlogging" at Richmond Circle.',
      type: 'complaint_submitted',
      relatedComplaint: complaints[3]._id,
      ticketId: complaints[3].ticketId,
      isRead: false,
    },
    {
      recipient: citizen1._id,
      title: `Issue Resolved: CMP-${year}-0005`,
      message: 'Your complaint "Damaged swing chains in public park play area" has been resolved.',
      type: 'complaint_resolved',
      relatedComplaint: complaints[4]._id,
      ticketId: complaints[4].ticketId,
      isRead: false,
    },
    {
      recipient: worker2._id,
      title: `New Task Assigned: CMP-${year}-0001`,
      message: 'Deep pothole on MG Road main carriageway has been assigned to you (High priority).',
      type: 'task_assigned',
      relatedComplaint: complaints[0]._id,
      ticketId: complaints[0].ticketId,
      isRead: false,
    },
  ]);

  await ActivityLog.insertMany([
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'SYSTEM_SEEDED',
      entityType: 'System',
      entityId: 'SEED',
      description: 'Initialized sample infrastructure registry (8 assets) and complaints (7 tickets).',
      createdAt: daysAgo(1),
    },
    {
      actor: worker1._id,
      actorName: worker1.name,
      actorRole: worker1.role,
      action: 'COMPLAINT_RESOLVED',
      entityType: 'Complaint',
      entityId: complaints[4].ticketId,
      description: `${worker1.name} resolved ${complaints[4].ticketId}: Damaged swing chains in public park play area`,
      createdAt: daysAgo(10),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'TASK_ASSIGNED',
      entityType: 'Complaint',
      entityId: complaints[0].ticketId,
      description: `Assigned ${complaints[0].ticketId} to ${worker2.name} (priority: High)`,
      createdAt: daysAgo(3),
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('Development accounts created (change password outside local dev):');
  console.log(`  Admin   : admin@piams.local           / ${devPassword}`);
  console.log(`  Worker 1: ramesh.worker@piams.local   / ${devPassword}`);
  console.log(`  Worker 2: suresh.worker@piams.local   / ${devPassword}`);
  console.log(`  Citizen1: ananya.citizen@piams.local  / ${devPassword}`);
  console.log(`  Citizen2: vikram.citizen@piams.local  / ${devPassword}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
