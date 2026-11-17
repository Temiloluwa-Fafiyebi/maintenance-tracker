import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './src/routes/auth.js';
import assetRoutes from './src/routes/assets.js';
import workOrderRoutes from './src/routes/workOrders.js';
import dataRoutes from './src/routes/data.js';
import { requireAdmin } from './src/middleware/requireAdmin.js';
import { errorHandler } from './src/middleware/errorHandler.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const windowMs = 15 * 60 * 1000;

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  app.use('/api', rateLimit({ windowMs, limit: 300, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth/login', rateLimit({
    windowMs, limit: 10, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again in a few minutes.' }
  }));

  app.use('/api/auth', authRoutes);
  app.use('/api/assets', requireAdmin, assetRoutes);
  app.use('/api/work-orders', requireAdmin, workOrderRoutes);
  app.use('/api/data', requireAdmin, dataRoutes);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  app.use(express.static(path.join(dir, 'public'), { extensions: ['html'] }));
  app.use((req, res) => res.status(404).sendFile(path.join(dir, 'public', '404.html')));

  app.use(errorHandler);
  return app;
}
