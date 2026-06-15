'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { getErrorMessage } from '@/lib/errorMessages';
import type { ExperienceLevel } from '@/types';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { WelcomeStep } from '@/components/onboarding/steps/WelcomeStep';
import { RoleStep } from '@/components/onboarding/steps/RoleStep';
import { SkillsStep } from '@/components/onboarding/steps/SkillsStep';
import { BioStep } from '@/components/onboarding/steps/BioStep';
import { LinksStep } from '@/components/onboarding/steps/LinksStep';
import { ResumeStep } from '@/components/onboarding/steps/ResumeStep';
import { CompleteStep } from '@/components/onboarding/steps/CompleteStep';
import type { ResumeStepResult } from '@/components/onboarding/steps/ResumeStep';

// ─── Step IDs ─────────────────────────────────────────────────────────────────

type StepId = 'welcome' | 'role' | 'skills' | 'bio' | 'links' | 'resume' | 'complete';

const MANUAL_FLOW: StepId[] = ['welcome', 'role', 'skills', 'bio', 'links', 'complete'];
const RESUME_FLOW: StepId[] = ['welcome', 'resume', 'complete'];

// ─── Form data ────────────────────────────────────────────────────────────────

interface OnboardingData {
  desiredRole: string;
  experienceLevel: ExperienceLevel | '';
  yearsOfExperience: number | '';
  skills: string[];
  bio: string;
  linkedinUrl: string;
  portfolioUrl: string;
}

const EMPTY_DATA: OnboardingData = {
  desiredRole: '',
  experienceLevel: '',
  yearsOfExperience: '',
  skills: [],
  bio: '',
  linkedinUrl: '',
  portfolioUrl: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildProfilePayload(data: OnboardingData) {
  const profile: Record<string, unknown> = {};

  if (data.desiredRole)                    profile.desiredRole       = data.desiredRole;
  if (data.experienceLevel)                profile.experienceLevel   = data.experienceLevel;
  if (data.yearsOfExperience !== '')       profile.yearsOfExperience = Number(data.yearsOfExperience);
  if (data.skills.length > 0)             profile.skills            = data.skills;
  if (data.bio.trim())                     profile.bio               = data.bio.trim();
  if (data.linkedinUrl.trim())            profile.linkedinUrl       = data.linkedinUrl.trim();
  if (data.portfolioUrl.trim())           profile.portfolioUrl      = data.portfolioUrl.trim();

  return profile;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { user, setUser } = useAuthStore();
  const showToast = useUiStore((s) => s.showToast);

  const [stepId, setStepId]       = useState<StepId>('welcome');
  const [path, setPath]           = useState<'manual' | 'resume' | null>(null);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [formData, setFormData]   = useState<OnboardingData>(EMPTY_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Navigation ────────────────────────────────────────────────────────────

  const flow = path === 'resume' ? RESUME_FLOW : MANUAL_FLOW;
  const currentIdx = flow.indexOf(stepId);

  /** Steps shown in the progress bar — exclude welcome and complete */
  const dataSteps = flow.filter((s) => s !== 'welcome' && s !== 'complete');
  const currentDataStepIdx = (dataSteps as StepId[]).indexOf(stepId); // -1 if welcome or complete
  const progress = currentDataStepIdx === -1
    ? (stepId === 'complete' ? 100 : 0)
    : Math.round(((currentDataStepIdx + 1) / dataSteps.length) * 90); // cap at 90 until complete

  const stepNumber = currentDataStepIdx === -1 ? 0 : currentDataStepIdx + 1;
  const totalSteps = dataSteps.length;

  const go = (id: StepId, dir: 'forward' | 'back') => {
    setDirection(dir);
    setStepId(id);
  };

  const next = () => {
    const nextId = flow[currentIdx + 1];
    if (nextId) go(nextId, 'forward');
  };

  const back = () => {
    if (currentIdx > 0) go(flow[currentIdx - 1], 'back');
  };

  const choosePath = (p: 'manual' | 'resume') => {
    setPath(p);
    const firstStep = p === 'manual' ? 'role' : 'resume';
    go(firstStep, 'forward');
  };

  // ── Submit ────────────────────────────────────────────────────────────────

  const goComplete = async (data: OnboardingData) => {
    setIsSubmitting(true);
    try {
      const profilePayload = buildProfilePayload(data);
      const res = await api.post<{ data: { isOnboarded: boolean } }>(
        '/user/complete-onboarding',
        { profile: profilePayload },
      );

      // Refresh full user object from server
      const userRes = await api.get<{ data: typeof user }>('/user/');
      if (userRes.data.data) setUser(userRes.data.data);

      go('complete', 'forward');
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      showToast(getErrorMessage(code ?? 'UNKNOWN'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLinksFinish = () => goComplete(formData);

  const handleResumeComplete = (result: ResumeStepResult) => {
    const merged: OnboardingData = { ...formData, ...result };
    setFormData(merged);
    goComplete(merged);
  };

  const updateData = (updates: Partial<OnboardingData>) =>
    setFormData((prev) => ({ ...prev, ...updates }));

  // ── Render ────────────────────────────────────────────────────────────────

  const animClass = direction === 'forward' ? 'animate-step-in' : 'animate-step-in-back';

  const renderStep = () => {
    switch (stepId) {
      case 'welcome':
        return <WelcomeStep userName={user?.profile.fullName ?? 'there'} onChoosePath={choosePath} />;

      case 'role':
        return (
          <RoleStep
            data={{ desiredRole: formData.desiredRole, experienceLevel: formData.experienceLevel }}
            onChange={updateData}
            onNext={next}
            onBack={back}
          />
        );

      case 'skills':
        return (
          <SkillsStep
            data={{ skills: formData.skills }}
            onChange={updateData}
            onNext={next}
            onBack={back}
          />
        );

      case 'bio':
        return (
          <BioStep
            data={{ yearsOfExperience: formData.yearsOfExperience, bio: formData.bio }}
            onChange={updateData}
            onNext={next}
            onBack={back}
          />
        );

      case 'links':
        return (
          <LinksStep
            data={{ linkedinUrl: formData.linkedinUrl, portfolioUrl: formData.portfolioUrl }}
            onChange={updateData}
            onFinish={handleLinksFinish}
            onBack={back}
            isSubmitting={isSubmitting}
          />
        );

      case 'resume':
        return (
          <ResumeStep
            onComplete={handleResumeComplete}
            onBack={back}
            isSubmitting={isSubmitting}
          />
        );

      case 'complete':
        return (
          <CompleteStep
            userName={user?.profile.fullName ?? 'there'}
            desiredRole={formData.desiredRole || user?.profile.desiredRole}
          />
        );

      default:
        return null;
    }
  };

  return (
    <OnboardingShell
      progress={progress}
      stepNumber={stepNumber}
      totalSteps={totalSteps}
    >
      {/*
        Key changes on every stepId change → div is remounted → CSS entry
        animation plays fresh for each step.
      */}
      <div key={stepId} className={animClass}>
        {renderStep()}
      </div>
    </OnboardingShell>
  );
}
