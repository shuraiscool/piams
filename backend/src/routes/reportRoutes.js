import { Router } from 'express';
import {
  exportComplaintsCsv,
  exportComplaintsPdf,
  exportAssetsCsv,
} from '../controllers/reportController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(verifyToken, authorize(ROLES.ADMIN));

router.get('/complaints/csv', exportComplaintsCsv);
router.get('/complaints/pdf', exportComplaintsPdf);
router.get('/assets/csv', exportAssetsCsv);

export default router;
