import { Router } from 'express';
import { getNotebooksPlaceholder } from '../controllers/notebooksController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getNotebooksPlaceholder);

export default router;
