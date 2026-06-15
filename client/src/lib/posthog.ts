/**
 * PostHog analytics — singleton wrapper.
 *
 * Import `posthog` (the raw SDK) only here.  Every other file should import
 * from this module so initialisation is always done first and tree-shaking
 * stays clean.
 *
 * Safe to call server-side — all functions guard with `typeof window`.
 */
import posthogJs from 'posthog-js';

// ── Typed event catalogue ──────────────────────────────────────────────────────

export type PostHogEvent =
  // Auth
  | 'user_registered'
  | 'user_logged_in'
  | 'user_logged_out'
  // Jobs
  | 'job_searched'
  | 'job_viewed'
  | 'job_saved'
  // Proposals
  | 'proposal_generated'
  | 'proposal_regenerated'
  | 'proposal_copied'
  | 'proposal_edited'
  // Applications / Kanban
  | 'application_stage_changed'
  // Profile
  | 'profile_updated'
  | 'resume_uploaded'
  // Errors
  | 'api_error'
  | 'client_error';

// ── Initialisation ─────────────────────────────────────────────────────────────

const KEY  = process.env.NEXT_PUBLIC_POSTHOG_KEY  ?? '';
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

export function initPostHog(): void {
  if (typeof window === 'undefined' || !KEY) return;
  // Guard against double-init (React StrictMode double-invoke)
  if (posthogJs.__loaded) return;

  posthogJs.init(KEY, {
    api_host: HOST,
    person_profiles: 'identified_only',  // only create profiles for identified users
    capture_pageview: false,              // handled manually in PostHogProvider
    capture_pageleave: true,
    autocapture: false,                   // we capture everything intentionally
    disable_session_recording: false,
    loaded: (ph) => {
      // Opt out of capturing in local development so test data stays clean
      if (process.env.NODE_ENV === 'development') {
        ph.opt_out_capturing();
      }
    },
  });
}

// ── Core helpers ───────────────────────────────────────────────────────────────

export function capture(
  event: PostHogEvent,
  properties?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  posthogJs.capture(event, properties);
}

/**
 * Call after a successful login / registration so all subsequent events are
 * attributed to this user in PostHog.
 */
export function identifyUser(
  userId: string,
  traits?: Record<string, unknown>,
): void {
  if (typeof window === 'undefined') return;
  posthogJs.identify(userId, traits);
}

/**
 * Call on logout — dissociates the browser session from the user identity.
 */
export function resetUser(): void {
  if (typeof window === 'undefined') return;
  posthogJs.reset();
}

/**
 * Manually track a page view (used by PostHogProvider on route changes).
 */
export function capturePageView(url: string): void {
  if (typeof window === 'undefined') return;
  posthogJs.capture('$pageview', { $current_url: url });
}
