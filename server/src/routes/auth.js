import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken, auth } from '../middleware/auth.js';
import { isAllowedImage, IMAGE_ERROR } from '../lib/image.js';
import { sendOtpEmail } from '../lib/mailer.js';

const router = Router();

// Username: letters/digits/underscore only — no special characters or spaces.
const USERNAME_RE = /^[a-z0-9_]+$/;
// Phone: optional leading country code (+), digits only otherwise.
const PHONE_RE = /^\+?[0-9]{4,15}$/;
// Email: simple sanity check (something@something.tld).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateEmail(email) {
  if (!email) return 'E-poçt tələb olunur';
  if (!EMAIL_RE.test(email)) return 'E-poçt düzgün deyil';
  return null;
}

function validateUsername(username) {
  if (!username) return 'İstifadəçi adı tələb olunur';
  if (!USERNAME_RE.test(username.toLowerCase())) return 'İstifadəçi adında yalnız hərf, rəqəm və alt xətt (_) ola bilər';
  return null;
}

// Min 8 chars and at least one uppercase letter or one special character.
function validatePassword(password) {
  if (!password || password.length < 8) return 'Şifrə ən azı 8 simvol olmalıdır';
  if (!/[A-Z]/.test(password) && !/[^A-Za-z0-9]/.test(password)) {
    return 'Şifrədə ən azı 1 böyük hərf və ya 1 xüsusi işarə olmalıdır';
  }
  return null;
}

function validatePhone(phone) {
  if (!phone) return null; // optional
  if (!PHONE_RE.test(phone)) return 'Telefon nömrəsi yalnız rəqəmlərdən (və ölkə kodu üçün +) ibarət ola bilər';
  return null;
}

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, phone } = req.body;
    const uErr = validateUsername(username);
    if (uErr) return res.status(400).json({ error: uErr });
    const eErr = validateEmail(email);
    if (eErr) return res.status(400).json({ error: eErr });
    const pErr = validatePassword(password);
    if (pErr) return res.status(400).json({ error: pErr });
    const phErr = validatePhone(phone); // phone stays optional
    if (phErr) return res.status(400).json({ error: phErr });

    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Bu istifadəçi adı artıq mövcuddur' });
    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) return res.status(409).json({ error: 'Bu e-poçt artıq qeydiyyatdan keçib' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      passwordHash,
      phone: phone || '',
    });
    const token = signToken(user._id);
    res.status(201).json({ token, user: me(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Password recovery via email OTP ---
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;

// POST /api/auth/forgot-password { email } — send a 6-digit OTP to the email.
// Response is intentionally identical whether or not the account exists.
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const eErr = validateEmail(email);
    if (eErr) return res.status(400).json({ error: eErr });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
      user.resetOtpHash = await bcrypt.hash(otp, 10);
      user.resetOtpExpires = new Date(Date.now() + OTP_TTL_MS);
      user.resetOtpAttempts = 0;
      await user.save();
      await sendOtpEmail(user.email, otp);
    }
    res.json({ status: 'sent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-password { email, otp, newPassword }
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const pErr = validatePassword(newPassword);
    if (pErr) return res.status(400).json({ error: pErr });

    const user = await User.findOne({ email: (email || '').toLowerCase() });
    const invalid = () => res.status(400).json({ error: 'Kod yanlışdır və ya vaxtı bitib' });

    if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) return invalid();
    if (user.resetOtpAttempts >= OTP_MAX_ATTEMPTS) return invalid();

    const ok = await bcrypt.compare(String(otp || ''), user.resetOtpHash);
    if (!ok) {
      user.resetOtpAttempts += 1;
      await user.save();
      return invalid();
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.resetOtpAttempts = 0;
    await user.save();
    const token = signToken(user._id);
    res.json({ token, user: me(user) });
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
  const { bio, avatar, isPrivate, phone, username, password } = req.body;
  if (avatar !== undefined && !isAllowedImage(avatar)) return res.status(400).json({ error: IMAGE_ERROR });
  if (bio !== undefined) req.user.bio = bio;
  if (avatar !== undefined) req.user.avatar = avatar;

  if (phone !== undefined) {
    const phErr = validatePhone(phone);
    if (phErr) return res.status(400).json({ error: phErr });
    req.user.phone = phone;
  }

  if (username !== undefined && username.toLowerCase() !== req.user.username) {
    const uErr = validateUsername(username);
    if (uErr) return res.status(400).json({ error: uErr });
    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(409).json({ error: 'Bu istifadəçi adı artıq mövcuddur' });
    req.user.username = username.toLowerCase();
  }

  if (password !== undefined && password !== '') {
    const pErr = validatePassword(password);
    if (pErr) return res.status(400).json({ error: pErr });
    req.user.passwordHash = await bcrypt.hash(password, 10);
  }

  if (isPrivate !== undefined) req.user.isPrivate = isPrivate;
  await req.user.save();
  res.json({ user: me(req.user) });
});

// Full self view — includes private coins + phone
export function me(u) {
  return {
    id: u._id,
    username: u.username,
    email: u.email || '',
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
