import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  href?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Force white text (e.g. on coloured backgrounds) */
  inverted?: boolean;
}

export function Logo({ href = '/', size = 'md', className, inverted = false }: LogoProps) {
  const sizeClasses = {
    sm: 'text-body-lg',
    md: 'text-subheading',
    lg: 'text-heading',
  };

  const content = (
    <span
      className={cn(
        sizeClasses[size],
        'font-black tracking-tight',
        inverted ? 'text-white' : 'text-ink',
        className,
      )}
      style={{ fontFamily: 'var(--font-montserrat, Montserrat)' }}
    >
      Job
      <span
        style={{ color: inverted ? '#94e022' : 'rgb(var(--color-brand-rgb))' }}
      >
        AI
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus-visible:outline-none">
      {content}
    </Link>
  );
}
