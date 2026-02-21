/**
 * PLAN / SUBSCRIPTION MIDDLEWARE
 * Server-side enforcement of subscription requirements for canvas-app,
 * canvas-build (agent subscriptions), and app hosting tiers.
 *
 * These middleware functions MUST run AFTER requireAuth / optionalAuth
 * so that req.userId and req.isAuthenticated are already set.
 *
 * Usage:
 *   router.post('/expensive-route', requireAuth, requireCanvasAppPlan, handler);
 *   router.post('/agent-stream',    requireAuth, requireAgentPlan,     handler);
 */

import { prisma } from './prisma.js';

/**
 * Require an active canvas-app subscription (agentId = 'canvas-studio').
 * Used on standalone canvas-app AI generation, deploy, build, sandbox.
 *
 * Sets req.canvasPlan to the active subscription row on success.
 */
export const requireCanvasAppPlan = async (req, res, next) => {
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
        agentId: 'canvas-studio',
        status: 'active',
        expiryDate: { gt: new Date() },
      },
    });

    if (!sub) {
      return res.status(403).json({
        success: false,
        error: 'Canvas Studio subscription required. Purchase a plan to access this feature.',
        code: 'PLAN_REQUIRED',
        product: 'canvas-app',
        plans: ['weekly', 'monthly', 'yearly'],
      });
    }

    req.canvasPlan = sub;
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireCanvasAppPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};

/**
 * Require an active agent subscription for the specified agentId.
 * Used on canvas-build (universal-chat) AI generation and deploy
 * where the agentId is in req.body.agentId or req.query.agentId.
 *
 * Sets req.agentPlan to the active subscription row on success.
 */
export const requireAgentPlan = async (req, res, next) => {
  if (!req.isAuthenticated || !req.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
  }

  // agentId can be in body, query, or headers
  const agentId =
    req.body?.agentId ||
    req.query?.agentId ||
    req.headers?.['x-agent-id'];

  if (!agentId) {
    return res.status(400).json({
      success: false,
      error: 'Agent ID required for subscription check',
      code: 'AGENT_ID_MISSING',
    });
  }

  try {
    const sub = await prisma.agentSubscription.findFirst({
      where: {
        userId: req.userId,
        agentId,
        status: 'active',
        expiryDate: { gt: new Date() },
      },
    });

    if (!sub) {
      return res.status(403).json({
        success: false,
        error: `Subscription required for agent "${agentId}". Purchase a plan to access this feature.`,
        code: 'PLAN_REQUIRED',
        product: 'canvas-build',
        agentId,
      });
    }

    req.agentPlan = sub;
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireAgentPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};

/**
 * Require any active plan — either canvas-app OR agent subscription.
 * Checks canvas-studio first, then falls back to agentId in request.
 * Use on shared endpoints that both apps hit (e.g., /api/canvas/deploy).
 *
 * Sets req.activePlan with { type: 'canvas-app' | 'canvas-build', subscription }.
 */
export const requireAnyCanvasPlan = async (req, res, next) => {
  if (!req.isAuthenticated || !req.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
  }

  const source = req.body?.source || req.query?.source || req.headers?.['x-canvas-source'];

  try {
    // If source is explicitly canvas-app, check canvas-studio plan first,
    // then fall through to accept any active subscription
    if (source === 'canvas-app') {
      const sub = await prisma.agentSubscription.findFirst({
        where: {
          userId: req.userId,
          agentId: 'canvas-studio',
          status: 'active',
          expiryDate: { gt: new Date() },
        },
      });
      if (sub) {
        req.activePlan = { type: 'canvas-app', subscription: sub };
        return next();
      }
      // No canvas-studio sub — accept any active subscription
      const anySub = await prisma.agentSubscription.findFirst({
        where: {
          userId: req.userId,
          status: 'active',
          expiryDate: { gt: new Date() },
        },
      });
      if (anySub) {
        req.activePlan = { type: 'canvas-app', subscription: anySub };
        return next();
      }
      return res.status(403).json({
        success: false,
        error: 'Active subscription required. Purchase any plan to access Canvas Studio.',
        code: 'PLAN_REQUIRED',
        product: 'canvas-app',
      });
    }

    // If source is canvas-build, check agent subscription
    if (source === 'canvas-build') {
      const agentId = req.body?.agentId || req.query?.agentId || req.headers?.['x-agent-id'];
      if (agentId) {
        const sub = await prisma.agentSubscription.findFirst({
          where: {
            userId: req.userId,
            agentId,
            status: 'active',
            expiryDate: { gt: new Date() },
          },
        });
        if (sub) {
          req.activePlan = { type: 'canvas-build', subscription: sub };
          return next();
        }
        return res.status(403).json({
          success: false,
          error: `Agent subscription required for "${agentId}".`,
          code: 'PLAN_REQUIRED',
          product: 'canvas-build',
          agentId,
        });
      }
    }

    // No source specified — try canvas-studio first, then any active agent sub
    const canvasSub = await prisma.agentSubscription.findFirst({
      where: {
        userId: req.userId,
        agentId: 'canvas-studio',
        status: 'active',
        expiryDate: { gt: new Date() },
      },
    });
    if (canvasSub) {
      req.activePlan = { type: 'canvas-app', subscription: canvasSub };
      return next();
    }

    // Check for any active agent subscription
    const agentId = req.body?.agentId || req.query?.agentId || req.headers?.['x-agent-id'];
    if (agentId) {
      const agentSub = await prisma.agentSubscription.findFirst({
        where: {
          userId: req.userId,
          agentId,
          status: 'active',
          expiryDate: { gt: new Date() },
        },
      });
      if (agentSub) {
        req.activePlan = { type: 'canvas-build', subscription: agentSub };
        return next();
      }
    }

    return res.status(403).json({
      success: false,
      error: 'Active subscription required to access this feature.',
      code: 'PLAN_REQUIRED',
    });
  } catch (err) {
    console.error('[PlanMiddleware] requireAnyCanvasPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Subscription check failed',
    });
  }
};

/**
 * Require an active app hosting plan with sufficient limits.
 * Used on deploy/hosting routes that consume bandwidth/storage.
 *
 * Sets req.hostingPlan to the active hosting plan row on success.
 */
export const requireAppHostingPlan = async (req, res, next) => {
  if (!req.isAuthenticated || !req.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const plan = await prisma.appHostingPlan.findFirst({
      where: {
        userId: req.userId,
        status: 'active',
      },
      orderBy: { tier: 'desc' }, // Prefer highest tier
    });

    if (!plan) {
      return res.status(403).json({
        success: false,
        error: 'App hosting plan required. Choose a hosting tier to deploy your app.',
        code: 'HOSTING_PLAN_REQUIRED',
        tiers: ['free', 'starter', 'pro', 'business'],
      });
    }

    // Check if under limits
    if (plan.currentApps >= plan.maxApps) {
      return res.status(403).json({
        success: false,
        error: `App limit reached (${plan.currentApps}/${plan.maxApps}). Upgrade your hosting plan.`,
        code: 'APP_LIMIT_REACHED',
        currentTier: plan.tier,
      });
    }

    req.hostingPlan = plan;
    next();
  } catch (err) {
    console.error('[PlanMiddleware] requireAppHostingPlan error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Hosting plan check failed',
    });
  }
};
