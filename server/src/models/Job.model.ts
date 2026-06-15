import mongoose, { Document, Schema } from 'mongoose';

export type JobType   = 'full_time' | 'part_time' | 'contract' | 'internship' | 'unknown';
export type JobSource = 'adzuna' | 'remotive' | 'themuse' | 'arbeitnow';

export interface IJobSalary {
  min?: number;
  max?: number;
  currency: string;
  period?: 'annual' | 'monthly' | 'daily' | 'hourly';
}

export interface IJob extends Document {
  // ── Source identity ────────────────────────────────────────────────────────
  source:      JobSource;  // which platform this job came from
  sourceJobId: string;     // the ID within that platform
  /** @deprecated kept for backward compat with Application.jobSnapshot.adzunaId */
  adzunaId:    string;

  // ── Cache key ─────────────────────────────────────────────────────────────
  cacheKey: string;

  // ── Job data ──────────────────────────────────────────────────────────────
  title:             string;
  company?:          string;
  location?:         string;
  country?:          string;
  description:       string;
  descriptionTokens: string[];
  salary:            IJobSalary;
  jobType:           JobType;
  category?:         string;
  tags:              string[];
  remoteAllowed:     boolean;
  redirectUrl:       string;
  postedAt?:         Date;

  // ── TTL / audit ────────────────────────────────────────────────────────────
  fetchedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    // Source identity
    source: {
      type:     String,
      enum:     ['adzuna', 'remotive', 'themuse', 'arbeitnow'],
      required: true,
    },
    sourceJobId: { type: String, required: true },
    // Kept so Application.jobSnapshot.adzunaId lookup still resolves
    adzunaId: { type: String },

    cacheKey: { type: String, required: true },

    title:             { type: String, required: true, trim: true },
    company:           { type: String, trim: true },
    location:          { type: String, trim: true },
    country:           { type: String, trim: true },

    description:       { type: String, required: true },
    descriptionTokens: [{ type: String }],

    salary: {
      min:      { type: Number },
      max:      { type: Number },
      currency: { type: String, default: 'USD' },
      period:   { type: String, enum: ['annual', 'monthly', 'daily', 'hourly'] },
    },

    jobType: {
      type:    String,
      enum:    ['full_time', 'part_time', 'contract', 'internship', 'unknown'],
      default: 'unknown',
    },
    category:     { type: String, trim: true },
    tags:         [{ type: String, trim: true }],
    remoteAllowed: { type: Boolean, default: false },

    redirectUrl: { type: String, required: true },

    postedAt:  { type: Date },
    fetchedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// ── Indexes ───────────────────────────────────────────────────────────────────

// Primary unique identity: source + sourceJobId.
// sparse: true excludes legacy docs that don't have these fields yet
// (old adzunaId-only docs coexist until their TTL expires).
JobSchema.index({ source: 1, sourceJobId: 1 }, { unique: true, sparse: true });

// TTL — MongoDB auto-deletes expired job cache documents
JobSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Query helpers
JobSchema.index({ cacheKey: 1 });
JobSchema.index({ tags: 1 });
JobSchema.index({ postedAt: -1 });

export const Job = mongoose.model<IJob>('Job', JobSchema);
