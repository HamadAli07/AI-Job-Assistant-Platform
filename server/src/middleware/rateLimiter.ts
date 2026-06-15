import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';

const isDev = env.NODE_ENV !== 'production';

const rateLimitHandler = (_req: Request, _res: Response) => {
  throw ApiError.tooManyRequests();
};

export const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  // Dev/E2E: lots of login attempts; production tightens to 10.
  max: isDev ? 1000 : 10,
  keyGenerator: (req) => req.ip ?? 'unknown',
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRegisterLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  // Dev/E2E: each spec creates a fresh user; production tightens to 5.
  max: isDev ? 1000 : 5,
  keyGenerator: (req) => req.ip ?? 'unknown',
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

export const proposalGenerateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  keyGenerator: (req) => req.user?._id ?? req.ip ?? 'unknown',
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

export const jobSearchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  keyGenerator: (req) => req.user?._id ?? req.ip ?? 'unknown',
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

export const resumeParseLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyGenerator: (req) => req.user?._id ?? req.ip ?? 'unknown',
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  keyGenerator: (req) => req.user?._id ?? req.ip ?? 'unknown',
  // Skip entirely in dev/E2E — Playwright's burst pattern fails arbitrary thresholds,
  // and the limiter exists to protect production from abusive clients.
  skip: () => isDev,
  handler: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
});
