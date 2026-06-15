import { cn } from '@/lib/utils';

type BadgeVariant = 'info' | 'success' | 'warning' | 'error' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

const variants: Record<BadgeVariant, string> = {
  info:    'bg-info-bg text-brand-accent',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-amber-50 text-amber-700',
  error:   'bg-red-50 text-red-700',
  neutral: 'bg-black/[0.05] text-ink-secondary',
};

export function Badge({ variant = 'info', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-badge px-2.5 py-0.5 text-caption font-medium',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
