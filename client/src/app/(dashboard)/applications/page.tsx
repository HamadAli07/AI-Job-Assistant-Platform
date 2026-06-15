'use client';

import { useEffect } from 'react';
import { LayoutList, Briefcase, Clock, CheckCircle, XCircle, Star } from 'lucide-react';
import { TopBar } from '@/components/layout/TopBar';
import { KanbanBoard } from '@/components/dashboard/KanbanBoard';
import { useApplicationStore } from '@/store/applicationStore';
import type { ApplicationStage } from '@/types';

// ─── Stage colours for stat pills ─────────────────────────────────────────────
const STAGE_META: Record<ApplicationStage, { label: string; cls: string }> = {
  saved:     { label: 'Saved',     cls: 'bg-surface border-edge text-ink-secondary' },
  applied:   { label: 'Applied',   cls: 'bg-info-bg/60 border-brand/20 text-brand' },
  interview: { label: 'Interview', cls: 'bg-amber-50 border-amber-200/60 text-amber-700 dark:bg-amber-950/30 dark:border-amber-900/40 dark:text-amber-300' },
  offered:   { label: 'Offered',   cls: 'bg-emerald-50 border-emerald-200/60 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/40 dark:text-emerald-300' },
  rejected:  { label: 'Rejected',  cls: 'bg-red-50 border-red-200/60 text-red-600 dark:bg-red-950/30 dark:border-red-900/40 dark:text-red-400' },
};

// ─── Skeleton columns ─────────────────────────────────────────────────────────
function KanbanSkeleton() {
  return (
    <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="w-[280px] flex-shrink-0">
          <div className="mb-2 h-10 animate-pulse rounded-xl bg-edge/40" />
          <div className="flex min-h-[520px] flex-col gap-2 rounded-xl border-2 border-dashed border-edge/40 p-2">
            {Array.from({ length: i < 2 ? 2 : 1 }).map((_, j) => (
              <div key={j} className="h-24 animate-pulse rounded-xl bg-edge/30" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ApplicationsPage() {
  const { applications, isLoading, fetchApplications } = useApplicationStore();

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalCount = Object.values(applications).reduce((sum, arr) => sum + arr.length, 0);

  const stageCounts = (Object.keys(STAGE_META) as ApplicationStage[]).map((stage) => ({
    stage,
    count: applications[stage]?.length ?? 0,
    ...STAGE_META[stage],
  }));

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar
        title="Applications"
        description={isLoading ? 'Loading your pipeline…' : `${totalCount} application${totalCount !== 1 ? 's' : ''} in your pipeline`}
      />

      <div className="flex-1 overflow-auto">
        <div className="min-h-full px-6 py-6">

          {/* ── Stage summary pills ── */}
          {!isLoading && totalCount > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {stageCounts.filter((s) => s.count > 0).map(({ stage, label, cls, count }) => (
                <span key={stage} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold ${cls}`}>
                  {count} {label}
                </span>
              ))}
            </div>
          )}

          {/* ── Empty state ── */}
          {!isLoading && totalCount === 0 && (
            <div className="flex flex-col items-center gap-5 py-28 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-info-bg">
                <LayoutList className="h-9 w-9 text-brand" strokeWidth={1.5} />
                <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white shadow-btn-brand">
                  0
                </span>
              </div>
              <div>
                <p className="text-[15px] font-semibold text-ink">No applications yet</p>
                <p className="mt-1.5 max-w-[260px] text-[13px] text-ink-tertiary leading-relaxed">
                  Save jobs from the Jobs page to start tracking your applications here.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 text-[12px] text-ink-tertiary">
                {[
                  { icon: Briefcase, text: 'Save jobs to track' },
                  { icon: Clock,     text: 'Log interview dates' },
                  { icon: Star,      text: 'Monitor your offers' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-1.5 rounded-full border border-edge px-3 py-1.5">
                    <Icon className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
                    {text}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Skeleton ── */}
          {isLoading && <KanbanSkeleton />}

          {/* ── Kanban board ── */}
          {!isLoading && totalCount > 0 && <KanbanBoard />}

        </div>
      </div>
    </div>
  );
}
