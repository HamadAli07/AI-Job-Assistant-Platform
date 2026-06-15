import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import * as jobService from '../services/job.service';
import * as cache from '../services/cache.service';
import { getMatchLabel, ScoredJob } from '../services/matching.service';
import type { IJob } from '../models/Job.model';

/**
 * Strips internal/cache-only fields from a job document before sending to clients.
 * These fields are used server-side for matching and cache management but must
 * never be exposed in API responses:
 *   - descriptionTokens: large token array used only for skill matching
 *   - cacheKey:          internal cache bucket identifier
 *   - fetchedAt:         internal cache timestamp
 *   - expiresAt:         MongoDB TTL field
 *   - __v:               Mongoose document version
 *   - createdAt/updatedAt: internal DB audit fields not needed by the frontend
 */
function sanitizeJob(job: IJob) {
  /* eslint-disable @typescript-eslint/no-unused-vars */
  const {
    descriptionTokens,
    cacheKey,
    fetchedAt,
    expiresAt,
    __v,
    createdAt,
    updatedAt,
    ...publicFields
  } = job as unknown as Record<string, unknown>;
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return publicFields;
}

function formatScored(scored: ScoredJob[]) {
  return scored.map(({ job, matchScore, matchDetails }) => ({
    ...sanitizeJob(job),
    matchScore,
    matchLabel: getMatchLabel(matchScore),
    matchDetails,
  }));
}

export const searchJobs = asyncHandler(async (req: Request, res: Response) => {
  const country = (req.query.country as string) ?? 'gb';
  const page    = (req.query.page  as string) ?? '1';
  const limit   = (req.query.limit as string) ?? '20';
  const jobType = req.query.jobType as string | undefined;
  const remote  = req.query.remote  as string | undefined;

  // q is no longer user-supplied — job.service.searchJobs derives it from the
  // user's profile.desiredRole so results are always profile-relevant.
  const result = await jobService.searchJobs(req.user!._id, {
    country,
    page: Math.max(1, parseInt(page, 10) || 1),
    limit: Math.min(50, parseInt(limit, 10) || 20),
    jobType,
    remote: remote === 'true',
  });

  if (result.stale) res.setHeader('X-Cache-Stale', 'true');
  res.setHeader('X-Cache-Hit', String(result.fromCache));

  ApiResponse.success(res, formatScored(result.jobs), 200, {
    page: parseInt(page, 10) || 1,
    limit: parseInt(limit, 10) || 20,
    total: result.total,       // full pool size, not the page slice length
    fromCache: result.fromCache,
  });
});

export const getMatchedJobs = asyncHandler(async (req: Request, res: Response) => {
  const scored = await jobService.getMatchedJobs(req.user!._id);
  ApiResponse.success(res, formatScored(scored), 200, { total: scored.length });
});

export const getJobById = asyncHandler(async (req: Request, res: Response) => {
  const jobId = req.params.jobId as string;
  const scored = await jobService.getJobById(jobId, req.user!._id);
  ApiResponse.success(res, {
    ...sanitizeJob(scored.job),
    matchScore: scored.matchScore,
    matchLabel: getMatchLabel(scored.matchScore),
    matchDetails: scored.matchDetails,
  });
});

export const refreshCache = asyncHandler(async (req: Request, res: Response) => {
  const { cacheKey } = req.body as { cacheKey: string };
  if (!cacheKey) throw ApiError.badRequest('cacheKey is required', 'MISSING_CACHE_KEY');
  const deleted = await cache.invalidateCache(cacheKey);
  ApiResponse.success(res, { deleted });
});
