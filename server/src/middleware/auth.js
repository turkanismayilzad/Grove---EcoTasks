import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const SECRET = () => process.env.JWT_SECRET || 'grove-dev-secret-change-me';

export function signToken(userId) {
  return jwt.sign({ id: userId }, SECRET(), { expiresIn: '30d' });
}

export async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Token tələb olunur' });
    const payload = jwt.verify(token, SECRET());
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ error: 'İstifadəçi tapılmadı' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Yanlış və ya vaxtı keçmiş token' });
  }
}
