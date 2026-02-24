/**
 * UNIVERSAL CHAT BACKEND — API ROUTER (STANDALONE)
 * ────────────────────────────────────────────────
 * Only mounts routes required by the universal-chat frontend:
 *   /api/auth/*                  — authentication (login, signup, verify)
 *   /api/agent/subscriptions     — plan management
 *   /api/user/memory             — memory profile (GET/PUT)
 *   /api/user/preferences/*      — settings, themes, agent-settings, message-feedback
 *   /api/chat/*                  — sessions, messages, pin, save
 *   /api/agent/chat-stream       — SSE streaming AI chat
 *   /api/agent/search            — web search + AI summary
 *   /api/media/*                 — image generation
 *   /api/uploads/*               — file proxy download
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// Route handlers
import authRouter from './auth.js';
import agentSubscriptionsRouter from './agentSubscriptions.js';
import userMemoryRouter from './user-memory.js';
import userPreferencesRouter from './user-preferences.js';
import chatRouter from './chat.js';
import chatSessionsRouter from './chat-sessions.js';
import agentChatStreamRouter from './agent-chat-stream.js';
import agentSearchRouter from './agent-search.js';
import mediaRouter from './media-routes.js';
import uploadsRouter from './uploads.js';

// Sandbox routes (ECS container lifecycle)
import sandboxRouter from './sandbox-routes.js';

// Editor Bridge (real-time editor state management)
import editorBridgeRouter from './editor-bridge-routes.js';

// Auth + subscription middleware
import { requireAuth } from '../lib/auth-middleware.js';
import { requireSubscription } from '../lib/plan-middleware.js';

// Agent Strict Prompts (local — self-contained, no cross-backend fetch)
import { STRICT_AGENT_PROMPTS, AGENT_TEMPERATURES } from '../lib/agent-strict-prompts.js';
import { buildAgentSystemMessage } from '../lib/personality-integration.js';

const router = express.Router();

// ============================================
// GLOBAL MIDDLEWARE
// ============================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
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
    message: 'Universal Chat API is healthy',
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
// USER MEMORY (profile + auto-memories)
// ============================================

router.use('/user/memory', apiLimiter);
router.use('/user/memory', userMemoryRouter);

// ============================================
// USER PREFERENCES (settings, themes, chat history)
// ============================================

router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// AGENT SUBSCRIPTIONS (plan management)
// ============================================

router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);

// ============================================
// CHAT ROUTES (sessions, messages, pin, save)
// ============================================

router.use('/chat', apiLimiter);
router.use('/chat', chatRouter);

router.use('/chat/sessions', apiLimiter);
router.use('/chat/sessions', chatSessionsRouter);

// ============================================
// AGENT CHAT STREAM (SSE streaming AI) — subscription required
// ============================================

router.use('/agent/chat-stream', apiLimiter);
router.use('/agent/chat-stream', requireAuth, requireSubscription);
router.use('/agent/chat-stream', agentChatStreamRouter);

// ============================================
// AGENT SEARCH (web search + AI summary) — subscription required
// ============================================

router.use('/agent/search', apiLimiter);
router.use('/agent/search', requireAuth, requireSubscription);
router.use('/agent/search', agentSearchRouter);

// ============================================
// MEDIA ROUTES (image generation) — subscription required
// ============================================

router.use('/media', apiLimiter);
router.use('/media', requireAuth, requireSubscription);
router.use('/media', mediaRouter);

// ============================================
// UPLOADS (file proxy download)
// ============================================

router.use('/uploads', apiLimiter);
router.use('/uploads', uploadsRouter);

// ============================================
// SANDBOX ROUTES (ECS Container Lifecycle) — subscription required
// ============================================

router.use('/sandbox', apiLimiter);
router.use('/sandbox', sandboxRouter);

// ============================================
// EDITOR BRIDGE (real-time editor state) — auth handled per-route, subscription on writes
// ============================================

router.use('/editor', apiLimiter);
router.use('/editor', editorBridgeRouter);

// ============================================
// SUBSCRIPTIONS ROUTES (alias)
// ============================================

router.use('/subscriptions', apiLimiter);
router.use('/subscriptions', agentSubscriptionsRouter);

// ============================================
// AGENT PROMPTS (local — self-contained)
// Serves agent personality prompts for any internal consumer
// ============================================

router.get('/agent/prompts', (req, res) => {
  const data = {};
  for (const [agentId] of Object.entries(STRICT_AGENT_PROMPTS)) {
    const fullSystemPrompt = buildAgentSystemMessage(agentId, '');
    data[agentId] = {
      systemPrompt: fullSystemPrompt,
      temperature: AGENT_TEMPERATURES[agentId] || 0.7,
    };
  }
  res.json({ success: true, data });
});

// ============================================
// ERROR HANDLING
// ============================================

router.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Universal Chat API endpoint not found',
    path: req.originalUrl,
    method: req.method,
  });
});

router.use((error, req, res, _next) => {
  console.error('Universal Chat API Error:', error);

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
