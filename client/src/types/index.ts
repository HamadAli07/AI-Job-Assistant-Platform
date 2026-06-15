// ─── Auth ──────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

// ─── User ──────────────────────────────────────────────────────────────────

export interface Experience {
  title: string;
  company: string;
  startDate: string;
  endDate?: string;
  description?: string;
  skills: string[];
}

export interface Education {
  degree: string;
  institution: string;
  field?: string;
  graduationYear?: number;
}

export type RemotePreference = 'remote' | 'hybrid' | 'onsite' | 'any';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';
export type JobType = 'full_time' | 'part_time' | 'contract' | 'internship' | 'unknown';

export interface UserProfile {
  fullName: string;
  bio?: string;
  desiredRole?: string;
  desiredSalaryMin?: number;
  desiredSalaryMax?: number;
  location?: string;
  remotePreference: RemotePreference;
  skills: string[];
  yearsOfExperience?: number;
  experienceLevel?: ExperienceLevel;
  experiences: Experience[];
  education: Education[];
  linkedinUrl?: string;
  portfolioUrl?: string;
}

/**
 * Result returned by POST /user/resume/parse — every field is optional
 * because Groq may not find each datum in every resume.
 */
export interface ParsedResume {
  fullName?: string;
  bio?: string;
  desiredRole?: string;
  location?: string;
  yearsOfExperience?: number;
  experienceLevel?: ExperienceLevel;
  linkedinUrl?: string;
  portfolioUrl?: string;
  skills?: string[];
  experiences?: Experience[];
  education?: Education[];
}

export interface UserPreferences {
  jobTypes: JobType[];
  industries: string[];
  excludedCompanies: string[];
}

export interface User {
  _id: string;
  email: string;
  profile: UserProfile;
  preferences: UserPreferences;
  isEmailVerified: boolean;
  isOnboarded: boolean;
  createdAt: string;
}

// ─── Jobs ──────────────────────────────────────────────────────────────────

export interface JobSalary {
  min?: number;
  max?: number;
  currency: string;
  period?: string;
}

export type MatchLabel = 'Excellent' | 'Good' | 'Partial' | 'Low';

export interface MatchDetails {
  matchedSkills: string[];
  missingSkills: string[];
}

export type JobSource = 'adzuna' | 'remotive' | 'themuse' | 'arbeitnow';

export interface Job {
  _id: string;
  /** @deprecated use sourceJobId — kept for Application.jobSnapshot backward compat */
  adzunaId:    string;
  source:      JobSource;
  sourceJobId: string;
  title: string;
  company?: string;
  location?: string;
  country?: string;
  description: string;
  salary: JobSalary;
  jobType: string;
  category?: string;
  tags: string[];
  remoteAllowed: boolean;
  redirectUrl: string;
  postedAt?: string;
}

export interface JobWithScore extends Job {
  matchScore: number;
  matchLabel: MatchLabel;
  matchDetails: MatchDetails;
}

// ─── Proposals ─────────────────────────────────────────────────────────────

export type ProposalTone = 'professional' | 'enthusiastic' | 'concise';

export interface Proposal {
  _id: string;
  userId: string;
  jobId?: string;
  adzunaJobId: string;
  sourceJobId?: string;
  jobTitle?: string;
  jobCompany?: string;
  jobRedirectUrl?: string;
  content: string;
  tone: ProposalTone;
  wordCount: number;
  isEdited: boolean;
  editedContent?: string;
  copiedAt: string[];
  createdAt: string;
  updatedAt: string;
}

// ─── Applications ──────────────────────────────────────────────────────────

export type ApplicationStage = 'saved' | 'applied' | 'interview' | 'offered' | 'rejected';

export interface StageHistoryEntry {
  stage: ApplicationStage;
  changedAt: string;
  note?: string;
}

export interface Application {
  _id: string;
  userId: string;
  jobId?: string;
  proposalId?: string;
  jobSnapshot: {
    source: JobSource;
    sourceJobId: string;
    /** @deprecated Legacy field from old Application docs */
    adzunaId?: string;
    title: string;
    company?: string;
    location?: string;
    salary?: { min?: number; max?: number; currency: string };
    redirectUrl: string;
    jobType?: string;
    tags: string[];
  };
  stage: ApplicationStage;
  stageHistory: StageHistoryEntry[];
  matchScore?: number;
  notes?: string;
  interviewDate?: string;
  appliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── API Response Envelopes ────────────────────────────────────────────────

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    [key: string]: unknown;
  };
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  code: string;
  message: string;
  errors: { field?: string; message: string }[];
  timestamp: string;
}
