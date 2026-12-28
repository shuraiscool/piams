import mongoose from 'mongoose';
import {
  ASSET_CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITY_LEVELS,
  SEVERITY_LEVELS,
} from '../utils/constants.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storage: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    label: { type: String, enum: ['issue', 'before', 'after'], default: 'issue' },
    caption: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: COMPLAINT_STATUSES, required: true },
    note: { type: String, trim: true, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedByName: { type: String, default: 'System' },
    updatedByRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    category: {
      type: String,
      required: [true, 'Infrastructure category is required'],
      enum: ASSET_CATEGORIES,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    severity: {
      type: String,
      enum: SEVERITY_LEVELS,
      default: 'Medium',
      index: true,
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Location/address is required'],
      trim: true,
      maxlength: [250, 'Location cannot exceed 250 characters'],
    },
    coordinates: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      default: null,
      index: true,
    },
    assetCode: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    assignedWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    workerAcceptedAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Reported',
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITY_LEVELS,
      default: 'Medium',
      index: true,
    },
    deadline: {
      type: Date,
      default: null,
    },
    adminInstructions: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Instructions cannot exceed 1000 characters'],
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
    },
    repairNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Repair notes cannot exceed 2000 characters'],
    },
    beforeImages: {
      type: [imageSchema],
      default: [],
    },
    repairProof: {
      type: [imageSchema],
      default: [],
    },
    possibleDuplicates: [
      {
        complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
        ticketId: { type: String },
        distanceMeters: { type: Number },
      },
    ],
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({
  ticketId: 'text',
  title: 'text',
  description: 'text',
  location: 'text',
  assetCode: 'text',
});
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ category: 1, status: 1 });
complaintSchema.index({ 'coordinates.lat': 1, 'coordinates.lng': 1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
