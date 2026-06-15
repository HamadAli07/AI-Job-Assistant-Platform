import { Job, IJob } from '../models/Job.model';
import { env } from '../config/env';
import { normalizeQueryParam } from '../utils/textUtils';
import type { NormalizedJob } from './adapters/JobSourceAdapter';
import type { JobSource } from '../models/Job.model';

export interface CacheParams {
  q:        string;
  country:  string;
  jobType?: string;
}

/**
 * Cache key format:
 *   jobs:{source}:{country}:{q}:{jobType}
 *
 * `page` is intentionally excluded — adapters always fetch page 1 from the
 * external API, building a complete pool that is then paginated in-memory by
 * job.service.ts. Including page in the key would cause every page-2/3 request
 * to miss the cache, trigger a live adapter fetch for a different (smaller)
 * result set, and return an empty slice.
 *
 * `q` is the profile-derived desiredRole — shared cache across all users with
 * the same desired role. Source is included so each adapter has its own
 * independent bucket (Adzuna hit never blocks a fresh Remotive fetch).
 */
export function buildCacheKey(source: JobSource, params: CacheParams): string {
  return [
    'jobs',
    source,
    params.country.toLowerCase(),
    normalizeQueryParam(params.q),
    normalizeQueryParam(params.jobType ?? 'any'),
  ].join(':');
}

export async function getCachedJobs(cacheKey: string): Promise<IJob[] | null> {
  const now  = new Date();
  const docs = await Job.find({ cacheKey, expiresAt: { $gt: now } }).lean();
  return docs.length > 0 ? (docs as unknown as IJob[]) : null;
}

/**
 * Bulk-upserts a batch of NormalizedJob objects.
 * Uses (source, sourceJobId) as the stable identity key.
 * Also writes `adzunaId = sourceJobId` for backward-compat with
 * Application.jobSnapshot.adzunaId.
 */
export async function upsertJobs(jobs: NormalizedJob[], cacheKey: string): Promise<IJob[]> {
  if (jobs.length === 0) return [];

  const now = new Date();

  // Cache key: jobs(0):source(1):country(2):q(3):jobType(4)
  // Page is not in the key — adapters always fetch page 1 (full pool).
  const ttlHours = env.JOB_CACHE_TTL_HOURS;
  const expiresAt   = new Date(now.getTime() + ttlHours * 60 * 60 * 1000);

  await Job.bulkWrite(
    jobs.map((j) => ({
      updateOne: {
        filter: { source: j.source, sourceJobId: j.sourceJobId },
        update: {
          $set: {
            source:      j.source,
            sourceJobId: j.sourceJobId,
            // Backward compat: Application.jobSnapshot.adzunaId reads this field
            adzunaId:    j.sourceJobId,
            cacheKey,
            title:             j.title,
            company:           j.company,
            location:          j.location,
            country:           j.country,
            description:       j.description,
            descriptionTokens: j.descriptionTokens,
            salary:            j.salary,
            jobType:           j.jobType,
            category:          j.category,
            tags:              j.tags,
            remoteAllowed:     j.remoteAllowed,
            redirectUrl:       j.redirectUrl,
            postedAt:          j.postedAt,
            fetchedAt:         now,
            expiresAt,
          },
        },
        upsert: true,
      },
    })),
  );

  const sourceJobIds = jobs.map((j) => j.sourceJobId);
  const source       = jobs[0]?.source;
  const saved = await Job.find({ source, sourceJobId: { $in: sourceJobIds } }).lean();
  return saved as unknown as IJob[];
}

export async function invalidateCache(cacheKey: string): Promise<number> {
  const result = await Job.deleteMany({ cacheKey });
  return result.deletedCount;
}
