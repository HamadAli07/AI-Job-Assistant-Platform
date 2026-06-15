import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import { z } from 'zod';
import { ApiError } from '../utils/ApiError';
import * as groq from './groq.service';

const MAX_TEXT_CHARS = 6000; // ~ 2-3 pages of resume text, keeps Groq tokens bounded
const MIN_TEXT_CHARS = 50;   // Anything shorter is almost certainly a parse failure

// ─── Output schema (Zod-validated post-Groq) ──────────────────────────────────
//
// Every field is optional — Groq may not find each datum, and that's fine.
// Strings are trimmed, arrays are capped at sensible limits to mirror the
// User model constraints.

const yearMonth = z.string().regex(/^\d{4}-\d{2}$/);

const parsedExperienceSchema = z.object({
  title:       z.string().trim().min(1).max(150),
  company:     z.string().trim().min(1).max(150),
  startDate:   yearMonth,
  endDate:     yearMonth.optional(),
  description: z.string().max(1000).optional(),
  skills:      z.array(z.string().trim().min(1).max(50)).max(20).default([]),
});

const parsedEducationSchema = z.object({
  degree:         z.string().trim().min(1).max(150),
  institution:    z.string().trim().min(1).max(150),
  field:          z.string().trim().max(100).optional(),
  graduationYear: z.number().int().min(1950).max(2040).optional(),
});

const parsedResumeSchema = z.object({
  fullName:          z.string().trim().min(1).max(100).optional(),
  bio:               z.string().trim().max(1000).optional(),
  desiredRole:       z.string().trim().max(100).optional(),
  location:          z.string().trim().max(100).optional(),
  yearsOfExperience: z.number().int().min(0).max(60).optional(),
  experienceLevel:   z.enum(['entry', 'mid', 'senior', 'lead']).optional(),
  linkedinUrl:       z.string().url().max(300).optional(),
  portfolioUrl:      z.string().url().max(300).optional(),
  skills:            z.array(z.string().trim().min(1).max(50)).max(50).default([]),
  experiences:       z.array(parsedExperienceSchema).max(20).default([]),
  education:         z.array(parsedEducationSchema).max(10).default([]),
});

export type ParsedResumeResult = z.infer<typeof parsedResumeSchema>;

// ─── Text extraction ──────────────────────────────────────────────────────────

async function extractText(buffer: Buffer, mimetype: string): Promise<string> {
  try {
    if (mimetype === 'application/pdf') {
      // pdf-parse 1.x: simple function call, returns { text, numpages, ... }
      const result = await pdf(buffer);
      return result.text;
    }
    if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    throw ApiError.badRequest('Unsupported file type', 'INVALID_FILE_TYPE');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('[resume.service] text extraction failed:', err);
    throw ApiError.badRequest(
      'Could not read the resume — the file may be corrupted, encrypted, or scanned (image-only).',
      'RESUME_PARSE_FAILED',
    );
  }
}

// ─── Groq prompt ──────────────────────────────────────────────────────────────

function buildPrompt(resumeText: string): string {
  const truncated = resumeText.slice(0, MAX_TEXT_CHARS);

  return `You are a resume parser. Extract structured data from the resume text below and return ONLY valid JSON. Do not include any preamble, explanation, code fences, or labels.

Return JSON matching exactly this TypeScript shape (omit fields you cannot find — never invent data):

{
  "fullName"?:          string,
  "bio"?:               string,                                            // 1-2 sentence professional summary, derived from the resume
  "desiredRole"?:       string,                                            // most recent or target role
  "location"?:          string,                                            // city/country if present
  "yearsOfExperience"?: number,                                            // integer 0-60, sum of professional experience
  "experienceLevel"?:   "entry" | "mid" | "senior" | "lead",
  "linkedinUrl"?:       string,                                            // full https URL
  "portfolioUrl"?:      string,                                            // full https URL
  "skills"?:            string[],                                          // technical skills, tools, languages
  "experiences"?: {
    "title":       string,
    "company":     string,
    "startDate":   "YYYY-MM",                                              // required if listed
    "endDate"?:    "YYYY-MM",                                              // omit if current/present
    "description"?: string,                                                // 1-3 sentences max
    "skills"?:     string[]
  }[],
  "education"?: {
    "degree":          string,
    "institution":     string,
    "field"?:          string,
    "graduationYear"?: number
  }[]
}

Rules:
- Dates MUST be "YYYY-MM" format. If only the year is given, use "YYYY-01". If currently held, omit endDate.
- experienceLevel: "entry" (<2 yrs), "mid" (2-5 yrs), "senior" (5-10 yrs), "lead" (10+ yrs or management).
- If you cannot find a field, omit it entirely — do not return null or empty strings.
- Output MUST be valid JSON, parseable by JSON.parse, with no trailing commas.

RESUME TEXT:
"""
${truncated}
"""

Return the JSON now:`;
}

