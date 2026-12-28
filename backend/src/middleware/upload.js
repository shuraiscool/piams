import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `piams-${unique}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    const err = new Error('Only JPEG, PNG, and WebP image files are allowed.');
    err.statusCode = 400;
    cb(err, false);
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 6,
  },
});

/**
 * Processes Multer files: uploads to Cloudinary if configured,
 * otherwise serves from local /uploads directory.
 */
export async function processUploadedFiles(files = [], folder = 'piams', label = 'issue') {
  if (!files || files.length === 0) return [];
  const results = [];

  for (const file of files) {
    if (isCloudinaryConfigured()) {
      try {
        const uploaded = await cloudinary.uploader.upload(file.path, {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
        });
        fs.unlink(file.path, () => {});
        results.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          storage: 'cloudinary',
          label,
          uploadedAt: new Date(),
        });
        continue;
      } catch (err) {
        console.error('Cloudinary upload failed, falling back to local storage:', err.message);
      }
    }

    results.push({
      url: `/uploads/${file.filename}`,
      publicId: file.filename,
      storage: 'local',
      label,
      uploadedAt: new Date(),
    });
  }

  return results;
}
