import mongoose from 'mongoose';
import { ASSET_CATEGORIES, ASSET_CONDITIONS } from '../utils/constants.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storage: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    caption: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const maintenanceEntrySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    summary: { type: String, required: true, trim: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    performedByName: { type: String, default: '' },
    relatedComplaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', default: null },
    ticketId: { type: String, default: '' },
    conditionAfter: { type: String, enum: ASSET_CONDITIONS, default: 'Good' },
  },
  { _id: true }
);

const assetSchema = new mongoose.Schema(
  {
    assetId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Asset name is required'],
      trim: true,
      maxlength: [140, 'Asset name cannot exceed 140 characters'],
    },
    category: {
      type: String,
      required: [true, 'Asset category is required'],
      enum: ASSET_CATEGORIES,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location/address is required'],
      trim: true,
      maxlength: [250, 'Location cannot exceed 250 characters'],
    },
    ward: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Ward cannot exceed 80 characters'],
    },
    coordinates: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    installationDate: {
      type: Date,
      default: null,
    },
    condition: {
      type: String,
      enum: ASSET_CONDITIONS,
      default: 'Good',
      index: true,
    },
    lastMaintenanceDate: {
      type: Date,
      default: null,
    },
    maintenanceHistory: {
      type: [maintenanceEntrySchema],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

assetSchema.index({
  assetId: 'text',
  name: 'text',
  location: 'text',
  description: 'text',
  ward: 'text',
});
assetSchema.index({ 'coordinates.lat': 1, 'coordinates.lng': 1 });

export const Asset = mongoose.model('Asset', assetSchema);
