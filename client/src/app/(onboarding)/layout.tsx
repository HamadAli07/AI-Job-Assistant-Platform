'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
    } else if (user?.isOnboarded) {
      router.replace('/jobs');
    }
  }, [isAuthenticated, isLoading, user, router]);

  // Show nothing while hydrating or redirecting
  if (isLoading || !isAuthenticated || user?.isOnboarded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0720]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-violet-400" />
      </div>
    );
  }

  return <>{children}</>;
}
