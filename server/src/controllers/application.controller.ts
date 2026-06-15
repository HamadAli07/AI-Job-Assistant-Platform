import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import * as appService from '../services/application.service';
import type { IJobSnapshot } from '../models/Application.model';

export const createApplication = asyncHandler(async (req: Request, res: Response) => {
  const { jobId, jobSnapshot, matchScore } = req.body as {
    jobId?: string;
    jobSnapshot: IJobSnapshot;
    matchScore?: number;
  };
  if (!jobSnapshot) throw ApiError.badRequest('jobSnapshot is required', 'MISSING_SNAPSHOT');

  const app = await appService.createApplication(req.user!._id, jobSnapshot, jobId, matchScore);
  ApiResponse.created(res, app);
});

export const getApplications = asyncHandler(async (req: Request, res: Response) => {
  const apps = await appService.getUserApplications(req.user!._id);
  ApiResponse.success(res, apps, 200, { total: apps.length });
});

export const getApplicationById = asyncHandler(async (req: Request, res: Response) => {
  const app = await appService.getApplicationById(req.params.id as string, req.user!._id);
  ApiResponse.success(res, app);
});

export const updateStage = asyncHandler(async (req: Request, res: Response) => {
  const { stage, note } = req.body as { stage: string; note?: string };
  const app = await appService.updateStage(
    req.params.id as string,
    req.user!._id,
    stage as import('../models/Application.model').ApplicationStage,
    note,
  );
  ApiResponse.success(res, app);
});

export const updateNotes = asyncHandler(async (req: Request, res: Response) => {
  const { notes, interviewDate } = req.body as { notes?: string; interviewDate?: string };
  const app = await appService.updateNotes(
    req.params.id as string,
    req.user!._id,
    notes,
    interviewDate ? new Date(interviewDate) : undefined,
  );
  ApiResponse.success(res, app);
});

export const deleteApplication = asyncHandler(async (req: Request, res: Response) => {
  await appService.deleteApplication(req.params.id as string, req.user!._id);
  ApiResponse.noContent(res);
});
