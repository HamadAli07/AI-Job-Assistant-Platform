'use client';

import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  ExternalLink, Trash2, Calendar, FileText,
  GripVertical, Check, X, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApplicationStore } from '@/store/applicationStore';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import type { Application, ApplicationStage } from '@/types';

const STAGES: { value: ApplicationStage; label: string }[] = [
  { value: 'saved',     label: 'Saved' },
  { value: 'applied',   label: 'Applied' },
  { value: 'interview', label: 'Interview' },
  { value: 'offered',   label: 'Offered' },
  { value: 'rejected',  label: 'Rejected' },
];

interface Props {
  application: Application;
  isOverlay?: boolean;
}

export function ApplicationCard({ application: app, isOverlay = false }: Props) {
  const { moveStage, deleteApplication, updateNotes } = useApplicationStore();
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const [isMoving,     setIsMoving]     = useState(false);
  const [isDeleting,   setIsDeleting]   = useState(false);
  const [showNotes,    setShowNotes]    = useState(false);
  const [noteText,     setNoteText]     = useState(app.notes ?? '');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: app._id,
    disabled: isOverlay,
  });

  const style: React.CSSProperties = isDragging ? { opacity: 0.3 } : {};

  const handleMove = async (newStage: ApplicationStage) => {
    if (newStage === app.stage) return;
    setIsMoving(true);
    try { await moveStage(app._id, newStage); }
    catch { showToast('Failed to move application', 'error'); }
    finally { setIsMoving(false); }
  };

  const handleDelete = () => {
    const company = app.jobSnapshot.company ?? 'Unknown company';
    openModal('confirm', {
      title:        'Remove application?',
      message:      `${app.jobSnapshot.title} at ${company} will be removed from your tracker.`,
      confirmLabel: 'Remove',
      cancelLabel:  'Keep',
      variant:      'danger',
      icon:         'delete',
      onConfirm:    async () => {
        setIsDeleting(true);
        try { await deleteApplication(app._id); }
        catch { showToast('Failed to delete application', 'error'); }
        finally { setIsDeleting(false); }
      },
    });
  };

  const handleSaveNotes = async () => {
    setIsSavingNote(true);
    try {
      await updateNotes(app._id, noteText);
      setShowNotes(false);
      showToast('Notes saved', 'success');
    } catch { showToast('Failed to save notes', 'error'); }
    finally { setIsSavingNote(false); }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid="application-card"
      className={cn(
        'group rounded-xl border bg-canvas transition-all duration-150',
        'dark:bg-surface',
        isDragging
          ? 'border-brand/40 shadow-none'
          : 'border-edge hover:border-brand/25 hover:shadow-[0_4px_16px_rgba(0,0,0,0.07)] dark:hover:border-brand/30 dark:hover:shadow-[0_4px_24px_rgba(0,0,0,0.35)]',
      )}
    >
      {/* ── Drag handle + content ── */}
      <div
        {...(!isOverlay ? attributes : {})}
        {...(!isOverlay ? listeners : {})}
        className="flex items-start gap-2 px-3.5 pt-3.5 pb-2.5 touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {/* Grip */}
        <div className="mt-0.5 flex-shrink-0 text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-40">
          <GripVertical className="h-3.5 w-3.5" strokeWidth={1.75} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-ink leading-snug">
                {app.jobSnapshot.title}
              </p>
              <p className="truncate text-[11.5px] text-ink-secondary mt-0.5">
                {app.jobSnapshot.company ?? 'Unknown company'}
              </p>
            </div>
            {app.matchScore !== undefined && (
              <span className="flex-shrink-0 rounded-full bg-info-bg px-2 py-0.5 text-[10.5px] font-bold text-brand">
                {app.matchScore}
              </span>
            )}
          </div>

          {/* Meta */}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-tertiary">
            {app.jobSnapshot.location && (
              <span className="truncate max-w-[120px]">{app.jobSnapshot.location}</span>
            )}
            {app.interviewDate && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <Calendar className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                {new Date(app.interviewDate).toLocaleDateString('en-GB', {
                  day: 'numeric', month: 'short',
                })}
              </span>
            )}
            {app.notes && !showNotes && (
              <span className="flex items-center gap-1 text-brand/70">
                <FileText className="h-3 w-3 flex-shrink-0" strokeWidth={1.75} />
                Note
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Action row ── */}
      <div className="flex items-center justify-between gap-1 px-3.5 pb-3">
        <div className="flex items-center gap-1">
          {/* Stage picker */}
          <div className="relative">
            <select
              value={app.stage}
              onChange={(e) => handleMove(e.target.value as ApplicationStage)}
              disabled={isMoving}
              className={cn(
                'h-[26px] cursor-pointer appearance-none rounded-lg border bg-canvas pl-2.5 pr-6',
                'text-[11.5px] font-medium text-ink-secondary transition-colors',
                'hover:border-brand/40 focus:outline-none disabled:opacity-60',
                'dark:bg-surface dark:text-ink-secondary',
              )}
            >
              {STAGES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-tertiary"
              strokeWidth={1.75}
            />
          </div>

          {/* Apply link */}
          <button
            type="button"
            onClick={() => {
              const url = app.jobSnapshot.redirectUrl;
              if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
                window.open(url, '_blank', 'noopener,noreferrer');
              }
            }}
            title="View job posting"
            className="flex h-[26px] w-[26px] cursor-pointer items-center justify-center rounded-lg border border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand transition-colors"
          >
            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
          </button>

          {/* Notes toggle */}
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            title={app.notes ? 'View / edit notes' : 'Add notes'}
            className={cn(
              'flex h-[26px] w-[26px] cursor-pointer items-center justify-center rounded-lg border transition-colors',
              showNotes || app.notes
                ? 'border-brand/40 bg-info-bg/50 text-brand'
                : 'border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand',
            )}
          >
            <FileText className="h-3 w-3" strokeWidth={1.75} />
          </button>
        </div>

        <button
          type="button"
          disabled={isDeleting}
          onClick={handleDelete}
          className="flex h-[26px] w-[26px] cursor-pointer items-center justify-center rounded-lg border border-edge text-ink-tertiary transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-950/30"
        >
          {isDeleting
            ? <div className="h-2.5 w-2.5 animate-spin rounded-full border border-red-400 border-t-transparent" />
            : <Trash2 className="h-3 w-3" strokeWidth={1.75} />
          }
        </button>
      </div>

      {/* ── Notes panel ── */}
      {showNotes && (
        <div className="border-t border-edge/70 px-3.5 pb-3.5 pt-3">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add notes about this application…"
            rows={3}
            className={cn(
              'w-full resize-none rounded-lg border border-edge bg-surface px-3 py-2',
              'text-[12px] text-ink placeholder:text-ink-tertiary',
              'focus:border-brand/50 focus:outline-none focus:ring-[2px] focus:ring-brand/10',
              'dark:bg-canvas/50',
            )}
          />
          <div className="mt-2 flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => { setShowNotes(false); setNoteText(app.notes ?? ''); }}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-edge text-ink-tertiary hover:text-ink transition-colors"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={isSavingNote}
              onClick={handleSaveNotes}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-brand bg-brand text-white hover:bg-brand-accent disabled:opacity-50 transition-colors"
            >
              {isSavingNote
                ? <div className="h-2.5 w-2.5 animate-spin rounded-full border border-white border-t-transparent" />
                : <Check className="h-3 w-3" strokeWidth={2.5} />
              }
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
