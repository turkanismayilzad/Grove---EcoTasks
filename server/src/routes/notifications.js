import { Router } from 'express';
import Notification from '../models/Notification.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/notifications
router.get('/', auth, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('from', 'username avatar');
  const unread = notifications.filter((n) => !n.read).length;
  res.json({ notifications, unread });
});

// POST /api/notifications/read — mark all read
router.post('/read', auth, async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ status: 'ok' });
});

export default router;
