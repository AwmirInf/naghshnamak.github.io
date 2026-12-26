import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { loadDb, saveDb, all } from './lib/store.js';
import { seedAll } from './seed.js';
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
import studentRoutes from './routes/students.js';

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
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ریت‌لیمیت سراسری روی کل API؛ لاگین و ثبت درخواست سقف‌های سخت‌گیرانه‌تری توی روت‌های خودشون دارن
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.API_RATE_LIMIT || 300),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تعداد درخواست‌ها بیش از حد مجاز است، چند لحظه دیگر دوباره تلاش کنید' },
});
app.use('/api', apiLimiter);

// فایل‌های هش‌دار بیلد Vite (assets) برای همیشه کش می‌شن؛ index.html همیشه تازه
function staticCacheHeaders(res, filePath) {
  if (filePath.includes(`${path.sep}assets${path.sep}`)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (filePath.endsWith('index.html')) {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));
// عکس‌های استاتیک سایت (پوشه web) زیر /site-images در دسترس فرانت‌اند
app.use('/site-images', express.static(config.publicDir, { maxAge: '7d', index: false }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'json', cache: 'memory' });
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
app.use('/api/student', studentRoutes);

// پنل مدیریت زیر /admin (خروجی بیلد Vite با base=/admin/)
const adminIndex = path.join(config.adminDir, 'index.html');
if (fs.existsSync(adminIndex)) {
  app.use(
    '/admin',
    express.static(config.adminDir, {
      index: false,
      setHeaders: staticCacheHeaders,
    }),
  );
  app.get(['/admin', '/admin/*'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(adminIndex);
  });
} else {
  console.warn(`[server] admin build not found: ${config.adminDir}`);
}

// سایت عمومی در ریشه؛ اگر بیلدش نباشه، نسخه استاتیک قدیمی (web) سرو می‌شه
const siteIndex = path.join(config.siteDir, 'index.html');
if (fs.existsSync(siteIndex)) {
  app.use(
    express.static(config.siteDir, {
      index: false,
      setHeaders: staticCacheHeaders,
    }),
  );
  const spaFallback = (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(siteIndex);
  };
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/admin') ||
      req.path.startsWith('/uploads') ||
      req.path.startsWith('/site-images')
    ) {
      return next();
    }
    return spaFallback(req, res);
  });
} else if (fs.existsSync(config.publicDir)) {
  console.warn(`[server] site build not found (${config.siteDir}), serving legacy static site`);
  app.use(express.static(config.publicDir, { extensions: ['html'] }));
} else {
  console.warn(`[server] no public site found (site build or legacy www)`);
}

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  const { isNew } = await loadDb();
  if (isNew) {
    console.log('[server] new json database, seeding initial data...');
    await seedAll();
  }
  console.log(
    `[server] json database loaded (${all('courses').length} courses, ${all('leads').length} leads)`,
  );

  const server = app.listen(config.port, () => {
    console.log(`[server] listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close();
    await saveDb().catch(() => {});
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[server] failed to start', err);
  process.exit(1);
});
