'use client';

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  User, GraduationCap, Settings, Briefcase, Save,
  Plus, Pencil, Trash2, X, Check,
} from 'lucide-react';
import { TopBar } from '@/components/layout/TopBar';
import { Button } from '@/components/ui/Button';
import { SkillsInput } from '@/components/ui/SkillsInput';
import { ResumeUpload } from '@/components/profile/ResumeUpload';
import { useUiStore } from '@/store/uiStore';
import { capture } from '@/lib/posthog';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/errorMessages';
import type { UserProfile, UserPreferences, Experience, Education, ParsedResume } from '@/types';

// ─── Schemas ────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  fullName:          z.string().trim().min(1, 'Required').max(100),
  bio:               z.string().max(1000).optional(),
  desiredRole:       z.string().trim().max(100).optional(),
  linkedinUrl:       z.string().url('Enter a valid URL').max(300).optional().or(z.literal('')),
  portfolioUrl:      z.string().url('Enter a valid URL').max(300).optional().or(z.literal('')),
  remotePreference:  z.enum(['remote', 'hybrid', 'onsite', 'any']),
  experienceLevel: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.enum(['entry', 'mid', 'senior', 'lead']).optional()
  ),
  yearsOfExperience: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().int().min(0).max(60).optional()
  ),
  desiredSalaryMin: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().min(0).optional()
  ),
  desiredSalaryMax: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().min(0).optional()
  ),
  skills:   z.array(z.string()),
  jobTypes: z.array(z.enum(['full_time', 'part_time', 'contract', 'internship'])),
});

type FormValues = z.infer<typeof profileSchema>;

const expFormSchema = z.object({
  title:       z.string().trim().min(1, 'Required').max(150),
  company:     z.string().trim().min(1, 'Required').max(150),
  startDate:   z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM format'),
  endDate:     z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM format').optional().or(z.literal('')),
  description: z.string().max(1000).optional(),
  skills:      z.array(z.string()),
});
type ExpFormValues = z.infer<typeof expFormSchema>;

const eduFormSchema = z.object({
  degree:         z.string().trim().min(1, 'Required').max(150),
  institution:    z.string().trim().min(1, 'Required').max(150),
  field:          z.string().trim().max(100).optional(),
  graduationYear: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().int().min(1950).max(2040).optional()
  ),
});
type EduFormValues = z.infer<typeof eduFormSchema>;

// ─── Date helpers ────────────────────────────────────────────────────────────

/**
 * Normalise any date string (ISO or YYYY-MM) to "YYYY-MM" for form inputs.
 * Returns '' for empty/invalid values.
 */
function toYearMonth(dateStr?: string): string {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}$/.test(dateStr)) return dateStr;   // already correct
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Format a date string (ISO or YYYY-MM) as "Mon YYYY" for display.
 * Returns "Present" for empty values.
 */
