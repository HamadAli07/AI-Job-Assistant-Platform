'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  MapPin, Banknote, Clock, ExternalLink, ArrowLeft,
  Briefcase, CheckCircle2, XCircle, Sparkles, ChevronDown, ChevronUp,
} from 'lucide-react';
import { TopBar } from '@/components/layout/TopBar';
import { MatchScoreBadge } from '@/components/jobs/MatchScoreBadge';
import { ProposalGenerator } from '@/components/proposals/ProposalGenerator';
import { Button } from '@/components/ui/Button';
import { useUiStore } from '@/store/uiStore';
import { api } from '@/lib/api';
import type { JobWithScore, JobSource } from '@/types';

const JOB_TYPE_LABELS: Record<string, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  unknown: '',
};

const SOURCE_APPLY_LABELS: Record<JobSource, string> = {
  adzuna:    'Apply on Adzuna',
  remotive:  'Apply on Remotive',
  themuse:   'Apply on The Muse',
  arbeitnow: 'Apply on Arbeitnow',
};

// Deterministic gradient per company initial (same as JobCard)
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

export default function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const router = useRouter();
  const showToast = useUiStore((s) => s.showToast);

  const [job, setJob] = useState<JobWithScore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    api
      .get<{ data: JobWithScore }>(`/jobs/${jobId}`)
      .then(({ data }) => setJob(data.data))
      .catch(() => showToast('Failed to load job', 'error'))
      .finally(() => setIsLoading(false));
  }, [jobId, showToast]);

  const saveToTracker = async () => {
    if (!job) return;
    setIsSaving(true);
    try {
      await api.post('/applications', {
        jobId: job._id,
        jobSnapshot: {
          source:      job.source,
          sourceJobId: job.sourceJobId,
          adzunaId:    job.adzunaId, // kept for backward compat
          title:       job.title,
          company:     job.company,
          location:    job.location,
          salary:      job.salary,
          redirectUrl: job.redirectUrl,
          jobType:     job.jobType,
          tags:        job.tags,
        },
        matchScore: job.matchScore,
      });
      showToast('Saved to applications tracker', 'success');
      setIsSaved(true);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        showToast('This job is already in your tracker', 'info');
        setIsSaved(true);
      } else {
        showToast('Could not save job — please try again', 'error');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title="Job Details" />
        <div className="flex flex-1 items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-edge border-t-brand" />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title="Job Details" />
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-info-bg">
            <Briefcase className="h-7 w-7 text-brand" strokeWidth={1.5} />
          </div>
          <div className="text-center">
            <p className="text-body font-semibold text-ink">Job not found</p>
            <p className="mt-1 text-body text-ink-tertiary">This listing may have expired.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Go back
          </Button>
        </div>
      </div>
    );
  }

  const salaryStr = (() => {
    const { min, max, currency } = job.salary;
    const fmt = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(0)}k` : String(n);
    if (min && max) return `${currency} ${fmt(min)} – ${fmt(max)}`;
    if (min) return `${currency} ${fmt(min)}+`;
    if (max) return `Up to ${currency} ${fmt(max)}`;
    return null;
  })();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar
        title="Job Details"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const url = job.redirectUrl;
                if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
                  window.open(url, '_blank', 'noopener,noreferrer');
                }
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">{SOURCE_APPLY_LABELS[job.source] ?? 'Apply on Job Board'}</span>
            </Button>
            <Button
              size="sm"
              loading={isSaving}
              onClick={saveToTracker}
              disabled={isSaved}
              variant={isSaved ? 'outline' : 'primary'}
            >
              {isSaved ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Saved</span>
                </>
              ) : (
                <>
                  <Briefcase className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Save to tracker</span>
                </>
              )}
            </Button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-6 space-y-5">

          {/* Header card */}
          {(() => {
            const initial = (job.company ?? job.title).charAt(0).toUpperCase();
            const grad = getAvatarGradient(initial);
            return (
              <div className="overflow-hidden rounded-xl border border-edge bg-canvas shadow-subtle dark:bg-surface">
                {/* Top accent */}
                <div className="h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent" />
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl text-[20px] font-bold text-white shadow-sm"
                        style={{ background: grad }}
                      >
                        {initial}
                      </div>
                      <div>
                        <h1 className="text-[18px] font-bold text-ink leading-snug">{job.title}</h1>
                        <p className="mt-0.5 text-[13.5px] text-ink-secondary">{job.company ?? 'Company not listed'}</p>
                      </div>
                    </div>
                    <MatchScoreBadge score={job.matchScore} label={job.matchLabel} />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-secondary">
                    {job.location && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-ink-tertiary" strokeWidth={1.75} />
                        {job.location}
                      </span>
                    )}
                    {salaryStr && (
                      <span className="flex items-center gap-1.5">
                        <Banknote className="h-3.5 w-3.5 text-ink-tertiary" strokeWidth={1.75} />
                        {salaryStr} / yr
                      </span>
                    )}
                    {job.postedAt && (
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-ink-tertiary" strokeWidth={1.75} />
                        {new Date(job.postedAt).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'long', year: 'numeric',
                        })}
                      </span>
                    )}
                  </div>

                  {(() => {
                    const displayTags = job.tags.filter(tag => !/_jobs$/.test(tag));
                    return (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {job.remoteAllowed && (
                          <span className="rounded-full bg-info-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">Remote</span>
                        )}
                        {JOB_TYPE_LABELS[job.jobType] && (
                          <span className="rounded-full border border-edge px-2.5 py-0.5 text-[11.5px] text-ink-secondary">
                            {JOB_TYPE_LABELS[job.jobType]}
                          </span>
                        )}
                        {displayTags.map((tag) => (
                          <span key={tag} className="rounded-full border border-edge px-2.5 py-0.5 text-[11.5px] text-ink-tertiary">
                            {tag}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })()}

          {/* Skills match */}
          <div className="rounded-card border border-edge bg-canvas p-5 shadow-subtle dark:bg-surface">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-info-bg">
                <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
              </div>
              <h2 className="text-body font-semibold text-ink">Skills match</h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {job.matchDetails.matchedSkills.length > 0 && (
                <div>
                  <p className="mb-2.5 flex items-center gap-1.5 text-caption font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    You have · {job.matchDetails.matchedSkills.length}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.matchDetails.matchedSkills.map((s) => (
                      <span key={s} className="rounded-badge bg-emerald-50 px-2 py-0.5 text-caption font-medium text-emerald-700
                                                dark:bg-emerald-950/40 dark:text-emerald-300">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {job.matchDetails.missingSkills.length > 0 && (
                <div>
                  <p className="mb-2.5 flex items-center gap-1.5 text-caption font-semibold text-ink-tertiary">
                    <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Skills gap · {job.matchDetails.missingSkills.length}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {job.matchDetails.missingSkills.map((s) => (
                      <span key={s} className="rounded-badge border border-edge bg-surface px-2 py-0.5 text-caption text-ink-tertiary dark:bg-canvas/30">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {job.matchDetails.matchedSkills.length === 0 && job.matchDetails.missingSkills.length === 0 && (
                <p className="col-span-2 text-body text-ink-tertiary">No skill data available for this listing.</p>
              )}
            </div>
          </div>

          {/* Description */}
          {(() => {
            // Strip leading "Description " prefix (Adzuna artefact)
            const rawDesc = job.description ?? '';
            const cleanDesc = rawDesc.replace(/^Description\s+/i, '').trim();
            const PREVIEW_CHARS = 600;
            const isLong = cleanDesc.length > PREVIEW_CHARS;
            const visibleText = isLong && !descExpanded
              ? cleanDesc.slice(0, PREVIEW_CHARS).replace(/\s+\S+$/, '') + '…'
              : cleanDesc;

            return (
              <div className="rounded-card border border-edge bg-canvas p-5 shadow-subtle dark:bg-surface">
                <div className="mb-4 flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-info-bg">
                    <Briefcase className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
                  </div>
                  <h2 className="text-body font-semibold text-ink">Job description</h2>
                </div>
                <div className="text-body text-ink-secondary leading-relaxed whitespace-pre-wrap">
                  {visibleText}
                </div>
                {isLong && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded((v) => !v)}
                    className="mt-3 flex cursor-pointer items-center gap-1 text-caption font-semibold text-brand transition-colors hover:text-brand-accent"
                  >
                    {descExpanded ? (
                      <>Show less <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} /></>
                    ) : (
                      <>Read more <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} /></>
                    )}
                  </button>
                )}
              </div>
            );
          })()}

          {/* Proposal generator */}
          <ProposalGenerator jobId={job._id} jobTitle={job.title} />

        </div>
      </div>
    </div>
  );
}
