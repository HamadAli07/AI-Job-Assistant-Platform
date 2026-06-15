import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger';
export type ButtonSize    = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  asChild?: boolean;
}

// Base — common to every variant
const base =
  'inline-flex items-center justify-center gap-1.5 font-semibold select-none cursor-pointer ' +
  'transition-all duration-200 ' +
  'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/[0.2] ' +
  'disabled:cursor-not-allowed disabled:opacity-50 ' +
  'active:scale-[0.97]';

const variants: Record<ButtonVariant, string> = {
  // Gradient violet primary — luxe treatment
  primary:
    'bg-brand-gradient text-white rounded-btn ' +
    'shadow-btn-brand ' +
    'hover:shadow-btn-brand-hover hover:brightness-[1.08] ' +
    'dark:shadow-btn-brand dark:hover:shadow-btn-brand-hover',

  // Ghost — minimal, no bg, subtle hover
  ghost:
    'bg-transparent text-ink-secondary rounded-md ' +
    'hover:bg-black/[0.05] hover:text-ink ' +
    'dark:hover:bg-white/[0.06] dark:hover:text-ink',

  // Outlined — clean border, fills on hover
  outline:
    'bg-canvas text-ink border border-edge rounded-md ' +
    'hover:border-brand/40 hover:bg-info-bg hover:text-brand ' +
    'dark:bg-surface dark:hover:bg-info-bg dark:hover:border-brand/40 dark:hover:text-brand',

  // Danger — red fill
  danger:
    'bg-red-600 text-white rounded-btn shadow-sm ' +
    'hover:bg-red-700 hover:shadow-md',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8  px-3   text-[12.5px] gap-1.5',
  md: 'h-9  px-4.5 text-body',
  lg: 'h-11 px-6   text-body-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" />
          {children}
        </>
      ) : (
        children
      )}
    </button>
  ),
);

Button.displayName = 'Button';
