import { Router } from 'express';
import {
  createConversation,
  deleteConversation,
  executeQuickAction,
  getAiStatus,
  getConversationMessages,
  listConversations,
  sendConversationMessage,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/status', getAiStatus);
router.get('/conversations', listConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:id', getConversationMessages);
router.delete('/conversations/:id', deleteConversation);
router.post('/conversations/:id/messages', sendConversationMessage);
router.post('/quick-action', executeQuickAction);

export default router;
