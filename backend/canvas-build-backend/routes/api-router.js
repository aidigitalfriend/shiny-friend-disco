/**
 * GENCRAFT (CANVAS BUILD) BACKEND — API ROUTER
 * Standalone backend for the Canvas Build app (build.onelastai.co)
 * Only routes used by this app are mounted.
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// ── Auth is handled centrally by shiny-backend (port 3005) ──

// ── User ──
import userPreferencesRouter from './user-preferences.js';
import userMemoryRouter from './user-memory.js';

// ── Subscriptions ──
import agentSubscriptionsRouter from './agentSubscriptions.js';

// ── Canvas routes ──
import canvasRouter from './canvas-routes.js';
import canvasProjectRouter from './canvas-project-routes.js';
import canvasBuilderRouter from './canvas-builder-routes.js';
import canvasDeployRouter from './canvas-deploy-routes.js';
import canvasMonitoringRouter from './canvas-monitoring-routes.js';
import canvasAssetRouter from './canvas-asset-routes.js';
import canvasBuildsRouter from './canvas-builds-routes.js';
import canvasVideoEditorRouter from './canvas-video-editor-routes.js';
import canvasDatabaseRouter from './canvas-database-routes.js';
import canvasAgentOpsRouter from './canvas-agent-ops-routes.js';

// ── Editor Bridge ──
import editorBridgeRouter from './editor-bridge-routes.js';

// ── Uploads & Video ──
import uploadsRouter from './uploads.js';
import videoRouter from './video-router.js';

// ── Apps & Hosting ──
import appsRouter from './apps-routes.js';
import appHostingRouter from './app-hosting-routes.js';
import sandboxRouter from './sandbox-routes.js';

// ── Workspace & Hosting Bridge (frontend-expected paths) ──
import { workspaceRouter, hostingRouter } from './workspace-hosting-routes.js';

// ── Business ──
import analyticsRouter from './analytics.js';
import billingRouter from './billing.js';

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
// AUTHENTICATION — handled by shiny-backend (port 3005)
// All /api/auth/* requests are routed by nginx to port 3005
// ============================================

// ============================================
// USER ROUTES
// ============================================
router.use('/user/memory', apiLimiter);
router.use('/user/memory', userMemoryRouter);
router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// SUBSCRIPTION ROUTES
// ============================================
router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);
router.use('/subscriptions', apiLimiter);
router.use('/subscriptions', agentSubscriptionsRouter);

// ============================================
// COOKIE CONSENT
// ============================================
router.post('/cookie-consent', apiLimiter, (req, res) => {
  try {
    const { consent } = req.body;
    const isProduction = req.headers['x-forwarded-proto'] === 'https' || req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;
    const consentValue = typeof consent === 'object' ? JSON.stringify(consent) : String(consent || 'accepted');
    res.cookie('cookie_consent', consentValue, {
      httpOnly: false, secure: isProduction, sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000, path: '/', domain: cookieDomain,
    });
    res.json({ success: true, message: 'Cookie consent recorded' });
  } catch (error) {
    console.error('[cookie-consent] error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to record cookie consent' });
  }
});
router.get('/cookie-consent', apiLimiter, (req, res) => {
  const consent = req.cookies?.cookie_consent || null;
  res.json({ success: true, consent });
});

// ============================================
// UPLOADS & VIDEO ROUTES
// ============================================
router.use('/uploads', apiLimiter);
router.use('/uploads', uploadsRouter);
router.use('/video', apiLimiter);
router.use('/video', videoRouter);

// ============================================
// CANVAS ROUTES
// ============================================
router.use('/canvas', apiLimiter);
router.use('/canvas', canvasRouter);
router.use('/canvas', canvasDeployRouter);
router.use('/canvas-projects', apiLimiter);
router.use('/canvas-projects', canvasProjectRouter);
router.use('/canvas-builder', apiLimiter);
router.use('/canvas-builder', canvasBuilderRouter);
router.use('/builds', apiLimiter);
router.use('/builds', canvasBuildsRouter);
// Also mount at /canvas/builds — frontend (universal-chat) calls /api/canvas/builds/*
router.use('/canvas/builds', apiLimiter);
router.use('/canvas/builds', canvasBuildsRouter);
router.use('/monitoring', apiLimiter);
router.use('/monitoring', canvasMonitoringRouter);
router.use('/assets', apiLimiter);
router.use('/assets', canvasAssetRouter);
router.use('/video-editor', apiLimiter);
router.use('/video-editor', canvasVideoEditorRouter);
router.use('/database', apiLimiter);
router.use('/database', canvasDatabaseRouter);
router.use('/agent-ops', apiLimiter);
router.use('/agent-ops', canvasAgentOpsRouter);
router.use('/editor', apiLimiter);
router.use('/editor', editorBridgeRouter);

// ============================================
// WORKSPACE & HOSTING BRIDGE ROUTES
// (Maps frontend-expected paths to existing backend logic)
// ============================================
router.use('/workspace', apiLimiter);
router.use('/workspace', workspaceRouter);
router.use('/hosting', apiLimiter);
router.use('/hosting', hostingRouter);

// ============================================
// APPS & HOSTING ROUTES
// ============================================
router.use('/apps', apiLimiter);
router.use('/apps', appsRouter);
router.use('/apps/hosting', apiLimiter);
router.use('/apps/hosting', appHostingRouter);
router.use('/sandbox', apiLimiter);
router.use('/sandbox', sandboxRouter);

// ============================================
// BUSINESS ROUTES
// ============================================
router.use('/analytics', apiLimiter);
router.use('/analytics', analyticsRouter);
router.use('/billing', apiLimiter);
router.use('/billing', billingRouter);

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
