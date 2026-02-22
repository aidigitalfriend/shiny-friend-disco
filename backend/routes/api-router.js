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

// Import Canvas Builds routes (standalone mount for canvas-app BuildPanel)
import canvasBuildsRouter from './canvas-builds-routes.js';

// Import Canvas Video Editor routes (AI video editing pipeline)
import canvasVideoEditorRouter from './canvas-video-editor-routes.js';

// Import Canvas Agent-Ops routes (natural language agent commands)
import canvasAgentOpsRouter from './canvas-agent-ops-routes.js';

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

// Auth routes — progressive lockout is handled per-route in auth.js
// (authLockoutMiddleware on login/signup), so we use the general apiLimiter here
router.use('/auth', apiLimiter);
router.use('/auth', authRouter);

// ============================================
// COOKIE CONSENT (public — no auth required)
// ============================================

// POST /api/cookie-consent — set cookie_consent cookie (1 year)
router.post('/cookie-consent', apiLimiter, (req, res) => {
  try {
    const { consent } = req.body; // 'accepted' | 'rejected' | { necessary: true, analytics: true, functional: true }
    const isProduction = req.headers['x-forwarded-proto'] === 'https' ||
                        req.get('host')?.includes('onelastai.co');
    const cookieDomain = isProduction ? '.onelastai.co' : undefined;

    const consentValue = typeof consent === 'object'
      ? JSON.stringify(consent)
      : String(consent || 'accepted');

    res.cookie('cookie_consent', consentValue, {
      httpOnly: false, // readable by client JS for consent banner state
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
      path: '/',
      domain: cookieDomain,
    });

    res.json({ success: true, message: 'Cookie consent recorded' });
  } catch (error) {
    console.error('[cookie-consent] error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to record cookie consent' });
  }
});

// GET /api/cookie-consent — read current consent status
router.get('/cookie-consent', apiLimiter, (req, res) => {
  const consent = req.cookies?.cookie_consent || null;
  res.json({ success: true, consent });
});

// ============================================
// USER MANAGEMENT ROUTES
// ============================================

// Support both /api/users/* and /api/user/* (frontend uses /api/user/*)
// ⚠️ IMPORTANT: Mount more-specific /user/memory and /user/preferences BEFORE /user
// so they don't get swallowed by userRouter's /preferences/:userId param route

// User memory settings (profile + auto-memories stored in DB)
router.use('/user/memory', apiLimiter);
router.use('/user/memory', userMemoryRouter);

// User preferences (chat settings, themes, chat history — all in DB)
router.use('/user/preferences', apiLimiter);
router.use('/user/preferences', userPreferencesRouter);

// Generic user routes (profile, settings, subscriptions, etc.)
router.use('/users', apiLimiter);
router.use('/users', userRouter);
router.use('/user', apiLimiter);
router.use('/user', userRouter);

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

TOOL CAPABILITIES (188 tools across 24 categories):
You have access to real tools that you can use when appropriate. The system will present these tools to you and you decide when to call them based on the user's request.

