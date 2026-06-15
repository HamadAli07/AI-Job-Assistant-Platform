'use client';

import { useEffect, useState } from 'react';
import {
  Sparkles, Trash2, ExternalLink, FileText,
  ChevronDown, ChevronUp, Copy,
} from 'lucide-react';
import { TopBar } from '@/components/layout/TopBar';
import { CopyButton } from '@/components/proposals/CopyButton';
import { Button } from '@/components/ui/Button';
import { useUiStore } from '@/store/uiStore';
import { api } from '@/lib/api';
import type { Proposal } from '@/types';

// ─── Tone config ──────────────────────────────────────────────────────────────

const TONE_CONFIG: Record<string, { label: string; cls: string }> = {
  professional: {
    label: 'Professional',
    cls: 'bg-info-bg text-brand border border-brand/20 dark:bg-info-bg/30',
  },
  enthusiastic: {
    label: 'Enthusiastic',
    cls: 'bg-amber-50 text-amber-700 border border-amber-200/60 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/40',
  },
  concise: {
    label: 'Concise',
    cls: 'bg-surface text-ink-secondary border border-edge',
  },
};

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProposalSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-canvas p-5 dark:bg-surface">
      <div className="flex items-start gap-3">
        <div className="h-8 w-8 flex-shrink-0 animate-pulse rounded-lg bg-edge/60" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-48 animate-pulse rounded-md bg-edge/60" />
          <div className="h-3 w-32 animate-pulse rounded-md bg-edge/60" />
        </div>
        <div className="h-5 w-20 animate-pulse rounded-full bg-edge/60" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-full animate-pulse rounded bg-edge/40" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-edge/40" />
        <div className="h-3 w-full animate-pulse rounded bg-edge/40" />
        <div className="h-3 w-4/5 animate-pulse rounded bg-edge/40" />
      </div>
    </div>
  );
}

// ─── Proposal card ────────────────────────────────────────────────────────────

function ProposalCard({
  proposal,
  onDelete,
}: {
  proposal: Proposal;
  onDelete: (id: string) => void;
}) {
  const showToast  = useUiStore((s) => s.showToast);
  const openModal  = useUiStore((s) => s.openModal);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const displayContent = proposal.isEdited && proposal.editedContent
    ? proposal.editedContent
    : proposal.content;

  const toneConfig = TONE_CONFIG[proposal.tone] ?? TONE_CONFIG.concise;
  const wordCount  = proposal.wordCount ?? 0;

  const handleDelete = () => {
    openModal('confirm', {
      title:        'Delete proposal?',
      message:      'This cover letter will be permanently removed. This cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel:  'Cancel',
      variant:      'danger',
      icon:         'delete',
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          await api.delete(`/proposals/${proposal._id}`);
          onDelete(proposal._id);
          showToast('Proposal deleted', 'success');
        } catch {
          showToast('Could not delete proposal', 'error');
        } finally {
          setIsDeleting(false);
        }
      },
    });
  };

  return (
    <div className="group overflow-hidden rounded-xl border border-edge bg-canvas shadow-subtle
                    transition-all duration-150 hover:border-brand/20 hover:shadow-card
                    dark:bg-surface dark:hover:border-brand/25">

      {/* ── Top accent bar ── */}
      <div className="h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent" />

      {/* ── Card header ── */}
      <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg shadow-sm"
            style={{ background: 'linear-gradient(135deg, #7622d7, #460078)' }}>
            <Sparkles className="h-3.5 w-3.5 text-white" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[13.5px] font-semibold text-ink">
              {proposal.jobTitle ?? 'Unknown job'}
            </h3>
            <p className="mt-0.5 text-[11.5px] text-ink-tertiary">
              {proposal.jobCompany && <>{proposal.jobCompany} · </>}
              {wordCount} words
              {proposal.isEdited && ' · edited'}
              {proposal.copiedAt.length > 0 && ` · copied ${proposal.copiedAt.length}×`}
            </p>
          </div>
        </div>
        <span className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${toneConfig.cls}`}>
          {toneConfig.label}
        </span>
      </div>

      {/* ── Content preview ── */}
      <div className="mx-5 mb-1 rounded-xl border border-edge/70 bg-surface/60 px-4 py-3 dark:bg-canvas/30">
        <p className={`whitespace-pre-wrap text-[13px] text-ink-secondary leading-[1.75] ${isExpanded ? '' : 'line-clamp-4'}`}>
          {displayContent}
        </p>
      </div>

      {/* ── Expand toggle ── */}
      <div className="mx-5 mb-3">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-brand transition-colors hover:text-brand-accent"
        >
          {isExpanded
            ? <><ChevronUp className="h-3.5 w-3.5" strokeWidth={2} /> Show less</>
            : <><ChevronDown className="h-3.5 w-3.5" strokeWidth={2} /> Show full proposal</>
          }
        </button>
      </div>

      {/* ── Actions footer ── */}
      <div className="flex items-center justify-between gap-2 border-t border-edge/70 px-5 py-3">
        <div className="flex gap-2">
          <CopyButton proposalId={proposal._id} text={displayContent} />
          {proposal.jobRedirectUrl && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const url = proposal.jobRedirectUrl;
                if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
                  window.open(url, '_blank', 'noopener,noreferrer');
                }
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              Job posting
            </Button>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={isDeleting}
          onClick={handleDelete}
          className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          Delete
        </Button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProposalsPage() {
  const showToast = useUiStore((s) => s.showToast);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ data: Proposal[] }>('/proposals')
      .then(({ data }) => setProposals(data.data))
      .catch(() => showToast('Failed to load proposals', 'error'))
      .finally(() => setIsLoading(false));
  }, [showToast]);

  const handleDelete = (id: string) =>
    setProposals((prev) => prev.filter((p) => p._id !== id));

  const totalWords = proposals.reduce((sum, p) => {
    const c = p.isEdited && p.editedContent ? p.editedContent : p.content;
    return sum + (c?.split(/\s+/).length ?? 0);
  }, 0);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar
        title="Proposals"
        description="AI-generated cover letters for your applications"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-6 space-y-4">

          {/* ── Stats bar (once loaded) ── */}
          {!isLoading && proposals.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Proposals',     value: proposals.length },
                { label: 'Total words',   value: totalWords.toLocaleString() },
                { label: 'Copied',        value: proposals.reduce((s, p) => s + p.copiedAt.length, 0) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-edge bg-canvas px-4 py-3 dark:bg-surface">
                  <p className="text-[20px] font-black text-ink" style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
                    {value}
                  </p>
                  <p className="text-[11.5px] text-ink-tertiary">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* ── Loading ── */}
          {isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => <ProposalSkeleton key={i} />)}
            </div>
          )}

          {/* ── Empty state ── */}
          {!isLoading && proposals.length === 0 && (
            <div className="flex flex-col items-center gap-4 py-24 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-btn-brand"
                style={{ background: 'linear-gradient(135deg, #7622d7, #460078)' }}>
                <FileText className="h-7 w-7 text-white" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-ink">No proposals yet</p>
                <p className="mt-1.5 max-w-[280px] text-[13px] text-ink-tertiary leading-relaxed">
                  Open any job and click &ldquo;Generate cover letter&rdquo; to create your first AI-powered proposal.
                </p>
              </div>
            </div>
          )}

          {/* ── Proposal list ── */}
          {!isLoading && proposals.length > 0 && (
            <div className="space-y-4">
              {proposals.map((p) => (
                <ProposalCard key={p._id} proposal={p} onDelete={handleDelete} />
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
