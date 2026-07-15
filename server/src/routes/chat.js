import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { askOpenAI } from '../config/openai.js';

const router = Router();

router.post('/', auth, async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'The message field is required' });
    }

    const reply = await askOpenAI([
      {
        role: 'system',
        content:
          'You are the assistant chatbot for Grove, an eco-friendly task and habit platform. Give users short, helpful answers about eco-tasks, sustainable habits, and environmental topics. Always respond in English.',
      },
      { role: 'user', content: message.trim() },
    ]);

    res.json({ reply });
  } catch (err) {
    next(err);
  }
});

export default router;
