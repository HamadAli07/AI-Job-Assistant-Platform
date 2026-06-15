'use client';

import { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, Pencil, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CopyButton } from './CopyButton';
import { useUiStore } from '@/store/uiStore';
import { api } from '@/lib/api';
import { capture } from '@/lib/posthog';
import type { Proposal, ProposalTone } from '@/types';

interface Props {
  jobId: string;
  jobTitle: string;
}

const TONE_OPTIONS: { value: ProposalTone; label: string; description: string; icon: string }[] = [
  { value: 'professional', label: 'Professional', description: 'Formal & polished',    icon: '💼' },
  { value: 'enthusiastic', label: 'Enthusiastic',  description: 'Energetic & warm',     icon: '🚀' },
  { value: 'concise',      label: 'Concise',       description: 'Brief & direct',        icon: '⚡' },
];

export function ProposalGenerator({ jobId, jobTitle }: Props) {
  const showToast = useUiStore((s) => s.showToast);
  const [tone, setTone]                 = useState<ProposalTone>('professional');
  const [proposal, setProposal]         = useState<Proposal | null>(null);
  const [isLoading, setIsLoading]       = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing]       = useState(false);
  const [editContent, setEditContent]   = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    api
      .get<{ data: Proposal[] }>('/proposals')
      .then(({ data }) => {
        const existing = data.data.find((p) => p.jobId === jobId || p.adzunaJobId === jobId);
        if (existing) {
          setProposal(existing);
          setTone(existing.tone);
          setEditContent(existing.isEdited && existing.editedContent ? existing.editedContent : existing.content);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [jobId]);

  const generate = async () => {
    setIsGenerating(true);
    const isRegenerate = !!proposal;
    try {
      const { data } = await api.post<{ data: Proposal }>('/proposals/generate', { jobId, tone });
      setProposal(data.data);
      setEditContent(data.data.content);
      setIsEditing(false);
      capture(isRegenerate ? 'proposal_regenerated' : 'proposal_generated', {
        job_id: jobId, job_title: jobTitle, tone, word_count: data.data.wordCount,
      });
    } catch {
      showToast('Failed to generate proposal. Try again.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const saveEdit = async () => {
    if (!proposal) return;
    setIsSavingEdit(true);
    try {
      const { data } = await api.patch<{ data: Proposal }>(`/proposals/${proposal._id}`, {
        editedContent: editContent,
      });
      setProposal(data.data);
      setIsEditing(false);
      showToast('Edits saved', 'success');
    } catch {
      showToast('Could not save edits', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const displayContent = proposal?.isEdited && proposal.editedContent
    ? proposal.editedContent
    : proposal?.content ?? '';

  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-canvas shadow-subtle dark:bg-surface">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 border-b border-edge bg-surface/50 px-5 py-4 dark:bg-canvas/30">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg shadow-sm"
          style={{ background: 'linear-gradient(135deg, #7622d7, #460078)' }}>
          <Sparkles className="h-3.5 w-3.5 text-white" strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-[13.5px] font-semibold text-ink">AI Cover Letter</h2>
          <p className="text-[11.5px] text-ink-tertiary">Powered by LLaMA 3.3 via Groq</p>
        </div>
        {proposal && (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-info-bg px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              {proposal.wordCount}w
            </span>
            {proposal.isEdited && (
              <span className="rounded-full border border-edge px-2.5 py-0.5 text-[11px] text-ink-tertiary">
                edited
              </span>
            )}
          </div>
        )}
      </div>

      <div className="p-5">
        {/* ── Tone selector ── */}
        <div className="mb-5">
          <p className="mb-2.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">
            Writing tone
          </p>
          <div className="grid grid-cols-3 gap-2">
            {TONE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTone(opt.value)}
                disabled={isGenerating}
                className={[
                  'flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-all duration-150 cursor-pointer',
                  tone === opt.value
                    ? 'border-brand/40 bg-info-bg/60 shadow-[0_0_0_3px_rgb(var(--color-brand-rgb)/0.08)] dark:bg-info-bg/30'
                    : 'border-edge hover:border-brand/25 hover:bg-surface/80 dark:hover:bg-surface/50',
                ].join(' ')}
              >
                <span className="text-base">{opt.icon}</span>
                <span className={`text-[12px] font-semibold ${tone === opt.value ? 'text-brand' : 'text-ink'}`}>
                  {opt.label}
                </span>
                <span className="text-[10.5px] text-ink-tertiary leading-tight">{opt.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Loading skeleton ── */}
        {isLoading && (
          <div className="space-y-2.5">
            {[100, 85, 100, 75, 90].map((w, i) => (
              <div key={i} className="h-3.5 animate-pulse rounded-md bg-edge/60" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}

        {/* ── Generate button ── */}
        {!isLoading && !proposal && (
          <Button
            onClick={generate}
            loading={isGenerating}
            className="w-full justify-center gap-2"
          >
            {!isGenerating && <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />}
            {isGenerating ? 'Crafting your cover letter…' : 'Generate cover letter'}
          </Button>
        )}

        {/* ── Generated / editing view ── */}
        {!isLoading && proposal && (
          <div className="space-y-3">
            {isEditing ? (
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={14}
                className="w-full resize-y rounded-xl border border-edge bg-surface px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink
                           placeholder:text-ink-tertiary focus:border-brand/50 focus:outline-none focus:ring-[2px] focus:ring-brand/10
                           dark:bg-canvas/50"
              />
            ) : (
              <div className="relative rounded-xl border border-edge bg-surface/60 p-4 dark:bg-canvas/30">
                {/* AI dot indicator */}
                <div className="absolute right-3 top-3 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span className="text-[10px] text-ink-tertiary capitalize">{proposal.tone}</span>
                </div>
                <p className="whitespace-pre-wrap pr-16 text-[13px] text-ink-secondary leading-[1.8]">
                  {displayContent}
                </p>
              </div>
            )}

            {/* ── Action bar ── */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" loading={isGenerating} onClick={generate}>
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Regenerate
                </Button>
                {isEditing ? (
                  <>
                    <Button size="sm" loading={isSavingEdit} onClick={saveEdit}>
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => { setIsEditing(false); setEditContent(displayContent); }}
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setIsEditing(true); setEditContent(displayContent); }}
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Edit
                  </Button>
                )}
              </div>
              {!isEditing && (
                <CopyButton
                  proposalId={proposal._id}
                  text={displayContent}
                  jobId={jobId}
                  jobTitle={jobTitle}
                  tone={proposal.tone}
                  wordCount={proposal.wordCount}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
