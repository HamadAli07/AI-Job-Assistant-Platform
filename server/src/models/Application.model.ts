import mongoose, { Document, Schema } from 'mongoose';
import type { JobSource } from './Job.model';

export type ApplicationStage = 'saved' | 'applied' | 'interview' | 'offered' | 'rejected';

export interface IJobSnapshot {
  /** Stable identity fields — present on all new docs */
  source: JobSource;
  sourceJobId: string;
  /** @deprecated Legacy field — kept for backward compat with older Application docs */
  adzunaId?: string;
  title: string;
  company?: string;
  location?: string;
  salary?: { min?: number; max?: number; currency: string };
  redirectUrl: string;
  jobType?: string;
  tags: string[];
}

export interface IStageHistoryEntry {
  stage: ApplicationStage;
  changedAt: Date;
  note?: string;
}

export interface IApplication extends Document {
  userId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  proposalId?: mongoose.Types.ObjectId;
  jobSnapshot: IJobSnapshot;
  stage: ApplicationStage;
  stageHistory: IStageHistoryEntry[];
  matchScore?: number;
  notes?: string;
  interviewDate?: Date;
  appliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StageHistorySchema = new Schema<IStageHistoryEntry>(
  {
    stage: {
      type: String,
      enum: ['saved', 'applied', 'interview', 'offered', 'rejected'],
      required: true,
    },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, maxlength: 500 },
  },
  { _id: false },
);

const ApplicationSchema = new Schema<IApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal' },

    jobSnapshot: {
      source:      { type: String, enum: ['adzuna', 'remotive', 'themuse', 'arbeitnow'] },
      sourceJobId: { type: String },
      adzunaId:    { type: String }, // legacy — no longer required
      title: { type: String, required: true, trim: true },
      company: { type: String, trim: true },
      location: { type: String, trim: true },
      salary: {
        min: { type: Number },
        max: { type: Number },
        currency: { type: String, default: 'USD' },
      },
      redirectUrl: { type: String, required: true },
      jobType: { type: String },
      tags: [{ type: String }],
    },

    stage: {
      type: String,
      enum: ['saved', 'applied', 'interview', 'offered', 'rejected'],
      default: 'saved',
    },
    stageHistory: [StageHistorySchema],
    matchScore: { type: Number, min: 0, max: 100 },
    notes: { type: String, maxlength: 2000 },
    interviewDate: { type: Date },
    appliedAt: { type: Date },
  },
  { timestamps: true },
);

ApplicationSchema.index({ userId: 1 });
ApplicationSchema.index({ userId: 1, stage: 1 });
// New identity index for multi-source deduplication
ApplicationSchema.index(
  { userId: 1, 'jobSnapshot.source': 1, 'jobSnapshot.sourceJobId': 1 },
  { unique: true, sparse: true },
);
// Legacy index kept sparse so old docs without adzunaId don't violate the constraint
ApplicationSchema.index(
  { userId: 1, 'jobSnapshot.adzunaId': 1 },
  { unique: true, sparse: true },
);

export const Application = mongoose.model<IApplication>('Application', ApplicationSchema);
