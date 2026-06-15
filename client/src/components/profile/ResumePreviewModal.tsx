'use client';

import { useEffect, useState } from 'react';
import { X, Sparkles, Trash2, Plus, Pencil, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SkillsInput } from '@/components/ui/SkillsInput';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/lib/utils';
import type { ParsedResume, Experience, Education, ExperienceLevel } from '@/types';

interface ResumePreviewModalProps {
  parsed: ParsedResume;
  onApply: (selected: ParsedResume) => void;
}

// ── Draft types for inline editing ───────────────────────────────────────────

interface ExpDraft {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string;
  skills: string[];
}

interface EduDraft {
  degree: string;
  institution: string;
  field: string;
  graduationYear: string;
}

const EMPTY_EXP: ExpDraft = {
  title: '', company: '', startDate: '', endDate: '', description: '', skills: [],
};
const EMPTY_EDU: EduDraft = {
  degree: '', institution: '', field: '', graduationYear: '',
};

function draftToExp(d: ExpDraft): Experience {
  return {
    title: d.title.trim(),
    company: d.company.trim(),
    startDate: d.startDate.trim(),
    endDate: d.endDate.trim() || undefined,
    description: d.description.trim() || undefined,
    skills: d.skills,
  };
}

function fmy(dateStr?: string): string {
  if (!dateStr) return 'Present';
  const s = /^\d{4}-\d{2}$/.test(dateStr) ? `${dateStr}-01` : dateStr;
  const d = new Date(s);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-ink-tertiary">
      {children}
    </h3>
  );
}

