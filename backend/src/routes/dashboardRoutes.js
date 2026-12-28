import { Router } from 'express';
import {
  getPublicStats,
  getAdminDashboard,
  getCitizenDashboard,
  getWorkerDashboard,
} from '../controllers/dashboardController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/public', getPublicStats);
router.get('/admin', verifyToken, authorize(ROLES.ADMIN), getAdminDashboard);
router.get('/citizen', verifyToken, authorize(ROLES.CITIZEN), getCitizenDashboard);
router.get('/worker', verifyToken, authorize(ROLES.WORKER), getWorkerDashboard);

export default router;
