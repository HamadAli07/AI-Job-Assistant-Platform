'use client';

import { useJobStore, JobFilters as Filters } from '@/store/jobStore';
import type { JobSource } from '@/types';

interface Props {
  /** Called immediately when any filter value changes (auto-applies). */
  onFilterChange: () => void;
  /** Called when user clicks "Reset" — clears values then re-fetches AI matches. */
  onClear: () => void;
}

// ─── Source platform config ────────────────────────────────────────────────────

const SOURCE_OPTIONS: {
  value: JobSource;
  label: string;
  activeClass: string;
  inactiveClass: string;
}[] = [
  {
    value: 'adzuna',
    label: 'Adzuna',
    activeClass:   'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-700',
    inactiveClass: 'border-edge text-ink-tertiary hover:border-sky-300 hover:text-sky-600 dark:hover:border-sky-700 dark:hover:text-sky-400',
  },
  {
    value: 'remotive',
    label: 'Remotive',
    activeClass:   'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700',
    inactiveClass: 'border-edge text-ink-tertiary hover:border-emerald-300 hover:text-emerald-600 dark:hover:border-emerald-700 dark:hover:text-emerald-400',
  },
  {
    value: 'themuse',
    label: 'The Muse',
    activeClass:   'border-orange-400 bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-700',
    inactiveClass: 'border-edge text-ink-tertiary hover:border-orange-300 hover:text-orange-600 dark:hover:border-orange-700 dark:hover:text-orange-400',
  },
  {
    value: 'arbeitnow',
    label: 'Arbeitnow',
    activeClass:   'border-violet-400 bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-700',
    inactiveClass: 'border-edge text-ink-tertiary hover:border-violet-300 hover:text-violet-600 dark:hover:border-violet-700 dark:hover:text-violet-400',
  },
];

const JOB_TYPE_OPTIONS = [
  { value: '',           label: 'Any type'   },
  { value: 'full_time',  label: 'Full-time'  },
  { value: 'part_time',  label: 'Part-time'  },
  { value: 'contract',   label: 'Contract'   },
  { value: 'internship', label: 'Internship' },
];


export function JobFilters({ onFilterChange, onClear }: Props) {
  const { filters, setFilter } = useJobStore();

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleJobType = (val: Filters['jobType']) => {
    setFilter('jobType', val);
    onFilterChange();
  };

  const handleRemote = () => {
    setFilter('remote', !filters.remote);
    onFilterChange();
  };

  const toggleSource = (src: JobSource) => {
    const current = filters.sources;
    const next = current.includes(src)
      ? current.filter((s) => s !== src)
      : [...current, src];
    setFilter('sources', next);
    // Source filter is purely client-side — no re-fetch needed
  };

  // ── Active state ─────────────────────────────────────────────────────────────

  const isFiltered =
    filters.jobType !== '' ||
    filters.remote ||
    filters.sources.length > 0;

  const activeCount = [
    filters.jobType !== '',
    filters.remote,
    filters.sources.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="rounded-xl border border-brand/20 bg-canvas p-4 dark:bg-surface dark:border-brand/25 shadow-[0_1px_4px_rgb(var(--color-brand-rgb)/0.08)]">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[12.5px] font-semibold text-ink tracking-wide">
          Filters
          {isFiltered && (
            <span className="ml-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </p>
        {isFiltered && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer text-[12px] text-ink-tertiary transition-colors hover:text-brand"
          >
            Reset all
          </button>
        )}
      </div>

      {/* Single responsive row: Job type | Remote only | Platform */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">

        {/* Job type */}
        <div className="field sm:w-44 sm:shrink-0">
          <label className="field-label">Job type</label>
          <select
            value={filters.jobType}
            onChange={(e) => handleJobType(e.target.value as Filters['jobType'])}
            className="field-input"
          >
            {JOB_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Remote toggle */}
        <div className="field sm:w-40 sm:shrink-0">
          <label className="field-label">Remote only</label>
          <div className="flex h-9 items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={filters.remote}
              onClick={handleRemote}
              className={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/20
                ${filters.remote ? 'bg-brand' : 'bg-edge'}`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200
                  ${filters.remote ? 'translate-x-4' : 'translate-x-0.5'}`}
              />
            </button>
            <span className="text-caption text-ink-secondary">
              {filters.remote ? 'Remote jobs only' : 'All locations'}
            </span>
          </div>
        </div>

        {/* Platform / source pills */}
        <div className="field sm:flex-1 sm:min-w-0">
          <label className="field-label">Platform</label>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {SOURCE_OPTIONS.map((src) => {
              const isActive = filters.sources.includes(src.value);
              return (
                <button
                  key={src.value}
                  type="button"
                  onClick={() => toggleSource(src.value)}
                  className={`inline-flex cursor-pointer items-center rounded-badge border px-3 py-1 text-caption font-medium transition-all duration-150
                    ${isActive ? src.activeClass : src.inactiveClass}`}
                >
                  {src.label}
                  {isActive && (
                    <span className="ml-1.5 text-[10px] opacity-70">✓</span>
                  )}
                </button>
              );
            })}
            {filters.sources.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('sources', [])}
                className="inline-flex cursor-pointer items-center rounded-badge border border-edge px-3 py-1 text-caption text-ink-tertiary transition-colors hover:text-ink"
              >
                All
              </button>
            )}
          </div>
        </div>

      </div>

      <p className="mt-4 text-caption text-ink-tertiary">
        Job type &amp; remote apply immediately · Platform narrows visible results only
      </p>
    </div>
  );
}
