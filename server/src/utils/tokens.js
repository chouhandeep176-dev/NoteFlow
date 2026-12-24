import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'nf_access_token';
export const REFRESH_COOKIE_NAME = 'nf_refresh_token';
export const CSRF_COOKIE_NAME = 'nf_csrf_token';

const isProductionOrHttps =
  env.NODE_ENV === 'production' ||
  env.SERVER_URL.startsWith('https://') ||
  env.CLIENT_URL.startsWith('https://');

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signAccessToken(userId) {
  return jwt.sign(
    { sub: userId, type: 'access', jti: generateRandomToken(8) },
    env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

export function signRefreshToken(userId, rememberMe = false) {
  return jwt.sign(
    { sub: userId, type: 'refresh', rememberMe, jti: generateRandomToken(16) },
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

export function getCookieOptions({ httpOnly = true, maxAge } = {}) {
  return {
    httpOnly,
    secure: isProductionOrHttps,
    sameSite: isProductionOrHttps ? 'none' : 'lax',
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setAuthCookies(res, { accessToken, refreshToken, rememberMe = false }) {
  res.cookie(
    ACCESS_COOKIE_NAME,
    accessToken,
    getCookieOptions({ httpOnly: true, maxAge: 15 * 60 * 1000 })
  );

  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getCookieOptions({
      httpOnly: true,
      maxAge: (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000,
    })
  );

  // Ensure a CSRF cookie exists for double-submit protection
  const csrfToken = generateRandomToken(24);
  res.cookie(
    CSRF_COOKIE_NAME,
    csrfToken,
    getCookieOptions({ httpOnly: false, maxAge: 30 * 24 * 60 * 60 * 1000 })
  );

  return csrfToken;
}

export function clearAuthCookies(res) {
  const clearOpts = getCookieOptions({ httpOnly: true });
  res.clearCookie(ACCESS_COOKIE_NAME, clearOpts);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOpts);
}
