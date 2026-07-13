import { Router } from 'express';
import { ECO_TASKS } from '../data/tasks.js';
import TaskCompletion from '../models/TaskCompletion.js';
import { auth } from '../middleware/auth.js';
import { isAllowedImage, IMAGE_ERROR } from '../lib/image.js';

const router = Router();

function today() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

// Deterministic daily selection of 5 tasks based on the date.
function dailyTasks(dayStr) {
  const seed = dayStr.replace(/-/g, '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const start = seed % ECO_TASKS.length;
  const picked = [];
  for (let i = 0; i < 5; i++) {
    picked.push(ECO_TASKS[(start + i * 3) % ECO_TASKS.length]);
  }
  return picked;
}

// GET /api/tasks/today — the 5 tasks for today + which the user already did
router.get('/today', auth, async (req, res) => {
  const day = today();
  const tasks = dailyTasks(day);
  const done = await TaskCompletion.find({ user: req.user._id, day }).select('taskId');
  const doneIds = new Set(done.map((d) => d.taskId));
  res.json({
    day,
    tasks: tasks.map((t) => ({ ...t, completed: doneIds.has(t.id) })),
  });
});

// POST /api/tasks/:taskId/complete { photo }
router.post('/:taskId/complete', auth, async (req, res) => {
  const day = today();
  const task = dailyTasks(day).find((t) => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Bu tapşırıq bu gün üçün aktiv deyil' });
  const { photo } = req.body;
  if (!photo) return res.status(400).json({ error: 'Foto təsdiqi mütləqdir' });
  if (!isAllowedImage(photo)) return res.status(400).json({ error: IMAGE_ERROR });

  try {
    await TaskCompletion.create({
      user: req.user._id,
      taskId: task.id,
      day,
      photo,
      points: task.points,
      coins: task.coins,
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Bu tapşırığı bu gün artıq yerinə yetirmisən' });
    throw err;
  }

  req.user.points += task.points;
  req.user.coins += task.coins;
  req.user.tasksCompleted += 1;
  await req.user.save();

  res.json({ points: req.user.points, coins: req.user.coins, earned: { points: task.points, coins: task.coins } });
});

// GET /api/tasks/calendar — days this month with at least one completion (streak calendar)
router.get('/calendar', auth, async (req, res) => {
  const month = today().slice(0, 7); // YYYY-MM
  const rows = await TaskCompletion.find({ user: req.user._id, day: { $regex: `^${month}` } }).select('day');
  res.json({ month, days: [...new Set(rows.map((r) => r.day))] });
});

export default router;
