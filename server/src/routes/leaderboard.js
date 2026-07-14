import { Router } from 'express';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { getRedis } from '../config/redis.js';

const router = Router();
const CACHE_KEY = 'leaderboard:top200';
const CACHE_TTL_SECONDS = 60;

// GET /api/leaderboard — all users ranked by ⭐ points
router.get('/', auth, async (req, res) => {
  const redis = getRedis();
  let ranked;

  const cached = await redis.get(CACHE_KEY).catch((err) => {
    console.warn(`Redis GET failed, falling back to Mongo: ${err.message}`);
    return null;
  });

  if (cached) {
    console.log('📦 leaderboard: cache HIT');
    ranked = JSON.parse(cached);
  } else {
    console.log('📦 leaderboard: cache MISS (querying Mongo)');
    const users = await User.find().sort({ points: -1 }).limit(200);
    ranked = users.map((u, i) => ({ rank: i + 1, ...u.publicProfile() }));

    redis.set(CACHE_KEY, JSON.stringify(ranked), 'EX', CACHE_TTL_SECONDS).catch((err) => {
      console.warn(`Redis SET failed: ${err.message}`);
    });
  }

  const myIndex = ranked.findIndex((u) => String(u.id) === String(req.user._id));
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const ahead = myIndex > 0 ? ranked[myIndex - 1].points - req.user.points : 0;

  res.json({ leaderboard: ranked, me: { rank: myRank, points: req.user.points, pointsBehind: ahead } });
});

export default router;
