import mongoose, { Document, Schema } from 'mongoose';

export interface IExperience {
  title: string;
  company: string;
  startDate: Date;
  endDate?: Date;
  description?: string;
  skills: string[];
}

export interface IEducation {
  degree: string;
  institution: string;
  field?: string;
  graduationYear?: number;
}

export interface IUserProfile {
  fullName: string;
  bio?: string;
  desiredRole?: string;
  desiredSalaryMin?: number;
  desiredSalaryMax?: number;
  location?: string;
  remotePreference: 'remote' | 'hybrid' | 'onsite' | 'any';
  skills: string[];
  yearsOfExperience?: number;
  experienceLevel?: 'entry' | 'mid' | 'senior' | 'lead';
  experiences: IExperience[];
  education: IEducation[];
  linkedinUrl?: string;
  portfolioUrl?: string;
}

export interface IUserPreferences {
  jobTypes: ('full_time' | 'part_time' | 'contract' | 'internship')[];
  industries: string[];
  excludedCompanies: string[];
}

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  refreshTokenHash?: string;
  profile: IUserProfile;
  preferences: IUserPreferences;
  isEmailVerified: boolean;
  isOnboarded: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<IExperience>(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    description: { type: String, maxlength: 1000 },
    skills: [{ type: String, trim: true }],
  },
  { _id: false },
);

const EducationSchema = new Schema<IEducation>(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    field: { type: String, trim: true },
    graduationYear: { type: Number },
  },
  { _id: false },
);

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 255,
    },
    passwordHash: { type: String, required: true, select: false },
    refreshTokenHash: { type: String, select: false },

    profile: {
      fullName: { type: String, required: true, trim: true, maxlength: 100 },
      bio: { type: String, maxlength: 1000 },
      desiredRole: { type: String, trim: true, maxlength: 100 },
      desiredSalaryMin: { type: Number, min: 0 },
      desiredSalaryMax: { type: Number, min: 0 },
      location: { type: String, trim: true, maxlength: 100 },
      remotePreference: {
        type: String,
        enum: ['remote', 'hybrid', 'onsite', 'any'],
        default: 'any',
      },
      skills: [{ type: String, trim: true, maxlength: 50 }],
      yearsOfExperience: { type: Number, min: 0, max: 60 },
      experienceLevel: {
        type: String,
        enum: ['entry', 'mid', 'senior', 'lead'],
      },
      experiences: [ExperienceSchema],
      education: [EducationSchema],
      linkedinUrl: { type: String, trim: true, maxlength: 300 },
      portfolioUrl: { type: String, trim: true, maxlength: 300 },
    },

    preferences: {
      jobTypes: [
        {
          type: String,
          enum: ['full_time', 'part_time', 'contract', 'internship'],
        },
      ],
      industries: [{ type: String, trim: true }],
      excludedCompanies: [{ type: String, trim: true }],
    },

    isEmailVerified: { type: Boolean, default: false },
    isOnboarded:     { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.index({ 'profile.skills': 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
