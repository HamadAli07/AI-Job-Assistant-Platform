'use client';

import { Briefcase, FileText, LayoutList, User, LogOut, X, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NavLink } from './NavLink';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

const NAV = [
  { href: '/jobs',         icon: Briefcase,  label: 'Jobs'         },
  { href: '/proposals',    icon: FileText,   label: 'Proposals'    },
  { href: '/applications', icon: LayoutList, label: 'Applications' },
  { href: '/profile',      icon: User,       label: 'Profile'      },
];

interface Props {
  mobile?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobile = false, onClose }: Props) {
  const logout    = useAuthStore((s) => s.logout);
  const user      = useAuthStore((s) => s.user);
  const openModal = useUiStore((s) => s.openModal);
  const router    = useRouter();

  const name     = user?.profile?.fullName ?? user?.email ?? '';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?';

  const handleLogout = () => {
    openModal('confirm', {
      title:        'Sign out?',
      message:      'You will be signed out and returned to the login page.',
      confirmLabel: 'Sign out',
      cancelLabel:  'Cancel',
      variant:      'default',
      icon:         'logout',
      onConfirm:    async () => {
        try { await logout(); } catch { /* ignore */ }
        router.replace('/login');
      },
    });
  };

  const inner = (
    <aside className="flex h-full w-[232px] flex-shrink-0 flex-col bg-canvas dark:bg-canvas border-r border-edge">

      {/* ── Brand header ── */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-edge">
        {/* Logo mark */}
        <div className="flex items-center gap-2.5">
          {/* Icon mark */}
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient shadow-btn-brand">
            <Sparkles className="h-3.5 w-3.5 text-white" strokeWidth={2} />
          </div>
          <span
            className="text-[15px] font-bold tracking-tight text-ink"
            style={{ fontFamily: 'var(--font-montserrat, Montserrat)' }}
          >
            Job<span className="text-brand">AI</span>
          </span>
        </div>

        {mobile && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-tertiary hover:bg-black/[0.05] hover:text-ink transition-colors duration-150 cursor-pointer dark:hover:bg-white/[0.06]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav className="flex flex-1 flex-col overflow-y-auto px-2.5 py-3 gap-0.5">
        {NAV.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            icon={item.icon}
            onClick={mobile ? onClose : undefined}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* ── User footer ── */}
      <div className="border-t border-edge px-2.5 py-2.5">
        {user && (
          <div className="mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
            {/* Avatar */}
            <div
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-caption font-bold text-white shadow-btn-brand"
              style={{ background: 'linear-gradient(135deg, #7622d7, #460078)' }}
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-ink leading-tight">
                {user.profile?.fullName ?? user.email}
              </p>
              {user.profile?.fullName && (
                <p className="truncate text-[11px] text-ink-tertiary leading-tight mt-0.5">
                  {user.email}
                </p>
              )}
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-tertiary transition-all duration-150 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
        >
          <LogOut className="h-[14px] w-[14px] flex-shrink-0" strokeWidth={1.75} />
          Sign out
        </button>
      </div>
    </aside>
  );

  if (mobile) {
    return (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
          onKeyDown={(e) => e.key === 'Escape' && onClose?.()}
          role="button"
          tabIndex={-1}
          aria-label="Close menu"
        />
        {/* Drawer — slides in from left */}
        <div className="fixed inset-y-0 left-0 z-50 h-full shadow-2xl">
          {inner}
        </div>
      </>
    );
  }

  return inner;
}