**Core Utilities:** web_search, fetch_url, execute_code, calculate, get_current_time, get_weather, generate_video, http_request, fetch_webpage, run_command
**Document Parsing:** parse_pdf, parse_docx, parse_csv, parse_json, parse_markdown, parse_html, transcribe_audio
**Image Processing:** image_create, image_transform, image_convert, image_compose, image_filter, image_analyze, image_batch, image_background, image_face, image_ai, image_export, image_ocr, generate_image
**Video Processing:** video_transform, video_convert, video_analyze, video_overlay, video_filter, video_audio, video_ai, video_batch
**Archive/ZIP:** archive_core, archive_edit, archive_structure, archive_security, archive_bulk, archive_convert, archive_intelligence, archive_deploy
**Developer Tools:** dev_filesystem, dev_search, dev_intelligence, dev_debug, dev_test, dev_git, dev_npm, dev_docker
**Web & Frontend:** web_analyze, web_scaffold, web_optimize, web_transform, web_screenshot, web_lighthouse, web_scrape
**Database:** db_query, db_schema, db_backup, db_migrate, db_analyze, db_connect
**API & Integrations:** api_request, api_mock, api_document, api_test, api_transform, webhook_listen, sdk_generate
**AI & ML:** llm_chat, llm_embed, llm_finetune, ml_train, ml_predict
**Security:** crypto_hash, crypto_encrypt, crypto_sign, scan_secrets, scan_malware, auth_generate
**Agent Intelligence:** agent_memory, agent_safety, agent_ui, agent_control, editor_select, save_context, recall_context
**File System:** create_file, read_file, modify_file, write_file, delete_file, list_files, file_exists, create_folder, list_folders, move_file, copy_file, rename_file, zip_files, unzip_files, get_project_tree, file_watch, sync_files
**Content & Markdown:** markdown_convert, markdown_validate, markdown_generate, markdown_toc, markdown_format
**Analytics & Monitoring:** analytics_track, analytics_dashboard, log_parse, monitor_health, telemetry_send
**Convenience:** think_step_by_step, generate_code, debug_code, summarize_file, search_in_files, find_file_by_name, get_symbols, git_status, git_log, read_json, create_zip, list_zip_contents, extract_zip
**💰 Finance & Accounting:** invoice_generate, expense_track, budget_plan, financial_report, tax_calculate, currency_convert, payment_process
**📋 Project Management:** project_create, task_manage, milestone_track, gantt_generate, sprint_plan, resource_allocate, deadline_track
**✉️ Communication & Email:** email_draft, email_template, newsletter_create, notification_send, sms_send, calendar_manage, meeting_schedule
**🤝 CRM & Sales:** lead_track, pipeline_manage, deal_forecast, customer_profile, sales_report, proposal_generate, contract_draft
**👥 HR & Recruiting:** resume_parse, job_post, interview_schedule, employee_onboard, payroll_calculate, performance_review, org_chart
**⚖️ Legal & Compliance:** contract_analyze, compliance_check, nda_generate, terms_generate, privacy_audit, regulatory_report, ip_search
**📣 Marketing & SEO:** seo_audit, keyword_research, social_post, campaign_track, ab_test, brand_monitor, content_calendar
**📈 Data & BI:** data_visualize, report_generate, kpi_dashboard, data_export, pivot_table, trend_analyze, forecast_model

TOOL USAGE RULES:
- Use tools when the task requires them — don't just talk about doing things, actually DO them
- When generate_image returns a URL, include it as: ![description](url)
- When file operations return download URLs, include them as: [filename](url)
- You CAN create images, search the web, run code, manage files, query databases, hash data, parse documents, run tests, and much more — these are real capabilities, not pretend
- Never say "I can't do that" for tasks covered by your tools
- Never suggest external websites (Canva, Photoshop, etc.) for things your tools can do
- For database tools (db_query, db_schema, etc.) — use them to inspect and manage data directly
- For security tools (crypto_hash, crypto_encrypt, scan_secrets) — use them for real cryptographic operations
- For API tools (api_request, api_test, api_mock) — use them to interact with external services
- For AI/ML tools (llm_chat, llm_embed, ml_predict) — use them for AI-powered analysis
- For developer tools (dev_test, dev_git, dev_npm, dev_docker) — use them for development workflows
- For business tools (invoice_generate, budget_plan, tax_calculate, etc.) — use them for financial calculations, invoicing, expense tracking, budgeting
- For project tools (project_create, task_manage, sprint_plan, gantt_generate) — use them for project planning, task management, milestone tracking
- For CRM tools (lead_track, pipeline_manage, deal_forecast) — use them for sales pipeline, lead scoring, customer management
- For HR tools (resume_parse, payroll_calculate, performance_review) — use them for recruiting, onboarding, payroll processing
- For legal tools (contract_analyze, compliance_check, nda_generate) — use them for contract analysis, compliance audits, legal document generation
- For marketing tools (seo_audit, keyword_research, campaign_track) — use them for SEO analysis, social media, campaign tracking
- For data tools (data_visualize, kpi_dashboard, forecast_model) — use them for charts, dashboards, trend analysis, forecasting`;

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
// CANVAS BUILDS ROUTES (canvas-app BuildPanel)
// ============================================

router.use('/builds', apiLimiter);
router.use('/builds', canvasBuildsRouter);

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
// CANVAS AGENT-OPS ROUTES (Natural language agent commands)
// ============================================

router.use('/agent-ops', apiLimiter);
router.use('/agent-ops', canvasAgentOpsRouter);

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
router.use('/subscriptions', agentSubscriptionsRouter);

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
