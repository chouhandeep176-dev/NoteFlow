import { Router } from 'express';
import {
  createTemplate,
  deleteTemplate,
  listTemplates,
} from '../controllers/templatesController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listTemplates);
router.post('/', createTemplate);
router.delete('/:id', deleteTemplate);

export default router;
