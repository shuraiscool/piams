import { Router } from 'express';
import { body } from 'express-validator';
import {
  createComplaint,
  checkDuplicates,
  listComplaints,
  getComplaintById,
  trackByTicketId,
  verifyComplaint,
  rejectComplaint,
  assignComplaint,
  acceptTask,
  updateWorkerProgress,
  deleteComplaint,
} from '../controllers/complaintController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { handleValidation } from '../middleware/validate.js';
import {
  ASSET_CATEGORIES,
  ASSET_CONDITIONS,
  PRIORITY_LEVELS,
  ROLES,
  SEVERITY_LEVELS,
} from '../utils/constants.js';

const router = Router();

// Public ticket tracking endpoint (returns non-PII status summary)
router.get('/track/:ticketId', trackByTicketId);

// Duplicate detection preview for reporting form
router.get('/check-duplicates', verifyToken, checkDuplicates);

// List & view (role-scoped strictly inside controller)
router.get('/', verifyToken, listComplaints);
router.get('/:id', verifyToken, getComplaintById);

// Citizen (or Admin) can submit a new complaint
router.post(
  '/',
  verifyToken,
  authorize(ROLES.CITIZEN, ROLES.ADMIN),
  upload.array('images', 5),
  [
    body('title').trim().isLength({ min: 5, max: 160 }).withMessage('Issue title must be 5-160 characters.'),
    body('category').isIn(ASSET_CATEGORIES).withMessage('Please select a valid infrastructure category.'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 3000 })
      .withMessage('Description must be at least 10 characters.'),
    body('severity').optional().isIn(SEVERITY_LEVELS),
    body('location').trim().isLength({ min: 3, max: 250 }).withMessage('Location/address is required.'),
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
  ],
  handleValidation,
  createComplaint
);

// Admin actions
router.patch(
  '/:id/verify',
  verifyToken,
  authorize(ROLES.ADMIN),
  [body('priority').optional().isIn(PRIORITY_LEVELS)],
  handleValidation,
  verifyComplaint
);

router.patch(
  '/:id/reject',
  verifyToken,
  authorize(ROLES.ADMIN),
  [body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Rejection reason must be at least 5 characters.')],
  handleValidation,
  rejectComplaint
);

router.patch(
  '/:id/assign',
  verifyToken,
  authorize(ROLES.ADMIN),
  [
    body('workerId').isMongoId().withMessage('Please select a valid field worker.'),
    body('priority').optional().isIn(PRIORITY_LEVELS),
    body('deadline').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid deadline date.'),
  ],
  handleValidation,
  assignComplaint
);

// Field Worker actions
router.patch('/:id/accept', verifyToken, authorize(ROLES.WORKER), acceptTask);

router.patch(
  '/:id/progress',
  verifyToken,
  authorize(ROLES.WORKER, ROLES.ADMIN),
  upload.fields([
    { name: 'beforeImages', maxCount: 3 },
    { name: 'repairProof', maxCount: 4 },
  ]),
  [
    body('status').isIn(['In Progress', 'Resolved']).withMessage('Status must be In Progress or Resolved.'),
    body('conditionAfter').optional().isIn(ASSET_CONDITIONS),
  ],
  handleValidation,
  updateWorkerProgress
);

router.delete('/:id', verifyToken, authorize(ROLES.ADMIN), deleteComplaint);

export default router;
