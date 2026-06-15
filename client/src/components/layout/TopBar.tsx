'use client';

import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';

interface TopBarProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function TopBar({ title, description, actions, className }: TopBarProps) {
  const user           = useAuthStore((s) => s.user);
  const openMobileMenu = useUiStore((s) => s.openMobileMenu);

  const name     = user?.profile?.fullName ?? user?.email ?? '';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?';

  return (
    <header
      className={cn(
        // Layout
        'flex h-14 flex-shrink-0 items-center gap-3 px-4 md:px-5',
        // Glass morphism — content scrolls beneath this
        'topbar-glass',
        // Border
        'border-b border-edge/80',
        className,
      )}
    >
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={openMobileMenu}
        className="flex h-8 w-8 flex-shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-black/[0.05] hover:text-ink dark:hover:bg-white/[0.06] md:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-[17px] w-[17px]" strokeWidth={1.75} />
      </button>

      {/* Title + description */}
      <div className="flex flex-1 flex-col justify-center min-w-0">
        <h1
          className="text-[15px] font-bold tracking-[-0.3px] text-ink leading-tight truncate"
          style={{ fontFamily: 'var(--font-montserrat, Montserrat)' }}
        >
          {title}
        </h1>
        {description && (
          <p className="text-[11.5px] text-ink-tertiary leading-tight truncate mt-0.5">
            {description}
          </p>
        )}
      </div>

      {/* Right slot: actions → theme toggle → avatar */}
      <div className="flex flex-shrink-0 items-center gap-1.5">
        {actions && (
          <div className="flex items-center gap-1.5">
            {actions}
          </div>
        )}
        <div className="ml-0.5">
          <ThemeToggle />
        </div>

        {/* User avatar */}
        <div
          className="ml-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white select-none ring-2 ring-white/30 dark:ring-white/10 cursor-default shadow-btn-brand"
          style={{ background: 'linear-gradient(135deg, rgb(var(--color-brand-rgb)), #460078)' }}
          title={name}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
