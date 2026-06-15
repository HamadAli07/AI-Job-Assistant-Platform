'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BioStepData {
  yearsOfExperience: number | '';
  bio: string;
}

interface BioStepProps {
  data: BioStepData;
  onChange: (updates: Partial<BioStepData>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function BioStep({ data, onChange, onBack, onNext }: BioStepProps) {
  const [touched, setTouched] = useState(false);
  const isValid = data.yearsOfExperience !== '' && Number(data.yearsOfExperience) >= 0;

  const handleNext = () => {
    setTouched(true);
    if (isValid) onNext();
  };

  const adjust = (delta: number) => {
    const current = data.yearsOfExperience === '' ? 0 : Number(data.yearsOfExperience);
    const next = Math.min(60, Math.max(0, current + delta));
    onChange({ yearsOfExperience: next });
  };

  return (
    <div className="animate-step-in space-y-6">
      {/* Heading */}
      <div>
        <h2 className="font-display text-xl font-bold text-white">A bit about you</h2>
        <p className="mt-1 text-body text-white/50">
          Help employers understand your overall background.
        </p>
      </div>

      {/* Years of experience stepper */}
      <div className="space-y-1.5">
        <label className="text-caption font-medium text-white/60">
          Years of professional experience
          <span className="ml-1 text-red-400">*</span>
        </label>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => adjust(-1)}
            disabled={data.yearsOfExperience === 0 || data.yearsOfExperience === ''}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.07] text-white/60 transition-all hover:border-white/25 hover:bg-white/[0.12] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Minus className="h-4 w-4" strokeWidth={2} />
          </button>

          <div className="flex-1 text-center">
            <input
              type="number"
              min={0}
              max={60}
              value={data.yearsOfExperience}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') {
                  onChange({ yearsOfExperience: '' });
                } else {
                  const n = parseInt(v, 10);
                  if (!isNaN(n) && n >= 0 && n <= 60) onChange({ yearsOfExperience: n });
                }
              }}
              onBlur={() => setTouched(true)}
              className={cn(
                'w-full rounded-lg border bg-white/[0.07] py-2.5 text-center text-xl font-bold text-white outline-none',
                'transition-all duration-200',
                'focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20',
                touched && data.yearsOfExperience === ''
                  ? 'border-red-400/60'
                  : 'border-white/15',
              )}
            />
            <p className="mt-1 text-caption text-white/30">years</p>
          </div>

          <button
            type="button"
            onClick={() => adjust(1)}
            disabled={Number(data.yearsOfExperience) >= 60}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.07] text-white/60 transition-all hover:border-white/25 hover:bg-white/[0.12] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
        {touched && data.yearsOfExperience === '' && (
          <p className="text-caption text-red-400">Please enter your years of experience</p>
        )}
      </div>

      {/* Bio textarea */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-caption font-medium text-white/60">
            Professional summary
          </label>
          <span className="text-caption text-white/25">Optional</span>
        </div>
        <textarea
          value={data.bio}
          onChange={(e) => onChange({ bio: e.target.value })}
          placeholder="Briefly describe your background, expertise, and what you're looking for in your next role…"
          rows={4}
          maxLength={1000}
          className={cn(
            'w-full resize-none rounded-lg border border-white/15 bg-white/[0.07] px-4 py-3 text-body text-white placeholder:text-white/25 outline-none',
            'transition-all duration-200',
            'focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20',
          )}
        />
        <p className="text-right text-caption text-white/25">{data.bio.length}/1000</p>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer text-body text-white/35 transition-colors hover:text-white/60"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="cursor-pointer rounded-btn bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-body font-semibold text-white shadow-lg shadow-violet-500/25 transition-all duration-200 hover:shadow-violet-500/40 hover:brightness-110 active:scale-[0.98]"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}
