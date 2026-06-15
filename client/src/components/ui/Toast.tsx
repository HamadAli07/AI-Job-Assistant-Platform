'use client';

import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import type { ToastType } from '@/store/uiStore';

const ICONS: Record<ToastType, React.ElementType> = {
  success: CheckCircle2,
  error:   AlertCircle,
  warning: AlertTriangle,
  info:    Info,
};

const STYLES: Record<ToastType, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error:   'border-red-200    bg-red-50    text-red-800',
  warning: 'border-amber-200  bg-amber-50  text-amber-800',
  info:    'border-blue-200   bg-blue-50   text-blue-800',
};

export function ToastContainer() {
  const { toasts, dismissToast } = useUiStore();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type];
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex max-w-sm items-start gap-3 rounded-card border px-4 py-3 shadow-md',
              STYLES[toast.type],
            )}
          >
            <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
            <p className="flex-1 text-body">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="mt-0.5 flex-shrink-0 cursor-pointer opacity-60 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
