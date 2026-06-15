import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import * as Sentry from '@sentry/node';
import { corsOptions } from './config/cors';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimiter';

// Route imports (added as phases are built)
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import jobRoutes from './routes/job.routes';
import proposalRoutes from './routes/proposal.routes';
import applicationRoutes from './routes/application.routes';

export function createApp() {
  const app = express();

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc:  ["'self'"],
          styleSrc:   ["'self'", "'unsafe-inline'"],
          imgSrc:     ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc:    ["'self'", 'https:', 'data:'],
          objectSrc:  ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false, // allow external image loads in dev
    }),
  );

  // Sentry request handler — must be first middleware, before routes
  Sentry.setupExpressErrorHandler(app);

  // Request logging (method url status response-time)
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  // CORS
  app.use(cors(corsOptions));

  // Body parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Cookie parsing
  app.use(cookieParser(env.COOKIE_SECRET));

  // Global rate limiter (per-route limiters applied on specific routes)
  app.use('/api', generalLimiter);

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/user', userRoutes);
  app.use('/api/v1/jobs', jobRoutes);
  app.use('/api/v1/proposals', proposalRoutes);
  app.use('/api/v1/applications', applicationRoutes);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'Route not found',
      errors: [],
      timestamp: new Date().toISOString(),
    });
  });

  // Global error handler — MUST be last
  app.use(errorHandler);

  return app;
}
