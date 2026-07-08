import { Router } from 'express';
import { WHEELS, pickPrize } from '../data/tasks.js';
import PrizeRedemption from '../models/PrizeRedemption.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/wheel — wheel config (costs, prizes)
router.get('/', auth, (req, res) => {
  const wheels = Object.fromEntries(
    Object.entries(WHEELS).map(([key, w]) => [key, { name: w.name, color: w.color, cost: w.cost, prizes: w.prizes.map((p) => p.label) }])
  );
  res.json({ wheels, coins: req.user.coins });
});

// POST /api/wheel/:wheel/spin
router.post('/:wheel/spin', auth, async (req, res) => {
  const wheel = WHEELS[req.params.wheel];
  if (!wheel) return res.status(404).json({ error: 'Belə çarx yoxdur' });
  if (req.user.coins < wheel.cost) return res.status(400).json({ error: 'Kifayət qədər coin yoxdur' });

  req.user.coins -= wheel.cost;
  const prize = pickPrize(wheel.prizes);
  await req.user.save();
  await PrizeRedemption.create({ user: req.user._id, wheel: req.params.wheel, prize, coinCost: wheel.cost });

  // index of prize for the frontend animation
  const prizeIndex = wheel.prizes.findIndex((p) => p.label === prize);
  res.json({ prize, prizeIndex, coins: req.user.coins });
});

// GET /api/wheel/history
router.get('/history', auth, async (req, res) => {
  const history = await PrizeRedemption.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ history });
});

export default router;
