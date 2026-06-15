import sanitizeHtml from 'sanitize-html';
import { User, IUserProfile, IUserPreferences } from '../models/User.model';
import { ApiError } from '../utils/ApiError';

export interface UpdateProfileInput {
  profile?: Partial<IUserProfile>;
  preferences?: Partial<IUserPreferences>;
}

export async function getProfile(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (input.profile) {
    const p = input.profile;

    if (p.fullName     !== undefined) user.profile.fullName     = p.fullName.trim();
    if (p.bio          !== undefined) user.profile.bio          = sanitize(p.bio);
    if (p.desiredRole  !== undefined) user.profile.desiredRole  = p.desiredRole.trim();
    if (p.location     !== undefined) user.profile.location     = p.location.trim();
    if (p.linkedinUrl  !== undefined) user.profile.linkedinUrl  = p.linkedinUrl.trim();
    if (p.portfolioUrl !== undefined) user.profile.portfolioUrl = p.portfolioUrl.trim();

    if (p.remotePreference !== undefined) user.profile.remotePreference = p.remotePreference;
    if (p.experienceLevel  !== undefined) user.profile.experienceLevel  = p.experienceLevel;
    if (p.yearsOfExperience !== undefined) user.profile.yearsOfExperience = p.yearsOfExperience;
    if (p.desiredSalaryMin  !== undefined) user.profile.desiredSalaryMin  = p.desiredSalaryMin;
    if (p.desiredSalaryMax  !== undefined) user.profile.desiredSalaryMax  = p.desiredSalaryMax;

    if (p.skills !== undefined) {
      user.profile.skills = p.skills
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 50);
    }

    if (p.experiences !== undefined) user.profile.experiences = p.experiences;
    if (p.education   !== undefined) user.profile.education   = p.education;
  }

  if (input.preferences) {
    const pref = input.preferences;
    if (pref.jobTypes          !== undefined) user.preferences.jobTypes          = pref.jobTypes;
    if (pref.industries        !== undefined) user.preferences.industries        = pref.industries;
    if (pref.excludedCompanies !== undefined) user.preferences.excludedCompanies = pref.excludedCompanies;
  }

  await user.save();
  return user;
}

/**
 * Saves the user's initial profile data and marks them as onboarded.
 * Called once from the onboarding wizard — subsequent edits use updateProfile.
 */
export async function completeOnboarding(userId: string, input: UpdateProfileInput) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (input.profile) {
    const p = input.profile;

    if (p.fullName     !== undefined) user.profile.fullName     = p.fullName.trim();
    if (p.bio          !== undefined) user.profile.bio          = sanitize(p.bio);
    if (p.desiredRole  !== undefined) user.profile.desiredRole  = p.desiredRole.trim();
    if (p.location     !== undefined) user.profile.location     = p.location.trim();
    if (p.linkedinUrl  !== undefined) user.profile.linkedinUrl  = p.linkedinUrl.trim();
    if (p.portfolioUrl !== undefined) user.profile.portfolioUrl = p.portfolioUrl.trim();

    if (p.remotePreference  !== undefined) user.profile.remotePreference  = p.remotePreference;
    if (p.experienceLevel   !== undefined) user.profile.experienceLevel   = p.experienceLevel;
    if (p.yearsOfExperience !== undefined) user.profile.yearsOfExperience = p.yearsOfExperience;
    if (p.desiredSalaryMin  !== undefined) user.profile.desiredSalaryMin  = p.desiredSalaryMin;
    if (p.desiredSalaryMax  !== undefined) user.profile.desiredSalaryMax  = p.desiredSalaryMax;

    if (p.skills !== undefined) {
      user.profile.skills = p.skills
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 50);
    }

    if (p.experiences !== undefined) user.profile.experiences = p.experiences;
    if (p.education   !== undefined) user.profile.education   = p.education;
  }

  if (input.preferences) {
    const pref = input.preferences;
    if (pref.jobTypes          !== undefined) user.preferences.jobTypes          = pref.jobTypes;
    if (pref.industries        !== undefined) user.preferences.industries        = pref.industries;
    if (pref.excludedCompanies !== undefined) user.preferences.excludedCompanies = pref.excludedCompanies;
  }

  user.isOnboarded = true;
  await user.save();
  return user;
}

function sanitize(text: string): string {
  return sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} }).trim();
}
