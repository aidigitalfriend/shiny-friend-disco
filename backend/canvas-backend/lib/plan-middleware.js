/**
 * PLAN / SUBSCRIPTION MIDDLEWARE — Canvas Build (build.onelastai.co)
 * Server-side enforcement of canvas subscription requirement.
 * Must run AFTER requireAuth so req.userId is set.
 */

import { prisma } from './prisma.js';

/**
 * Require an active 'canvas' subscription.
 * Returns 403 if the user has no active Canvas Build plan.
 */
export const requireCanvasPlan = async (req, res, next) => {
  if (!req.userId) {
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
        agentId: 'canvas',
        status: 'active',
        expiryDate: { gt: new Date() },
      },
    });

    if (!sub) {
      return res.status(403).json({
        success: false,
        error: 'Canvas Build subscription required. Purchase a plan to access this feature.',
        code: 'PLAN_REQUIRED',
        product: 'canvas',
      });
    }

    req.canvasPlan = sub;
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireCanvasPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};
