import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email').max(255),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  fullName: z.string().min(1, 'Name is required').max(100).trim(),
  email: z.string().email('Enter a valid email').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72)
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number')
    .regex(/[^A-Za-z0-9]/, 'Must contain a special character'),
});

export const profileSchema = z.object({
  fullName: z.string().min(1, 'Name is required').max(100).trim(),
  bio: z.string().max(1000).optional(),
  desiredRole: z.string().max(100).trim().optional(),
  desiredSalaryMin: z.number().min(0).optional(),
  desiredSalaryMax: z.number().min(0).optional(),
  location: z.string().max(100).trim().optional(),
  remotePreference: z.enum(['remote', 'hybrid', 'onsite', 'any']).default('any'),
  skills: z.array(z.string().min(1).max(50)).max(50),
  yearsOfExperience: z.number().min(0).max(60).optional(),
  experienceLevel: z.enum(['entry', 'mid', 'senior', 'lead']).optional(),
  linkedinUrl: z.string().url('Enter a valid URL').max(300).optional().or(z.literal('')),
  portfolioUrl: z.string().url('Enter a valid URL').max(300).optional().or(z.literal('')),
});

export const proposalGenerateSchema = z.object({
  jobId: z.string().min(1, 'Job ID required'),
  tone: z.enum(['professional', 'enthusiastic', 'concise']).default('professional'),
});

export const stageNoteSchema = z.object({
  note: z.string().max(500).optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ProposalGenerateValues = z.infer<typeof proposalGenerateSchema>;
