import { clerkMiddleware } from '@clerk/express';
import { env } from './env.js';

/**
 * Returns Clerk Express middleware when keys are configured, or a no-op pass-through.
 */
export function configureClerkMiddleware() {
  if (!env.CLERK_PUBLISHABLE_KEY || !env.CLERK_SECRET_KEY) {
    return (_req, _res, next) => next();
  }

  return clerkMiddleware();
}
