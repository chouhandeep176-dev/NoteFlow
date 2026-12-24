import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'nf_access_token';
export const REFRESH_COOKIE_NAME = 'nf_refresh_token';
export const CSRF_COOKIE_NAME = 'nf_csrf_token';

const isProduction = env.NODE_ENV === 'production';

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId, type: 'access' }, env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

export function signRefreshToken(userId, rememberMe = false) {
  return jwt.sign(
    { sub: userId, type: 'refresh', rememberMe },
    env.JWT_REFRESH_SECRET,
    { expiresIn: rememberMe ? '30d' : '1d' }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

export function setAuthCookies(res, { accessToken, refreshToken, rememberMe = false }) {
  const baseOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  };

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseOptions,
    maxAge: (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000,
  });

  // Ensure a CSRF cookie exists for double-submit protection
  const csrfToken = generateRandomToken(24);
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  return csrfToken;
}

export function clearAuthCookies(res) {
  const baseOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE_NAME, baseOptions);
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions);
}
