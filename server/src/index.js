import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';

import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import problemRoutes from './routes/problems.js';
import userRoutes from './routes/users.js';
import postRoutes from './routes/posts.js';
import notificationRoutes from './routes/notifications.js';
import wheelRoutes from './routes/wheel.js';
import leaderboardRoutes from './routes/leaderboard.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
// Photos are sent as data URLs — allow large JSON bodies.
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'grove-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/wheel', wheelRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server xətası' });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`🌿 Grove API listening on :${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
