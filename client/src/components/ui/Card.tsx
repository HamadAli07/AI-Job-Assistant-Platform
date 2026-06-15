import { cn } from '@/lib/utils';

interface CardProps {
  className?: string;
  children: React.ReactNode;
  padding?: boolean;
  hover?: boolean;
}

export function Card({ className, children, padding = true, hover = false }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-edge bg-canvas',
        padding && 'p-5',
        hover && 'cursor-pointer transition-shadow duration-200 hover:shadow-subtle',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <h3 className={cn('text-body-lg font-semibold text-ink', className)}>{children}</h3>
  );
}

export function CardDescription({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p className={cn('text-body text-ink-secondary', className)}>{children}</p>
  );
}
