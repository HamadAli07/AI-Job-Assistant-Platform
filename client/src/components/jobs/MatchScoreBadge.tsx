import { cn } from '@/lib/utils';
import type { MatchLabel } from '@/types';

interface Props {
  score: number;
  label: MatchLabel;
  size?: 'sm' | 'md';
}

const LABEL_CONFIG: Record<MatchLabel, { cls: string; dot: string }> = {
  Excellent: {
    cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/30 dark:text-emerald-400 dark:ring-emerald-800/40',
    dot: 'bg-emerald-500',
  },
  Good: {
    cls: 'bg-info-bg text-brand ring-1 ring-brand/20 dark:bg-info-bg dark:text-brand dark:ring-brand/25',
    dot: 'bg-brand',
  },
  Partial: {
    cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-950/30 dark:text-amber-400 dark:ring-amber-800/40',
    dot: 'bg-amber-500',
  },
  Low: {
    cls: 'bg-surface text-ink-tertiary ring-1 ring-edge dark:bg-surface dark:text-ink-tertiary dark:ring-edge',
    dot: 'bg-ink-tertiary',
  },
};

export function MatchScoreBadge({ score, label, size = 'md' }: Props) {
  const { cls, dot } = LABEL_CONFIG[label];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-badge font-semibold tabular-nums whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]',
        cls,
      )}
    >
      {/* Status dot */}
      <span className={cn('inline-block rounded-full flex-shrink-0', dot,
        size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2'
      )} />
      <span>{score}</span>
      <span className="opacity-40">·</span>
      <span>{label}</span>
    </span>
  );
}
