/**
 * UNIVERSAL CHAT BACKEND — API ROUTER
 * Routes for 18 AI agent chat, subscriptions, Stripe payments, and related features.
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

// ── Auth is handled centrally by shiny-backend (port 3005) ──
// import authRouter from './auth.js';  // REMOVED — auth consolidated
import userPreferencesRouter from './user-preferences.js';
import userMemoryRouter from './user-memory.js';

// ── Agents ──
import agentsRouter from './agents.js';
import agentSubscriptionsRouter from './agentSubscriptions.js';
import agentPerformanceRouter from './agent-performance.js';

// ── Agent Prompts (strict personality system) ──
import { STRICT_AGENT_PROMPTS, AGENT_TEMPERATURES } from '../lib/agent-strict-prompts.js';
import { buildAgentSystemMessage } from '../lib/personality-integration.js';



// ── Chat & Studio ──
import chatRouter from './chat.js';
import chatSessionsRouter from './chat-sessions.js';
import studioRouter from './studio.js';

// ── Media & Uploads ──
import mediaRouter from './media-routes.js';
import uploadsRouter from './uploads.js';

// ── AI Core ──
import aiCoreRouter from './ai-core-routes.js';
import marketplaceRouter from './marketplace-routes.js';



// ── Business routes ──
import analyticsRouter from './analytics.js';
import billingRouter from './billing.js';
import gamificationRouter from './gamification.js';
import favoritesRouter from './favorites.js';
import newsletterRouter from './newsletter.js';
import careersRouter from './careers.js';
import webinarsRouter from './webinars.js';
import jobsRouter from './jobs.js';

// ── Chat Extras (universal-chat specific) ──
import agentChatStreamRouter from './agent-chat-stream.js';
import agentSearchRouter from './agent-search.js';

// ── Admin ──
import adminDashboardRouter from './admin-dashboard.js';
import adminAnalyticsRouter from './admin-analytics.js';
import adminSupportTicketsRouter from './admin-support-tickets.js';

// ── Email Tracking ──
import { emailTrackingPixelRouter, emailTrackingAdminRouter } from './email-tracking.js';

// ── Device Tracking ──
import deviceTrackingRouter from './device-tracking.js';

// ── Stripe ──
import stripeRouter from './stripe-routes.js';

// ── Video (RunwayML) ──
import videoRouter from './video-router.js';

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
      'subscriptions',
      'stripe-payments',
      'agent-memory',
      'analytics',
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
// AGENT ROUTES
// ============================================
router.use('/agents', apiLimiter);
router.use('/agents', agentsRouter);
router.use('/agent/subscriptions', apiLimiter);
router.use('/agent/subscriptions', agentSubscriptionsRouter);
router.use('/agent/performance', apiLimiter);
router.use('/agent/performance', agentPerformanceRouter);

// Agent strict prompts endpoint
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
**Finance & Accounting:** invoice_generate, expense_track, budget_plan, financial_report, tax_calculate, currency_convert, payment_process
**Project Management:** project_create, task_manage, milestone_track, gantt_generate, sprint_plan, resource_allocate, deadline_track
**Communication & Email:** email_draft, email_template, newsletter_create, notification_send, sms_send, calendar_manage, meeting_schedule
**CRM & Sales:** lead_track, pipeline_manage, deal_forecast, customer_profile, sales_report, proposal_generate, contract_draft
**HR & Recruiting:** resume_parse, job_post, interview_schedule, employee_onboard, payroll_calculate, performance_review, org_chart
**Legal & Compliance:** contract_analyze, compliance_check, nda_generate, terms_generate, privacy_audit, regulatory_report, ip_search
**Marketing & SEO:** seo_audit, keyword_research, social_post, campaign_track, ab_test, brand_monitor, content_calendar
**Data & BI:** data_visualize, report_generate, kpi_dashboard, data_export, pivot_table, trend_analyze, forecast_model

TOOL USAGE RULES:
- Use tools when the task requires them
- When generate_image returns a URL, include it as: ![description](url)
- When file operations return download URLs, include them as: [filename](url)
- Never say "I can't do that" for tasks covered by your tools
- Never suggest external websites for things your tools can do`;

router.get('/agent/prompts', (req, res) => {
  const data = {};
  for (const [agentId, _prompt] of Object.entries(STRICT_AGENT_PROMPTS)) {
    const fullSystemPrompt = buildAgentSystemMessage(agentId, '');
    data[agentId] = {
      systemPrompt: fullSystemPrompt + TOOL_CAPABILITIES_BLOCK,
      temperature: AGENT_TEMPERATURES[agentId] || 0.7,
    };
  }
  res.json({ success: true, data });
});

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
// REALTIME VOICE TOKEN
// GET /api/realtime/token — ephemeral OpenAI Realtime API token
// ============================================
const AGENT_VOICE_MAP = {
  'julie-girlfriend': 'shimmer', 'emma-emotional': 'shimmer', 'drama-queen': 'verse',
  'mrs-boss': 'marin', 'chef-biew': 'coral', 'professor-astrology': 'shimmer',
  'einstein': 'sage', 'chess-player': 'cedar', 'knight-logic': 'sage',
  'comedy-king': 'echo', 'rook-jokey': 'echo', 'lazy-pawn': 'alloy',
  'tech-wizard': 'ash', 'ben-sega': 'ballad', 'bishop-burger': 'ballad',
  'fitness-guru': 'ash', 'travel-buddy': 'echo', 'nid-gaming': 'echo',
};

router.post('/realtime/token', apiLimiter, async (req, res) => {
  const apiKey = process.env.OPENAI_VOICE_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'OpenAI API key not configured' });

  try {
    const { agentId } = req.body || {};
    const voice = AGENT_VOICE_MAP[agentId || ''] || 'alloy';

    // Build real personality instructions from agent-strict-prompts
    const agentPrompt = STRICT_AGENT_PROMPTS[agentId || ''] || '';
    const instructions = agentPrompt
      ? `${agentPrompt}\n\nIMPORTANT: You MUST always speak and respond in English. Never switch to another language unless the user explicitly asks you to.`
      : 'You are a helpful AI assistant. Be conversational, friendly, and concise. Always speak in English.';

    const response = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-realtime-preview',
        voice,
        instructions,
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        input_audio_transcription: { model: 'whisper-1' },
        turn_detection: { type: 'server_vad', threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 500 },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error('[Realtime Token] OpenAI error:', err);
      return res.status(response.status).json({ error: err.message || 'Failed to create session' });
    }

    const session = await response.json();
    res.json({
      token: session.client_secret?.value,
      wsUrl: 'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview',
      sessionId: session.id,
    });
  } catch (err) {
    console.error('[Realtime Token] Error:', err.message);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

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
// MEDIA & UPLOADS ROUTES
// ============================================
router.use('/media', apiLimiter);
router.use('/media', mediaRouter);
router.use('/uploads', apiLimiter);
router.use('/uploads', uploadsRouter);

// ============================================
// AI CORE & MARKETPLACE ROUTES
// ============================================
router.use('/ai-core', apiLimiter);
router.use('/ai-core', aiCoreRouter);
router.use('/marketplace', apiLimiter);
router.use('/marketplace', marketplaceRouter);



// ============================================
// BUSINESS ROUTES
// ============================================
router.use('/analytics', apiLimiter);
router.use('/analytics', analyticsRouter);
router.use('/billing', apiLimiter);
router.use('/billing', billingRouter);
router.use('/stripe', apiLimiter);
router.use('/stripe', stripeRouter);
router.use('/gamification', apiLimiter);
router.use('/gamification', gamificationRouter);
router.use('/favorites', apiLimiter);
router.use('/favorites', favoritesRouter);
router.use('/newsletter', apiLimiter);
router.use('/newsletter', newsletterRouter);
router.use('/careers', apiLimiter);
router.use('/careers', careersRouter);
router.use('/webinars', apiLimiter);
router.use('/webinars', webinarsRouter);
router.use('/jobs', apiLimiter);
router.use('/jobs', jobsRouter);
router.use('/subscriptions', apiLimiter);
router.use('/subscriptions', agentSubscriptionsRouter);

// ============================================
// AGENT CHAT STREAM & SEARCH (universal-chat specific)
// ============================================
router.use('/agent/chat-stream', apiLimiter);
router.use('/agent/chat-stream', agentChatStreamRouter);
router.use('/agent/search', apiLimiter);
router.use('/agent/search', agentSearchRouter);

// ============================================
// VIDEO GENERATION (RunwayML)
// ============================================
router.use('/video', apiLimiter);
router.use('/video', videoRouter);

// ============================================
// ELEVENLABS TTS — POST /api/tts/speak
// Body: { text, voice_id? }
// Returns: audio/mpeg stream
// ============================================
router.post('/tts/speak', apiLimiter, async (req, res) => {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ success: false, error: 'ElevenLabs API key not configured' });
  }

  const { text, voice_id = 'EXAVITQu4vr4xnSDxMaL' } = req.body; // default: Rachel
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'text is required' });
  }
  if (text.length > 5000) {
    return res.status(400).json({ success: false, error: 'text too long (max 5000 chars)' });
  }
  // Sanitize voice_id — alphanumeric + hyphens only
  if (!/^[a-zA-Z0-9\-_]{1,50}$/.test(voice_id)) {
    return res.status(400).json({ success: false, error: 'invalid voice_id' });
  }

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice_id}/stream`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text: text.trim(),
        model_id: 'eleven_turbo_v2_5',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('[TTS] ElevenLabs error:', err);
      return res.status(response.status).json({ success: false, error: 'TTS generation failed' });
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');
    response.body.pipe(res);
  } catch (err) {
    console.error('[TTS] Error:', err.message);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// ============================================
// ADMIN ROUTES
// ============================================
router.use('/admin/dashboard', apiLimiter);
router.use('/admin/dashboard', adminDashboardRouter);
router.use('/admin/analytics', apiLimiter);
router.use('/admin/analytics', adminAnalyticsRouter);

// Device tracking — public registration/ping + admin routes
router.use('/tracking', deviceTrackingRouter);
router.use('/admin/tracking', deviceTrackingRouter);

// Email tracking — public pixel + admin dashboard
router.use('/email-tracking', emailTrackingPixelRouter);
router.use('/admin/email-tracking', apiLimiter);
router.use('/admin/email-tracking', emailTrackingAdminRouter);

// Support tickets — admin dashboard
router.use('/admin/support-tickets', apiLimiter);
router.use('/admin/support-tickets', adminSupportTicketsRouter);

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
