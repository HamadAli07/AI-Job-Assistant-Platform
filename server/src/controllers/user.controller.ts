import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import * as userService from '../services/user.service';
import * as resumeService from '../services/resume.service';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getProfile(req.user!._id);
  ApiResponse.success(res, user);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const { profile, preferences } = req.body as {
    profile?: Parameters<typeof userService.updateProfile>[1]['profile'];
    preferences?: Parameters<typeof userService.updateProfile>[1]['preferences'];
  };
  const user = await userService.updateProfile(req.user!._id, { profile, preferences });
  ApiResponse.success(res, user);
});

export const completeOnboarding = asyncHandler(async (req: Request, res: Response) => {
  const { profile, preferences } = req.body as {
    profile?:     Parameters<typeof userService.completeOnboarding>[1]['profile'];
    preferences?: Parameters<typeof userService.completeOnboarding>[1]['preferences'];
  };
  const user = await userService.completeOnboarding(req.user!._id, { profile, preferences });
  ApiResponse.success(res, user);
});

export const parseResume = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('No resume file uploaded', 'NO_FILE_UPLOADED');
  }
  const parsed = await resumeService.parseResume(req.file.buffer, req.file.mimetype);
  ApiResponse.success(res, { parsed });
});
