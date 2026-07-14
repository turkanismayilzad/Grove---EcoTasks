import { Router } from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import { auth } from '../middleware/auth.js';

const router = Router();

// GET /api/users/search?q=
router.get('/search', auth, async (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ users: [] });
  const users = await User.find({ username: { $regex: q, $options: 'i' } }).limit(20);
  res.json({ users: users.map((u) => u.publicProfile()) });
});

// GET /api/users/:username — profile; posts hidden for private accounts unless follower
router.get('/:username', auth, async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase() });
  if (!user) return res.status(404).json({ error: 'İstifadəçi tapılmadı' });

  const viewerId = String(req.user._id);
  const isSelf = viewerId === String(user._id);
  const isFollower = user.followers.some((f) => String(f) === viewerId);
  const canSee = isSelf || !user.isPrivate || isFollower;

  const relationship = {
    isSelf,
    isFollowing: req.user.following.some((f) => String(f) === String(user._id)),
    requested: user.followRequests.some((r) => String(r) === viewerId),
  };

  let posts = [];
  if (canSee) {
    posts = await Post.find({ author: user._id }).sort({ createdAt: -1 }).populate('author', 'username avatar');
  }
  // Phone is private — only ever returned to the account owner.
  res.json({ profile: { ...user.publicProfile(canSee), phone: isSelf ? user.phone : '' }, posts, relationship });
});

// POST /api/users/:id/follow — follow or send request
router.post('/:id/follow', auth, async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'İstifadəçi tapılmadı' });
  if (String(target._id) === String(req.user._id)) return res.status(400).json({ error: 'Özünü izləyə bilməzsən' });

  const alreadyFollowing = req.user.following.some((f) => String(f) === String(target._id));
  if (alreadyFollowing) return res.status(409).json({ error: 'Artıq izləyirsən' });

  if (target.isPrivate) {
    if (!target.followRequests.some((r) => String(r) === String(req.user._id))) {
      target.followRequests.push(req.user._id);
      await target.save();
      await Notification.create({
        user: target._id,
        type: 'follow_request',
        from: req.user._id,
        message: `${req.user.username} sənə izləmə istəyi göndərdi`,
        relatedId: req.user._id,
      });
    }
    return res.json({ status: 'requested' });
  }

  target.followers.push(req.user._id);
  req.user.following.push(target._id);
  await target.save();
  await req.user.save();
  await Notification.create({
    user: target._id,
    type: 'new_follower',
    from: req.user._id,
    message: `${req.user.username} səni izləməyə başladı`,
    relatedId: req.user._id,
  });
  res.json({ status: 'following' });
});

// POST /api/users/:id/unfollow
router.post('/:id/unfollow', auth, async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'İstifadəçi tapılmadı' });
  target.followers = target.followers.filter((f) => String(f) !== String(req.user._id));
  req.user.following = req.user.following.filter((f) => String(f) !== String(target._id));
  await target.save();
  await req.user.save();
  res.json({ status: 'unfollowed' });
});

// POST /api/users/requests/:requesterId/accept
router.post('/requests/:requesterId/accept', auth, async (req, res) => {
  const requesterId = req.params.requesterId;
  if (!req.user.followRequests.some((r) => String(r) === requesterId)) {
    return res.status(404).json({ error: 'İstək tapılmadı' });
  }
  const requester = await User.findById(requesterId);
  req.user.followRequests = req.user.followRequests.filter((r) => String(r) !== requesterId);
  req.user.followers.push(requesterId);
  requester.following.push(req.user._id);
  await req.user.save();
  await requester.save();
  await Notification.create({
    user: requester._id,
    type: 'new_follower',
    from: req.user._id,
    message: `${req.user.username} izləmə istəyini qəbul etdi`,
    relatedId: req.user._id,
  });
  res.json({ status: 'accepted' });
});

// POST /api/users/requests/:requesterId/reject
router.post('/requests/:requesterId/reject', auth, async (req, res) => {
  req.user.followRequests = req.user.followRequests.filter((r) => String(r) !== req.params.requesterId);
  await req.user.save();
  res.json({ status: 'rejected' });
});

export default router;
