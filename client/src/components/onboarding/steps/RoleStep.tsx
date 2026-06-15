'use client';

import { useState } from 'react';
import { GraduationCap, Briefcase, Star, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExperienceLevel } from '@/types';

export interface RoleStepData {
  desiredRole: string;
  experienceLevel: ExperienceLevel | '';
}

interface RoleStepProps {
  data: RoleStepData;
  onChange: (updates: Partial<RoleStepData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const LEVELS: {
  value: ExperienceLevel;
  label: string;
  sub: string;
  Icon: React.ElementType;
}[] = [
  { value: 'entry',  label: 'Entry',  sub: '0 – 2 yrs', Icon: GraduationCap },
  { value: 'mid',    label: 'Mid',    sub: '2 – 5 yrs', Icon: Briefcase },
  { value: 'senior', label: 'Senior', sub: '5 – 10 yrs', Icon: Star },
  { value: 'lead',   label: 'Lead',   sub: '10+ yrs',   Icon: Crown },
];

export function RoleStep({ data, onChange, onNext, onBack }: RoleStepProps) {
  const [touched, setTouched] = useState(false);
  const isValid = data.desiredRole.trim().length > 0 && data.experienceLevel !== '';

  const handleNext = () => {
    setTouched(true);
    if (isValid) onNext();
  };

  return (
    <div className="animate-step-in space-y-6">
      {/* Heading */}
      <div>
        <h2 className="font-display text-xl font-bold text-white">What's your target role?</h2>
        <p className="mt-1 text-body text-white/50">
          We'll use this to surface the most relevant jobs and score matches for you.
        </p>
      </div>

      {/* Role input */}
      <div className="space-y-1.5">
        <label className="text-caption font-medium text-white/60">
          Desired job title
        </label>
        <input
          type="text"
          value={data.desiredRole}
          onChange={(e) => onChange({ desiredRole: e.target.value })}
          onBlur={() => setTouched(true)}
          placeholder="e.g. Senior Frontend Engineer"
          className={cn(
            'w-full rounded-lg border bg-white/[0.07] px-4 py-3 text-body-lg text-white placeholder:text-white/25',
            'transition-all duration-200 outline-none',
            'focus:border-violet-400/60 focus:bg-white/[0.10] focus:ring-2 focus:ring-violet-500/20',
            touched && !data.desiredRole.trim()
              ? 'border-red-400/60'
              : 'border-white/15',
          )}
        />
        {touched && !data.desiredRole.trim() && (
          <p className="text-caption text-red-400">Please enter a target role</p>
        )}
      </div>

      {/* Experience level picker */}
      <div className="space-y-2">
        <label className="text-caption font-medium text-white/60">
          Experience level
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          {LEVELS.map(({ value, label, sub, Icon }) => {
            const selected = data.experienceLevel === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ experienceLevel: value })}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-left transition-all duration-200',
                  selected
                    ? 'border-violet-400/70 bg-violet-500/20 shadow-[0_0_16px_rgba(139,92,246,0.2)]'
                    : 'border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.08]',
                )}
              >
                <div
                  className={cn(
                    'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-colors duration-200',
                    selected
                      ? 'bg-violet-500/40 text-violet-200'
                      : 'bg-white/10 text-white/40',
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className={cn('text-body font-semibold', selected ? 'text-white' : 'text-white/70')}>
                    {label}
                  </p>
                  <p className="text-caption text-white/35">{sub}</p>
                </div>
              </button>
            );
          })}
        </div>
        {touched && !data.experienceLevel && (
          <p className="text-caption text-red-400">Please select your experience level</p>
        )}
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
