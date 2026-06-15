'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

interface NavLinkProps {
  href: string;
  icon: React.ElementType;
  children: React.ReactNode;
  exact?: boolean;
  onClick?: () => void;
}

export function NavLink({ href, icon: Icon, children, exact = false, onClick }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(href + '/') || pathname.startsWith(href + '?');

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-body font-medium',
        'transition-all duration-150 cursor-pointer select-none',
        isActive
          ? 'nav-active-bg text-brand dark:text-brand'
          : 'text-ink-secondary hover:text-ink hover:bg-black/[0.03] dark:hover:bg-white/[0.04] dark:hover:text-ink',
      )}
    >
      {/* Active left-edge accent — 3px, rounded right end */}
      {isActive && (
        <span className="absolute left-0 inset-y-1.5 w-[3px] rounded-r-full bg-brand shadow-[0_0_8px_rgb(var(--color-brand-rgb)/0.6)]" />
      )}

      <Icon
        className={cn(
          'h-[15px] w-[15px] flex-shrink-0 transition-all duration-150',
          isActive
            ? 'text-brand'
            : 'text-ink-tertiary group-hover:text-ink-secondary',
        )}
        strokeWidth={isActive ? 2 : 1.75}
      />

      <span className={cn(
        'text-[13.5px] leading-none',
        isActive ? 'font-semibold' : 'font-medium',
      )}>
        {children}
      </span>
    </Link>
  );
}
