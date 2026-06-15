'use client';

import Link from 'next/link';
import { MapPin, Clock, Banknote, ArrowRight } from 'lucide-react';
import { MatchScoreBadge } from './MatchScoreBadge';
import type { JobWithScore, JobSource } from '@/types';

interface Props {
  job: JobWithScore;
}

const JOB_TYPE_LABELS: Record<string, string> = {
  full_time:  'Full-time',
  part_time:  'Part-time',
  contract:   'Contract',
  internship: 'Internship',
  unknown:    '',
};

const SOURCE_CONFIG: Record<JobSource, { label: string; className: string }> = {
  adzuna:    { label: 'Adzuna',    className: 'bg-sky-50/80 text-sky-600 border-sky-200/80 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-900/50' },
  remotive:  { label: 'Remotive',  className: 'bg-emerald-50/80 text-emerald-600 border-emerald-200/80 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50' },
  themuse:   { label: 'The Muse',  className: 'bg-orange-50/80 text-orange-600 border-orange-200/80 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-900/50' },
  arbeitnow: { label: 'Arbeitnow', className: 'bg-violet-50/80 text-violet-600 border-violet-200/80 dark:bg-violet-950/30 dark:text-violet-400 dark:border-violet-900/50' },
};

function formatSalary(salary: JobWithScore['salary']): string | null {
  if (!salary.min && !salary.max) return null;
  const fmt = (n: number) =>
    n >= 1000 ? `${salary.currency} ${(n / 1000).toFixed(0)}k` : `${salary.currency} ${n}`;
  if (salary.min && salary.max) return `${fmt(salary.min)} – ${fmt(salary.max)}`;
  if (salary.min) return `From ${fmt(salary.min)}`;
  return `Up to ${fmt(salary.max!)}`;
}

function getInitial(job: JobWithScore): string {
  return (job.company ?? job.title).charAt(0).toUpperCase();
}

function getAvatarGradient(char: string): string {
  const code = char.charCodeAt(0);
  const gradients = [
    'linear-gradient(135deg, #7622d7, #460078)',
    'linear-gradient(135deg, #5b21b6, #3b0764)',
    'linear-gradient(135deg, #0369a1, #0c4a6e)',
    'linear-gradient(135deg, #0f766e, #134e4a)',
    'linear-gradient(135deg, #b45309, #92400e)',
    'linear-gradient(135deg, #be185d, #9d174d)',
    'linear-gradient(135deg, #15803d, #14532d)',
    'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
  ];
  return gradients[code % gradients.length];
}

export function JobCard({ job }: Props) {
  const salaryStr    = formatSalary(job.salary);
  const jobTypeLabel = JOB_TYPE_LABELS[job.jobType] || '';
  const initial      = getInitial(job);
  const avatarGrad   = getAvatarGradient(initial);

  return (
    <Link
      href={`/jobs/${job._id}`}
      className={[
        'group relative block rounded-xl border border-edge bg-canvas p-4',
        'transition-all duration-200 cursor-pointer',
        // Hover: lift + brand border + glow ring
        'hover:border-brand/30 hover:-translate-y-px',
        'hover:shadow-[0_4px_16px_rgb(0_0_0/0.07),0_0_0_1px_rgb(var(--color-brand-rgb)/0.18)]',
        // Dark mode
        'dark:bg-surface',
        'dark:hover:border-brand/35',
        'dark:hover:shadow-[0_8px_32px_rgb(0_0_0/0.45),0_0_0_1px_rgb(var(--color-brand-rgb)/0.25),0_0_20px_rgb(var(--color-brand-rgb)/0.07)]',
      ].join(' ')}
    >
      {/* Top row: avatar + title/company + match score */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {/* Company avatar */}
          <div
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-[13px] font-bold text-white shadow-sm"
            style={{ background: avatarGrad }}
          >
            {initial}
          </div>

          <div className="min-w-0 pt-px">
            <h3 className="truncate text-[13.5px] font-semibold text-ink transition-colors duration-150 group-hover:text-brand leading-snug">
              {job.title}
            </h3>
            <p className="truncate text-[12.5px] text-ink-secondary mt-0.5">
              {job.company ?? 'Company not listed'}
            </p>
          </div>
        </div>

        <MatchScoreBadge score={job.matchScore} label={job.matchLabel} size="sm" />
      </div>

      {/* Meta row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {job.location && (
          <span className="flex items-center gap-1 text-[11.5px] text-ink-tertiary">
            <MapPin className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
            {job.location}
          </span>
        )}
        {salaryStr && (
          <span className="flex items-center gap-1 text-[11.5px] text-ink-tertiary">
            <Banknote className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
            {salaryStr}
          </span>
        )}
        {job.postedAt && (
          <span className="flex items-center gap-1 text-[11.5px] text-ink-tertiary">
            <Clock className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
            {new Date(job.postedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </span>
        )}
        {/* Badges */}
        {job.remoteAllowed && (
          <span className="rounded-badge bg-info-bg px-2 py-0.5 text-[11px] font-semibold text-brand">
            Remote
          </span>
        )}
        {jobTypeLabel && (
          <span className="rounded-badge border border-edge px-2 py-0.5 text-[11px] text-ink-secondary">
            {jobTypeLabel}
          </span>
        )}
        {job.source && SOURCE_CONFIG[job.source] && (
          <span className={`rounded-badge border px-2 py-0.5 text-[11px] font-medium ${SOURCE_CONFIG[job.source].className}`}>
            {SOURCE_CONFIG[job.source].label}
          </span>
        )}
      </div>

      {/* Matched skills */}
      {job.matchDetails.matchedSkills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {job.matchDetails.matchedSkills.slice(0, 6).map((skill) => (
            <span
              key={skill}
              className="rounded-badge bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
            >
              {skill}
            </span>
          ))}
          {job.matchDetails.matchedSkills.length > 6 && (
            <span className="rounded-badge border border-edge px-2 py-0.5 text-[11px] text-ink-tertiary">
              +{job.matchDetails.matchedSkills.length - 6}
            </span>
          )}
        </div>
      )}

      {/* Bottom row */}
      <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-edge/60">
        <span className="text-[11.5px] text-ink-tertiary">
          {job.matchDetails.missingSkills.length > 0
            ? `${job.matchDetails.missingSkills.length} skills gap`
            : '✓ Strong profile match'}
        </span>
        <span className="flex items-center gap-0.5 text-[11.5px] font-semibold text-brand opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-1">
          View details
          <ArrowRight className="h-3 w-3" strokeWidth={2} />
        </span>
      </div>
    </Link>
  );
}
