import axios from 'axios';
import { env } from '../../config/env';
import { tokenize, stripHtml } from '../../utils/textUtils';
import type { JobType } from '../../models/Job.model';
import type { JobSourceAdapter, AdapterSearchParams, NormalizedJob } from './JobSourceAdapter';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapJobType(category: string, title: string, raw: any): JobType {
  const text = `${category} ${title} ${raw.contract_time ?? ''} ${raw.contract_type ?? ''}`.toLowerCase();
  if (text.includes('part') || text.includes('part-time')) return 'part_time';
  if (text.includes('contract') || text.includes('freelance')) return 'contract';
  if (text.includes('internship') || text.includes('intern')) return 'internship';
  if (text.includes('full') || text.includes('permanent')) return 'full_time';
  return 'unknown';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isRemote(raw: any): boolean {
  const text = `${raw.title ?? ''} ${raw.description ?? ''} ${raw.location?.display_name ?? ''}`.toLowerCase();
  return text.includes('remote') || text.includes('work from home') || text.includes('wfh');
}

export const adzunaAdapter: JobSourceAdapter = {
  name: 'adzuna',

  isEnabled: () => Boolean(env.ADZUNA_APP_ID && env.ADZUNA_API_KEY),

  fetchJobs: async (params: AdapterSearchParams): Promise<NormalizedJob[]> => {
    const { q, country, page, limit, jobType } = params;

    const queryParams: Record<string, string | number> = {
      app_id:           env.ADZUNA_APP_ID,
      app_key:          env.ADZUNA_API_KEY,
      results_per_page: limit,
      what:             q,
    };

    if (jobType === 'full_time')  queryParams.full_time = 1;
    else if (jobType === 'part_time') queryParams.part_time = 1;
    else if (jobType === 'contract')  queryParams.contract  = 1;

    const url = `${env.ADZUNA_BASE_URL}/v1/api/jobs/${country}/search/${page}`;
    const { data } = await axios.get(url, { params: queryParams, timeout: 10_000 });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data.results ?? []).map((raw: any): NormalizedJob => {
      const plain         = stripHtml(raw.description ?? '');
      const categoryLabel = raw.category?.label ?? '';

      return {
        sourceJobId: raw.id,
        source:      'adzuna',
        title:       raw.title?.trim() ?? '',
        company:     raw.company?.display_name?.trim(),
        location:    raw.location?.display_name?.trim(),
        country:     country.toUpperCase(),
        description:       plain,
        descriptionTokens: tokenize(plain),
        salary: {
          min:      raw.salary_min ? Math.round(raw.salary_min) : undefined,
          max:      raw.salary_max ? Math.round(raw.salary_max) : undefined,
          currency: 'GBP',
        },
        jobType:      mapJobType(categoryLabel, raw.title ?? '', raw),
        category:     categoryLabel || undefined,
        tags:         categoryLabel ? [categoryLabel.toLowerCase().replace(/\s+/g, '_')] : [],
        remoteAllowed: isRemote(raw),
        redirectUrl:   raw.redirect_url,
        postedAt:      raw.created ? new Date(raw.created) : undefined,
      };
    });
  },
};
