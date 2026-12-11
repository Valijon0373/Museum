import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env.js';
import { query } from './db/pool.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { ensureUploadDirs } from './middleware/upload.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { journalRouter } from './modules/journal/journal.routes.js';
import { museumRouter } from './modules/museum/museum.routes.js';
import { seoRouter } from './modules/seo/seo.routes.js';
import { PUBLIC_BUCKETS, storageRouter } from './modules/storage/storage.routes.js';
import { tourismRouter } from './modules/tourism/tourism.routes.js';

export function createApp() {
  ensureUploadDirs();
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }
  app.use('/api', generalLimiter);

  // Serve ONLY public storage buckets statically; `article-submissions` is strictly private!
  for (const bucket of PUBLIC_BUCKETS) {
    app.use(
      `/uploads/${bucket}`,
      express.static(path.join(env.uploadDir, bucket), {
        fallthrough: false,
        index: false,
        maxAge: '7d',
      })
    );
  }

  // Healthcheck
  app.get('/api/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'disconnected' });
    }
  });

  // SEO endpoints
  app.use('/', seoRouter);

  // Domain API routers
  app.use('/api/auth', authRouter);
  app.use('/api/storage', storageRouter);
  app.use('/api/museum', museumRouter);
  app.use('/api/journal', journalRouter);
  app.use('/api/tourism', tourismRouter);
  app.use('/api/admin', adminRouter);

  // 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}
