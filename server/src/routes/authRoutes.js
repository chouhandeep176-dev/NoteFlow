import { Router } from 'express';
import {
  forgotPassword,
  getCsrfToken,
  getCurrentUser,
  login,
  logout,
  refreshSession,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';
import { oauthCallback, oauthStart } from '../controllers/oauthController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  authRateLimiter,
  strictAuthRateLimiter,
} from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.use(authRateLimiter);

router.get('/csrf-token', getCsrfToken);
router.post('/register', strictAuthRateLimiter, register);
router.post('/login', strictAuthRateLimiter, login);
router.post('/logout', logout);
router.post('/refresh', refreshSession);
router.get('/me', requireAuth, getCurrentUser);

router.post('/verify-email', verifyEmail);
router.post('/resend-verification', requireAuth, strictAuthRateLimiter, resendVerification);
router.post('/forgot-password', strictAuthRateLimiter, forgotPassword);
router.post('/reset-password', strictAuthRateLimiter, resetPassword);

// OAuth 2.0 (Google, GitHub, Microsoft)
router.get('/oauth/:provider', oauthStart);
router.get('/oauth/:provider/callback', oauthCallback);

export default router;
