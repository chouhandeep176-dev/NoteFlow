import { Router } from 'express';
import {
  createPage,
  getPageById,
  listPages,
  updatePage,
} from '../controllers/pagesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPages);
router.post('/', createPage);
router.get('/:id', getPageById);
router.patch('/:id', updatePage);

export default router;
