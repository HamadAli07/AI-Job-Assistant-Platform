import bcrypt from 'bcryptjs';
import { User } from '../models/User.model';
import { ApiError } from '../utils/ApiError';
import { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } from '../utils/tokenUtils';
import { env } from '../config/env';

interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
}

interface AuthUser {
  _id: string;
  email: string;
  isOnboarded: boolean;
  profile: { fullName: string };
}

interface AuthResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const exists = await User.findOne({ email: input.email.toLowerCase() });
  if (exists) throw ApiError.conflict('Email already in use', 'EMAIL_IN_USE');

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    email: input.email,
    passwordHash,
    profile: {
      fullName: input.fullName,
      skills: [],
      experiences: [],
      education: [],
      remotePreference: 'any',
    },
    preferences: { jobTypes: [], industries: [], excludedCompanies: [] },
  });

  return issueResult(user._id.toString(), user.email, user.profile.fullName, user.isOnboarded);
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid credentials', 'INVALID_CREDENTIALS');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized('Invalid credentials', 'INVALID_CREDENTIALS');

  user.lastLoginAt = new Date();
  await user.save();

  return issueResult(user._id.toString(), user.email, user.profile.fullName, user.isOnboarded);
}

export async function refresh(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Session expired', 'SESSION_EXPIRED');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user?.refreshTokenHash) throw ApiError.unauthorized('Session expired', 'SESSION_EXPIRED');

  if (user.refreshTokenHash !== hashToken(refreshToken)) {
    throw ApiError.unauthorized('Session expired', 'SESSION_EXPIRED');
  }

  const accessToken = signAccessToken(user._id.toString(), user.email);
  const newRefreshToken = signRefreshToken(user._id.toString());
  await User.findByIdAndUpdate(user._id, { refreshTokenHash: hashToken(newRefreshToken) });

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(userId: string): Promise<void> {
  await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: '' } });
}

async function issueResult(
  userId: string,
  email: string,
  fullName: string,
  isOnboarded: boolean,
): Promise<AuthResult> {
  const accessToken = signAccessToken(userId, email);
  const refreshToken = signRefreshToken(userId);
  await User.findByIdAndUpdate(userId, { refreshTokenHash: hashToken(refreshToken) });
  return { user: { _id: userId, email, isOnboarded, profile: { fullName } }, accessToken, refreshToken };
}
