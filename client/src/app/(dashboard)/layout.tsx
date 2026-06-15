'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { Sidebar } from '@/components/layout/Sidebar';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const mobileMenuOpen  = useUiStore((s) => s.mobileMenuOpen);
  const closeMobileMenu = useUiStore((s) => s.closeMobileMenu);
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
    } else if (user && !user.isOnboarded) {
      router.replace('/onboarding');
    }
  }, [isAuthenticated, isLoading, user, router]);

  if (isLoading || !isAuthenticated || (user && !user.isOnboarded)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas dark:bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="relative h-6 w-6">
            <div className="absolute inset-0 animate-spin rounded-full border-[1.5px] border-edge border-t-brand" />
          </div>
          <p className="text-[12px] text-ink-tertiary tracking-wide">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <Sidebar mobile onClose={closeMobileMenu} />
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <ErrorBoundary>{children}</ErrorBoundary>
      </div>
    </div>
  );
}
