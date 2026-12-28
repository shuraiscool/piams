import { Router } from 'express';
import { globalSearch } from '../controllers/searchController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

router.get('/', verifyToken, globalSearch);

export default router;
