import * as Sentry from '@sentry/node';
import { env } from './env';

/**
 * Initialise Sentry for the Express server.
 *
 * Called once, as early as possible in index.ts (before connectDB / createApp).
 * Gracefully skips initialisation if SENTRY_DSN is not set so the server
 * starts normally in environments without a Sentry project configured.
 */
export function initSentry(): void {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    if (env.NODE_ENV !== 'test') {
      console.log('[sentry] SENTRY_DSN not set — error monitoring disabled');
    }
    return;
  }

  Sentry.init({
    dsn,
    environment: env.NODE_ENV,

    // Capture 100 % of transactions in development; 10 % in production
    // to stay within the free-tier transaction quota.
    tracesSampleRate: env.NODE_ENV === 'production' ? 0.1 : 1.0,

    // Don't send PII (email addresses etc.) automatically
    sendDefaultPii: false,
  });

  console.log(`[sentry] Initialised (env=${env.NODE_ENV})`);
}
