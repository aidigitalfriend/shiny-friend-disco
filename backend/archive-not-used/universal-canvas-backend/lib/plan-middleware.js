/**
 * PLAN / SUBSCRIPTION MIDDLEWARE — Canvas Build (AI Canvas Pro)
 * Server-side enforcement of canvas-build subscription.
 *
 * Must run AFTER requireAuth so req.userId and req.isAuthenticated are set.
 *
 * Usage:
 *   router.post('/agent-stream', requireAuth, requireCanvasBuildPlan, handler);
 */

import { prisma } from './prisma.js';
import { ADMIN_EMAILS } from './auth-middleware.js';

/**
 * Require an active canvas-build subscription (agentId = 'canvas-build').
 * Returns 403 if user has no active subscription for this app.
 * Sets req.canvasBuildPlan to the active subscription row on success.
 * Admin users (ADMIN_EMAILS) bypass the subscription check.
 */
export const requireCanvasBuildPlan = async (req, res, next) => {
  if (!req.isAuthenticated || !req.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    // Admin bypass — owners can use canvas features without a subscription
    const userEmail = req.user?.email;
    if (userEmail && ADMIN_EMAILS.includes(userEmail.toLowerCase())) {
      return next();
    }

    // If email not on req.user, check DB (JWT auth path doesn't populate req.user)
    if (!userEmail) {
      const dbUser = await prisma.user.findUnique({
        where: { id: req.userId },
        select: { email: true },
      });
      if (dbUser?.email && ADMIN_EMAILS.includes(dbUser.email.toLowerCase())) {
        return next();
      }
    }

    const sub = await prisma.agentSubscription.findFirst({
      where: {
        userId: req.userId,
        agentId: 'canvas-build',
        status: 'active',
        expiryDate: { gt: new Date() },
      },
    });

    if (!sub) {
      return res.status(403).json({
        success: false,
        error: 'AI Canvas Pro subscription required. Purchase a plan to access this feature.',
        code: 'PLAN_REQUIRED',
        product: 'canvas-build',
      });
    }

    req.canvasBuildPlan = sub;
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireCanvasBuildPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};
