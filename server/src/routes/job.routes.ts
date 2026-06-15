import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { jobSearchLimiter } from '../middleware/rateLimiter';
import * as jobController from '../controllers/job.controller';

const router = Router();

router.use(authenticate);

const searchQuery = z.object({
  country: z.string().trim().length(2).default('gb'),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  jobType: z.enum(['full_time', 'part_time', 'contract', 'internship']).optional(),
  remote: z.enum(['true', 'false']).optional(),
});

const jobIdParam = z.object({
  jobId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid job ID'),
});

const refreshBody = z.object({
  cacheKey: z.string().min(1).max(300),
});

router.get('/', jobSearchLimiter, validate({ query: searchQuery }), jobController.searchJobs);
router.get('/matched', jobController.getMatchedJobs);
router.get('/:jobId', validate({ params: jobIdParam }), jobController.getJobById);
router.post('/refresh', validate({ body: refreshBody }), jobController.refreshCache);

export default router;