function formatMonthYear(dateStr?: string): string {
  if (!dateStr) return 'Present';
  // Append day so the Date constructor treats it as UTC, not local time
  const normalised = /^\d{4}-\d{2}$/.test(dateStr) ? `${dateStr}-01` : dateStr;
  const d = new Date(normalised);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const JOB_TYPE_LABELS: Record<string, string> = {
  full_time:  'Full-time',
  part_time:  'Part-time',
  contract:   'Contract',
  internship: 'Internship',
};

function SectionCard({
  icon: Icon, title, children,
}: {
  icon: React.ElementType; title: string; children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-canvas shadow-subtle dark:bg-surface">
      <div className="flex items-center gap-2.5 border-b border-edge/70 bg-surface/40 px-5 py-3.5 dark:bg-canvas/30">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-info-bg">
          <Icon className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
        </div>
        <h2 className="text-[13.5px] font-semibold text-ink">{title}</h2>
      </div>
      <div className="p-5">
        {children}
      </div>
    </div>
  );
}

// ─── Experience inline form ───────────────────────────────────────────────────

function ExperienceForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Experience;
  onSave: (v: Experience) => void;
  onCancel: () => void;
}) {
  const { register, control, handleSubmit, formState: { errors } } = useForm<ExpFormValues>({
    resolver: zodResolver(expFormSchema),
    defaultValues: {
      title:       initial?.title       ?? '',
      company:     initial?.company     ?? '',
      startDate:   toYearMonth(initial?.startDate),
      endDate:     toYearMonth(initial?.endDate),
      description: initial?.description ?? '',
      skills:      initial?.skills      ?? [],
    },
  });

  const onSubmit = (v: ExpFormValues) => {
    onSave({
      title: v.title,
      company: v.company,
      startDate: v.startDate,
      endDate: v.endDate || undefined,
      description: v.description || undefined,
      skills: v.skills,
    });
  };

  const ic = 'field-input';

  return (
    <div className="rounded-card border border-brand/30 bg-info-bg/20 p-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="field-label">Job title <span className="text-red-500">*</span></label>
          <input {...register('title')} className={ic} placeholder="e.g. Frontend Engineer" />
          {errors.title && <p className="field-error">{errors.title.message}</p>}
        </div>
        <div className="field">
          <label className="field-label">Company <span className="text-red-500">*</span></label>
          <input {...register('company')} className={ic} placeholder="e.g. Acme Corp" />
          {errors.company && <p className="field-error">{errors.company.message}</p>}
        </div>
        <div className="field">
          <label className="field-label">Start date <span className="text-red-500">*</span></label>
          <input {...register('startDate')} className={ic} placeholder="YYYY-MM" />
          {errors.startDate && <p className="field-error">{errors.startDate.message}</p>}
        </div>
        <div className="field">
          <label className="field-label">End date <span className="text-ink-tertiary font-normal">(leave blank if current)</span></label>
          <input {...register('endDate')} className={ic} placeholder="YYYY-MM" />
          {errors.endDate && <p className="field-error">{errors.endDate.message}</p>}
        </div>
        <div className="field sm:col-span-2">
          <label className="field-label">Description</label>
          <textarea {...register('description')} rows={2} className={`${ic} resize-none`} placeholder="Brief summary of responsibilities…" />
        </div>
        <div className="field sm:col-span-2">
          <label className="field-label">Skills used</label>
          <Controller
            name="skills"
            control={control}
            render={({ field }) => (
              <SkillsInput value={field.value} onChange={field.onChange} placeholder="Add skills…" />
            )}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          Cancel
        </Button>
        <Button type="button" size="sm" onClick={handleSubmit(onSubmit)}>
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
          Save
        </Button>
      </div>
    </div>
  );
}

// ─── Education inline form ────────────────────────────────────────────────────

function EducationForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Education;
  onSave: (v: Education) => void;
  onCancel: () => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<EduFormValues>({
    resolver: zodResolver(eduFormSchema),
    defaultValues: {
      degree:         initial?.degree         ?? '',
      institution:    initial?.institution    ?? '',
      field:          initial?.field          ?? '',
      graduationYear: initial?.graduationYear,
    },
  });

  const onSubmit = (v: EduFormValues) => {
    onSave({
      degree: v.degree,
      institution: v.institution,
      field: v.field || undefined,
      graduationYear: v.graduationYear,
    });
  };

  const ic = 'field-input';

  return (
    <div className="rounded-card border border-brand/30 bg-info-bg/20 p-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="field">
          <label className="field-label">Degree <span className="text-red-500">*</span></label>
          <input {...register('degree')} className={ic} placeholder="e.g. BSc Computer Science" />
          {errors.degree && <p className="field-error">{errors.degree.message}</p>}
        </div>
        <div className="field">
          <label className="field-label">Institution <span className="text-red-500">*</span></label>
          <input {...register('institution')} className={ic} placeholder="e.g. University of Manchester" />
          {errors.institution && <p className="field-error">{errors.institution.message}</p>}
        </div>
        <div className="field">
          <label className="field-label">Field of study</label>
          <input {...register('field')} className={ic} placeholder="e.g. Software Engineering" />
        </div>
        <div className="field">
          <label className="field-label">Graduation year</label>
          <input type="number" min={1950} max={2040} {...register('graduationYear')} className={ic} placeholder="e.g. 2021" />
          {errors.graduationYear && <p className="field-error">{errors.graduationYear.message}</p>}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          Cancel
        </Button>
        <Button type="button" size="sm" onClick={handleSubmit(onSubmit)}>
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
          Save
        </Button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const [isSaving, setIsSaving]   = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Experience & Education managed outside react-hook-form (dynamic lists)
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [education, setEducation]     = useState<Education[]>([]);
  // Tracks unsaved changes to the lists (isDirty only tracks form fields)
  const [hasListChanges, setHasListChanges] = useState(false);
  // null = closed, 'new' = new form, number = editing index
  const [editingExp, setEditingExp] = useState<'new' | number | null>(null);
  const [editingEdu, setEditingEdu] = useState<'new' | number | null>(null);

  const {
    register, control, handleSubmit, reset, getValues, setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '', bio: '', desiredRole: '',
      linkedinUrl: '', portfolioUrl: '',
      remotePreference: 'any',
      experienceLevel: undefined, yearsOfExperience: undefined,
      desiredSalaryMin: undefined, desiredSalaryMax: undefined,
      skills: [], jobTypes: [],
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<{ data: { profile: UserProfile; preferences: UserPreferences } }>('/user/', {
        signal: controller.signal,
      })
      .then(({ data }) => {
        const { profile, preferences } = data.data;
        reset({
          fullName:          profile.fullName          ?? '',
          bio:               profile.bio               ?? '',
          desiredRole:       profile.desiredRole       ?? '',
          linkedinUrl:       profile.linkedinUrl       ?? '',
          portfolioUrl:      profile.portfolioUrl      ?? '',
          remotePreference:  profile.remotePreference  ?? 'any',
          experienceLevel:   profile.experienceLevel,
          yearsOfExperience: profile.yearsOfExperience,
          desiredSalaryMin:  profile.desiredSalaryMin,
          desiredSalaryMax:  profile.desiredSalaryMax,
          skills:            profile.skills            ?? [],
          jobTypes:          (preferences?.jobTypes    ?? []) as FormValues['jobTypes'],
        });
        setExperiences(profile.experiences ?? []);
        setEducation(profile.education ?? []);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err?.code === 'ERR_CANCELED') return;
        showToast('Failed to load profile', 'error');
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [reset, showToast]);

  const onSubmit = async (values: FormValues) => {
    setIsSaving(true);
    try {
      await api.put('/user/', {
        profile: {
          fullName:          values.fullName,
          bio:               values.bio,
          desiredRole:       values.desiredRole,
          linkedinUrl:       values.linkedinUrl,
          portfolioUrl:      values.portfolioUrl,
          remotePreference:  values.remotePreference,
          experienceLevel:   values.experienceLevel,
          yearsOfExperience: values.yearsOfExperience,
          desiredSalaryMin:  values.desiredSalaryMin,
          desiredSalaryMax:  values.desiredSalaryMax,
          skills:            values.skills,
          experiences,
          education,
        },
        preferences: { jobTypes: values.jobTypes },
      });
      showToast('Profile saved', 'success');
      reset(values);
      setHasListChanges(false);
      capture('profile_updated', {
        has_desired_role:   !!values.desiredRole,
        skills_count:       values.skills?.length ?? 0,
        experience_count:   experiences.length,
        education_count:    education.length,
        experience_level:   values.experienceLevel,
        remote_preference:  values.remotePreference,
        has_linkedin:       !!values.linkedinUrl,
        has_portfolio:      !!values.portfolioUrl,
      });
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      showToast(getErrorMessage(code), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Experience handlers ──
  const saveExp = (v: Experience, idx: 'new' | number) => {
    if (idx === 'new') {
      setExperiences((prev) => [...prev, v]);
    } else {
      setExperiences((prev) => prev.map((e, i) => (i === idx ? v : e)));
    }
    setEditingExp(null);
    setHasListChanges(true);
  };

  const deleteExp = (idx: number) => {
    const exp = experiences[idx];
    openModal('confirm', {
      title:        'Remove experience?',
      message:      `"${exp.title}" at ${exp.company} will be removed. Click Save changes to apply.`,
      confirmLabel: 'Remove',
      cancelLabel:  'Keep',
      variant:      'danger',
      icon:         'delete',
      onConfirm:    () => {
        setExperiences((prev) => prev.filter((_, i) => i !== idx));
        setHasListChanges(true);
      },
    });
  };

  // ── Education handlers ──
  const saveEdu = (v: Education, idx: 'new' | number) => {
    if (idx === 'new') {
      setEducation((prev) => [...prev, v]);
    } else {
      setEducation((prev) => prev.map((e, i) => (i === idx ? v : e)));
    }
    setEditingEdu(null);
    setHasListChanges(true);
  };

  const deleteEdu = (idx: number) => {
    const edu = education[idx];
    openModal('confirm', {
      title:        'Remove education?',
      message:      `"${edu.degree}" at ${edu.institution} will be removed. Click Save changes to apply.`,
      confirmLabel: 'Remove',
      cancelLabel:  'Keep',
      variant:      'danger',
      icon:         'delete',
      onConfirm:    () => {
        setEducation((prev) => prev.filter((_, i) => i !== idx));
        setHasListChanges(true);
      },
    });
  };

  // ── Resume parse handler ──
  // Called after the user reviews & edits the parsed data in the preview modal.
  // Patches form fields & list arrays with the confirmed values.
  // Does NOT auto-save — user still has to click "Save changes" to persist.
  const handleApplyParsed = (parsed: ParsedResume) => {
    const opts = { shouldDirty: true, shouldValidate: false };

    if (parsed.fullName)          setValue('fullName',          parsed.fullName,          opts);
    if (parsed.bio)               setValue('bio',               parsed.bio,               opts);
    if (parsed.desiredRole)       setValue('desiredRole',       parsed.desiredRole,       opts);
    if (parsed.linkedinUrl)       setValue('linkedinUrl',       parsed.linkedinUrl,       opts);
    if (parsed.portfolioUrl)      setValue('portfolioUrl',      parsed.portfolioUrl,      opts);
    if (parsed.experienceLevel)   setValue('experienceLevel',   parsed.experienceLevel,   opts);
    if (parsed.yearsOfExperience !== undefined)
                                  setValue('yearsOfExperience', parsed.yearsOfExperience, opts);

    // Skills: merge with existing (deduplicated, case-insensitive), capped at 50
    if (parsed.skills && parsed.skills.length > 0) {
      const existing = getValues('skills');
      const seen = new Set(existing.map((s) => s.toLowerCase()));
      const merged = [...existing];
      for (const skill of parsed.skills) {
        const norm = skill.trim();
        if (norm && !seen.has(norm.toLowerCase())) {
          merged.push(norm);
          seen.add(norm.toLowerCase());
        }
      }
      setValue('skills', merged.slice(0, 50), opts);
    }

    // Experience / Education arrays: replace entirely (outside react-hook-form,
    // tracked via setHasListChanges).
    if (parsed.experiences && parsed.experiences.length > 0) {
      setExperiences(parsed.experiences);
      setHasListChanges(true);
    }
    if (parsed.education && parsed.education.length > 0) {
      setEducation(parsed.education);
      setHasListChanges(true);
    }

    showToast('Resume data applied — review and save', 'success');
  };

  const ic = 'field-input';

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title="Profile" description="Your information drives job match scores" />
        <div className="flex flex-1 items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-edge border-t-brand" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar
        title="Profile"
        description="Your information drives job match scores"
        actions={
          <Button size="sm" loading={isSaving} disabled={!isDirty && !hasListChanges} onClick={handleSubmit(onSubmit)}>
            <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
            Save changes
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="mx-auto max-w-2xl px-6 py-6 space-y-4">

            {/* ── Resume auto-fill ── */}
            <ResumeUpload onApply={handleApplyParsed} />

            {/* ── Personal info ── */}
            <SectionCard icon={User} title="Personal info">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field sm:col-span-2">
                  <label className="field-label">Full name <span className="text-red-500">*</span></label>
                  <input {...register('fullName')} className={ic} placeholder="Alex Johnson" />
                  {errors.fullName && <p className="field-error">{errors.fullName.message}</p>}
                </div>
                <div className="field sm:col-span-2">
                  <label className="field-label">Bio</label>
                  <textarea {...register('bio')} rows={3} className={`${ic} resize-none`} placeholder="Brief professional summary…" />
                  {errors.bio && <p className="field-error">{errors.bio.message}</p>}
                </div>
                <div className="field">
                  <label className="field-label">LinkedIn URL</label>
                  <input {...register('linkedinUrl')} className={ic} placeholder="https://linkedin.com/in/…" />
                  {errors.linkedinUrl && <p className="field-error">{errors.linkedinUrl.message}</p>}
                </div>
                <div className="field">
                  <label className="field-label">Portfolio URL</label>
                  <input {...register('portfolioUrl')} className={ic} placeholder="https://…" />
                  {errors.portfolioUrl && <p className="field-error">{errors.portfolioUrl.message}</p>}
                </div>
              </div>
            </SectionCard>

            {/* ── Career preferences ── */}
            <SectionCard icon={Briefcase} title="Career preferences">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field sm:col-span-2">
                  <label className="field-label">Desired role</label>
                  <input {...register('desiredRole')} className={ic} placeholder="e.g. Senior Frontend Engineer" />
                </div>
                <div className="field">
                  <label className="field-label">Experience level</label>
                  <select {...register('experienceLevel')} className={ic}>
                    <option value="">Select level…</option>
                    <option value="entry">Entry</option>
                    <option value="mid">Mid</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Years of experience</label>
                  <input type="number" min={0} max={60} {...register('yearsOfExperience')} className={ic} placeholder="e.g. 5" />
                </div>
                <div className="field">
                  <label className="field-label">Remote preference</label>
                  <select {...register('remotePreference')} className={ic}>
                    <option value="any">Any</option>
                    <option value="remote">Remote only</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site only</option>
                  </select>
                </div>
              </div>
            </SectionCard>

            {/* ── Skills & salary ── */}
            <SectionCard icon={Settings} title="Skills & salary">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field sm:col-span-2">
                  <label className="field-label">
                    Skills <span className="ml-1 text-ink-tertiary font-normal">(used for job matching)</span>
                  </label>
                  <Controller
                    name="skills"
                    control={control}
                    render={({ field }) => (
                      <SkillsInput value={field.value} onChange={field.onChange} placeholder="Type a skill and press Enter or comma…" />
                    )}
                  />
                  <p className="mt-1 text-caption text-ink-tertiary">Press Enter or comma to add · Backspace to remove last</p>
                </div>
                <div className="field">
                  <label className="field-label">Min salary (annual)</label>
                  <input type="number" min={0} {...register('desiredSalaryMin')} className={ic} placeholder="e.g. 60000" />
                </div>
                <div className="field">
                  <label className="field-label">Max salary (annual)</label>
                  <input type="number" min={0} {...register('desiredSalaryMax')} className={ic} placeholder="e.g. 90000" />
                </div>
                <div className="field sm:col-span-2">
                  <label className="field-label">Preferred job types</label>
                  <Controller
                    name="jobTypes"
                    control={control}
                    render={({ field }) => (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(Object.keys(JOB_TYPE_LABELS) as Array<keyof typeof JOB_TYPE_LABELS>).map((type) => {
                          const checked = (field.value as string[]).includes(type);
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                const next = checked
                                  ? field.value.filter((t) => t !== type)
                                  : [...field.value, type];
                                field.onChange(next);
                              }}
                              className={`inline-flex h-8 cursor-pointer items-center rounded-badge px-3 text-body font-medium transition-colors duration-150
                                ${checked
                                  ? 'bg-info-bg text-brand ring-1 ring-brand/20'
                                  : 'border border-edge text-ink-secondary hover:border-brand/40 hover:bg-info-bg/40 hover:text-brand dark:hover:bg-info-bg/20'
                                }`}
                            >
                              {JOB_TYPE_LABELS[type]}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                </div>
              </div>
            </SectionCard>

            {/* ── Experience ── */}
            <SectionCard icon={Briefcase} title="Work experience">
              <div className="space-y-3">
                {experiences.map((exp, i) => (
                  editingExp === i ? (
                    <ExperienceForm
                      key={i}
                      initial={exp}
                      onSave={(v) => saveExp(v, i)}
                      onCancel={() => setEditingExp(null)}
                    />
                  ) : (
                    <div key={i} className="group rounded-card border border-edge bg-surface p-4 dark:bg-canvas/40">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-body font-semibold text-ink">{exp.title}</p>
                          <p className="text-caption text-ink-secondary">{exp.company}</p>
                          <p className="mt-0.5 text-caption text-ink-tertiary">
                            {formatMonthYear(exp.startDate)} – {exp.endDate ? formatMonthYear(exp.endDate) : 'Present'}
                          </p>
                          {exp.description && (
                            <p className="mt-1.5 text-caption text-ink-secondary line-clamp-2">{exp.description}</p>
                          )}
                          {exp.skills.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {exp.skills.map((s) => (
                                <span key={s} className="rounded-badge border border-edge px-1.5 py-0.5 text-caption text-ink-tertiary">{s}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => { setEditingEdu(null); setEditingExp(i); }}
                            className="flex h-7 w-7 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand"
                          >
                            <Pencil className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExp(i)}
                            className="flex h-7 w-7 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-red-300 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                ))}

                {editingExp === 'new' ? (
                  <ExperienceForm
                    onSave={(v) => saveExp(v, 'new')}
                    onCancel={() => setEditingExp(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => { setEditingEdu(null); setEditingExp('new'); }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-card border border-dashed border-edge py-3 text-body font-medium text-ink-tertiary transition-colors duration-150 hover:border-brand/40 hover:bg-info-bg/30 hover:text-brand dark:hover:bg-info-bg/15"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                    Add experience
                  </button>
                )}
              </div>
            </SectionCard>

            {/* ── Education ── */}
            <SectionCard icon={GraduationCap} title="Education">
              <div className="space-y-3">
                {education.map((edu, i) => (
                  editingEdu === i ? (
                    <EducationForm
                      key={i}
                      initial={edu}
                      onSave={(v) => saveEdu(v, i)}
                      onCancel={() => setEditingEdu(null)}
                    />
                  ) : (
                    <div key={i} className="group rounded-card border border-edge bg-surface p-4 dark:bg-canvas/40">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-body font-semibold text-ink">{edu.degree}</p>
                          <p className="text-caption text-ink-secondary">{edu.institution}</p>
                          {(edu.field || edu.graduationYear) && (
                            <p className="mt-0.5 text-caption text-ink-tertiary">
                              {[edu.field, edu.graduationYear].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => { setEditingExp(null); setEditingEdu(i); }}
                            className="flex h-7 w-7 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-brand/40 hover:text-brand"
                          >
                            <Pencil className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEdu(i)}
                            className="flex h-7 w-7 items-center justify-center rounded-card border border-edge text-ink-tertiary hover:border-red-300 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                ))}

                {editingEdu === 'new' ? (
                  <EducationForm
                    onSave={(v) => saveEdu(v, 'new')}
                    onCancel={() => setEditingEdu(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => { setEditingExp(null); setEditingEdu('new'); }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-card border border-dashed border-edge py-3 text-body font-medium text-ink-tertiary transition-colors duration-150 hover:border-brand/40 hover:bg-info-bg/30 hover:text-brand dark:hover:bg-info-bg/15"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                    Add education
                  </button>
                )}
              </div>
            </SectionCard>

            {/* Sticky save bar */}
            <div className="flex justify-end pb-2">
              <Button type="submit" loading={isSaving} disabled={!isDirty && !hasListChanges}>
                <Save className="h-4 w-4" strokeWidth={1.75} />
                Save changes
              </Button>
            </div>

          </div>
        </form>
      </div>
    </div>
  );
}
