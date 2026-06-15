import { CorsOptions } from 'cors';
import { env } from './env';

const ALLOWED_ORIGINS_DEV = /^http:\/\/localhost(:\d+)?$/;

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (server-to-server, curl)
    if (!origin) return callback(null, true);
    // In development allow any localhost port (dev server, Playwright, etc.)
    if (env.NODE_ENV !== 'production' && ALLOWED_ORIGINS_DEV.test(origin)) {
      return callback(null, true);
    }
    // In production only allow the configured client origin
    if (origin === env.CLIENT_ORIGIN) return callback(null, true);
    callback(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
