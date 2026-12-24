import { Router } from 'express';
import { getPagesPlaceholder } from '../controllers/pagesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getPagesPlaceholder);

export default router;
