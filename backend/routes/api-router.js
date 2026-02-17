/**
 * STANDARDIZED API ROUTER
 * Centralized API routing with consistent patterns
 * Implements RESTful conventions and proper resource organization
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// Import existing route handlers
import analyticsRouter from './analytics.js';
import agentSubscriptionsRouter from './agentSubscriptions.js';
import agentsRouter from './agents.js';
import authRouter from './auth.js';
import userRouter from './user.js';
import gamificationRouter from './gamification.js';
import communityRouter from './community.js';

// Import NEW route handlers for complete tracking
import supportRouter from './support.js';
import billingRouter from './billing.js';
import careersRouter from './careers.js';
import webinarsRouter from './webinars.js';
import favoritesRouter from './favorites.js';
import suggestionsRouter from './suggestions.js';
import chatRouter from './chat.js';

// Import Chat Sessions routes
import chatSessionsRouter from './chat-sessions.js';

// Import User Memory routes (memory profile + auto-memories)
import userMemoryRouter from './user-memory.js';

// Import User Preferences routes (settings, themes, chat history)
import userPreferencesRouter from './user-preferences.js';

// Import Agent Memory & Tools routes
import agentMemoryRouter from './agent-memory-routes.js';

// Import Agent Strict Prompts (single source of truth for agent personalities)
import {
  STRICT_AGENT_PROMPTS,
  AGENT_TEMPERATURES,
} from '../lib/agent-strict-prompts.js';

// Import personality integration (character enforcement wrapper)
import { buildAgentSystemMessage } from '../lib/personality-integration.js';

// Import Media Processing routes
import mediaRouter from './media-routes.js';

// Import Canvas Generation routes
import canvasRouter from './canvas-routes.js';

// Import Canvas Project routes
import canvasProjectRouter from './canvas-project-routes.js';

// Import Uploads routes (file uploads, proxy downloads)
import uploadsRouter from './uploads.js';

// Import Agent System (Orchestrator + Specialized Agents)
import agentSystemRouter from './agent-system-routes.js';

// Import Agent Chat Stream routes
import agentChatStreamRouter from './agent-chat-stream.js';

// Import Agent Search route (direct web search + AI summary)
import agentSearchRouter from './agent-search.js';

// Import Agent Performance routes
import agentPerformanceRouter from './agent-performance.js';

// Import AI Core (RAG, LangChain, LangGraph)
import aiCoreRouter from './ai-core-routes.js';

// Import Marketplace (Plugin SDK, Sandbox, Permissions)
import marketplaceRouter from './marketplace-routes.js';

// Import Newsletter & Early Access routes
import newsletterRouter from './newsletter.js';

// Import Video Generation routes (RunwayML)
import videoRouter from './video-router.js';

// Import Canvas Builder routes (AI App Builder)
import canvasBuilderRouter from './canvas-builder-routes.js';

// Import Canvas Deploy routes (Vercel, Railway, Netlify, Cloudflare)
import canvasDeployRouter from './canvas-deploy-routes.js';

// Import Apps Deployment routes (AI App Hosting)
import appsRouter from './apps-routes.js';

// Import App Hosting routes (Billing, Usage, Plans)
import appHostingRouter from './app-hosting-routes.js';

// Import Sandbox routes (ECS container lifecycle)
import sandboxRouter from './sandbox-routes.js';

// Import Admin Dashboard routes (analytics, monitoring, user management)
import adminDashboardRouter from './admin-dashboard.js';

// Import Admin Analytics routes
import adminAnalyticsRouter from './admin-analytics.js';

// Import Tools routes
import toolsRouter from './tools.js';

// Import Canvas Database routes (schema inspection, query runner)
import canvasDatabaseRouter from './canvas-database-routes.js';

// Import Canvas Monitoring routes (logs, errors, health)
import canvasMonitoringRouter from './canvas-monitoring-routes.js';

// Import Canvas Asset routes (upload, list, delete project assets)
import canvasAssetRouter from './canvas-asset-routes.js';

// Import Canvas Video Editor routes (AI video editing pipeline)
import canvasVideoEditorRouter from './canvas-video-editor-routes.js';

// Import Studio routes (AI chat with multiple providers)
import studioRouter from './studio.js';

// Import Background Jobs routes
import jobsRouter from './jobs.js';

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

// Auth-specific rate limiting (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 auth attempts per 15 min window
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful logins/signups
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
      'agents',
      'analytics',
      'gamification',
      'community',
      'subscriptions',
      'chat',
    ],
  });
});

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Apply auth rate limiting to auth routes
router.use('/auth', authLimiter);
router.use('/auth', authRouter);

// ============================================
// USER MANAGEMENT ROUTES
// ============================================

// Support both /api/users/* and /api/user/* (frontend uses /api/user/*)
router.use('/users', apiLimiter);
router.use('/users', userRouter);
router.use('/user', apiLimiter);
router.use('/user', userRouter);

// User memory settings (profile + auto-memories stored in DB)
router.use('/user/memory', apiLimiter);
router.use('/user/memory', userMemoryRouter);

// User preferences (chat settings, themes, chat history — all in DB)
router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// ============================================
// AGENT ROUTES
// ============================================

router.use('/agents', apiLimiter);
router.use('/agents', agentsRouter);

// Agent Memory & Tools (learning, web search, etc.)
router.use('/agents', apiLimiter);
router.use('/agents', agentMemoryRouter);

// Agent subscriptions
router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);

// Agent chat stream
router.use('/agent/chat-stream', apiLimiter);
router.use('/agent/chat-stream', agentChatStreamRouter);

// Agent search (direct web search + AI summary)
router.use('/agent/search', apiLimiter);
router.use('/agent/search', agentSearchRouter);

// Agent performance
router.use('/agent/performance', apiLimiter);
router.use('/agent/performance', agentPerformanceRouter);

// Agent strict prompts endpoint (serves prompts to frontend chat-stream)
// Appends shared tool awareness to all agent prompts
const TOOL_CAPABILITIES_BLOCK = `

TOOL CAPABILITIES:
You have access to real tools that you can use when appropriate. The system will present these tools to you and you decide when to call them based on the user's request. Available tools include:
- web_search: Search the web for current information
- fetch_url: Fetch content from a URL
- execute_code: Run JavaScript or Python code
- calculate: Mathematical calculations
- get_current_time: Get current date/time
- generate_image: Create images with DALL-E
- convert_image: Convert image formats
- create_file, read_file, modify_file, delete_file, list_files: File operations

TOOL USAGE RULES:
- Use tools when the task requires them — don't just talk about doing things, actually DO them
- When generate_image returns a URL, include it as: ![description](url)
- When file operations return download URLs, include them as: [filename](url)
- You CAN create images, search the web, run code, and manage files — these are real capabilities, not pretend
- Never say "I can't do that" for tasks covered by your tools
- Never suggest external websites (Canva, Photoshop, etc.) for things your tools can do`;

router.get('/agent/prompts', (req, res) => {
  const data = {};
  for (const [agentId, _prompt] of Object.entries(STRICT_AGENT_PROMPTS)) {
    // Use buildAgentSystemMessage() for FULL character enforcement:
    // CHARACTER_ENFORCEMENT_PREFIX + personality prompt + formatting rules + URL rules + anti-asterisk rules
    const fullSystemPrompt = buildAgentSystemMessage(agentId, '');
    data[agentId] = {
      systemPrompt: fullSystemPrompt + TOOL_CAPABILITIES_BLOCK,
      temperature: AGENT_TEMPERATURES[agentId] || 0.7,
    };
  }
  res.json({ success: true, data });
});

// ============================================
// MEDIA PROCESSING ROUTES
// ============================================

router.use('/media', apiLimiter);
router.use('/media', mediaRouter);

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
// UPLOADS ROUTES (File uploads, proxy downloads)
// ============================================

router.use('/uploads', apiLimiter);
router.use('/uploads', uploadsRouter);

// ============================================
// AI AGENT SYSTEM ROUTES (Orchestrator + Specialized Agents)
// ============================================

router.use('/agent-system', apiLimiter);
router.use('/agent-system', agentSystemRouter);

// ============================================
// AI CORE ROUTES (RAG, LangChain, LangGraph)
// ============================================

router.use('/ai-core', apiLimiter);
router.use('/ai-core', aiCoreRouter);

// ============================================
// MARKETPLACE ROUTES (Plugin SDK, Sandbox, Permissions)
// ============================================

router.use('/marketplace', apiLimiter);
router.use('/marketplace', marketplaceRouter);

// ============================================
// NEWSLETTER & EARLY ACCESS ROUTES
// ============================================

router.use('/newsletter', apiLimiter);
router.use('/newsletter', newsletterRouter);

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
// APPS DEPLOYMENT ROUTES (AI App Hosting)
// ============================================

router.use('/apps', apiLimiter);
router.use('/apps', appsRouter);

// ============================================
// APP HOSTING / BILLING ROUTES (SaaS Plans & Usage)
// ============================================

router.use('/apps/hosting', apiLimiter);
router.use('/apps/hosting', appHostingRouter);

// ============================================
// SANDBOX ROUTES (ECS Container Lifecycle)
// ============================================

router.use('/sandbox', apiLimiter);
router.use('/sandbox', sandboxRouter);

// ============================================
// ADMIN DASHBOARD ROUTES
// ============================================

router.use('/admin/dashboard', apiLimiter);
router.use('/admin/dashboard', adminDashboardRouter);

// ============================================
// ADMIN ANALYTICS ROUTES
// ============================================

router.use('/admin/analytics', apiLimiter);
router.use('/admin/analytics', adminAnalyticsRouter);

// ============================================
// TOOLS ROUTES
// ============================================

router.use('/tools', apiLimiter);
router.use('/tools', toolsRouter);

// ============================================
// CANVAS DATABASE ROUTES (Schema inspection, query runner)
// ============================================

router.use('/database', apiLimiter);
router.use('/database', canvasDatabaseRouter);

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
// GAMIFICATION ROUTES
// ============================================

router.use('/gamification', apiLimiter);
router.use('/gamification', gamificationRouter);

// ============================================
// COMMUNITY ROUTES
// ============================================

router.use('/community', apiLimiter);
router.use('/community', communityRouter);

// ============================================
// SUPPORT ROUTES
// ============================================

router.use('/support', apiLimiter);
router.use('/support', supportRouter);

// Contact routes (direct access for frontend)
router.use('/contact', apiLimiter);
router.post('/contact', supportRouter);
router.get('/contact', supportRouter);
router.get('/contact/stats/overview', supportRouter);
router.get('/contact/:id', supportRouter);
router.patch('/contact/:id/status', supportRouter);
router.post('/contact/:id/response', supportRouter);

// ============================================
// BILLING ROUTES
// ============================================

router.use('/billing', apiLimiter);
router.use('/billing', billingRouter);

// ============================================
// CAREERS ROUTES
// ============================================

router.use('/careers', apiLimiter);
router.use('/careers', careersRouter);

// ============================================
// WEBINARS ROUTES
// ============================================

router.use('/webinars', apiLimiter);
router.use('/webinars', webinarsRouter);

// ============================================
// FAVORITES ROUTES
// ============================================

router.use('/favorites', apiLimiter);
router.use('/favorites', favoritesRouter);

// ============================================
// SUGGESTIONS ROUTES
// ============================================

router.use('/suggestions', apiLimiter);
router.use('/suggestions', suggestionsRouter);

// ============================================
// CHAT ROUTES
// ============================================

router.use('/chat', apiLimiter);
router.use('/chat', chatRouter);

// Chat Sessions routes
router.use('/chat/sessions', apiLimiter);
router.use('/chat/sessions', chatSessionsRouter);

// ============================================
// STUDIO ROUTES (AI Chat with Multiple Providers)
// ============================================

router.use('/studio', apiLimiter);
router.use('/studio', studioRouter);

// ============================================
// BACKGROUND JOBS ROUTES
// ============================================

router.use('/jobs', apiLimiter);
router.use('/jobs', jobsRouter);

// ============================================
// SUBSCRIPTIONS ROUTES
// ============================================

router.use('/subscriptions', apiLimiter);
// Mount existing subscription router if available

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
