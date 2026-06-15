import axios from 'axios';
import { tokenize } from '../../utils/textUtils';
import type { JobSourceAdapter, AdapterSearchParams, NormalizedJob } from './JobSourceAdapter';

const BASE_URL = 'https://www.themuse.com/api/public/jobs';

/**
 * Maps the user's free-text search query to the nearest Muse category.
 * The Muse list endpoint has no full-text search, so we proxy via category.
 */
function queryToMuseCategory(q: string): string {
  const s = q.toLowerCase();
  if (/engineer|developer|\bdev\b|frontend|back.?end|full.?stack|software|javascript|typescript|python|react|node\.?js|java\b|golang|rust|php|\.net|ios|android/.test(s)) return 'Engineering';
  if (/data|analyst|scientist|machine.?learn|ml\b|nlp|bi\b|tableau|spark|hadoop/.test(s)) return 'Data Science';
  if (/\bdesign|ux\b|ui\b|figma|sketch|product.?design|visual/.test(s)) return 'Design & UX';
  if (/product.?manag|\bpm\b|roadmap|scrum/.test(s)) return 'Product';
  if (/market|growth|seo\b|content|brand|social.?media|copywr/.test(s)) return 'Marketing & PR';
  if (/finance|account|fintech|cfo|budget|tax/.test(s)) return 'Finance';
  if (/sales|account.?exec|business.?dev|bdr|sdr|closin/.test(s)) return 'Sales & Business Development';
  if (/\bhr\b|recruit|talent|people.?ops|hris/.test(s)) return 'HR & Recruiting';
  if (/legal|counsel|compliance|paralegal/.test(s)) return 'Legal';
  if (/ops|operation|devops|sre\b|infra|platform|cloud/.test(s)) return 'Operations & Project Management';
  return 'Engineering'; // sensible default
}

export const theMuseAdapter: JobSourceAdapter = {
  name: 'themuse',

  /** No API key required for the free public tier. */
  isEnabled: () => true,

  fetchJobs: async (params: AdapterSearchParams): Promise<NormalizedJob[]> => {
    // The Muse has no meaningful pagination for our use case — page 2+ would return
    // a different category bucket, not a continuation of page 1 results.
    // Only contribute to page 1; Adzuna handles pagination for subsequent pages.
    if (params.page > 1) return [];

    const category = queryToMuseCategory(params.q);

    const queryParams: Record<string, string | number> = {
      page:     0, // always fetch first page (0-indexed)
      category,
    };

    const { data } = await axios.get(BASE_URL, { params: queryParams, timeout: 10_000 });

    return ((data.results ?? []) as Record<string, unknown>[]).map((raw): NormalizedJob => {
      const levels     = (raw.levels     as Array<{ name: string }>) ?? [];
      const categories = (raw.categories as Array<{ name: string }>) ?? [];
      const locations  = (raw.locations  as Array<{ name: string }>) ?? [];
      const company    = raw.company as { name?: string } | undefined;
      const refs       = raw.refs    as { landing_page?: string } | undefined;

      const categoryName = categories[0]?.name ?? '';
      const locationStr  = locations.map((l) => l.name).join(', ');
      const levelNames   = levels.map((l) => l.name);

      // The Muse list endpoint returns no job description.
      // We synthesise a pseudo-description from title + category + levels so the
      // matching service still has tokens to work with (title + tags scoring).
      const pseudoDesc = [raw.name as string, categoryName, ...levelNames].filter(Boolean).join(' ');

      return {
        sourceJobId: String(raw.id),
        source:      'themuse',
        title:       ((raw.name as string) ?? '').trim(),
        company:     company?.name?.trim() || undefined,
        location:    locationStr || undefined,
        country:     'US',
        description:       pseudoDesc,
        descriptionTokens: tokenize(pseudoDesc),
        salary:      { currency: 'USD' }, // Muse doesn't expose salary in the list
        jobType:     'unknown',           // Muse doesn't expose job type in the list
        category:    categoryName || undefined,
        tags:        [
          ...categories.map((c) => c.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')),
          ...levelNames.map((l) => l.toLowerCase().replace(/[^a-z0-9]+/g, '_')),
        ],
        remoteAllowed: locationStr.toLowerCase().includes('remote') ||
                       locationStr.toLowerCase().includes('flexible'),
        redirectUrl:   refs?.landing_page ?? 'https://www.themuse.com/jobs',
        postedAt:      raw.publication_date
          ? new Date(raw.publication_date as string)
          : undefined,
      };
    });
  },
};
