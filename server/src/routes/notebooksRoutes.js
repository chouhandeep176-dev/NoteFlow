import { Router } from 'express';
import {
  createNotebook,
  getNotebookById,
  listNotebooks,
} from '../controllers/notebooksController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listNotebooks);
router.post('/', createNotebook);
router.get('/:id', getNotebookById);

export default router;
