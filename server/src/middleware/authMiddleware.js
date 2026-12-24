import User from '../models/User.js';
import {
  ACCESS_COOKIE_NAME,
  verifyAccessToken,
} from '../utils/tokens.js';

/**
 * Verifies the HTTP-only access token cookie and attaches req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const decoded = verifyAccessToken(token);
    if (decoded.type !== 'access' || !decoded.sub) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session token.',
      });
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === 'TokenExpiredError'
          ? 'Session expired. Please refresh.'
          : 'Invalid authentication token.',
    });
  }
}
