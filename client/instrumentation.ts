/**
 * Next.js instrumentation entry point.
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 *
 * Error monitoring on the client side is handled by PostHog.
 * Sentry is used exclusively on the backend (server/src/).
 */
export async function register() {
  // No-op: frontend observability is handled by PostHog (lib/posthog.ts).
}
