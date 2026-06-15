'use client';

import { Linkedin, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LinksStepData {
  linkedinUrl: string;
  portfolioUrl: string;
}

interface LinksStepProps {
  data: LinksStepData;
  onChange: (updates: Partial<LinksStepData>) => void;
  /** Called when "Finish" is clicked — submits and marks onboarding complete */
  onFinish: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
}

const isValidUrl = (url: string) => {
  if (!url) return true; // optional
  try {
    new URL(url.startsWith('http') ? url : `https://${url}`);
    return true;
  } catch {
    return false;
  }
};

export function LinksStep({ data, onChange, onFinish, onBack, isSubmitting }: LinksStepProps) {
  const normalise = (url: string) =>
    url && !url.startsWith('http') ? `https://${url}` : url;

  const handleFinish = () => {
    // Normalise before finishing
    onChange({
      linkedinUrl: data.linkedinUrl ? normalise(data.linkedinUrl) : '',
      portfolioUrl: data.portfolioUrl ? normalise(data.portfolioUrl) : '',
    });
    onFinish();
  };

  const linkedinError = data.linkedinUrl && !isValidUrl(data.linkedinUrl);
  const portfolioError = data.portfolioUrl && !isValidUrl(data.portfolioUrl);

  return (
    <div className="animate-step-in space-y-6">
      {/* Heading */}
      <div>
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl font-bold text-white">Connect your profiles</h2>
          <span className="rounded-badge bg-white/10 px-2 py-0.5 text-caption text-white/40">
            Optional
          </span>
        </div>
        <p className="mt-1 text-body text-white/50">
          Adding these helps generate stronger proposals and improves your match score.
        </p>
      </div>

      {/* LinkedIn */}
      <div className="space-y-1.5">
        <label className="text-caption font-medium text-white/60">LinkedIn URL</label>
        <div className="relative">
          <Linkedin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" strokeWidth={1.75} />
          <input
            type="url"
            value={data.linkedinUrl}
            onChange={(e) => onChange({ linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/yourname"
            className={cn(
              'w-full rounded-lg border bg-white/[0.07] py-3 pl-10 pr-4 text-body text-white placeholder:text-white/25 outline-none',
              'transition-all duration-200',
              'focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20',
              linkedinError ? 'border-red-400/60' : 'border-white/15',
            )}
          />
        </div>
        {linkedinError && <p className="text-caption text-red-400">Enter a valid URL</p>}
      </div>

      {/* Portfolio */}
      <div className="space-y-1.5">
        <label className="text-caption font-medium text-white/60">Portfolio / Website URL</label>
        <div className="relative">
          <Globe className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" strokeWidth={1.75} />
          <input
            type="url"
            value={data.portfolioUrl}
            onChange={(e) => onChange({ portfolioUrl: e.target.value })}
            placeholder="https://yourportfolio.com"
            className={cn(
              'w-full rounded-lg border bg-white/[0.07] py-3 pl-10 pr-4 text-body text-white placeholder:text-white/25 outline-none',
              'transition-all duration-200',
              'focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20',
              portfolioError ? 'border-red-400/60' : 'border-white/15',
            )}
          />
        </div>
        {portfolioError && <p className="text-caption text-red-400">Enter a valid URL</p>}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="cursor-pointer text-body text-white/35 transition-colors hover:text-white/60 disabled:opacity-50"
        >
          ← Back
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleFinish}
            disabled={isSubmitting || !!(linkedinError || portfolioError)}
            className="cursor-pointer text-body text-white/40 transition-colors hover:text-white/60 disabled:opacity-40"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleFinish}
            disabled={isSubmitting || !!(linkedinError || portfolioError)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-btn bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-body font-semibold text-white shadow-lg shadow-violet-500/25 transition-all duration-200 hover:shadow-violet-500/40 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Saving…
              </>
            ) : (
              'Finish setup ✓'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
