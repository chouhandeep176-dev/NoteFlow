import { Router } from 'express';
import authRoutes from './authRoutes.js';
import notebooksRoutes from './notebooksRoutes.js';
import pagesRoutes from './pagesRoutes.js';
import aiRoutes from './aiRoutes.js';
import templatesRoutes from './templatesRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'NoteFlow API is running',
  });
});

router.use('/auth', authRoutes);
router.use('/notebooks', notebooksRoutes);
router.use('/pages', pagesRoutes);
router.use('/ai', aiRoutes);
router.use('/templates', templatesRoutes);

export default router;
