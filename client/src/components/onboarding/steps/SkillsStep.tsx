'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const POPULAR_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python',
  'SQL', 'AWS', 'Docker', 'Git', 'REST APIs',
  'CSS', 'Next.js', 'GraphQL', 'Kubernetes', 'Go',
];

export interface SkillsStepData {
  skills: string[];
}

interface SkillsStepProps {
  data: SkillsStepData;
  onChange: (updates: Partial<SkillsStepData>) => void;
  onNext: () => void;
  onBack: () => void;
}

function DarkSkillsInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (skills: string[]) => void;
}) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const add = (raw: string) => {
    const skill = raw.trim();
    if (!skill || value.map((s) => s.toLowerCase()).includes(skill.toLowerCase()) || value.length >= 50) return;
    onChange([...value, skill]);
    setInput('');
  };

  const remove = (skill: string) => onChange(value.filter((s) => s !== skill));

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(input);
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      remove(value[value.length - 1]);
    }
  };

  return (
    <div
      className={cn(
        'flex min-h-[52px] cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2.5',
        'transition-all duration-200',
        'focus-within:border-violet-400/60 focus-within:ring-2 focus-within:ring-violet-500/20',
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((skill) => (
        <span
          key={skill}
          className="animate-pop-in inline-flex items-center gap-1 rounded-badge bg-violet-500/25 px-2.5 py-0.5 text-caption font-medium text-violet-200 ring-1 ring-violet-400/20"
        >
          {skill}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); remove(skill); }}
            className="flex h-3.5 w-3.5 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-violet-300/20"
            aria-label={`Remove ${skill}`}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(input)}
        placeholder={value.length === 0 ? 'Type a skill and press Enter…' : ''}
        className="min-w-[140px] flex-1 bg-transparent text-body text-white placeholder:text-white/25 focus:outline-none"
        disabled={value.length >= 50}
      />
    </div>
  );
}

export function SkillsStep({ data, onChange, onNext, onBack }: SkillsStepProps) {
  const [touched, setTouched] = useState(false);
  const suggestions = POPULAR_SKILLS.filter(
    (s) => !data.skills.map((x) => x.toLowerCase()).includes(s.toLowerCase()),
  ).slice(0, 8);

  const isValid = data.skills.length >= 1;

  const handleNext = () => {
    setTouched(true);
    if (isValid) onNext();
  };

  const addSuggestion = (s: string) => {
    if (!data.skills.map((x) => x.toLowerCase()).includes(s.toLowerCase()) && data.skills.length < 50) {
      onChange({ skills: [...data.skills, s] });
    }
  };

  return (
    <div className="animate-step-in space-y-6">
      {/* Heading */}
      <div>
        <h2 className="font-display text-xl font-bold text-white">What are your skills?</h2>
        <p className="mt-1 text-body text-white/50">
          Add languages, frameworks, tools — anything you work with professionally.
        </p>
      </div>

      {/* Skills input */}
      <div className="space-y-2">
        <DarkSkillsInput value={data.skills} onChange={(skills) => onChange({ skills })} />
        {touched && !isValid && (
          <p className="text-caption text-red-400">Add at least one skill to continue</p>
        )}

        {/* Quick-add suggestions */}
        {suggestions.length > 0 && (
          <div className="pt-1">
            <p className="mb-2 text-caption text-white/30">Quick-add popular skills:</p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSuggestion(s)}
                  className="cursor-pointer rounded-badge border border-white/10 bg-white/[0.05] px-2.5 py-1 text-caption text-white/50 transition-all duration-150 hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-violet-300"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Skill count */}
      {data.skills.length > 0 && (
        <p className="text-caption text-white/30">
          {data.skills.length} skill{data.skills.length !== 1 ? 's' : ''} added
          {data.skills.length >= 50 && ' (max)'}
        </p>
      )}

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
