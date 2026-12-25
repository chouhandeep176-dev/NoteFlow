import { Router } from 'express';
import {
  archiveNotebook,
  createNotebook,
  getDashboardSummary,
  getNotebookById,
  listNotebooks,
  restoreNotebook,
  softDeleteNotebook,
  togglePinNotebook,
  unarchiveNotebook,
  updateNotebook,
} from '../controllers/notebooksController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listNotebooks);
router.get('/dashboard', getDashboardSummary);
router.post('/', createNotebook);
router.get('/:id', getNotebookById);
router.patch('/:id', updateNotebook);
router.delete('/:id', softDeleteNotebook);
router.patch('/:id/restore', restoreNotebook);
router.patch('/:id/archive', archiveNotebook);
router.patch('/:id/unarchive', unarchiveNotebook);
router.patch('/:id/pin', togglePinNotebook);

export default router;
