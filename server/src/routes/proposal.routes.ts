import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { proposalGenerateLimiter } from '../middleware/rateLimiter';
import * as proposalController from '../controllers/proposal.controller';

const router = Router();

router.use(authenticate);

const idParam = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID'),
});

const generateBody = z.object({
  jobId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid job ID'),
  tone: z.enum(['professional', 'enthusiastic', 'concise']).default('professional'),
});

const updateBody = z.object({
  editedContent: z.string().min(1).max(5000),
});

router.post('/generate', proposalGenerateLimiter, validate({ body: generateBody }), proposalController.generateProposal);
router.get('/', proposalController.getProposals);
router.get('/:id', validate({ params: idParam }), proposalController.getProposalById);
router.patch('/:id', validate({ params: idParam, body: updateBody }), proposalController.updateProposal);
router.delete('/:id', validate({ params: idParam }), proposalController.deleteProposal);
router.post('/:id/copy', validate({ params: idParam }), proposalController.recordCopy);

export default router;
