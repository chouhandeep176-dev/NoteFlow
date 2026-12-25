import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import UserSession from '../models/UserSession.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  clearAuthCookies,
  CSRF_COOKIE_NAME,
  generateRandomToken,
  getCookieOptions,
  hashToken,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from '../services/emailService.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  major: z.string().trim().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  major: z.string().trim().max(100).optional().default('Student'),
  bio: z.string().trim().max(500).optional().default(''),
  aiTone: z.enum(['academic', 'concise', 'detailed']).optional(),
});

function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database connection is not ready. Please try again in a moment.',
    });
    return false;
  }
  return true;
}

async function issueUserSession(req, res, user, rememberMe = false) {
  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = signRefreshToken(user._id.toString(), rememberMe);
  const refreshHash = hashToken(refreshToken);
  const expiresAt = new Date(
    Date.now() + (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000
  );

  user.refreshTokenHash = refreshHash;
  user.lastLoginAt = new Date();
  await user.save();

  await UserSession.create({
    userId: user._id,
    refreshTokenHash: refreshHash,
    rememberMe,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
    expiresAt,
  });

  return setAuthCookies(res, { accessToken, refreshToken, rememberMe });
}

export const getCsrfToken = (req, res) => {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = generateRandomToken(24);
    res.cookie(
      CSRF_COOKIE_NAME,
      token,
      getCookieOptions({ httpOnly: false, maxAge: 30 * 24 * 60 * 60 * 1000 })
    );
  }
  res.status(200).json({ success: true, csrfToken: token });
};

export const register = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid registration data.',
    });
  }

  const { name, email, password, major } = parsed.data;

  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const rawVerifyToken = generateRandomToken(32);

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      major: major || 'Student',
      authProviders: ['local'],
      isEmailVerified: false,
      emailVerificationTokenHash: hashToken(rawVerifyToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    throw err;
  }

  await Profile.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        displayName: user.name,
        major: user.major,
        avatar: user.avatarUrl,
      },
    },
    { upsert: true, new: true }
  );

  try {
    await sendVerificationEmail({ to: user.email, name: user.name, token: rawVerifyToken });
  } catch (emailErr) {
    console.warn('[Register] Verification email failed:', emailErr.message);
  }

  const csrfToken = await issueUserSession(req, res, user, false);

  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid login credentials.',
    });
  }

  const { email, password, rememberMe } = parsed.data;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const csrfToken = await issueUserSession(req, res, user, rememberMe);

  return res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      const tokenHash = hashToken(refreshToken);
      if (decoded?.sub) {
        await Promise.all([
          User.findByIdAndUpdate(decoded.sub, { refreshTokenHash: null }),
          UserSession.updateMany(
            { userId: decoded.sub, refreshTokenHash: tokenHash, isRevoked: false },
            { $set: { isRevoked: true, revokedAt: new Date(), revokedReason: 'logout' } }
          ),
        ]);
      }
    } catch {
      // Ignore invalid token on logout
    }
  }

  clearAuthCookies(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const refreshSession = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Refresh token missing.',
    });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    clearAuthCookies(res);
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please log in again.',
    });
  }

  const oldHash = hashToken(refreshToken);
  const [user, activeSession] = await Promise.all([
    User.findById(decoded.sub).select('+refreshTokenHash'),
    UserSession.findOne({
      userId: decoded.sub,
      refreshTokenHash: oldHash,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    }),
  ]);

  if (!user || !activeSession) {
    clearAuthCookies(res);
    return res.status(401).json({
      success: false,
      message: 'Invalid or revoked session.',
    });
  }

  await UserSession.updateOne(
    { _id: activeSession._id },
    { $set: { isRevoked: true, revokedAt: new Date(), revokedReason: 'rotated' } }
  );

  const csrfToken = await issueUserSession(req, res, user, Boolean(decoded.rememberMe));

  return res.status(200).json({
    success: true,
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const profile = await Profile.findOne({ userId: req.user._id }).lean();
  return res.status(200).json({
    success: true,
    user: {
      ...req.user.toSafeJSON(),
      bio: profile?.bio || '',
      aiTone: profile?.preferences?.aiTone || 'academic',
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid profile data.',
    });
  }

  const { name, major, bio, aiTone } = parsed.data;
  const resolvedMajor = major || 'Student';

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { name, major: resolvedMajor } },
    { new: true }
  );

  const profileUpdate = {
    displayName: name,
    major: resolvedMajor,
    bio,
  };
  if (aiTone) {
    profileUpdate['preferences.aiTone'] = aiTone;
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: profileUpdate, $setOnInsert: { userId: req.user._id } },
    { upsert: true, new: true }
  ).lean();

  return res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: {
      ...user.toSafeJSON(),
      bio: profile?.bio || '',
      aiTone: profile?.preferences?.aiTone || 'academic',
    },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: 'Invalid verification token.',
    });
  }

  const tokenHash = hashToken(parsed.data.token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Verification link is invalid or has expired.',
    });
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();

  return res.status(200).json({
    success: true,
    message: 'Email verified successfully.',
    user: user.toSafeJSON(),
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const user = req.user;
  if (user.isEmailVerified) {
    return res.status(400).json({
      success: false,
      message: 'Your email is already verified.',
    });
  }

  const rawToken = generateRandomToken(32);
  user.emailVerificationTokenHash = hashToken(rawToken);
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  await sendVerificationEmail({ to: user.email, name: user.name, token: rawToken });

  return res.status(200).json({
    success: true,
    message: 'Verification email sent.',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
    });
  }

  const user = await User.findOne({ email: parsed.data.email });
  if (user) {
    const rawToken = generateRandomToken(32);
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    try {
      await sendPasswordResetEmail({ to: user.email, name: user.name, token: rawToken });
    } catch (emailErr) {
      console.warn('[ForgotPassword] Reset email failed:', emailErr.message);
    }
  }

  return res.status(200).json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  if (!ensureDatabaseConnected(res)) return;

  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid password reset request.',
    });
  }

  const tokenHash = hashToken(parsed.data.token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +refreshTokenHash');

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Password reset link is invalid or has expired.',
    });
  }

  user.passwordHash = await bcrypt.hash(parsed.data.password, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.refreshTokenHash = null;
  await user.save();

  await UserSession.updateMany(
    { userId: user._id, isRevoked: false },
    { $set: { isRevoked: true, revokedAt: new Date(), revokedReason: 'password_reset' } }
  );

  clearAuthCookies(res);

  return res.status(200).json({
    success: true,
    message: 'Password updated successfully. Please log in with your new password.',
  });
});
