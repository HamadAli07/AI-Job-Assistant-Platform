'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SkillsInputProps {
  value: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  maxSkills?: number;
  className?: string;
}

export function SkillsInput({
  value,
  onChange,
  placeholder = 'Add a skill and press Enter',
  maxSkills = 50,
  className,
}: SkillsInputProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const add = (raw: string) => {
    const skill = raw.trim().toLowerCase();
    if (!skill || value.includes(skill) || value.length >= maxSkills) return;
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
        'flex min-h-9 flex-wrap items-center gap-1.5 rounded-card border border-edge bg-white px-3 py-2',
        'cursor-text transition-colors duration-200',
        'focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/[0.12]',
        className,
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center gap-1 rounded-badge bg-info-bg px-2 py-0.5 text-caption font-medium text-brand-accent"
        >
          {skill}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); remove(skill); }}
            className="flex h-3 w-3 cursor-pointer items-center justify-center rounded-full hover:bg-brand/[0.15] transition-colors"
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
        placeholder={value.length === 0 ? placeholder : ''}
        className="min-w-[120px] flex-1 bg-transparent text-body text-ink placeholder:text-ink-tertiary focus:outline-none"
        disabled={value.length >= maxSkills}
        data-testid="skills-input"
      />
    </div>
  );
}
