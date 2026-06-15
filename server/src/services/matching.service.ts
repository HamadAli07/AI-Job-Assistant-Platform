import { tokenOverlap, tokenize } from '../utils/textUtils';
import type { IJob } from '../models/Job.model';
import type { IUserProfile, IUserPreferences } from '../models/User.model';

export interface MatchDetails {
  matchedSkills: string[];
  missingSkills: string[];
}

export interface ScoredJob {
  job: IJob;
  matchScore: number;
  matchDetails: MatchDetails;
}

const LEVEL_MAP: Record<string, number> = {
  junior: 1, entry: 1, graduate: 1,
  mid: 2, intermediate: 2,
  senior: 3,
  lead: 4, principal: 4, staff: 4, director: 4,
};

function detectLevel(text: string): number | null {
  const lower = text.toLowerCase();
  for (const [key, val] of Object.entries(LEVEL_MAP)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

function skillScore(job: IJob, userSkills: string[]): { score: number; matched: string[]; missing: string[] } {
  if (userSkills.length === 0) return { score: 50, matched: [], missing: [] };

  const normalizedUser = userSkills.map((s) => s.toLowerCase());
  const jobTokens = [...job.descriptionTokens, ...job.tags.map((t) => t.toLowerCase())];
  const jobTokenSet = new Set(jobTokens);

  const matched = normalizedUser.filter((s) => jobTokenSet.has(s));
  const missing = normalizedUser.filter((s) => !jobTokenSet.has(s));

  const ratio = matched.length / Math.max(normalizedUser.length, 1);
  let score = Math.round(ratio * 100);

  // Bonus if >70% of explicit job tags match
  if (job.tags.length > 0) {
    const tagOverlap = tokenOverlap(job.tags.map((t) => t.toLowerCase()), normalizedUser);
    if (tagOverlap / job.tags.length > 0.7) score = Math.min(score + 10, 100);
  }

  return { score, matched, missing };
}

function titleScore(job: IJob, desiredRole?: string): number {
  const target = desiredRole?.trim();
  if (!target) return 70;
  const jobTitleLower = job.title.toLowerCase();
  const targetLower = target.toLowerCase();
  if (jobTitleLower.includes(targetLower) || targetLower.includes(jobTitleLower)) return 100;
  const jobTokens = tokenize(job.title);
  const roleTokens = tokenize(target);
  const overlap = tokenOverlap(jobTokens, roleTokens);
  return Math.min(Math.round((overlap / Math.max(roleTokens.length, 1)) * 100), 100);
}

function experienceScore(job: IJob, experienceLevel?: string): number {
  if (!experienceLevel) return 70;
  const userLevel = LEVEL_MAP[experienceLevel] ?? 2;
  const jobLevel = detectLevel(`${job.title} ${job.description.slice(0, 500)}`);
  if (jobLevel === null) return 70;
  const diff = Math.abs(userLevel - jobLevel);
  if (diff === 0) return 100;
  if (diff === 1) return 60;
  return 20;
}

function salaryScore(job: IJob, salaryMin?: number, salaryMax?: number): number {
  const { min: jMin, max: jMax } = job.salary;
  if (!jMin && !jMax) return 60;
  if (!salaryMin && !salaryMax) return 60;

  const jobMid = jMin && jMax ? (jMin + jMax) / 2 : (jMin ?? jMax)!;
  const userMid = salaryMin && salaryMax
    ? (salaryMin + salaryMax) / 2
    : (salaryMin ?? salaryMax)!;

  const relDiff = Math.abs(jobMid - userMid) / Math.max(userMid, 1);
  return Math.max(0, Math.round(100 - relDiff * 150));
}

function locationScore(job: IJob, userLocation?: string, remotePreference?: string): number {
  const wantsRemote = remotePreference === 'remote';
  const acceptsRemote = remotePreference === 'hybrid' || remotePreference === 'any';

  if (job.remoteAllowed && wantsRemote) return 100;
  if (!job.remoteAllowed && wantsRemote) return 20;
  if (job.remoteAllowed && acceptsRemote) return 85;

  if (!userLocation || !job.location) return 50;
  const userCity = userLocation.toLowerCase().split(',')[0].trim();
  const jobCity = job.location.toLowerCase().split(',')[0].trim();
  if (userCity === jobCity) return 100;
  if (jobCity.includes(userCity) || userCity.includes(jobCity)) return 80;
  return 40;
}

function jobTypeScore(job: IJob, preferences: IUserPreferences): number {
  if (!preferences.jobTypes || preferences.jobTypes.length === 0) return 80;
  return preferences.jobTypes.includes(job.jobType as never) ? 100 : 0;
}

export function scoreJob(
  job: IJob,
  profile: IUserProfile,
  preferences: IUserPreferences,
): ScoredJob {
  const { score: skillS, matched, missing } = skillScore(job, profile.skills ?? []);
  const titleS = titleScore(job, profile.desiredRole);
  const expS = experienceScore(job, profile.experienceLevel);
  const salS = salaryScore(job, profile.desiredSalaryMin, profile.desiredSalaryMax);
  const locS = locationScore(job, profile.location, profile.remotePreference);
  const typeS = jobTypeScore(job, preferences);

  const matchScore = Math.round(
    skillS * 0.40 +
    titleS * 0.20 +
    expS   * 0.15 +
    salS   * 0.10 +
    locS   * 0.10 +
    typeS  * 0.05,
  );

  return {
    job,
    matchScore,
    matchDetails: { matchedSkills: matched, missingSkills: missing },
  };
}

export function scoreAll(
  jobs: IJob[],
  profile: IUserProfile,
  preferences: IUserPreferences,
): ScoredJob[] {
  return jobs
    .map((job) => scoreJob(job, profile, preferences))
    .sort((a, b) => b.matchScore - a.matchScore);
}

export function getMatchLabel(score: number): string {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Partial';
  return 'Low';
}
