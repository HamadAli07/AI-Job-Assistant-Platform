import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import * as proposalService from '../services/proposal.service';

export const generateProposal = asyncHandler(async (req: Request, res: Response) => {
  const { jobId, tone } = req.body as { jobId: string; tone?: string };
  if (!jobId) throw ApiError.badRequest('jobId is required', 'MISSING_JOB_ID');

  const proposal = await proposalService.generateProposal(
    req.user!._id,
    jobId,
    (tone as 'professional' | 'enthusiastic' | 'concise') ?? 'professional',
  );
  ApiResponse.created(res, proposal);
});

export const getProposals = asyncHandler(async (req: Request, res: Response) => {
  const proposals = await proposalService.getUserProposals(req.user!._id);
  ApiResponse.success(res, proposals, 200, { total: proposals.length });
});

export const getProposalById = asyncHandler(async (req: Request, res: Response) => {
  const proposal = await proposalService.getProposalById(req.params.id as string, req.user!._id);
  ApiResponse.success(res, proposal);
});

export const updateProposal = asyncHandler(async (req: Request, res: Response) => {
  const { editedContent } = req.body as { editedContent: string };
  const proposal = await proposalService.updateProposal(
    req.params.id as string,
    req.user!._id,
    editedContent,
  );
  ApiResponse.success(res, proposal);
});

export const deleteProposal = asyncHandler(async (req: Request, res: Response) => {
  await proposalService.deleteProposal(req.params.id as string, req.user!._id);
  ApiResponse.noContent(res);
});

export const recordCopy = asyncHandler(async (req: Request, res: Response) => {
  const proposal = await proposalService.recordCopy(req.params.id as string, req.user!._id);
  ApiResponse.success(res, proposal);
});
