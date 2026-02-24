/**
 * UNIVERSAL CHAT BACKEND — PLAN MIDDLEWARE
 * ─────────────────────────────────────────
 * Subscription enforcement for AI-powered routes.
 *
 * Exports:
 *   requireSubscription — ensures the user has any active agentSubscription
 *
 * Usage:
 *   router.use('/agent/chat-stream', requireSubscription);
 *
 * Sets req.subscription to the active subscription row on success.
 */

import { prisma } from './prisma.js';

/**
 * Require an active agent subscription (weekly / monthly / yearly).
 * Returns 401 if not authenticated, 403 if no active subscription found.
 */
export const requireSubscription = async (req, res, next) => {
  if (!req.isAuthenticated || !req.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please log in to access this feature.',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const sub = await prisma.agentSubscription.findFirst({
      where: {
        userId: req.userId,
        status: 'active',
        expiryDate: { gt: new Date() },
      },
      orderBy: { expiryDate: 'desc' }, // Prefer longest remaining
    });

    if (sub) {
      req.subscription = sub;
      return next();
    }

    return res.status(403).json({
      success: false,
      error: 'Active subscription required. Subscribe to access AI chat, search, and media features.',
      code: 'SUBSCRIPTION_REQUIRED',
      subscribeUrl: '/subscribe',
      plans: ['weekly', 'monthly', 'yearly'],
    });
  } catch (err) {
    console.error('[PlanMiddleware] requireSubscription error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};
