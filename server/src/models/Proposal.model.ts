import mongoose, { Document, Schema } from 'mongoose';

export type ProposalTone = 'professional' | 'enthusiastic' | 'concise';

export interface IGenerationParams {
  modelVersion: string;
  promptVersion: string;
  temperature: number;
}

export interface IProposal extends Document {
  userId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  adzunaJobId: string;
  /** New multi-source fields — optional for backward compat with old Proposal docs */
  sourceJobId?: string;
  jobTitle?: string;
  jobCompany?: string;
  jobRedirectUrl?: string;
  content: string;
  tone: ProposalTone;
  wordCount: number;
  generationParams: IGenerationParams;
  isEdited: boolean;
  editedContent?: string;
  copiedAt: Date[];
  createdAt: Date;
  updatedAt: Date;
}

const ProposalSchema = new Schema<IProposal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job' },
    adzunaJobId: { type: String, required: true },
    sourceJobId: { type: String },
    jobTitle: { type: String, trim: true },
    jobCompany: { type: String, trim: true },
    jobRedirectUrl: { type: String, trim: true },

    content: { type: String, required: true },
    tone: {
      type: String,
      enum: ['professional', 'enthusiastic', 'concise'],
      default: 'professional',
    },
    wordCount: { type: Number, default: 0 },

    generationParams: {
      modelVersion: { type: String, default: 'llama-3.3-70b-versatile' },
      promptVersion: { type: String, default: 'v1.0' },
      temperature: { type: Number, default: 0.6 },
    },

    isEdited: { type: Boolean, default: false },
    editedContent: { type: String },
    copiedAt: [{ type: Date }],
  },
  { timestamps: true },
);

ProposalSchema.index({ userId: 1 });
ProposalSchema.index({ userId: 1, jobId: 1 }, { unique: true, sparse: true });
ProposalSchema.index({ adzunaJobId: 1 });

export const Proposal = mongoose.model<IProposal>('Proposal', ProposalSchema);
