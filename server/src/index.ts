import './config/env'; // validate env first — fail fast
import { initSentry } from './config/sentry'; // must be before any other imports
initSentry();
import { connectDB } from './config/db';
import { createApp } from './app';
import { env } from './config/env';

async function main() {
  await connectDB();

  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`[server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

main().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
