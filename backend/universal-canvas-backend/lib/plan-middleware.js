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

/**
 * Require an active canvas-build subscription (agentId = 'canvas-build').
 * Returns 403 if user has no active subscription for this app.
 * Sets req.canvasBuildPlan to the active subscription row on success.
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
