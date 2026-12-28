import { Router } from 'express';
import { body } from 'express-validator';
import {
  listUsers,
  listWorkers,
  createUser,
  updateUserStatus,
} from '../controllers/userController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(verifyToken, authorize(ROLES.ADMIN));

router.get('/', listUsers);
router.get('/workers', listWorkers);

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role').isIn(Object.values(ROLES)).withMessage('Invalid user role.'),
  ],
  handleValidation,
  createUser
);

router.patch('/:id', updateUserStatus);

export default router;
