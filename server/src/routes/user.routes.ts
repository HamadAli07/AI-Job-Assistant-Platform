import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { resumeUpload } from '../middleware/upload';
import { resumeParseLimiter } from '../middleware/rateLimiter';
import { ApiError } from '../utils/ApiError';
import * as userController from '../controllers/user.controller';

const router = Router();

// All user routes are protected
router.use(authenticate);

const experienceBody = z.object({
  title:       z.string().trim().min(1).max(150),
  company:     z.string().trim().min(1).max(150),
  startDate:   z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/)),
  endDate:     z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/)).optional(),
  description: z.string().max(1000).optional(),
  skills:      z.array(z.string().trim().max(50)).default([]),
});

const educationBody = z.object({
  degree:         z.string().trim().min(1).max(150),
  institution:    z.string().trim().min(1).max(150),
  field:          z.string().trim().max(100).optional(),
  graduationYear: z.number().int().min(1950).max(2040).optional(),
});

const updateBody = z.object({
  profile: z.object({
    fullName:           z.string().trim().min(1).max(100).optional(),
    bio:                z.string().max(1000).optional(),
    desiredRole:        z.string().trim().max(100).optional(),
    location:           z.string().trim().max(100).optional(),
    linkedinUrl:        z.string().url().max(300).optional().or(z.literal('')),
    portfolioUrl:       z.string().url().max(300).optional().or(z.literal('')),
    remotePreference:   z.enum(['remote', 'hybrid', 'onsite', 'any']).optional(),
    experienceLevel:    z.enum(['entry', 'mid', 'senior', 'lead']).optional(),
    yearsOfExperience:  z.number().int().min(0).max(60).optional(),
    desiredSalaryMin:   z.number().min(0).optional(),
    desiredSalaryMax:   z.number().min(0).optional(),
    skills:             z.array(z.string().trim().max(50)).max(50).optional(),
    experiences:        z.array(experienceBody).optional(),
    education:          z.array(educationBody).optional(),
  }).optional(),
  preferences: z.object({
    jobTypes:          z.array(z.enum(['full_time', 'part_time', 'contract', 'internship'])).optional(),
    industries:        z.array(z.string().trim().max(100)).optional(),
    excludedCompanies: z.array(z.string().trim().max(150)).optional(),
  }).optional(),
});

router.get('/',                    userController.getProfile);
router.put('/', validate({ body: updateBody }), userController.updateProfile);
router.post('/complete-onboarding', validate({ body: updateBody }), userController.completeOnboarding);

/**
 * Wraps the multer middleware so that multer's own errors (e.g. file too
 * large, custom fileFilter rejection) are normalised into ApiError responses.
 */
function handleResumeUpload(req: Request, res: Response, next: NextFunction) {
  resumeUpload.single('resume')(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(ApiError.badRequest('Resume must be 5 MB or smaller', 'FILE_TOO_LARGE'));
      }
      return next(ApiError.badRequest(err.message, 'UPLOAD_ERROR'));
    }
    return next(err); // ApiError from fileFilter, passed straight through
  });
}

router.post(
  '/resume/parse',
  resumeParseLimiter,
  handleResumeUpload,
  userController.parseResume,
);

export default router;
