/**
 * CANVAS APP BACKEND — API ROUTER (Standalone)
 * Only mounts routes used by the canvas-app frontend.
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// Canvas-app route handlers
import analyticsRouter from './analytics.js';
import agentSubscriptionsRouter from './agentSubscriptions.js';
import authRouter from './auth.js';

// Import User Preferences routes (settings, themes, canvas-state)
import userPreferencesRouter from './user-preferences.js';

// Import Canvas Generation routes
import canvasRouter from './canvas-routes.js';

// Import Canvas Project routes
import canvasProjectRouter from './canvas-project-routes.js';

// Import Video Generation routes (RunwayML)
import videoRouter from './video-router.js';

// Import Canvas Builder routes (AI App Builder)
import canvasBuilderRouter from './canvas-builder-routes.js';

// Import Canvas Deploy routes (Vercel, Railway, Netlify, Cloudflare)
import canvasDeployRouter from './canvas-deploy-routes.js';

// Import Sandbox routes (ECS container lifecycle)
import sandboxRouter from './sandbox-routes.js';

// Import Canvas Monitoring routes (logs, errors, health)
import canvasMonitoringRouter from './canvas-monitoring-routes.js';

// Import Canvas Asset routes (upload, list, delete project assets)
import canvasAssetRouter from './canvas-asset-routes.js';

// Import Canvas Builds routes (standalone mount for canvas-app BuildPanel)
import canvasBuildsRouter from './canvas-builds-routes.js';

// Import Canvas Video Editor routes (AI video editing pipeline)
import canvasVideoEditorRouter from './canvas-video-editor-routes.js';

// Import Canvas Database routes (schema inspection, query runner)
import canvasDatabaseRouter from './canvas-database-routes.js';

// Import Canvas Agent-Ops routes (natural language agent commands)
import canvasAgentOpsRouter from './canvas-agent-ops-routes.js';

// Import Editor Bridge routes (editor state management, file ops, version history)
import editorBridgeRouter from './editor-bridge-routes.js';

const router = express.Router();

// ============================================
// GLOBAL MIDDLEWARE
// ============================================

// API-specific rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // limit each IP to 500 API requests per windowMs
  message: {
    success: false,
    message: 'API rate limit exceeded, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// API VERSIONING & HEALTH CHECKS
// ============================================

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// API version info
router.get('/version', (req, res) => {
  res.json({
    success: true,
    version: '1.0.0',
    apiVersion: 'v1',
    buildDate: new Date().toISOString(),
    features: [
      'authentication',
      'canvas',
      'canvas-builder',
      'canvas-projects',
      'video-editor',
      'sandbox',
      'monitoring',
      'subscriptions',
    ],
  });
});

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Auth routes — progressive lockout is handled per-route in auth.js
// (authLockoutMiddleware on login/signup), so we use the general apiLimiter here
router.use('/auth', apiLimiter);
router.use('/auth', authRouter);

// ============================================
// USER PREFERENCES ROUTES
// ============================================

router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// AGENT SUBSCRIPTIONS ROUTES
// ============================================

router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);

// ============================================
// CANVAS GENERATION ROUTES
// ============================================

router.use('/canvas', apiLimiter);
router.use('/canvas', canvasRouter);
router.use('/canvas', canvasDeployRouter);

// ============================================
// CANVAS PROJECT ROUTES
// ============================================

router.use('/canvas-projects', apiLimiter);
router.use('/canvas-projects', canvasProjectRouter);

// ============================================
// VIDEO GENERATION ROUTES (RunwayML)
// ============================================

router.use('/video', apiLimiter);
router.use('/video', videoRouter);

// ============================================
// CANVAS BUILDER ROUTES (AI App Builder)
// ============================================

router.use('/canvas-builder', apiLimiter);
router.use('/canvas-builder', canvasBuilderRouter);

// ============================================
// SANDBOX ROUTES (ECS Container Lifecycle)
// ============================================

router.use('/sandbox', apiLimiter);
router.use('/sandbox', sandboxRouter);

// ============================================
// EDITOR BRIDGE ROUTES (Editor State, File Ops, Version History, SSE)
// ============================================

router.use('/editor', apiLimiter);
router.use('/editor', editorBridgeRouter);

// ============================================
// CANVAS BUILDS ROUTES (canvas-app BuildPanel)
// ============================================

router.use('/builds', apiLimiter);
router.use('/builds', canvasBuildsRouter);

// ============================================
// CANVAS MONITORING ROUTES (Logs, errors, health)
// ============================================

router.use('/monitoring', apiLimiter);
router.use('/monitoring', canvasMonitoringRouter);

// ============================================
// CANVAS ASSET ROUTES (Upload, list, delete project assets)
// ============================================

router.use('/assets', apiLimiter);
router.use('/assets', canvasAssetRouter);

// ============================================
// CANVAS VIDEO EDITOR ROUTES (AI Video Editing Pipeline)
// ============================================

router.use('/video-editor', apiLimiter);
router.use('/video-editor', canvasVideoEditorRouter);

// ============================================
// ANALYTICS ROUTES
// ============================================

router.use('/analytics', apiLimiter);
router.use('/analytics', analyticsRouter);

// ============================================
// SUBSCRIPTIONS ROUTES (alias)
// ============================================

router.use('/subscriptions', apiLimiter);
router.use('/subscriptions', agentSubscriptionsRouter);

// ============================================
// CANVAS DATABASE ROUTES (Schema inspection, query runner)
// ============================================

router.use('/database', apiLimiter);
router.use('/database', canvasDatabaseRouter);

// ============================================
// CANVAS AGENT-OPS ROUTES (Natural language agent commands)
// ============================================

router.use('/agent-ops', apiLimiter);
router.use('/agent-ops', canvasAgentOpsRouter);

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler for API routes
router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
  });
});

// Global error handler
router.use((error, req, res, _next) => {
  console.error('API Error:', error);

  // Handle validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(error.errors).map((err) => err.message),
    });
  }

  // Handle JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
    });
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
    });
  }

  // Handle Prisma/database errors
  if (
    error.name === 'PrismaClientKnownRequestError' ||
    error.name === 'PrismaClientValidationError'
  ) {
    return res.status(500).json({
      success: false,
      message: 'Database error',
    });
  }

  // Generic error
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

export default router;
