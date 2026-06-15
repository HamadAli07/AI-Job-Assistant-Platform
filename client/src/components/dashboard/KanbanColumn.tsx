import { useDroppable } from '@dnd-kit/core';
import { ApplicationCard } from './ApplicationCard';
import { cn } from '@/lib/utils';
import type { Application, ApplicationStage } from '@/types';

interface ColumnConfig {
  id: ApplicationStage;
  label: string;
  accent: string;     // border + dot color
  headerBg: string;   // header band
  bodyBg: string;     // column body background
  countBg: string;    // count pill background
}

interface Props {
  column: ColumnConfig;
  applications: Application[];
}

export function KanbanColumn({ column, applications }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div className="flex w-[280px] flex-shrink-0 flex-col">
      {/* ── Column header ── */}
      <div className={cn(
        'mb-2 flex items-center justify-between rounded-xl px-3.5 py-2.5',
        column.headerBg,
      )}>
        <div className="flex items-center gap-2.5">
          <span className={cn('h-2 w-2 rounded-full flex-shrink-0', column.accent)} />
          <span className="text-[13px] font-semibold text-ink">{column.label}</span>
        </div>
        <span className={cn(
          'inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold',
          column.countBg,
        )}>
          {applications.length}
        </span>
      </div>

      {/* ── Drop zone ── */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-[520px] flex-1 flex-col gap-2 rounded-xl border-2 border-dashed p-2 transition-all duration-200',
          isOver
            ? 'border-brand/60 bg-info-bg/40 scale-[1.01]'
            : cn('border-edge/60', column.bodyBg),
        )}
      >
        {applications.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12">
            <div className={cn('h-8 w-8 rounded-full opacity-20', column.accent.replace('bg-', 'bg-'))} />
            <p className="text-[11.5px] text-ink-tertiary">Drop cards here</p>
          </div>
        ) : (
          applications.map((app) => (
            <ApplicationCard key={app._id} application={app} />
          ))
        )}
      </div>
    </div>
  );
}
