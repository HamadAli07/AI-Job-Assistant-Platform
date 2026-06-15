'use client';

import { ReactNode, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

interface OnboardingShellProps {
  /** 0–100 fill for the progress bar. Pass 0 on welcome screen (no bar shown). */
  progress: number;
  /** Current step number (1-based) for the "Step X of Y" label. 0 = welcome. */
  stepNumber: number;
  totalSteps: number;
  children: ReactNode;
}

/** Derives up-to-2-letter initials from a full name. */
function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');
}

export function OnboardingShell({
  progress,
  stepNumber,
  totalSteps,
  children,
}: OnboardingShellProps) {
  const router    = useRouter();
  const user      = useAuthStore((s) => s.user);
  const logout    = useAuthStore((s) => s.logout);
  const openModal = useUiStore((s) => s.openModal);

  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark,   setIsDark]   = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);

  const fullName = user?.profile.fullName ?? '';
  const initials = getInitials(fullName) || '?';


  // ── Close dropdown on outside click ───────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    openModal('confirm', {
      title:        'Sign out',
      message:      'Are you sure you want to sign out?',
      confirmLabel: 'Sign out',
      cancelLabel:  'Cancel',
      variant:      'danger',
      icon:         'logout',
      onConfirm:    async () => {
        await logout();
        router.replace('/login');
      },
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080618]">

      {/* ── Animated background gradient ── */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B0720] via-[#180B42] to-[#080F1E]" />

      {/* ── Floating orbs ── */}
      <div
        className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] animate-float-orb rounded-full bg-violet-600/25 blur-[100px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -right-32 h-[450px] w-[450px] animate-float-orb-2 rounded-full bg-indigo-600/20 blur-[90px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-1/3 left-1/4 h-[350px] w-[350px] animate-float-orb-3 rounded-full bg-fuchsia-700/15 blur-[80px]"
        aria-hidden="true"
      />

      {/* ── Subtle grid overlay ── */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
        aria-hidden="true"
      />

      
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">

        {/* User avatar + dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="User menu"
            aria-expanded={menuOpen}
            aria-haspopup="true"
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] pl-1 pr-2.5 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/[0.10]"
          >
            {/* Avatar circle */}
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[10px] font-bold leading-none text-white shadow-sm shadow-violet-500/40">
              {initials}
            </div>
            <ChevronDown
              className={`h-3 w-3 text-white/40 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
              strokeWidth={2}
            />
          </button>

          {/* Dropdown panel */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 overflow-hidden rounded-xl border border-white/[0.10] bg-[#0e0828]/95 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl">
              {/* Inner top edge glow */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

              {/* User info */}
              <div className="border-b border-white/[0.07] px-4 py-3">
                <p className="truncate text-[13px] font-semibold text-white/90">
                  {fullName || 'User'}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-white/35">
                  {user?.email}
                </p>
              </div>

              {/* Menu items */}
              <div className="p-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-white/55 transition-colors duration-150 hover:bg-red-500/10 hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.75} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Card ── */}
      <div className="relative z-10 flex min-h-screen items-center justify-center p-4 py-8">
        <div className="w-full max-w-lg">

          {/* Card header: logo + step counter */}
          <div className="mb-4 flex items-center justify-between px-1">
            {/* Logo mark */}
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/30">
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path
                    d="M10 2L3 7v6l7 5 7-5V7L10 2z"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10 12a2 2 0 100-4 2 2 0 000 4z"
                    fill="white"
                    fillOpacity="0.9"
                  />
                </svg>
              </div>
              <span className="font-display text-sm font-bold tracking-tight text-white">
                JobAI
              </span>
            </div>

            {/* Step counter (hidden on welcome) */}
            {stepNumber > 0 && (
              <span className="text-caption text-white/40">
                Step {stepNumber} of {totalSteps}
              </span>
            )}
          </div>

          {/* Progress bar (hidden on welcome + complete) */}
          {progress > 0 && progress < 100 && (
            <div className="mb-5 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {/* Glass card */}
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.10] bg-white/[0.06] shadow-[0_25px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl">
            {/* Inner top edge glow */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            <div className="p-8">
              {children}
            </div>
          </div>

          {/* Bottom fine print */}
          <p className="mt-4 text-center text-[11px] text-white/25">
            Your data is private and never shared without your consent.
          </p>
        </div>
      </div>
    </div>
  );
}
