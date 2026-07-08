import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken, auth } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  try {
    const { username, password, phone } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'İstifadəçi adı və şifrə tələb olunur' });
    if (password.length < 6) return res.status(400).json({ error: 'Şifrə ən azı 6 simvol olmalıdır' });

    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Bu istifadəçi adı artıq mövcuddur' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username: username.toLowerCase(), passwordHash, phone: phone || '' });
    const token = signToken(user._id);
    res.status(201).json({ token, user: me(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username: (username || '').toLowerCase() });
    if (!user) return res.status(401).json({ error: 'İstifadəçi adı və ya şifrə yanlışdır' });
    const ok = await bcrypt.compare(password || '', user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'İstifadəçi adı və ya şifrə yanlışdır' });
    const token = signToken(user._id);
    res.json({ token, user: me(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', auth, async (req, res) => {
  res.json({ user: me(req.user) });
});

router.patch('/me', auth, async (req, res) => {
  const { bio, avatar, isPrivate, phone } = req.body;
  if (bio !== undefined) req.user.bio = bio;
  if (avatar !== undefined) req.user.avatar = avatar;
  if (phone !== undefined) req.user.phone = phone;
  if (isPrivate !== undefined) req.user.isPrivate = isPrivate;
  await req.user.save();
  res.json({ user: me(req.user) });
});

// Full self view — includes private coins + phone
export function me(u) {
  return {
    id: u._id,
    username: u.username,
    phone: u.phone,
    bio: u.bio,
    avatar: u.avatar,
    points: u.points,
    coins: u.coins, // private, only visible to self
    tier: u.tier(),
    isPrivate: u.isPrivate,
    problemsSolved: u.problemsSolved,
    tasksCompleted: u.tasksCompleted,
    followerCount: u.followers.length,
    followingCount: u.following.length,
    followRequestCount: u.followRequests.length,
  };
}

export default router;
