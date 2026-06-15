'use client';

import { useEffect } from 'react';
import { AlertTriangle, LogOut, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 'danger' renders a red confirm button; 'default' uses the brand primary */
  variant?: 'danger' | 'default';
  /** Pre-built icon choice rendered inside the coloured badge */
  icon?: 'logout' | 'delete' | 'warning';
  onConfirm?: () => void | Promise<void>;
}

const ICON_MAP = {
  logout:  LogOut,
  delete:  Trash2,
  warning: AlertTriangle,
};

export function ConfirmDialog() {
  const { activeModal, modalProps, closeModal } = useUiStore();

  const isOpen = activeModal === 'confirm';

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  const {
    title = 'Are you sure?',
    message = '',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'default',
    icon = 'warning',
    onConfirm,
  } = modalProps as ConfirmDialogProps;

  const IconComponent = ICON_MAP[icon ?? 'warning'];

  const iconRing =
    variant === 'danger'
      ? 'bg-red-50 dark:bg-red-950/40 ring-1 ring-red-200/60 dark:ring-red-900/40'
      : 'bg-info-bg dark:bg-info-bg/80 ring-1 ring-brand/10';

  const iconColor =
    variant === 'danger' ? 'text-red-500' : 'text-brand';

  const handleConfirm = () => {
    closeModal();
    onConfirm?.();
  };

  return (
    <>
      {/* ── Backdrop ── */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
        onClick={closeModal}
      />

      {/* ── Dialog panel ── */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-full max-w-[360px] -translate-x-1/2 -translate-y-1/2',
          'rounded-card border border-edge bg-canvas px-6 pb-6 pt-5 shadow-card',
          'dark:bg-surface dark:border-brand/20 dark:shadow-dark-card',
        )}
      >
        {/* Close × */}
        <button
          type="button"
          aria-label="Close dialog"
          onClick={closeModal}
          className="absolute right-3 top-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-card text-ink-tertiary transition-colors hover:bg-edge/50 hover:text-ink"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>

        <div className="flex flex-col items-center gap-4 text-center">
          {/* Icon badge */}
          <div className={cn('flex h-12 w-12 items-center justify-center rounded-full', iconRing)}>
            <IconComponent className={cn('h-5 w-5', iconColor)} strokeWidth={1.75} />
          </div>

          {/* Copy */}
          <div className="space-y-1">
            <h2
              id="confirm-dialog-title"
              className="text-body font-semibold text-ink"
            >
              {title}
            </h2>
            {message && (
              <p className="text-body text-ink-secondary leading-relaxed">{message}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex w-full gap-2 pt-1">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={closeModal}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={variant === 'danger' ? 'danger' : 'primary'}
              size="md"
              className="flex-1"
              onClick={handleConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
