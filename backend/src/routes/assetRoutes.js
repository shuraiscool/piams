import { Router } from 'express';
import { body } from 'express-validator';
import {
  listAssets,
  getAssetById,
  createAsset,
  updateAsset,
  addMaintenanceRecord,
  deleteAsset,
} from '../controllers/assetController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { handleValidation } from '../middleware/validate.js';
import { ASSET_CATEGORIES, ASSET_CONDITIONS, ROLES } from '../utils/constants.js';

const router = Router();

// Authenticated users can view the asset registry (e.g., for maps & reporting complaints)
router.get('/', verifyToken, listAssets);
router.get('/:id', verifyToken, getAssetById);

// Only Administrators can create, edit, log maintenance, or delete assets
router.post(
  '/',
  verifyToken,
  authorize(ROLES.ADMIN),
  upload.array('images', 5),
  [
    body('name').trim().isLength({ min: 2, max: 140 }).withMessage('Asset name is required.'),
    body('category').isIn(ASSET_CATEGORIES).withMessage('Invalid asset category.'),
    body('location').trim().isLength({ min: 3, max: 250 }).withMessage('Location is required.'),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
    body('condition').optional().isIn(ASSET_CONDITIONS),
  ],
  handleValidation,
  createAsset
);

router.put(
  '/:id',
  verifyToken,
  authorize(ROLES.ADMIN),
  upload.array('images', 5),
  [
    body('category').optional().isIn(ASSET_CATEGORIES),
    body('condition').optional().isIn(ASSET_CONDITIONS),
    body('lat').optional().isFloat({ min: -90, max: 90 }),
    body('lng').optional().isFloat({ min: -180, max: 180 }),
  ],
  handleValidation,
  updateAsset
);

router.post(
  '/:id/maintenance',
  verifyToken,
  authorize(ROLES.ADMIN),
  [
    body('summary').trim().isLength({ min: 5, max: 500 }).withMessage('Maintenance summary is required.'),
    body('conditionAfter').optional().isIn(ASSET_CONDITIONS),
  ],
  handleValidation,
  addMaintenanceRecord
);

router.delete('/:id', verifyToken, authorize(ROLES.ADMIN), deleteAsset);

export default router;
