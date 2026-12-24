import { Router } from 'express';
import {
  getPageById,
  listPages,
  updatePage,
} from '../controllers/pagesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPages);
router.get('/:id', getPageById);
router.patch('/:id', updatePage);

export default router;