function ExpForm({
  draft, onChange, onSave, onCancel,
}: {
  draft: ExpDraft;
  onChange: (d: ExpDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const ic = 'field-input';
  const valid = !!(draft.title.trim() && draft.company.trim() && draft.startDate.trim());
  return (
    <div className="rounded-card border border-brand/30 bg-info-bg/20 p-3 space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="field">
          <label className="field-label">Job title <span className="text-red-500">*</span></label>
          <input value={draft.title} onChange={(e) => onChange({ ...draft, title: e.target.value })} className={ic} placeholder="e.g. Frontend Engineer" />
        </div>
        <div className="field">
          <label className="field-label">Company <span className="text-red-500">*</span></label>
          <input value={draft.company} onChange={(e) => onChange({ ...draft, company: e.target.value })} className={ic} placeholder="e.g. Acme Corp" />
        </div>
        <div className="field">
          <label className="field-label">Start date <span className="text-red-500">*</span></label>
          <input value={draft.startDate} onChange={(e) => onChange({ ...draft, startDate: e.target.value })} className={ic} placeholder="YYYY-MM" />
        </div>
        <div className="field">
          <label className="field-label">
            End date <span className="font-normal text-ink-tertiary">(blank = current)</span>
          </label>
          <input value={draft.endDate} onChange={(e) => onChange({ ...draft, endDate: e.target.value })} className={ic} placeholder="YYYY-MM" />
        </div>
        <div className="field sm:col-span-2">
          <label className="field-label">Description</label>
          <textarea value={draft.description} onChange={(e) => onChange({ ...draft, description: e.target.value })} rows={2} className={`${ic} resize-none`} placeholder="Brief summary of responsibilities…" />
        </div>
        <div className="field sm:col-span-2">
          <label className="field-label">Skills</label>
          <SkillsInput value={draft.skills} onChange={(s) => onChange({ ...draft, skills: s })} placeholder="Add skills…" />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" strokeWidth={1.75} /> Cancel
        </Button>
        <Button type="button" size="sm" onClick={onSave} disabled={!valid}>
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} /> Save
        </Button>
      </div>
    </div>
  );
}

function EduForm({
  draft, onChange, onSave, onCancel,
}: {
  draft: EduDraft;
  onChange: (d: EduDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const ic = 'field-input';
  const valid = !!(draft.degree.trim() && draft.institution.trim());
  return (
    <div className="rounded-card border border-brand/30 bg-info-bg/20 p-3 space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="field">
          <label className="field-label">Degree <span className="text-red-500">*</span></label>
          <input value={draft.degree} onChange={(e) => onChange({ ...draft, degree: e.target.value })} className={ic} placeholder="e.g. BSc Computer Science" />
        </div>
        <div className="field">
          <label className="field-label">Institution <span className="text-red-500">*</span></label>
          <input value={draft.institution} onChange={(e) => onChange({ ...draft, institution: e.target.value })} className={ic} placeholder="e.g. University of Manchester" />
        </div>
        <div className="field">
          <label className="field-label">Field of study</label>
          <input value={draft.field} onChange={(e) => onChange({ ...draft, field: e.target.value })} className={ic} placeholder="e.g. Software Engineering" />
        </div>
        <div className="field">
          <label className="field-label">Graduation year</label>
          <input type="number" min={1950} max={2040} value={draft.graduationYear} onChange={(e) => onChange({ ...draft, graduationYear: e.target.value })} className={ic} placeholder="e.g. 2021" />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" strokeWidth={1.75} /> Cancel
        </Button>
        <Button type="button" size="sm" onClick={onSave} disabled={!valid}>
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} /> Save
        </Button>
      </div>
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────

export function ResumePreviewModal() {
  const { activeModal, modalProps, closeModal } = useUiStore();
  const isOpen = activeModal === 'resumePreview';
  const { parsed, onApply } = (modalProps as Partial<ResumePreviewModalProps>) ?? {};

  // ── Editable draft state ──────────────────────────────────────────────────
  const [fullName, setFullName]         = useState('');
  const [bio, setBio]                   = useState('');
  const [desiredRole, setDesiredRole]   = useState('');
  const [yearsOfExp, setYearsOfExp]     = useState('');
  const [expLevel, setExpLevel]         = useState('');
  const [linkedinUrl, setLinkedinUrl]   = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [skills, setSkills]             = useState<string[]>([]);
  const [experiences, setExperiences]   = useState<Experience[]>([]);
  const [education, setEducation]       = useState<Education[]>([]);

  // ── Inline editing state ──────────────────────────────────────────────────
  const [editingExpIdx, setEditingExpIdx] = useState<number | 'new' | null>(null);
  const [expDraft, setExpDraft]           = useState<ExpDraft>(EMPTY_EXP);
  const [editingEduIdx, setEditingEduIdx] = useState<number | 'new' | null>(null);
  const [eduDraft, setEduDraft]           = useState<EduDraft>(EMPTY_EDU);

  // Reset state whenever a new parse opens the modal
  useEffect(() => {
    if (!isOpen || !parsed) return;
    setFullName(parsed.fullName ?? '');
    setBio(parsed.bio ?? '');
    setDesiredRole(parsed.desiredRole ?? '');
    setYearsOfExp(parsed.yearsOfExperience?.toString() ?? '');
    setExpLevel(parsed.experienceLevel ?? '');
    setLinkedinUrl(parsed.linkedinUrl ?? '');
    setPortfolioUrl(parsed.portfolioUrl ?? '');
    setSkills(parsed.skills ?? []);
    setExperiences(parsed.experiences ?? []);
    setEducation(parsed.education ?? []);
    setEditingExpIdx(null);
    setEditingEduIdx(null);
  }, [isOpen, parsed]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') closeModal(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, closeModal]);

  if (!isOpen || !parsed || !onApply) return null;

  // ── Experience handlers ───────────────────────────────────────────────────
  const startEditExp = (idx: number) => {
    setEditingEduIdx(null);
    const e = experiences[idx];
    setExpDraft({
      title: e.title, company: e.company,
      startDate: e.startDate, endDate: e.endDate ?? '',
      description: e.description ?? '', skills: [...e.skills],
    });
    setEditingExpIdx(idx);
  };
  const saveExp = () => {
    const exp = draftToExp(expDraft);
    setExperiences((prev) =>
      editingExpIdx === 'new' ? [...prev, exp] : prev.map((e, i) => i === editingExpIdx ? exp : e),
    );
    setEditingExpIdx(null);
  };
  const deleteExp = (idx: number) => {
    setExperiences((prev) => prev.filter((_, i) => i !== idx));
    if (editingExpIdx === idx) setEditingExpIdx(null);
  };

  // ── Education handlers ────────────────────────────────────────────────────
  const startEditEdu = (idx: number) => {
    setEditingExpIdx(null);
    const e = education[idx];
    setEduDraft({
      degree: e.degree, institution: e.institution,
      field: e.field ?? '', graduationYear: e.graduationYear?.toString() ?? '',
    });
    setEditingEduIdx(idx);
  };
  const saveEdu = () => {
    const edu: Education = {
      degree: eduDraft.degree.trim(),
      institution: eduDraft.institution.trim(),
      field: eduDraft.field.trim() || undefined,
      graduationYear: eduDraft.graduationYear ? (parseInt(eduDraft.graduationYear) || undefined) : undefined,
    };
    setEducation((prev) =>
      editingEduIdx === 'new' ? [...prev, edu] : prev.map((e, i) => i === editingEduIdx ? edu : e),
    );
    setEditingEduIdx(null);
  };
  const deleteEdu = (idx: number) => {
    setEducation((prev) => prev.filter((_, i) => i !== idx));
    if (editingEduIdx === idx) setEditingEduIdx(null);
  };

  // ── Apply ─────────────────────────────────────────────────────────────────
  const handleApply = () => {
    const result: ParsedResume = {};
    if (fullName.trim())     result.fullName     = fullName.trim();
    if (bio.trim())          result.bio          = bio.trim();
    if (desiredRole.trim())  result.desiredRole  = desiredRole.trim();
    if (linkedinUrl.trim())  result.linkedinUrl  = linkedinUrl.trim();
    if (portfolioUrl.trim()) result.portfolioUrl = portfolioUrl.trim();
    if (expLevel)            result.experienceLevel = expLevel as ExperienceLevel;
    const yoe = parseInt(yearsOfExp);
    if (!isNaN(yoe) && yoe >= 0) result.yearsOfExperience = yoe;
    if (skills.length > 0)      result.skills      = [...skills];
    if (experiences.length > 0) result.experiences = [...experiences];
    if (education.length > 0)   result.education   = [...education];
    closeModal();
    onApply(result);
  };

  const ic = 'field-input';

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
        onClick={closeModal}
      />

      {/* Dialog panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-preview-title"
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-full max-w-[620px] -translate-x-1/2 -translate-y-1/2',
          'flex max-h-[90vh] flex-col rounded-card border border-edge bg-canvas shadow-card',
          'dark:bg-surface dark:border-brand/20 dark:shadow-dark-card',
        )}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-start gap-3 border-b border-edge px-5 py-4">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-card bg-info-bg ring-1 ring-brand/20">
            <Sparkles className="h-4 w-4 text-brand" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="resume-preview-title" className="text-body font-semibold text-ink">
              Review &amp; edit parsed data
            </h2>
            <p className="mt-0.5 text-caption text-ink-secondary">
              Edit any field or remove entries you don&apos;t need, then apply to your profile.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={closeModal}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-card text-ink-tertiary transition-colors hover:bg-edge/50 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">

          {/* ── Basic information ── */}
          <div>
            <SectionHeading>Basic information</SectionHeading>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="field sm:col-span-2">
                <label className="field-label">Full name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={ic}
                  placeholder="e.g. Alex Johnson"
                />
              </div>
              <div className="field sm:col-span-2">
                <label className="field-label">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className={`${ic} resize-none`}
                  placeholder="Professional summary…"
                />
              </div>
              <div className="field sm:col-span-2">
                <label className="field-label">Desired role</label>
                <input
                  value={desiredRole}
                  onChange={(e) => setDesiredRole(e.target.value)}
                  className={ic}
                  placeholder="e.g. Senior Frontend Engineer"
                />
              </div>
              <div className="field">
                <label className="field-label">Experience level</label>
                <select value={expLevel} onChange={(e) => setExpLevel(e.target.value)} className={ic}>
                  <option value="">Select level…</option>
                  <option value="entry">Entry</option>
                  <option value="mid">Mid</option>
                  <option value="senior">Senior</option>
                  <option value="lead">Lead</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Years of experience</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={yearsOfExp}
                  onChange={(e) => setYearsOfExp(e.target.value)}
                  className={ic}
                  placeholder="e.g. 5"
                />
              </div>
              <div className="field">
                <label className="field-label">LinkedIn URL</label>
                <input
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className={ic}
                  placeholder="https://linkedin.com/in/…"
                />
              </div>
              <div className="field">
                <label className="field-label">Portfolio URL</label>
                <input
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  className={ic}
                  placeholder="https://…"
                />
              </div>
            </div>
          </div>

          {/* ── Skills ── */}
          <div>
            <SectionHeading>Skills</SectionHeading>
            <SkillsInput
              value={skills}
              onChange={setSkills}
              placeholder="Type a skill and press Enter or comma…"
            />
          </div>

          {/* ── Work experience ── */}
          <div>
            <SectionHeading>Work experience</SectionHeading>
            <div className="space-y-2">
              {experiences.map((exp, i) =>
                editingExpIdx === i ? (
                  <ExpForm
                    key={i}
                    draft={expDraft}
                    onChange={setExpDraft}
                    onSave={saveExp}
                    onCancel={() => setEditingExpIdx(null)}
                  />
                ) : (
                  <div key={i} className="group flex items-start gap-2 rounded-card border border-edge bg-surface p-3 dark:bg-canvas/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-ink">{exp.title}</p>
                      <p className="text-caption text-ink-secondary">{exp.company}</p>
                      <p className="text-caption text-ink-tertiary">
                        {fmy(exp.startDate)} – {exp.endDate ? fmy(exp.endDate) : 'Present'}
                      </p>
                      {exp.description && (
                        <p className="mt-1 line-clamp-2 text-caption text-ink-secondary">{exp.description}</p>
                      )}
                      {exp.skills.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {exp.skills.map((s) => (
                            <span key={s} className="rounded-badge border border-edge px-1.5 py-0.5 text-caption text-ink-tertiary">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => startEditExp(i)}
                        className="flex h-6 w-6 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand"
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExp(i)}
                        className="flex h-6 w-6 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-red-300 hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ),
              )}

              {editingExpIdx === 'new' ? (
                <ExpForm
                  draft={expDraft}
                  onChange={setExpDraft}
                  onSave={saveExp}
                  onCancel={() => setEditingExpIdx(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => { setEditingEduIdx(null); setExpDraft(EMPTY_EXP); setEditingExpIdx('new'); }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-card border border-dashed border-edge py-2.5 text-body font-medium text-ink-tertiary transition-colors hover:border-brand/40 hover:bg-info-bg/30 hover:text-brand dark:hover:bg-info-bg/15"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} /> Add experience
                </button>
              )}
            </div>
          </div>

          {/* ── Education ── */}
          <div>
            <SectionHeading>Education</SectionHeading>
            <div className="space-y-2">
              {education.map((edu, i) =>
                editingEduIdx === i ? (
                  <EduForm
                    key={i}
                    draft={eduDraft}
                    onChange={setEduDraft}
                    onSave={saveEdu}
                    onCancel={() => setEditingEduIdx(null)}
                  />
                ) : (
                  <div key={i} className="group flex items-start gap-2 rounded-card border border-edge bg-surface p-3 dark:bg-canvas/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-ink">{edu.degree}</p>
                      <p className="text-caption text-ink-secondary">{edu.institution}</p>
                      {(edu.field || edu.graduationYear) && (
                        <p className="text-caption text-ink-tertiary">
                          {[edu.field, edu.graduationYear].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => startEditEdu(i)}
                        className="flex h-6 w-6 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand"
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEdu(i)}
                        className="flex h-6 w-6 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-red-300 hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ),
              )}

              {editingEduIdx === 'new' ? (
                <EduForm
                  draft={eduDraft}
                  onChange={setEduDraft}
                  onSave={saveEdu}
                  onCancel={() => setEditingEduIdx(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => { setEditingExpIdx(null); setEduDraft(EMPTY_EDU); setEditingEduIdx('new'); }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-card border border-dashed border-edge py-2.5 text-body font-medium text-ink-tertiary transition-colors hover:border-brand/40 hover:bg-info-bg/30 hover:text-brand dark:hover:bg-info-bg/15"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} /> Add education
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex flex-shrink-0 items-center justify-end gap-3 border-t border-edge bg-surface/40 px-5 py-3 dark:bg-canvas/30">
          <Button variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleApply}>
            Apply to profile
          </Button>
        </div>
      </div>
    </>
  );
}
