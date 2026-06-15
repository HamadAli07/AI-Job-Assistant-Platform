'use client';

/**
 * PostHogProvider
 *
 * Responsibilities:
 *  1. Initialise PostHog once on client mount.
 *  2. Track page views on every Next.js client-side navigation.
 *  3. Identify the authenticated user so all events are attributed correctly.
 *
 * The <PageViewTracker> is split into its own component because
 * useSearchParams() requires a Suspense boundary in the App Router.
 */

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { initPostHog, capturePageView, identifyUser, resetUser } from '@/lib/posthog';
import { useAuthStore } from '@/store/authStore';

// ── Page-view tracker ─────────────────────────────────────────────────────────

function PageViewTracker() {
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const url = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : '');
    capturePageView(url);
  }, [pathname, searchParams]);

  return null;
}

// ── User identity sync ────────────────────────────────────────────────────────

function UserIdentitySync() {
  const user            = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated && user) {
      identifyUser(user._id, {
        email:      user.email,
        name:       user.profile?.fullName ?? user.email,
        desiredRole: user.profile?.desiredRole,
        createdAt:  user.createdAt,
      });
    } else if (!isAuthenticated) {
      // When the user logs out (or session expires) dissociate the identity
      resetUser();
    }
  }, [isAuthenticated, user]);

  return null;
}

// ── Root provider ─────────────────────────────────────────────────────────────

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    initPostHog();
  }, []);

  return (
    <>
      {/* Page views need Suspense because useSearchParams() suspends */}
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>

      {/* Identity sync reacts to auth state changes */}
      <UserIdentitySync />

      {children}
    </>
  );
}
