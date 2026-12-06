import { Router } from 'express';
import { getHealth, getModels, streamChat } from '../controllers/chatController.ts';
import { apiRateLimiter, chatRateLimiter } from '../middleware/rateLimiter.ts';
import { validateChatRequest } from '../middleware/validateRequest.ts';

const router = Router();

router.get('/health', apiRateLimiter, getHealth);
router.get('/models', apiRateLimiter, getModels);
router.post('/chat/stream', chatRateLimiter, validateChatRequest, streamChat);

export default router;
