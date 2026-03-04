/**
 * AI STUDIO DEMO — STANDALONE API ROUTER
 * Only routes needed for demo functionality
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// ── User preferences & memory ──
import userPreferencesRouter from './user-preferences.js';
import userMemoryRouter from './user-memory.js';

// ── Agents ──
import agentsRouter from './agents.js';
import agentChatStreamRouter from './agent-chat-stream.js';
import agentSearchRouter from './agent-search.js';

// ── Chat & Studio ──
import chatRouter from './chat.js';
import chatSessionsRouter from './chat-sessions.js';
import studioRouter from './studio.js';

// ── Canvas routes (demo-compatible) ──
import canvasRouter from './canvas-routes.js';

// ── Media & Uploads ──
import mediaRouter from './media-routes.js';
import uploadsRouter from './uploads.js';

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
      'agents',
      'chat',
      'studio',
      'canvas',
      'media',
      'uploads',
    ],
  });
});

// ============================================
// USER ROUTES
// ============================================
router.use('/user/memory', apiLimiter);
router.use('/user/memory', userMemoryRouter);
router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// AGENT ROUTES
// ============================================
router.use('/agents', apiLimiter);
router.use('/agents', agentsRouter);
router.use('/agent/chat-stream', apiLimiter);
router.use('/agent/chat-stream', agentChatStreamRouter);
router.use('/agent/search', apiLimiter);
router.use('/agent/search', agentSearchRouter);

// ============================================
// CHAT & STUDIO ROUTES
// ============================================
router.use('/chat', apiLimiter);
router.use('/chat', chatRouter);
router.use('/chat/sessions', apiLimiter);
router.use('/chat/sessions', chatSessionsRouter);
router.use('/studio', apiLimiter);
router.use('/studio', studioRouter);

// ============================================
// CANVAS ROUTES
// ============================================
router.use('/canvas', apiLimiter);
router.use('/canvas', canvasRouter);

// ============================================
// MEDIA & UPLOADS ROUTES
// ============================================
router.use('/media', apiLimiter);
router.use('/media', mediaRouter);
router.use('/uploads', apiLimiter);
router.use('/uploads', uploadsRouter);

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
