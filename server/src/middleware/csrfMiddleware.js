import { CSRF_COOKIE_NAME } from '../utils/tokens.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const PUBLIC_AUTH_PATHS = new Set([
  '/auth/register',
  '/auth/login',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
]);

/**
 * Double-submit cookie CSRF protection for authenticated state-changing requests.
 */
export function csrfProtection(req, res, next) {
  const normalizedPath = req.path.replace(/^\/api(?=\/)/, '');
  if (SAFE_METHODS.has(req.method) || PUBLIC_AUTH_PATHS.has(normalizedPath)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or missing CSRF token.',
    });
  }

  return next();
}
