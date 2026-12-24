import { Router } from 'express';
import { getAiStatusPlaceholder } from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/status', requireAuth, getAiStatusPlaceholder);

export default router;
