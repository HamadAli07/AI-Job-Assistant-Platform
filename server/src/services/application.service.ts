import mongoose from 'mongoose';
import sanitizeHtml from 'sanitize-html';
import { Application, IApplication, ApplicationStage, IJobSnapshot } from '../models/Application.model';
import { ApiError } from '../utils/ApiError';

/** Strip all HTML tags from free-text fields (defense-in-depth). */
function sanitize(text: string): string {
  return sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} });
}

export async function createApplication(
  userId: string,
  jobSnapshot: IJobSnapshot,
  jobId?: string,
  matchScore?: number,
): Promise<IApplication> {
  // Prefer the stable (source, sourceJobId) pair; fall back to legacy adzunaId for old docs
  const duplicateQuery = jobSnapshot.source && jobSnapshot.sourceJobId
    ? { userId, 'jobSnapshot.source': jobSnapshot.source, 'jobSnapshot.sourceJobId': jobSnapshot.sourceJobId }
    : { userId, 'jobSnapshot.adzunaId': jobSnapshot.adzunaId };

  const existing = await Application.findOne(duplicateQuery);
  if (existing) throw ApiError.conflict('Job already saved to tracker', 'ALREADY_SAVED');

  const app = await Application.create({
    userId,
    jobId: jobId ? new mongoose.Types.ObjectId(jobId) : undefined,
    jobSnapshot,
    stage: 'saved',
    stageHistory: [{ stage: 'saved', changedAt: new Date() }],
    matchScore,
  });
  return app;
}

export async function getUserApplications(userId: string): Promise<IApplication[]> {
  return Application.find({ userId }).sort({ updatedAt: -1 });
}

export async function getApplicationById(appId: string, userId: string): Promise<IApplication> {
  const app = await Application.findOne({ _id: appId, userId });
  if (!app) throw ApiError.notFound('Application not found');
  return app;
}

export async function updateStage(
  appId: string,
  userId: string,
  newStage: ApplicationStage,
  note?: string,
): Promise<IApplication> {
  const app = await Application.findOne({ _id: appId, userId });
  if (!app) throw ApiError.notFound('Application not found');

  app.stage = newStage;
  app.stageHistory.push({ stage: newStage, changedAt: new Date(), note });

  if (newStage === 'applied' && !app.appliedAt) {
    app.appliedAt = new Date();
  }

  await app.save();
  return app;
}

export async function updateNotes(
  appId: string,
  userId: string,
  notes?: string,
  interviewDate?: Date,
): Promise<IApplication> {
  const update: Partial<IApplication> = {};
  if (notes !== undefined) update.notes = sanitize(notes);
  if (interviewDate !== undefined) update.interviewDate = interviewDate;

  const app = await Application.findOneAndUpdate(
    { _id: appId, userId },
    { $set: update },
    { new: true },
  );
  if (!app) throw ApiError.notFound('Application not found');
  return app;
}

export async function deleteApplication(appId: string, userId: string): Promise<void> {
  const result = await Application.deleteOne({ _id: appId, userId });
  if (result.deletedCount === 0) throw ApiError.notFound('Application not found');
}
