import { Router } from 'express';
import { listActivityLogs } from '../controllers/activityLogController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(verifyToken, authorize(ROLES.ADMIN));
router.get('/', listActivityLogs);

export default router;
