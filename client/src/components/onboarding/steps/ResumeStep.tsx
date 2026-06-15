'use client';

import { useState, useRef } from 'react';
import { Upload, FileText, X, Check, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/errorMessages';
import type { ParsedResume, ExperienceLevel } from '@/types';

/** The subset of OnboardingData that the resume step can populate */
export interface ResumeStepResult {
  desiredRole: string;
  experienceLevel: ExperienceLevel | '';
  yearsOfExperience: number | '';
  skills: string[];
  bio: string;
  linkedinUrl: string;
  portfolioUrl: string;
}

interface ResumeStepProps {
  /** Called when the user confirms their reviewed data — hands result to parent */
  onComplete: (result: ResumeStepResult) => void;
  onBack: () => void;
  isSubmitting?: boolean;
}

type Phase = 'idle' | 'uploading' | 'review';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function ResumeStep({ onComplete, onBack, isSubmitting }: ResumeStepProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [dragging, setDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Editable review state
  const [role, setRole] = useState('');
  const [expLevel, setExpLevel] = useState<ExperienceLevel | ''>('');
  const [years, setYears] = useState<number | ''>('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  const populateReview = (parsed: ParsedResume) => {
    setRole(parsed.desiredRole ?? '');
    setExpLevel(parsed.experienceLevel ?? '');
    setYears(parsed.yearsOfExperience ?? '');
    setSkills(parsed.skills ?? []);
    setBio(parsed.bio ?? '');
    setLinkedinUrl(parsed.linkedinUrl ?? '');
    setPortfolioUrl(parsed.portfolioUrl ?? '');
  };

  const processFile = async (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      setParseError('File must be 5 MB or smaller.');
      return;
    }
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.pdf') && !ext.endsWith('.docx')) {
      setParseError('Only PDF and DOCX files are supported.');
      return;
    }

    setParseError(null);
    setFileName(file.name);
    setPhase('uploading');

    try {
      const formData = new FormData();
      formData.append('resume', file);
      const { data } = await api.post<{ data: { parsed: ParsedResume } }>(
        '/user/resume/parse',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      populateReview(data.data.parsed);
      setPhase('review');
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      setParseError(getErrorMessage(code) ?? 'Could not parse this resume. Try another file.');
      setPhase('idle');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (inputRef.current) inputRef.current.value = '';
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const addSkill = (raw: string) => {
    const s = raw.trim();
    if (!s || skills.map((x) => x.toLowerCase()).includes(s.toLowerCase()) || skills.length >= 50) return;
    setSkills([...skills, s]);
    setSkillInput('');
  };

  const removeSkill = (s: string) => setSkills(skills.filter((x) => x !== s));

  const handleConfirm = () => {
    onComplete({
      desiredRole: role,
      experienceLevel: expLevel,
      yearsOfExperience: years,
      skills,
      bio,
      linkedinUrl,
      portfolioUrl,
    });
  };

  // ── Idle / upload phase ────────────────────────────────────────────────────
  if (phase === 'idle') {
    return (
      <div className="animate-step-in space-y-6">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Upload your resume</h2>
          <p className="mt-1 text-body text-white/50">
            Our AI will extract your profile automatically. PDF or DOCX, max 5 MB.
          </p>
        </div>

        {parseError && (
          <div className="flex items-center gap-3 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 text-red-400" strokeWidth={1.75} />
            <p className="text-body text-red-300">{parseError}</p>
          </div>
        )}

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-4 rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-200',
            dragging
              ? 'border-violet-400 bg-violet-500/10 shadow-[0_0_30px_rgba(139,92,246,0.2)]'
              : 'border-white/15 bg-white/[0.04] hover:border-violet-400/50 hover:bg-white/[0.07]',
          )}
        >
          <div
            className={cn(
              'flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-200',
              dragging
                ? 'bg-violet-500/30 text-violet-200'
                : 'bg-white/10 text-white/40',
            )}
          >
            <Upload className="h-7 w-7" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-body-lg font-semibold text-white">
              {dragging ? 'Drop it here!' : 'Drop your resume here'}
            </p>
            <p className="mt-0.5 text-body text-white/40">
              or <span className="text-violet-300 underline underline-offset-2">click to browse</span>
            </p>
          </div>
          <p className="text-caption text-white/25">PDF · DOCX · max 5 MB</p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer text-body text-white/35 transition-colors hover:text-white/60"
          >
            ← Back
          </button>
        </div>
      </div>
    );
  }

  // ── Uploading / parsing phase ──────────────────────────────────────────────
  if (phase === 'uploading') {
    return (
      <div className="animate-step-in space-y-6">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Analysing your resume…</h2>
          <p className="mt-1 text-body text-white/50">
            AI is extracting your profile from{' '}
            <span className="text-violet-300">{fileName}</span>
          </p>
        </div>

        {/* File badge */}
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/20">
            <FileText className="h-5 w-5 text-violet-300" strokeWidth={1.5} />
          </div>
          <div className="flex-1">
            <p className="truncate text-body font-medium text-white">{fileName}</p>
            <p className="text-caption text-white/40">Processing…</p>
          </div>
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-violet-400" />
        </div>

        {/* Skeleton rows */}
        <div className="space-y-3">
          {[70, 90, 55].map((w, i) => (
            <div
              key={i}
              className="h-4 animate-shimmer rounded-full bg-gradient-to-r from-white/[0.05] via-white/[0.12] to-white/[0.05]"
              style={{ width: `${w}%`, backgroundSize: '200% 100%' }}
            />
          ))}
        </div>
      </div>
    );
  }

  // ── Review phase ──────────────────────────────────────────────────────────
  return (
    <div className="animate-step-in space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl font-bold text-white">Review your profile</h2>
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/30">
            <Check className="h-3 w-3 text-violet-300" strokeWidth={2.5} />
          </div>
        </div>
        <p className="mt-1 text-body text-white/50">
          We extracted the info below — edit anything before finishing.
        </p>
      </div>

      {/* Target role */}
      <div className="space-y-1">
        <label className="text-caption font-medium text-white/50">Target role</label>
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. Senior Frontend Engineer"
          className="w-full rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2.5 text-body text-white placeholder:text-white/25 outline-none focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20"
        />
      </div>

      {/* Experience */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-caption font-medium text-white/50">Level</label>
          <select
            value={expLevel}
            onChange={(e) => setExpLevel(e.target.value as ExperienceLevel | '')}
            className="w-full rounded-lg border border-white/15 bg-[#180B42] px-3 py-2.5 text-body text-white outline-none focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20"
          >
            <option value="">Select</option>
            <option value="entry">Entry (0-2 yrs)</option>
            <option value="mid">Mid (2-5 yrs)</option>
            <option value="senior">Senior (5-10 yrs)</option>
            <option value="lead">Lead (10+ yrs)</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-caption font-medium text-white/50">Years exp.</label>
          <input
            type="number"
            min={0}
            max={60}
            value={years}
            onChange={(e) => setYears(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
            placeholder="0"
            className="w-full rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2.5 text-body text-white placeholder:text-white/25 outline-none focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20"
          />
        </div>
      </div>

      {/* Skills */}
      <div className="space-y-1">
        <label className="text-caption font-medium text-white/50">Skills</label>
        <div
          className="flex min-h-[44px] cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2 focus-within:border-violet-400/60 focus-within:ring-2 focus-within:ring-violet-500/20"
          onClick={(e) => (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.focus()}
        >
          {skills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-badge bg-violet-500/20 px-2 py-0.5 text-caption text-violet-200 ring-1 ring-violet-400/20"
            >
              {s}
              <button type="button" onClick={() => removeSkill(s)} className="hover:opacity-70">
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(skillInput); }
              if (e.key === 'Backspace' && !skillInput && skills.length > 0) removeSkill(skills[skills.length - 1]);
            }}
            onBlur={() => addSkill(skillInput)}
            placeholder={skills.length === 0 ? 'Add skill…' : ''}
            className="min-w-[80px] flex-1 bg-transparent text-body text-white placeholder:text-white/25 outline-none"
          />
        </div>
      </div>

      {/* Bio */}
      <div className="space-y-1">
        <label className="text-caption font-medium text-white/50">Summary</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Professional summary…"
          className="w-full resize-none rounded-lg border border-white/15 bg-white/[0.07] px-3 py-2.5 text-body text-white placeholder:text-white/25 outline-none focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20"
        />
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setPhase('idle')}
          className="cursor-pointer text-body text-white/35 transition-colors hover:text-white/60"
        >
          ← Re-upload
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting}
          className="inline-flex cursor-pointer items-center gap-2 rounded-btn bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-body font-semibold text-white shadow-lg shadow-violet-500/25 transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Saving…
            </>
          ) : (
            'Complete setup ✓'
          )}
        </button>
      </div>
    </div>
  );
}
