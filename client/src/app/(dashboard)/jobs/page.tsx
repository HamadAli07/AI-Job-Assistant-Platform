'use client';

import { useEffect, useCallback } from 'react';
import {
  SlidersHorizontal, Briefcase, Sparkles,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { TopBar }      from '@/components/layout/TopBar';
import { JobCard }     from '@/components/jobs/JobCard';
import { JobFilters }  from '@/components/jobs/JobFilters';
import { Button }      from '@/components/ui/Button';
import { useJobStore } from '@/store/jobStore';
import { useAuthStore } from '@/store/authStore';
import { useState }    from 'react';

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function JobCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-canvas p-4 dark:bg-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <div className="h-9 w-9 flex-shrink-0 animate-pulse rounded-lg bg-edge/60" />
          <div className="space-y-2 pt-0.5">
            <div className="h-3.5 w-44 animate-pulse rounded-md bg-edge/60" />
            <div className="h-3 w-28 animate-pulse rounded-md bg-edge/60" />
          </div>
        </div>
        <div className="h-6 w-16 animate-pulse rounded-full bg-edge/60" />
      </div>
      <div className="mt-3 flex gap-2">
        {[80, 96, 64].map((w) => (
          <div key={w} className="h-5 animate-pulse rounded-full bg-edge/50" style={{ width: w }} />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-edge/50 pt-2.5">
        <div className="h-3 w-24 animate-pulse rounded bg-edge/50" />
        <div className="h-3 w-16 animate-pulse rounded bg-edge/50" />
      </div>
    </div>
  );
}

// ─── Filter pill ──────────────────────────────────────────────────────────────

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-brand/25 bg-info-bg px-2.5 py-0.5 text-[12px] font-medium text-brand">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
      >
        <X className="h-3 w-3" strokeWidth={2.5} />
      </button>
    </span>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({
  icon: Icon, title, body, action,
}: {
  icon: React.ElementType;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-24 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-info-bg">
        <Icon className="h-7 w-7 text-brand" strokeWidth={1.5} />
        <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white shadow-btn-brand">
          AI
        </span>
      </div>
      <div>
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        <p className="mt-1.5 max-w-[260px] text-[13px] leading-relaxed text-ink-tertiary">{body}</p>
      </div>
      {action}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function JobsPage() {
  const {
    jobs, filters, isLoading, error,
    currentPage, totalCount,
    fetchJobs, fetchMatchedJobs, setFilter, clearFilters,
  } = useJobStore();

  const desiredRole = useAuthStore((s) => s.user?.profile?.desiredRole);

  const [showFilters, setShowFilters] = useState(false);
  const [hasLoaded,   setHasLoaded]   = useState(false);

  useEffect(() => {
    fetchJobs(undefined, 1).then(() => setHasLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = useCallback(() => {
    fetchJobs(undefined, 1).then(() => setHasLoaded(true));
  }, [fetchJobs]);

  const handleClearFilters = useCallback(async () => {
    clearFilters();
    await fetchJobs(undefined, 1);
    setHasLoaded(true);
    setShowFilters(false);
  }, [clearFilters, fetchJobs]);

  const handleShowMatched = useCallback(async () => {
    clearFilters();
    await fetchMatchedJobs();
    setHasLoaded(true);
  }, [clearFilters, fetchMatchedJobs]);

  const hasActiveFilters =
    filters.jobType !== '' || filters.remote || filters.sources.length > 0;

  const activeFilterCount = [
    filters.jobType !== '',
    filters.remote,
    filters.sources.length > 0,
  ].filter(Boolean).length;

  const displayedJobs = jobs.filter((job) => {
    if (filters.sources.length > 0 && !filters.sources.includes(job.source)) return false;
    if (filters.jobType && job.jobType !== filters.jobType) return false;
    return true;
  });

  const totalPages = Math.ceil(totalCount / 20);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar
        title="Jobs"
        description={`Matched to your profile${desiredRole ? ` · ${desiredRole}` : ''}`}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-6 py-5 space-y-4">

          {/* ── Toolbar ── */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">

              {/* Filter toggle */}
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={[
                  'relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-150',
                  showFilters
                    ? 'border-brand bg-info-bg text-brand dark:bg-info-bg/30'
                    : 'border-edge text-ink-secondary hover:border-brand/40 hover:bg-info-bg/40 hover:text-brand dark:hover:bg-info-bg/20',
                ].join(' ')}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                Filters
                {hasActiveFilters && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Active filter pills */}
              {hasActiveFilters && !showFilters && (
                <>
                  {filters.jobType && (
                    <FilterPill
                      label={filters.jobType.replace('_', '-')}
                      onRemove={() => { setFilter('jobType', ''); handleFilterChange(); }}
                    />
                  )}
                  {filters.remote && (
                    <FilterPill
                      label="Remote only"
                      onRemove={() => { setFilter('remote', false); handleFilterChange(); }}
                    />
                  )}
                  {filters.sources.length > 0 && (
                    <FilterPill
                      label={filters.sources.length === 1 ? filters.sources[0] : `${filters.sources.length} platforms`}
                      onRemove={() => setFilter('sources', [])}
                    />
                  )}
                </>
              )}
            </div>

            {/* AI match button */}
            <button
              type="button"
              onClick={handleShowMatched}
              disabled={isLoading}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-brand/30 bg-info-bg/50 px-3.5 text-[13px] font-semibold text-brand transition-all hover:bg-info-bg hover:border-brand/50 disabled:opacity-50 dark:bg-info-bg/20 dark:hover:bg-info-bg/30"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
              AI matched
            </button>
          </div>

          {/* ── Filter panel ── */}
          {showFilters && (
            <JobFilters
              onFilterChange={handleFilterChange}
              onClear={handleClearFilters}
            />
          )}

          {/* ── Results header ── */}
          {hasLoaded && !isLoading && displayedJobs.length > 0 && (
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] text-ink-tertiary">
                <span className="font-semibold text-ink">{displayedJobs.length}</span>
                {jobs.length !== displayedJobs.length && (
                  <span> of {jobs.length}</span>
                )}
                {' '}job{displayedJobs.length !== 1 ? 's' : ''} found
                {totalCount > 20 && (
                  <span> · page {currentPage} of {totalPages}</span>
                )}
              </p>
            </div>
          )}

          {/* ── Error ── */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-700
                            dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
              {error}
            </div>
          )}

          {/* ── Loading skeletons ── */}
          {isLoading && (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 6 }).map((_, i) => <JobCardSkeleton key={i} />)}
            </div>
          )}

          {/* ── Job list ── */}
          {!isLoading && displayedJobs.length > 0 && (
            <div className="flex flex-col gap-3">
              {displayedJobs.map((job) => <JobCard key={job._id} job={job} />)}
            </div>
          )}

          {/* ── Empty: before first load ── */}
          {!isLoading && !hasLoaded && (
            <EmptyState
              icon={Briefcase}
              title="Finding your matches"
              body="Loading jobs matched to your profile…"
            />
          )}

          {/* ── Empty: no results ── */}
          {!isLoading && hasLoaded && displayedJobs.length === 0 && !error && (
            <EmptyState
              icon={Briefcase}
              title="No jobs found"
              body="Try removing filters, or update your profile with more skills."
              action={
                <Button variant="outline" size="sm" onClick={handleClearFilters}>
                  Reset filters
                </Button>
              }
            />
          )}

          {/* ── Pagination ── */}
          {!isLoading && totalCount > 20 && (
            <div className="flex items-center justify-center gap-3 pb-6 pt-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => fetchJobs(undefined, currentPage - 1)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-edge px-3.5 text-[13px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                Prev
              </button>

              <span className="rounded-lg border border-edge bg-canvas px-4 py-2 text-[12.5px] font-semibold text-ink dark:bg-surface">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage * 20 >= totalCount}
                onClick={() => fetchJobs(undefined, currentPage + 1)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-edge px-3.5 text-[13px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
