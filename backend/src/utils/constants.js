export const ROLES = {
  CITIZEN: 'citizen',
  ADMIN: 'admin',
  WORKER: 'worker',
};

export const ASSET_CATEGORIES = [
  'Roads',
  'Streetlights',
  'Water pipelines',
  'Drainage systems',
  'Public parks',
  'Bridges',
  'Traffic signals',
  'Public buildings',
];

export const ASSET_CONDITIONS = ['Good', 'Fair', 'Poor', 'Critical'];

export const SEVERITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const COMPLAINT_STATUSES = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const NOTIFICATION_TYPES = [
  'complaint_submitted',
  'complaint_verified',
  'complaint_rejected',
  'task_assigned',
  'task_accepted',
  'work_started',
  'complaint_resolved',
  'proof_uploaded',
  'system',
];

export const ACTIVE_COMPLAINT_STATUSES = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
];

export const CATEGORY_CODES = {
  Roads: 'RD',
  Streetlights: 'SL',
  'Water pipelines': 'WP',
  'Drainage systems': 'DR',
  'Public parks': 'PK',
  Bridges: 'BR',
  'Traffic signals': 'TS',
  'Public buildings': 'PB',
};
