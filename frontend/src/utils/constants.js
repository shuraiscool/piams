export const ROLES = {
  CITIZEN: 'citizen',
  ADMIN: 'admin',
  WORKER: 'worker',
};

export const ROLE_LABELS = {
  citizen: 'Citizen',
  admin: 'Administrator',
  worker: 'Field Worker',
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

export const WORKFLOW_STEPS = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
];

export const STATUS_STYLES = {
  Reported: 'bg-slate-100 text-slate-700 border-slate-200',
  Verified: 'bg-blue-50 text-blue-700 border-blue-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-amber-50 text-amber-800 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

export const SEVERITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-red-50 text-red-700 border-red-200',
};

export const CONDITION_STYLES = {
  Good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Fair: 'bg-blue-50 text-blue-700 border-blue-200',
  Poor: 'bg-amber-50 text-amber-800 border-amber-200',
  Critical: 'bg-red-50 text-red-700 border-red-200',
};

export const DEFAULT_CENTER = {
  lat: Number(import.meta.env.VITE_DEFAULT_LAT) || 12.9716,
  lng: Number(import.meta.env.VITE_DEFAULT_LNG) || 77.5946,
};
