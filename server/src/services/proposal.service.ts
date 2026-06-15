import { User } from '../models/User.model';
import { Job } from '../models/Job.model';
import { Proposal, IProposal, ProposalTone } from '../models/Proposal.model';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';
import * as groq from './groq.service';

const PROMPT_VERSION = 'v1.0';

const TEMPERATURE: Record<ProposalTone, number> = {
  professional: 0.6,
  enthusiastic: 0.8,
  concise: 0.4,
};

// Lines Gemini sometimes adds as preamble — strip them
const PREAMBLE_RE = /^(here is|here['']s|sure[,!]|of course[,!]|certainly[,!]|below is)[^\n]*/i;

function buildPrompt(
  user: { fullName: string; desiredRole?: string; experienceLevel?: string; skills: string[]; bio?: string },
  job: { title: string; company?: string; location?: string; jobType?: string; description: string; tags: string[] },
  matchedSkills: string[],
  tone: ProposalTone,
): string {
  const recentSkills = user.skills.slice(0, 12).join(', ');
  const jobDesc = job.description.slice(0, 800);
  const wordTarget = tone === 'concise' ? 'under 200 words' : '250–350 words';

  return `You are an expert cover letter writer. Write a cover letter in the first person. Do not fabricate experience. Output ONLY the letter text — no preamble, no "Here is...", no labels.

CANDIDATE:
Name: ${user.fullName}
Desired role: ${user.desiredRole ?? 'Software Engineer'}
Experience level: ${user.experienceLevel ?? 'mid'}
Skills: ${recentSkills}
Bio: ${user.bio ?? '(not provided)'}

JOB:
Title: ${job.title}
Company: ${job.company ?? 'the company'}
Location: ${job.location ?? 'unspecified'}
Type: ${job.jobType ?? 'full-time'}
Description (excerpt): ${jobDesc}
Tags: ${job.tags.join(', ')}

MATCHED SKILLS: ${matchedSkills.join(', ') || 'general software engineering skills'}
TONE: ${tone}
LENGTH: ${wordTarget}

Write the cover letter now:`;
}

function stripPreamble(text: string): string {
  return text.replace(PREAMBLE_RE, '').trimStart();
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export async function generateProposal(
  userId: string,
  jobId: string,
  tone: ProposalTone = 'professional',
): Promise<IProposal> {
  const [user, job] = await Promise.all([
    User.findById(userId),
    Job.findById(jobId),
  ]);

  if (!user) throw ApiError.notFound('User not found');
  if (!job) throw ApiError.notFound('Job not found or expired');

  // Compute matched skills for prompt context
  const userSkillSet = new Set(user.profile.skills.map((s) => s.toLowerCase()));
  const matchedSkills = [
    ...job.descriptionTokens.filter((t) => userSkillSet.has(t)),
    ...job.tags.filter((t) => userSkillSet.has(t.toLowerCase())),
  ].slice(0, 12);

  const prompt = buildPrompt(
    {
      fullName: user.profile.fullName,
      desiredRole: user.profile.desiredRole,
      experienceLevel: user.profile.experienceLevel,
      skills: user.profile.skills,
      bio: user.profile.bio,
    },
    {
      title: job.title,
      company: job.company,
      location: job.location,
      jobType: job.jobType,
      description: job.description,
      tags: job.tags,
    },
    matchedSkills,
    tone,
  );

  const temperature = TEMPERATURE[tone];
  const raw = await groq.generate(prompt, temperature);
  const content = stripPreamble(raw);

  const proposal = await Proposal.findOneAndUpdate(
    { userId, jobId },
    {
      $set: {
        userId,
        jobId,
        adzunaJobId: job.adzunaId,
        sourceJobId: job.sourceJobId,
        jobTitle: job.title,
        jobCompany: job.company,
        jobRedirectUrl: job.redirectUrl,
        content,
        tone,
        wordCount: countWords(content),
        generationParams: {
          modelVersion: env.GROQ_MODEL,
          promptVersion: PROMPT_VERSION,
          temperature,
        },
        isEdited: false,
        editedContent: undefined,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return proposal!;
}

export async function getUserProposals(userId: string): Promise<IProposal[]> {
  return Proposal.find({ userId }).sort({ updatedAt: -1 });
}

export async function getProposalById(proposalId: string, userId: string): Promise<IProposal> {
  const proposal = await Proposal.findOne({ _id: proposalId, userId });
  if (!proposal) throw ApiError.notFound('Proposal not found');
  return proposal;
}

export async function updateProposal(
  proposalId: string,
  userId: string,
  editedContent: string,
): Promise<IProposal> {
  const proposal = await Proposal.findOneAndUpdate(
    { _id: proposalId, userId },
    { $set: { editedContent, isEdited: true } },
    { new: true },
  );
  if (!proposal) throw ApiError.notFound('Proposal not found');
  return proposal;
}

export async function deleteProposal(proposalId: string, userId: string): Promise<void> {
  const result = await Proposal.deleteOne({ _id: proposalId, userId });
  if (result.deletedCount === 0) throw ApiError.notFound('Proposal not found');
}

export async function recordCopy(proposalId: string, userId: string): Promise<IProposal> {
  const proposal = await Proposal.findOneAndUpdate(
    { _id: proposalId, userId },
    { $push: { copiedAt: new Date() } },
    { new: true },
  );
  if (!proposal) throw ApiError.notFound('Proposal not found');
  return proposal;
}
