import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import * as appController from '../controllers/application.controller';

const router = Router();

router.use(authenticate);

const idParam = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID'),
});

const jobSnapshotSchema = z.object({
  source: z.enum(['adzuna', 'remotive', 'themuse', 'arbeitnow']),
  sourceJobId: z.string().min(1),
  /** Legacy field — kept for old client builds; new clients should send source+sourceJobId */
  adzunaId: z.string().min(1).optional(),
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().max(200).optional(),
  location: z.string().trim().max(200).optional(),
  salary: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    currency: z.string().default('USD'),
  }).optional(),
  redirectUrl: z.string().url(),
  jobType: z.string().max(50).optional(),
  tags: z.array(z.string().trim().max(100)).default([]),
});

const createBody = z.object({
  jobId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  jobSnapshot: jobSnapshotSchema,
  matchScore: z.number().min(0).max(100).optional(),
});

const stageBody = z.object({
  stage: z.enum(['saved', 'applied', 'interview', 'offered', 'rejected']),
  note: z.string().max(500).optional(),
});

const notesBody = z.object({
  notes: z.string().max(2000).optional(),
  interviewDate: z.string().datetime({ offset: true }).optional(),
});

router.post('/', validate({ body: createBody }), appController.createApplication);
router.get('/', appController.getApplications);
router.get('/:id', validate({ params: idParam }), appController.getApplicationById);
router.patch('/:id/stage', validate({ params: idParam, body: stageBody }), appController.updateStage);
router.patch('/:id/notes', validate({ params: idParam, body: notesBody }), appController.updateNotes);
router.delete('/:id', validate({ params: idParam }), appController.deleteApplication);

export default router;
