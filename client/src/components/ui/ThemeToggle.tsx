'use client';

import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  };

  // Render a placeholder before mount so SSR doesn't flash
  if (!mounted) {
    return (
      <div
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-card text-ink-tertiary',
          className,
        )}
        aria-hidden
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-tertiary',
        'transition-all duration-150',
        'hover:bg-black/[0.05] hover:text-ink',
        'dark:hover:bg-white/[0.07] dark:hover:text-ink',
        className,
      )}
    >
      {isDark ? (
        <Sun  className="h-[15px] w-[15px]" strokeWidth={1.75} />
      ) : (
        <Moon className="h-[15px] w-[15px]" strokeWidth={1.75} />
      )}
    </button>
  );
}
