import express from 'express';
import {
  startConversation,
  getConversations,
  getMessages,
  sendMessage,
} from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.post('/conversations', startConversation);
router.get('/conversations', getConversations);
router.get('/conversations/:conversationId', getMessages);
router.post('/messages', sendMessage);

export default router;
