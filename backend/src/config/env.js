import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/piams',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'piams_dev_only_secret_change_in_production_32chars'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  defaultMapLat: Number(process.env.DEFAULT_MAP_LAT) || 12.9716,
  defaultMapLng: Number(process.env.DEFAULT_MAP_LNG) || 77.5946,
  duplicateRadiusMeters: Number(process.env.DUPLICATE_RADIUS_METERS) || 150,
};

export function validateEnv() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  if (!env.mongoUri) {
    throw new Error('MONGO_URI environment variable is required.');
  }
}

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}
