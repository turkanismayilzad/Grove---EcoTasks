import { Router } from 'express';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import { auth } from '../middleware/auth.js';
import { isAllowedImage, IMAGE_ERROR } from '../lib/image.js';

const router = Router();

// GET /api/posts — feed: self + people you follow
router.get('/', auth, async (req, res) => {
  const authorIds = [...req.user.following, req.user._id];
  const posts = await Post.find({ author: { $in: authorIds } })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('author', 'username avatar')
    .populate('comments.author', 'username avatar');
  res.json({ posts: posts.map((p) => shape(p, req.user._id)) });
});

// POST /api/posts { text, image }
router.post('/', auth, async (req, res) => {
  const { text, image } = req.body;
  if (!text && !image) return res.status(400).json({ error: 'Mətn və ya şəkil tələb olunur' });
  if (!isAllowedImage(image)) return res.status(400).json({ error: IMAGE_ERROR });
  const post = await Post.create({ author: req.user._id, text: text || '', image: image || '' });
  await post.populate('author', 'username avatar');
  res.status(201).json({ post: shape(post, req.user._id) });
});

// PATCH /api/posts/:id { text, image } — edit own post
router.patch('/:id', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Paylaşım tapılmadı' });
  if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'İcazə yoxdur' });
  const { text, image } = req.body;
  if (image !== undefined && !isAllowedImage(image)) return res.status(400).json({ error: IMAGE_ERROR });
  if (text !== undefined) post.text = text;
  if (image !== undefined) post.image = image;
  if (!post.text && !post.image) return res.status(400).json({ error: 'Mətn və ya şəkil tələb olunur' });
  await post.save();
  await post.populate('author', 'username avatar');
  await post.populate('comments.author', 'username avatar');
  res.json({ post: shape(post, req.user._id) });
});

// DELETE /api/posts/:id — only own posts
router.delete('/:id', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Paylaşım tapılmadı' });
  if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'İcazə yoxdur' });
  await post.deleteOne();
  res.json({ status: 'deleted' });
});

// POST /api/posts/:id/leaf — toggle 🍃
router.post('/:id/leaf', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Paylaşım tapılmadı' });
  const has = post.leaves.some((l) => String(l) === String(req.user._id));
  if (has) {
    post.leaves = post.leaves.filter((l) => String(l) !== String(req.user._id));
  } else {
    post.leaves.push(req.user._id);
    if (String(post.author) !== String(req.user._id)) {
      await Notification.create({
        user: post.author,
        type: 'leaf',
        from: req.user._id,
        message: `${req.user.username} paylaşımına 🍃 verdi`,
        relatedId: post._id,
      });
    }
  }
  await post.save();
  res.json({ leafCount: post.leaves.length, leafed: !has });
});

// POST /api/posts/:id/comment { text }
router.post('/:id/comment', auth, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Şərh boş ola bilməz' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Paylaşım tapılmadı' });
  post.comments.push({ author: req.user._id, text });
  await post.save();
  if (String(post.author) !== String(req.user._id)) {
    await Notification.create({
      user: post.author,
      type: 'comment',
      from: req.user._id,
      message: `${req.user.username} paylaşımına şərh yazdı`,
      relatedId: post._id,
    });
  }
  await post.populate('comments.author', 'username avatar');
  res.json({ post: shape(post, req.user._id) });
});

function shape(p, viewerId) {
  return {
    id: p._id,
    author: p.author,
    text: p.text,
    image: p.image,
    leafCount: p.leaves.length,
    leafed: p.leaves.some((l) => String(l) === String(viewerId)),
    comments: p.comments,
    createdAt: p.createdAt,
  };
}

export default router;
