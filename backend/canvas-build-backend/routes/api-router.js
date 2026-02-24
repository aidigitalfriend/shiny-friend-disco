/**
 * CANVAS BUILD BACKEND — API ROUTER (STANDALONE)
 * ────────────────────────────────────────────────
 * Only mounts routes required by the canvas-build frontend:
 *   /api/auth/*               — authentication (login, signup, verify)
 *   /api/agent/subscriptions  — plan management
 *   /api/user/preferences/*   — UI flags, chat history, canvas messages
 *   /api/canvas/*             — agent-stream, orchestrate-stream, exec, builds, deploy, credentials
 *   /api/canvas-projects/*    — project CRUD for canvas-build
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// Route handlers
import authRouter from './auth.js';
import agentSubscriptionsRouter from './agentSubscriptions.js';
import userPreferencesRouter from './user-preferences.js';
import canvasRouter from './canvas-routes.js';
import canvasDeployRouter from './canvas-deploy-routes.js';
import canvasProjectRouter from './canvas-project-routes.js';

// Sandbox routes (ECS container lifecycle)
import sandboxRouter from './sandbox-routes.js';

// Editor Bridge routes (editor state management, file ops, version history)
import editorBridgeRouter from './editor-bridge-routes.js';

const router = express.Router();

// ============================================
// GLOBAL MIDDLEWARE
// ============================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  message: {
    success: false,
    message: 'API rate limit exceeded, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// HEALTH CHECK
// ============================================

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Canvas Build API is healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// ============================================
// AUTHENTICATION ROUTES
// ============================================

router.use('/auth', apiLimiter);
router.use('/auth', authRouter);

// ============================================
// USER PREFERENCES (chat history, UI flags, canvas messages)
// ============================================

router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// AGENT SUBSCRIPTIONS (plan management)
// ============================================

router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);

// ============================================
// CANVAS ROUTES (agent-stream, orchestrate-stream, exec, builds)
// ============================================

router.use('/canvas', apiLimiter);
router.use('/canvas', canvasRouter);
router.use('/canvas', canvasDeployRouter);

// ============================================
// CANVAS PROJECT ROUTES (project CRUD)
// ============================================

router.use('/canvas-projects', apiLimiter);
router.use('/canvas-projects', canvasProjectRouter);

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
// ERROR HANDLING
// ============================================

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Canvas Build API endpoint not found',
    path: req.originalUrl,
    method: req.method,
  });
});

router.use((error, req, res, _next) => {
  console.error('Canvas Build API Error:', error);

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(error.errors).map((err) => err.message),
    });
  }

  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token expired' });
  }

  if (error.name === 'PrismaClientKnownRequestError' || error.name === 'PrismaClientValidationError') {
    return res.status(500).json({ success: false, message: 'Database error' });
  }

  res.status(500).json({ success: false, message: 'Internal server error' });
});

export default router;
