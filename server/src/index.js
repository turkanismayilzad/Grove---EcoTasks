import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { getRedis } from './config/redis.js';
import { register, httpRequestDuration } from './config/metrics.js';
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import problemRoutes from './routes/problems.js';
import userRoutes from './routes/users.js';
import postRoutes from './routes/posts.js';
import notificationRoutes from './routes/notifications.js';
import wheelRoutes from './routes/wheel.js';
import leaderboardRoutes from './routes/leaderboard.js';
import chatRoutes from './routes/chat.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
// Photos are sent as data URLs — allow large JSON bodies.
app.use(express.json({ limit: '12mb' }));

app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path;
    end({ method: req.method, route, status_code: res.statusCode });
  });
  next();
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'grove-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/wheel', wheelRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/chat', chatRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server xətası' });
});

const PORT = process.env.PORT || 4000;

connectDB()
  .then(() => {
    getRedis();
    app.listen(PORT, () => console.log(`🌿 Grove API listening on :${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
