import { Router } from 'express';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/leaderboard — all users ranked by ⭐ points
router.get('/', auth, async (req, res) => {
  const users = await User.find().sort({ points: -1 }).limit(200);
  const ranked = users.map((u, i) => ({ rank: i + 1, ...u.publicProfile() }));

  const myIndex = users.findIndex((u) => String(u._id) === String(req.user._id));
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const ahead = myIndex > 0 ? users[myIndex - 1].points - req.user.points : 0;

  res.json({ leaderboard: ranked, me: { rank: myRank, points: req.user.points, pointsBehind: ahead } });
});

export default router;
