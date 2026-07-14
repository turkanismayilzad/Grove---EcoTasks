import { Router } from 'express';
import EcoProblem from '../models/EcoProblem.js';
import Notification from '../models/Notification.js';
import { auth } from '../middleware/auth.js';
import { isAllowedImage, IMAGE_ERROR } from '../lib/image.js';

const router = Router();

const SOLVE_POINTS = 1000;
const SOLVE_COINS = 200;

async function populated(id) {
  return EcoProblem.findById(id)
    .populate('reporter', 'username avatar')
    .populate('claimedBy', 'username avatar')
    .populate('resolvedBy', 'username avatar');
}

// GET /api/problems — all problems for the map
router.get('/', auth, async (req, res) => {
  const problems = await EcoProblem.find()
    .sort({ createdAt: -1 })
    .populate('reporter', 'username avatar')
    .populate('claimedBy', 'username avatar')
    .populate('resolvedBy', 'username avatar');
  res.json({ problems });
});

// POST /api/problems { title, description, photo, lat, lng }
router.post('/', auth, async (req, res) => {
  const { title, description, photo, lat, lng } = req.body;
  if (!title || !photo || lat == null || lng == null) {
    return res.status(400).json({ error: 'Başlıq, foto və koordinat tələb olunur' });
  }
  if (!isAllowedImage(photo)) return res.status(400).json({ error: IMAGE_ERROR });
  const problem = await EcoProblem.create({
    title,
    description: description || '',
    photo,
    lat,
    lng,
    reporter: req.user._id,
  });
  res.status(201).json({ problem: await populated(problem._id) });
});

// POST /api/problems/:id/claim — take a problem into progress
router.post('/:id/claim', auth, async (req, res) => {
  const problem = await EcoProblem.findById(req.params.id);
  if (!problem) return res.status(404).json({ error: 'Problem tapılmadı' });
  if (problem.status !== 'open') return res.status(409).json({ error: 'Bu problem artıq götürülüb və ya həll edilib' });

  problem.status = 'in_progress';
  problem.claimedBy = req.user._id;
  await problem.save();

  if (String(problem.reporter) !== String(req.user._id)) {
    await Notification.create({
      user: problem.reporter,
      type: 'problem_claimed',
      from: req.user._id,
      message: `${req.user.username} "${problem.title}" problemini icraya götürdü`,
      relatedId: problem._id,
    });
  }
  res.json({ problem: await populated(problem._id) });
});

// POST /api/problems/:id/resolve { resolvePhoto } — photo mandatory
router.post('/:id/resolve', auth, async (req, res) => {
  const { resolvePhoto } = req.body;
  if (!resolvePhoto) return res.status(400).json({ error: 'Həll fotosu mütləqdir — fotoşəkilsiz həll qəbul edilmir' });
  if (!isAllowedImage(resolvePhoto)) return res.status(400).json({ error: IMAGE_ERROR });

  const problem = await EcoProblem.findById(req.params.id);
  if (!problem) return res.status(404).json({ error: 'Problem tapılmadı' });
  if (problem.status === 'resolved') return res.status(409).json({ error: 'Problem artıq həll edilib' });

  problem.status = 'resolved';
  problem.resolvedBy = req.user._id;
  problem.resolvePhoto = resolvePhoto;
  if (!problem.claimedBy) problem.claimedBy = req.user._id;
  await problem.save();

  req.user.points += SOLVE_POINTS;
  req.user.coins += SOLVE_COINS;
  req.user.problemsSolved += 1;
  await req.user.save();

  if (String(problem.reporter) !== String(req.user._id)) {
    await Notification.create({
      user: problem.reporter,
      type: 'problem_resolved',
      from: req.user._id,
      message: `${req.user.username} "${problem.title}" problemini həll etdi 🎉`,
      relatedId: problem._id,
    });
  }
  res.json({
    problem: await populated(problem._id),
    earned: { points: SOLVE_POINTS, coins: SOLVE_COINS },
    balance: { points: req.user.points, coins: req.user.coins },
  });
});

export default router;
