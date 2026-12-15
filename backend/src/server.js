import fs from 'node:fs';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase, prisma } from './db.js';
import { connectRedis, disconnectRedis, isRedisAvailable } from './redis.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import departmentRoutes from './routes/departments.js';
import courseRoutes from './routes/courses.js';
import discountRoutes from './routes/discounts.js';
import leadRoutes from './routes/leads.js';
import settingsRoutes from './routes/settings.js';
import dashboardRoutes from './routes/dashboard.js';
import uploadRoutes from './routes/uploads.js';
import publicRoutes from './routes/public.js';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

const allowedOrigins = new Set(
  [config.adminOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8080', 'http://127.0.0.1:8080'].filter(
    (origin) => origin && origin !== '*',
  ),
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.adminOrigin === '*' || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS: origin not allowed'));
    },
  }),
);

app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));

app.get('/api/health', async (_req, res) => {
  let database = 'down';
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'up';
  } catch {
    /* ignore */
  }
  res.json({ ok: true, database, redis: isRedisAvailable() ? 'up' : 'down' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/discounts', discountRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/public', publicRoutes);

if (fs.existsSync(config.publicDir)) {
  app.use(express.static(config.publicDir, { extensions: ['html'] }));
} else {
  console.warn(`[server] public site directory not found: ${config.publicDir}`);
}

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  connectRedis();
  await connectDatabase();
  console.log('[server] database connected');

  const server = app.listen(config.port, () => {
    console.log(`[server] listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close();
    await disconnectRedis();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[server] failed to start', err);
  process.exit(1);
});
