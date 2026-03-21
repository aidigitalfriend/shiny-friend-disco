/**
 * PLAN / SUBSCRIPTION MIDDLEWARE — Canvas Build (build.onelastai.co)
 * Server-side enforcement of canvas subscription requirement.
 * Must run AFTER requireAuth so req.userId is set.
 *
 * The subscriptions table lives in the public schema (shiny-backend),
 * not in the canvas_studio schema, so we use a raw cross-schema query.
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
    const subs = await prisma.$queryRaw`
      SELECT id, "userId", "agentId", status, "expiryDate"
      FROM public.subscriptions
      WHERE "userId" = ${req.userId}
        AND "agentId" IN ('canvas', 'gencraft-pro')
        AND status = 'active'
        AND "expiryDate" > NOW()
      LIMIT 1
    `;

    console.log(`[PlanMiddleware] userId=${req.userId}, found ${subs?.length || 0} active subs`);

    if (!subs || subs.length === 0) {
      return res.status(403).json({
        success: false,
        error: 'Canvas Build subscription required. Purchase a plan to access this feature.',
        code: 'PLAN_REQUIRED',
        product: 'canvas',
      });
    }

    req.canvasPlan = subs[0];
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireCanvasPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};