// ─── JSON extraction (defensive — Groq sometimes wraps in code fences) ────────

function extractJson(raw: string): unknown {
  // Strip markdown code fences if present
  let text = raw.trim();
  const fenceMatch = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  // Find the first '{' and last '}' — slice to that range as a fallback
  const firstBrace = text.indexOf('{');
  const lastBrace  = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw ApiError.badRequest(
      'AI extraction returned invalid output — please try again or fill the form manually.',
      'RESUME_PARSE_FAILED',
    );
  }
}

// ─── Best-effort Zod parse (drops bad nested entries instead of failing all) ──

function safeParse(raw: unknown): ParsedResumeResult {
  // First try strict — if that works, return it
  const strict = parsedResumeSchema.safeParse(raw);
  if (strict.success) return strict.data;

  // Otherwise, salvage what we can: parse top-level fields individually,
  // and filter the array fields entry-by-entry.
  const obj = (raw && typeof raw === 'object') ? (raw as Record<string, unknown>) : {};
  const result: ParsedResumeResult = { skills: [], experiences: [], education: [] };

  const tryAssign = <K extends keyof ParsedResumeResult>(
    key: K,
    schema: z.ZodTypeAny,
  ) => {
    const parsed = schema.safeParse(obj[key as string]);
    if (parsed.success) result[key] = parsed.data;
  };

  tryAssign('fullName',          parsedResumeSchema.shape.fullName);
  tryAssign('bio',               parsedResumeSchema.shape.bio);
  tryAssign('desiredRole',       parsedResumeSchema.shape.desiredRole);
  tryAssign('location',          parsedResumeSchema.shape.location);
  tryAssign('yearsOfExperience', parsedResumeSchema.shape.yearsOfExperience);
  tryAssign('experienceLevel',   parsedResumeSchema.shape.experienceLevel);
  tryAssign('linkedinUrl',       parsedResumeSchema.shape.linkedinUrl);
  tryAssign('portfolioUrl',      parsedResumeSchema.shape.portfolioUrl);

  if (Array.isArray(obj.skills)) {
    result.skills = obj.skills
      .map((s) => z.string().trim().min(1).max(50).safeParse(s))
      .filter((p): p is z.SafeParseSuccess<string> => p.success)
      .map((p) => p.data)
      .slice(0, 50);
  }

  if (Array.isArray(obj.experiences)) {
    result.experiences = obj.experiences
      .map((e) => parsedExperienceSchema.safeParse(e))
      .filter((p): p is z.SafeParseSuccess<z.infer<typeof parsedExperienceSchema>> => p.success)
      .map((p) => p.data)
      .slice(0, 20);
  }

  if (Array.isArray(obj.education)) {
    result.education = obj.education
      .map((e) => parsedEducationSchema.safeParse(e))
      .filter((p): p is z.SafeParseSuccess<z.infer<typeof parsedEducationSchema>> => p.success)
      .map((p) => p.data)
      .slice(0, 10);
  }

  return result;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Parses an uploaded resume Buffer and returns extracted profile data.
 * The Buffer is processed in memory and never persisted.
 */
export async function parseResume(
  buffer: Buffer,
  mimetype: string,
): Promise<ParsedResumeResult> {
  // 1. Extract text
  const text = (await extractText(buffer, mimetype)).trim();

  if (text.length < MIN_TEXT_CHARS) {
    throw ApiError.badRequest(
      'The resume appears to be empty or unreadable (image-only PDFs are not supported).',
      'RESUME_PARSE_FAILED',
    );
  }

  // 2. Ask Groq to structure the data (low temp for deterministic extraction)
  const prompt = buildPrompt(text);
  const raw = await groq.generate(prompt, 0.1);

  // 3. Parse + validate
  const json = extractJson(raw);
  const parsed = safeParse(json);

  return parsed;
}
