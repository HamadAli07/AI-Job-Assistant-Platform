import { User } from '../models/User.model';
import { Job, IJob } from '../models/Job.model';
import { ApiError } from '../utils/ApiError';
import { getEnabledAdapters } from './adapters/index';
import type { JobSourceAdapter } from './adapters/index';
import * as cache   from './cache.service';
import * as matching from './matching.service';

export interface JobSearchParams {
  country:  string;
  page:     number;
  limit:    number;
  jobType?: string;
  remote?:  boolean;
}

export interface JobSearchResult {
  jobs:       matching.ScoredJob[];
  total:      number;   // full pool size before pagination slice
  fromCache:  boolean;
  stale:      boolean;
}

// ─── Deduplication ─────────────────────────────────────────────────────────────

function normalizeText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function fingerprint(job: IJob): string {
  return `${normalizeText(job.title).slice(0, 60)}|${normalizeText(job.company ?? '').slice(0, 40)}`;
}

/**
 * Removes cross-source duplicates.
 * When two jobs share the same normalised (title | company) we keep whichever
 * has the longer description (more data = better matching signal).
 */
function deduplicateJobs(jobs: IJob[]): IJob[] {
  const seen = new Map<string, IJob>();
  for (const job of jobs) {
    const fp       = fingerprint(job);
    const existing = seen.get(fp);
    if (!existing || job.description.length > existing.description.length) {
      seen.set(fp, job);
    }
  }
  return Array.from(seen.values());
}

// ─── Per-source fetch (cache → live → stale) ──────────────────────────────────

// Internal params used by adapters — extends public JobSearchParams with
// the profile-derived query (q) that is never exposed to API clients.
interface AdapterCallParams extends JobSearchParams {
  q: string;
}

async function fetchFromSource(
  adapter: JobSourceAdapter,
  params:  AdapterCallParams,
): Promise<{ jobs: IJob[]; fromCache: boolean; stale: boolean }> {
  const cacheKey = cache.buildCacheKey(adapter.name, {
    q:       params.q,
    country: params.country,
    jobType: params.jobType,
  });

  // 1. Cache hit
  const cached = await cache.getCachedJobs(cacheKey);
  if (cached) return { jobs: cached, fromCache: true, stale: false };

  // 2. Live fetch — always page 1 so the adapter returns its full result set.
  // Pagination is applied in-memory after merging all sources (see scoreAll →
  // scored.slice). Passing params.page here would cause external APIs to return
  // an offset window (e.g. results 21-40) that, after merge+dedup with a handful
  // of other sources, produces an undersized pool and an empty in-memory slice.
  try {
    const fresh = await adapter.fetchJobs({
      q:       params.q,
      country: params.country,
      page:    1,
      limit:   params.limit,
      jobType: params.jobType,
    });
    const saved = await cache.upsertJobs(fresh, cacheKey);
    return { jobs: saved, fromCache: false, stale: false };
  } catch {
    // 3. Stale fallback — serve expired docs for this source rather than nothing
    const staleJobs = await Job.find({ cacheKey }).lean();
    if (staleJobs.length > 0) {
      return { jobs: staleJobs as unknown as IJob[], fromCache: true, stale: true };
    }
    // Nothing to serve for this source — let the caller skip it
    throw new Error(`Source ${adapter.name} unavailable`);
  }
}

// ─── Public API ────────────────────────────────────────────────────────────────

export async function searchJobs(
  userId: string,
  params: JobSearchParams,
): Promise<JobSearchResult> {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  // Derive search query from the user's profile — never from user-typed input.
  // This keeps adapter queries relevant and the cache shared across users with
  // the same desired role.
  const q = user.profile.desiredRole?.trim() || 'developer';

  // Internal adapter params include the profile-derived q
  const adapterParams = { ...params, q };

  const adapters = getEnabledAdapters();

  // Fetch from all sources in parallel; a single source failure never blocks others
  const outcomes = await Promise.allSettled(
    adapters.map((adapter) => fetchFromSource(adapter, adapterParams)),
  );

  const allJobs: IJob[] = [];
  let anyFromCache = false;
  let anyStale     = false;

  for (const outcome of outcomes) {
    if (outcome.status === 'fulfilled') {
      allJobs.push(...outcome.value.jobs);
      if (outcome.value.fromCache) anyFromCache = true;
      if (outcome.value.stale)     anyStale     = true;
    }
    // rejected = source failed entirely (already tried stale) — skip silently
  }

  if (allJobs.length === 0) {
    throw ApiError.serviceUnavailable(
      'Job search is temporarily unavailable',
      'JOB_SEARCH_ERROR',
    );
  }

  // Deduplicate same job appearing in multiple sources
  const unique = deduplicateJobs(allJobs);

  // Post-filters (applied after merge, not inside adapters, to keep cache broadly useful)
  const filtered = params.remote ? unique.filter((j) => j.remoteAllowed) : unique;

  // Score against the user's profile — no keyword bias, pure profile relevance.
  const scored = matching.scoreAll(filtered, user.profile, user.preferences);

  // Paginate the scored pool in-memory.
  // Adapters each return up to `params.limit` items; after merge+dedup the full
  // pool can be many times larger than one page. Slice here so the client always
  // gets exactly `limit` items and a correct `total` for its pagination controls.
  const total = scored.length;
  const start = (params.page - 1) * params.limit;
  const pageJobs = scored.slice(start, start + params.limit);

  return { jobs: pageJobs, total, fromCache: anyFromCache, stale: anyStale };
}

export async function getMatchedJobs(userId: string): Promise<matching.ScoredJob[]> {
  const result = await searchJobs(userId, { country: 'gb', page: 1, limit: 20 });
  return result.jobs.slice(0, 20);
}

export async function getJobById(
  jobId:  string,
  userId: string,
): Promise<matching.ScoredJob> {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  const job = await Job.findById(jobId).lean();
  if (!job) throw ApiError.notFound('Job not found or expired');

  return matching.scoreJob(job as unknown as IJob, user.profile, user.preferences);
}

export async function refreshCacheKey(cacheKey: string): Promise<number> {
  return cache.invalidateCache(cacheKey);
}
