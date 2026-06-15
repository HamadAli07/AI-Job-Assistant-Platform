import axios from 'axios';
import { tokenize, stripHtml } from '../../utils/textUtils';
import type { JobType } from '../../models/Job.model';
import type { JobSourceAdapter, AdapterSearchParams, NormalizedJob } from './JobSourceAdapter';

const BASE_URL = 'https://remotive.com/api/remote-jobs';

function mapJobType(raw: string): JobType {
  const t = (raw ?? '').toLowerCase();
  if (t.includes('full'))                          return 'full_time';
  if (t.includes('part'))                          return 'part_time';
  if (t.includes('contract') || t.includes('freelance')) return 'contract';
  if (t.includes('intern'))                        return 'internship';
  return 'full_time'; // Remotive is predominantly full-time
}

/**
 * Extracts numeric min/max from salary strings like:
 *   "$80k - $120k", "80,000 - 120,000", "€60000", "Competitive"
 */
function parseSalary(s?: string): { min?: number; max?: number; currency: string } {
  if (!s) return { currency: 'USD' };
  // Normalise "80k" → "80000"
  const expanded = s.replace(/(\d+(?:\.\d+)?)\s*k/gi, (_, n) =>
    String(Math.round(parseFloat(n) * 1000)),
  );
  const nums = expanded.match(/\d{4,7}/g); // 4-7 digit sequences = sensible salary range
  if (!nums) return { currency: 'USD' };
  return {
    min:      parseInt(nums[0], 10),
    max:      nums[1] ? parseInt(nums[1], 10) : undefined,
    currency: 'USD',
  };
}

export const remotiveAdapter: JobSourceAdapter = {
  name: 'remotive',

  /** No API key required. */
  isEnabled: () => true,

  fetchJobs: async (params: AdapterSearchParams): Promise<NormalizedJob[]> => {
    // Remotive has no pagination offset — we only meaningfully fetch page 1.
    // Callers should skip this adapter for page > 1 (the registry handles it).
    if (params.page > 1) return [];

    const queryParams: Record<string, string | number> = {
      limit: Math.min(params.limit, 100),
    };
    if (params.q.trim()) queryParams.search = params.q.trim();

    const { data } = await axios.get(BASE_URL, { params: queryParams, timeout: 10_000 });

    return ((data.jobs ?? []) as Record<string, unknown>[]).map((raw): NormalizedJob => {
      const plain    = stripHtml((raw.description as string) ?? '');
      const tags     = Array.isArray(raw.tags) ? (raw.tags as string[]) : [];
      const category = ((raw.category as string) ?? '').trim();

      return {
        sourceJobId: String(raw.id),
        source:      'remotive',
        title:       ((raw.title as string) ?? '').trim(),
        company:     ((raw.company_name as string) ?? '').trim() || undefined,
        location:    ((raw.candidate_required_location as string) ?? 'Worldwide').trim(),
        country:     undefined,
        description:       plain,
        descriptionTokens: tokenize(plain),
        salary:      parseSalary(raw.salary as string | undefined),
        jobType:     mapJobType((raw.job_type as string) ?? ''),
        category:    category || undefined,
        tags:        category ? [...tags, category.toLowerCase()] : tags,
        remoteAllowed: true, // every Remotive job is remote
        redirectUrl:   raw.url as string,
        postedAt:      raw.publication_date ? new Date(raw.publication_date as string) : undefined,
      };
    });
  },
};
