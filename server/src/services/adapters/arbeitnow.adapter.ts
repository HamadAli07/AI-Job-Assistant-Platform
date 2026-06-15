import axios from 'axios';
import { tokenize, stripHtml } from '../../utils/textUtils';
import type { JobType } from '../../models/Job.model';
import type { JobSourceAdapter, AdapterSearchParams, NormalizedJob } from './JobSourceAdapter';

const BASE_URL = 'https://arbeitnow.com/api/job-board-api';

function mapJobType(jobTypes: string[]): JobType {
  const t = (jobTypes ?? []).join(' ').toLowerCase();
  if (t.includes('full'))                          return 'full_time';
  if (t.includes('part'))                          return 'part_time';
  if (t.includes('contract') || t.includes('freelance')) return 'contract';
  if (t.includes('intern'))                        return 'internship';
  return 'unknown';
}

export const arbeitnowAdapter: JobSourceAdapter = {
  name: 'arbeitnow',

  /** No API key required. */
  isEnabled: () => true,

  fetchJobs: async (params: AdapterSearchParams): Promise<NormalizedJob[]> => {
    // Arbeitnow returns unrelated European jobs on page 2+ (no real keyword pagination).
    // Only contribute to page 1; Adzuna handles pagination for subsequent pages.
    if (params.page > 1) return [];

    const queryParams: Record<string, string | number> = {
      page: 1, // always fetch first page
    };
    // Arbeitnow accepts ?q= for keyword filtering (best-effort — may be silently ignored)
    if (params.q.trim()) queryParams.q = params.q.trim();

    const { data } = await axios.get(BASE_URL, { params: queryParams, timeout: 10_000 });

    return ((data.data ?? []) as Record<string, unknown>[]).map((raw): NormalizedJob => {
      const plain     = stripHtml((raw.description as string) ?? '');
      const tags      = Array.isArray(raw.tags)      ? (raw.tags      as string[]) : [];
      const jobTypes  = Array.isArray(raw.job_types) ? (raw.job_types as string[]) : [];

      return {
        sourceJobId: raw.slug as string,
        source:      'arbeitnow',
        title:       ((raw.title        as string) ?? '').trim(),
        company:     ((raw.company_name as string) ?? '').trim() || undefined,
        location:    ((raw.location     as string) ?? '').trim() || undefined,
        country:     undefined, // Arbeitnow is EU-wide, no single country
        description:       plain,
        descriptionTokens: tokenize(plain),
        salary:      { currency: 'EUR' }, // Arbeitnow rarely includes salary data
        jobType:     mapJobType(jobTypes),
        category:    undefined,
        tags:        [
          ...tags,
          ...jobTypes.map((t) => t.toLowerCase().replace(/\s+/g, '_')),
        ],
        remoteAllowed: Boolean(raw.remote),
        redirectUrl:   raw.url as string,
        postedAt:      raw.created_at
          ? new Date((raw.created_at as number) * 1000) // Unix timestamp → Date
          : undefined,
      };
    });
  },
};
