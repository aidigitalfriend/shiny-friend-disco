# One Last AI — Platform Architecture Reference

> Monorepo: Next.js 16 frontend + Express v5 backend + Vite canvas-app
> Database: PostgreSQL via Prisma ORM (56 models, 33 enums)
> AI: 11 providers, 18 agents, 199+ agent tools, 201 canvas tools
> Storage: 100% database-backed — ZERO localStorage
> Last updated: February 2026

---

## Platform Overview

One Last AI is a full-stack AI agent platform where users chat with personality-driven AI agents that have access to 188+ executable tools. The platform includes:

- **Universal Chat** — Multi-agent chat with tool execution, file uploads, voice input
- **Canvas Studio** — Standalone AI-powered IDE (separate Vite app, port 3001)
- **Canvas Build** — In-chat IDE overlay for building apps without leaving the conversation
- **AI Lab** — 12 experimental AI experiences (debate arena, dream interpreter, etc.)
- **Developer Tools** — 27 browser-based network/dev tools
- **Video Editor** — AI-powered video editing with 42 actions and 14 presets
- **Marketplace** — Tool builder, plugin system, monetization
- **Gamification** — Achievements, daily challenges, leaderboards, rewards shop
- **Community** — Posts, groups, events, suggestions, moderation
- **Admin** — Analytics dashboard, user management, system monitoring

---

## Monorepo Structure

```
shiny-friend-disco/                    # Root monorepo
├── package.json                       # Root scripts: dev, build, start, install:all
├── ecosystem.config.cjs               # PM2: 4 processes (frontend, backend, canvas-app, neural-link)
├── deploy.sh                          # Production deploy script
├── deploy-nginx.sh                    # NGINX config deploy
├── one-last-ai.pub                    # SSH public key
│
├── backend/                           # Express v5 API + Socket.io server
│   ├── server-simple.js               # Main server entry (1,161 lines)
│   ├── package.json                   # Backend dependencies
│   ├── lib/                           # 25 files, 37,772 lines — core services
│   ├── routes/                        # 45 files, 24,259 lines — API endpoints
│   ├── services/                      # 22 files, 8,324 lines — business logic
│   ├── models/                        # 21 files — Sequelize models (legacy, mostly stubs)
│   ├── prisma/                        # Prisma schema + migrations
│   └── scripts/                       # Utility scripts
│
├── frontend/                          # Next.js 16 app (Turbopack)
│   ├── app/                           # App Router pages (~40 route groups)
│   ├── components/                    # 52 top-level + ui/ + universal-chat/
│   ├── contexts/                      # 3 context providers
│   ├── hooks/                         # 7 shared hooks
│   ├── lib/                           # 51 files — utilities, marketplace, gamification
│   ├── services/                      # 5 API service files
│   ├── models/                        # 3 model types
│   ├── utils/                         # 3 utility files
│   ├── styles/                        # Global CSS
│   ├── public/                        # Static assets
│   └── tests/                         # Playwright E2E tests
│
├── canvas-app/                        # Standalone IDE (Vite 6 + React 19)
│   ├── App.tsx                        # Main component (1,609 lines)
│   ├── components/                    # 52 files across 8 subdirs
│   ├── hooks/                         # 7 hooks
│   ├── services/                      # 4 services
│   └── stores/                        # 6 Zustand stores
│
├── sandbox-container/                 # Docker sandbox for code execution
│   ├── Dockerfile                     # Sandbox image
│   └── sandbox-server.js              # Sandbox HTTP server
│
├── nginx/                             # NGINX configs
│   ├── onelastai.co.conf              # Main domain
│   ├── apps.onelastai.co.conf         # App hosting subdomain
│   └── maula.onelastai.co.conf        # Maula subdomain
│
├── docs/                              # Documentation
│   ├── architecture/                  # Architecture docs
│   ├── backend/                       # Backend-specific docs
│   ├── frontend/                      # Frontend-specific docs
│   ├── canvas-app/                    # Canvas app docs
│   ├── infrastructure/                # Infra docs
│   └── changelog/                     # Version changelogs
│
└── scripts/
    └── deploy-production.sh           # Production deployment
```

---

## PM2 Process Management

| Process | Script | Port | CWD | Memory Limit |
|---------|--------|------|-----|-------------|
| **shiny-frontend** | `npm start` | 3000 | frontend/ | 500M |
| **shiny-backend** | `server-simple.js` | 3005 | backend/ | 500M |
| **canvas-app** | `npx vite preview` | 3001 | canvas-app/ | 300M |
| **neural-link-backend** | `server.js` | 3200 | Onelastai-neural-link/backend/ | 500M |

Dev ports: frontend:3100 (via `npm run dev:3100`), backend:3005 (same)

---

## Backend Architecture

### server-simple.js (1,161 lines)

Express v5 server with Socket.io. Middleware stack (in order):
1. `helmet()` — Security headers
2. `cors()` — CORS with `ALLOWED_ORIGINS`
3. `express.json({ limit: '50mb' })` — Body parsing
4. `cookieParser()` — Cookie parsing
5. Tracking middlewares from `tracking-middleware.js`
6. Static file serving (`/uploads`, `/canvas-app`)
7. Health endpoints (`/health`, `/api/health`, `/api/status`)
8. API router mount (`/api` → `api-router.js`)
9. Socket.io server (CORS origins synced with HTTP CORS)

### API Router (608 lines, 48 router mounts, 44 unique path prefixes)

All routes mounted under `/api` with `apiLimiter` (500 req/15min):

| Path Prefix | Route File | Lines | Purpose |
|------------|-----------|-------|---------|
| `/auth` | auth.js | 735 | Login, signup, 2FA, OAuth |
| `/user/memory` | user-memory.js | 135 | User memory profiles |
| `/user/preferences` | user-preferences.js | 368 | Preferences + tool state |
| `/users` | user.js | 1,333 | User CRUD, profiles |
| `/user` | user.js | 1,333 | User alias |
| `/agents` | agents.js | 398 | Agent CRUD |
| `/agents` | agent-memory-routes.js | 456 | Agent memory management |
| `/agent/subscriptions` | agentSubscriptions.js | 744 | Agent subscription plans |
| `/agent/chat-stream` | agent-chat-stream.js | 1,298 | SSE chat streaming |
| `/agent/search` | agent-search.js | 132 | Agent search |
| `/agent/performance` | agent-performance.js | 306 | Performance metrics |
| `/media` | media-routes.js | 286 | Media upload/processing |
| `/canvas` | canvas-routes.js | 1,153 | Canvas AI generation + SSE |
| `/canvas` | canvas-deploy-routes.js | 996 | Canvas deployment |
| `/canvas-projects` | canvas-project-routes.js | 303 | File-based project storage |
| `/canvas-builder` | canvas-builder-routes.js | 1,197 | Prisma-based project CRUD |
| `/uploads` | uploads.js | 186 | File uploads |
| `/agent-system` | agent-system-routes.js | 537 | Agent system management |
| `/ai-core` | ai-core-routes.js | 543 | AI provider routing |
| `/marketplace` | marketplace-routes.js | 930 | Tool marketplace |
| `/newsletter` | newsletter.js | 378 | Newsletter subscriptions |
| `/video` | video-router.js | 330 | Video processing |
| `/video-editor` | canvas-video-editor-routes.js | 392 | Video editor operations |
| `/apps` | apps-routes.js | 526 | App management |
| `/apps/hosting` | app-hosting-routes.js | 995 | App hosting platform |
| `/sandbox` | sandbox-routes.js | 579 | Code sandbox execution |
| `/admin/dashboard` | admin-dashboard.js | 1,342 | Admin dashboard |
| `/admin/analytics` | admin-analytics.js | 49 | Admin analytics |
| `/tools` | tools.js | 887 | Developer tools API |
| `/database` | canvas-database-routes.js | 212 | Canvas database ops |
| `/monitoring` | canvas-monitoring-routes.js | 537 | Canvas monitoring |
| `/assets` | canvas-asset-routes.js | 399 | Canvas asset management |
| `/analytics` | analytics.js | 613 | Platform analytics |
| `/billing` | billing.js | 243 | Stripe billing |
| `/careers` | careers.js | 202 | Job listings |
| `/chat` | chat.js | 1,298 | Chat API |
| `/chat/sessions` | chat-sessions.js | 209 | Session management |
| `/community` | community.js | 634 | Community features |
| `/favorites` | favorites.js | 225 | User favorites |
| `/gamification` | gamification.js | 310 | Gamification API |
| `/jobs` | jobs.js | 126 | Job queue management |
| `/studio` | studio.js | 579 | Studio API |
| `/subscriptions` | billing.js | 243 | Subscription alias |
| `/suggestions` | suggestions.js | 271 | Community suggestions |
| `/support` | support.js | 661 | Support tickets |
| `/webinars` | webinars.js | 246 | Webinar management |

### Backend Lib Files (25 files, 37,772 total lines)

| File | Lines | Purpose |
|------|------:|---------|
| agent-tools-service.js | 12,233 | 188+ tool implementations (157 exports) |
| archive-processing-service.js | 3,497 | ZIP/TAR processing (8 canvas tools) |
| image-processing-service.js | 3,201 | Sharp-based image processing (11 tools) |
| web-dev-tools-service.js | 2,650 | Dev tools (filesystem, search, analysis, debug) |
| web-frontend-service.js | 2,579 | Web analysis, scaffolding, optimization |
| video-processing-service.js | 2,496 | FFmpeg video processing (8 tools, 42 actions) |
| agent-strict-prompts.js | 2,442 | Agent system prompts + personalities |
| canvas-tool-executor.js | ~2,260 | Canvas tool execution engine |
| agent-intelligence-service.js | 1,618 | Agent intelligence (memory, safety, UI, workflows, delegation, metrics) |
| canvas-tool-definitions.js | ~3,770 | 201 canvas tool schemas (35 native + 153 direct-import + 13 delegated image) |
| multimodal-ai-service.js | 958 | Multi-modal AI (vision, document analysis) |
| db.js | 943 | Legacy Sequelize database setup |
| analytics-tracker.js | 651 | Analytics event tracking |
| azure-vision-service.js | 500 | Azure Computer Vision integration |
| ai-canvas-provider.js | 482 | Canvas AI provider abstraction |
| job-workers.js | 435 | Background job workers |
| job-queue.js | 419 | Job queue (BullMQ) |
| agent-memory-service.js | 391 | Agent memory CRUD |
| cache.js | 355 | Redis/in-memory cache + rate limiters |
| auth-middleware.js | 254 | JWT auth middleware |
| personality-integration.js | 231 | Agent personality system |
| prisma.js | 226 | Prisma client singleton |
| auth-lockout.js | 224 | Auth lockout after failed attempts |
| tracking-middleware.js | 208 | Request/visitor tracking |
| validation-utils.js | 72 | Input validation helpers |

### Backend Service Files (22 files, 8,324 total lines)

| File | Lines | Purpose |
|------|------:|---------|
| email.js | 974 | Email sending (templates, SMTP) |
| langgraph-service.js | 776 | LangGraph agent orchestration |
| media-service.js | 638 | Media upload/processing |
| filesystem-agent.js | 619 | Filesystem operations agent |
| langchain-service.js | 611 | LangChain integration |
| permission-system.js | 504 | RBAC permission system |
| plugin-sdk.js | 473 | Plugin SDK for marketplace |
| sandbox-loader.js | 449 | Sandbox environment setup |
| rag-engine.js | 429 | RAG (Retrieval-Augmented Generation) |
| orchestrator.js | 395 | Multi-agent orchestrator |
| video-generation-service.js | 386 | AI video generation |
| canvas-file-manager.js | 279 | File-based project storage |
| code-execution-service.js | 243 | Code execution engine |
| ui-agent.js | 218 | UI generation agent |
| documentation-agent.js | 218 | Documentation agent |
| build-agent.js | 196 | Build pipeline agent |
| test-agent.js | 191 | Test generation agent |
| deploy-agent.js | 184 | Deployment agent |
| debug-agent.js | 178 | Debug analysis agent |
| refactor-agent.js | 162 | Code refactoring agent |
| code-generation-agent.js | 118 | Code generation agent |
| subscription-cron.js | 83 | Subscription expiry cron |

---

## Database Schema (PostgreSQL via Prisma)

**56 models** | **33 enums** | **1,810 lines** — `backend/prisma/schema.prisma`

### All Models

| Category | Models |
|----------|--------|
| **User** | User, UserSecurity, UserMemoryProfile, UserPreferences, AuthLockout |
| **Agent** | Agent, AgentSubscription, AgentFile, AgentPersonalization, AgentMemory |
| **Chat** | ChatSession, ChatMessage, ChatFeedback, ChatSettings, ChatQuickAction |
| **Chat Canvas** | ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject |
| **Canvas Studio** | CanvasProject, CanvasBuildProject, CanvasBuild, CanvasDeployment, CanvasTemplate, CanvasDeployCredential, CanvasAsset, CanvasMonitoringLog, CanvasErrorGroup |
| **Analytics** | Visitor, Session, PageView, AnalyticsEvent, ToolUsage, UserEvent, ApiUsage, ChatAnalyticsInteraction |
| **Community** | CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityContent, CommunitySuggestion, CommunityModeration, CommunityMetrics |
| **Commerce** | Transaction, UserFavorites |
| **Support** | SupportTicket, ContactMessage |
| **Content** | NewsletterSubscriber, JobApplication, Consultation, WebinarRegistration |
| **Lab** | LabExperiment, Debate |
| **Hosting** | AppHostingPlan, AppUsageRecord |

### All Enums

AuthMethod, UserRole, AgentStatus, SubscriptionPlan, SubscriptionStatus, MessageRole, FeedbackType, TransactionType, TransactionStatus, DeviceType, ToolStatus, EventSource, ChatChannel, ChatStatus, ChatPriority, PostCategory, MembershipRole, SuggestionStatus, ModerationStatus, TicketPriority, TicketStatus, NewsletterSource, NewsletterSubscriberStatus, ApplicationStatus, ConsultationStatus, ExperimentStatus, DebateStatus, CanvasFramework, CanvasProjectStatus, CanvasBuildStatus, CanvasDeploymentStatus, HostingTier, HostingPlanStatus

---

## AI Providers (11 total)

| Provider | Models | Tool Calling | Used For |
|----------|--------|-------------|----------|
| **Anthropic** | Claude Sonnet 4, Claude 3.5 Sonnet, Claude 3.5 Haiku | ✅ tool_use blocks | Chat + canvas (primary) |
| **OpenAI** | GPT-4o, GPT-4o Mini, GPT-4 Turbo, DALL·E 3, TTS | ✅ function calling | Chat + tools + image/voice |
| **Google Gemini** | Gemini 2.5 Pro, Gemini 2.0 Flash | ❌ text fallback | Chat |
| **Mistral** | Mistral Large, Mistral Small, Codestral | ✅ OpenAI compat | Code generation (canvas default) |
| **xAI** | Grok 3 Mini Fast | ✅ OpenAI compat | Chat |
| **Groq** | LLaMA 3.3 70B Versatile, LLaMA 3.1 8B Instant | ✅ OpenAI compat | Fast inference |
| **Cerebras** | LLaMA 3.3 70B, LLaMA 3.1 8B | ✅ OpenAI compat | Fast inference |
| **HuggingFace** | Various | – | Specialized models |
| **Ollama** | Local models | – | Self-hosted inference |
| **fal.ai / Minimax** | Video & image generation models | – | AI video/image generation |
| **Azure AI Vision** | Computer Vision API | – | Image analysis, OCR |

---

## Agent System

### 18 Registered Agents + 2 Special Pages

**Agent Registry** (`frontend/app/agents/agent-registry.ts` — 1,231 lines):

| Agent ID | Name | Category |
|----------|------|----------|
| ben-sega | Ben Sega | General |
| einstein | Einstein | Education |
| comedy-king | Comedy King | Entertainment |
| chess-player | Chess Player | Strategy |
| drama-queen | Drama Queen | Entertainment |
| lazy-pawn | Lazy Pawn | Strategy |
| knight-logic | Knight Logic | Strategy |
| rook-jokey | Rook Jokey | Strategy |
| bishop-burger | Bishop Burger | Strategy |
| emma-emotional | Emma Emotional | Wellness |
| julie-girlfriend | Julie Girlfriend | Companion |
| mrs-boss | Mrs. Boss | Business |
| professor-astrology | Professor Astrology | Lifestyle |
| nid-gaming | Nid Gaming | Gaming |
| chef-biew | Chef Biew | Lifestyle |
| tech-wizard | Tech Wizard | Technology |
| fitness-guru | Fitness Guru | Health |
| travel-buddy | Travel Buddy | Lifestyle |

**Special pages**: `random/` (random agent selector), `shadcn-chat/` (ShadCN chat UI demo)

**20 total agent page directories** in `frontend/app/agents/`

### Agent Chat Flow

```
User sends message
    ↓
UniversalAgentChat.tsx (4,481 lines)
    → POST /api/agent/chat-stream
    ├── agentId, message, sessionId
    ├── files[] (multimodal uploads)
    ├── provider, modelId
    └── history (conversation context)
    ↓
agent-chat-stream.js (1,298 lines)
    → Loads agent personality from agent-strict-prompts.js
    → Builds system prompt with personality + tool definitions
    → Calls LLM with tool definitions
    → LLM may call tools (188+ available)
    ↓
agent-tools-service.js (12,233 lines, 157 exports)
    → executeToolCall(toolName, toolInput, userId, agentId)
    → Real execution: file I/O, API calls, image processing, etc.
    → Results returned to LLM for continued conversation
    ↓
SSE stream back to frontend
    ├── Text tokens
    ├── Tool execution events
    ├── File outputs
    └── Done signal
```

### 188+ Agent Tools (24 categories)

**V2.0 Tools (132 tools, 16 categories):**

| Category | Count | Key Tools |
|----------|------:|-----------|
| **File System** | 7 | createFile, readFile, modifyFile, listFiles, deleteFile, fileExists, getProjectTree |
| **Document Parsing** | 7 | parsePDF, parseOffice, parseCSV, parseJSON, parseXML, parseMarkdown, parseArchive |
| **Image Processing** | 11 | imageResize, imageCrop, imageRotate, imageWatermark, imageConvert, imageThumbnail, imageMetadata, imageComposite, imageFilter, imageBatch, imageOptimize |
| **Video Processing** | 8 | videoTransform, videoConvert, videoAnalyze, videoOverlay, videoFilter, videoAudio, videoAI, videoBatch |
| **Audio Processing** | 7 | audioConvert, audioTrim, audioMerge, audioMetadata, audioNormalize, audioEffects, audioTranscribe |
| **Code Execution** | 6 | executeCode, runShellCommand, installPackage, lintCode, formatCode, testCode |
| **Weather** | 3 | getWeather, getAirQuality, getWeatherForecast |
| **Web** | 5 | webSearch, fetchUrl, scrapeWebpage, checkWebsiteStatus, analyzeSEO |
| **Dev Tools** | 4 | devFilesystem, devSearch, devIntelligence, devDebug |
| **Database** | 6 | dbQuery, dbSchema, dbMigrate, dbBackup, dbSeed, dbMonitor |
| **API Tools** | 10 | apiRequest, apiTest, apiMock, apiDocument, apiTransform, webhookListen, sdkGenerate, apiValidate, apiProxy, apiDiff |
| **AI/ML** | 8 | llmChat, llmEmbed, llmFinetune, mlTrain, mlPredict, llmAnalyze, llmModerate, mlPipeline |
| **Security** | 9 | cryptoHash, cryptoEncrypt, cryptoSign, scanSecrets, scanMalware, authGenerate, scanDependency, passwordAudit, sslInspect |
| **Content/Markdown** | 7 | markdownRender, markdownConvert, markdownTemplates, contentGenerate, contentOptimize, contentSchedule, emailTemplate |
| **Analytics** | 6 | trackEvent, getMetrics, generateReport, exportData, compareAnalytics, predictTrend |
| **Archive** | 8 | archiveCore, archiveEdit, archiveStructure, archiveSecurity, archiveBulk, archiveConvert, archiveIntelligence, archiveDeploy |

**V3.0 Business Tools (56 tools, 8 categories):**

| Category | Count | Tools |
|----------|------:|-------|
| **Finance** | 7 | invoiceGenerator, expenseTracker, budgetPlanner, taxCalculator, financialReport, cashFlowAnalysis, profitMargin |
| **HR** | 7 | employeeOnboarding, leaveManagement, payrollCalculator, performanceReview, recruitmentTracker, orgChartGenerator, timeTracking |
| **Legal** | 7 | contractGenerator, complianceChecker, ndaGenerator, termsGenerator, gdprAudit, legalDocReview, trademarkSearch |
| **Marketing** | 7 | campaignPlanner, socialMediaScheduler, emailCampaign, seoOptimizer, contentCalendar, competitorAnalysis, brandKit |
| **Project Management** | 7 | projectPlanner, taskManager, sprintPlanner, resourceAllocator, riskAssessment, ganttChart, teamVelocity |
| **Sales** | 7 | leadScoring, pipelineManager, proposalGenerator, crmIntegration, salesForecast, commissionCalculator, dealTracker |
| **Customer Success** | 7 | customerHealth, churnPredictor, npsTracker, onboardingFlow, supportEscalation, feedbackAnalyzer, customerJourney |
| **Operations** | 7 | inventoryManager, supplierTracker, qualityControl, processOptimizer, incidentManager, capacityPlanner, vendorScorecard |

---

## Frontend Architecture

### App Router Structure (`frontend/app/`)

```
app/
├── layout.tsx                       # Root layout
├── page.tsx                         # Landing page
├── globals.css                      # Global styles
│
├── about/                           # About pages
│   ├── overview/
│   ├── partnerships/
│   └── team/
│
├── admin/                           # Admin panel
│   ├── analytics/
│   ├── dashboard/
│   ├── login/
│   └── support/
│
├── agents/                          # Agent pages (20 directories)
│   ├── agent-registry.ts            # Agent definitions (1,231 lines)
│   ├── ben-sega/
│   ├── bishop-burger/
│   ├── chef-biew/
│   ├── chess-player/
│   ├── comedy-king/
│   ├── drama-queen/
│   ├── einstein/
│   ├── emma-emotional/
│   ├── fitness-guru/
│   ├── julie-girlfriend/
│   ├── knight-logic/
│   ├── lazy-pawn/
│   ├── mrs-boss/
│   ├── nid-gaming/
│   ├── professor-astrology/
│   ├── random/                      # Random agent selector
│   ├── rook-jokey/
│   ├── shadcn-chat/                 # ShadCN chat UI demo
│   ├── tech-wizard/
│   └── travel-buddy/
│
├── api/                             # Next.js API routes (proxies to backend)
│   ├── admin/
│   ├── agent/
│   ├── agent-collections/
│   ├── agent-subscriptions/
│   ├── agents/
│   ├── analytics/
│   ├── auth/
│   ├── auth-backend/
│   ├── canvas/
│   ├── canvas-projects/
│   ├── chat/
│   ├── community/
│   ├── contact/
│   ├── demo-request/
│   ├── doctor-network/
│   ├── gamification/
│   ├── ipinfo/
│   ├── job-applications/
│   ├── lab/
│   ├── live-support/
│   ├── newsletter/
│   ├── realtime/
│   ├── rewards/
│   ├── status/
│   ├── stripe/
│   ├── studio/
│   ├── subscriptions/
│   ├── support/
│   ├── tools/
│   ├── tts/
│   ├── uploads/
│   ├── user/
│   └── voice/
│
├── auth/                            # Auth pages
│   ├── login/
│   ├── recovery/
│   ├── reset-password/
│   ├── signup/
│   └── verify-2fa/
│
├── community/                       # Community section
│   ├── contributing/
│   ├── discord/
│   ├── overview/
│   ├── roadmap/
│   └── suggestions/
│
├── dashboard/                       # User dashboard
│   ├── agent-management/
│   ├── agent-performance/
│   ├── analytics/
│   ├── apps/
│   ├── billing/
│   ├── conversation-history/
│   ├── overview/
│   ├── performance-metrics/
│   ├── preferences/
│   ├── profile/
│   ├── rewards/
│   ├── security/
│   └── support-tickets/
│
├── docs/                            # Documentation pages
│   ├── agents/
│   ├── api/
│   ├── canvas/
│   ├── data-generator/
│   ├── integrations/
│   ├── sdks/
│   └── tutorials/
│
├── industries/                      # Industry solution pages
│   ├── education/
│   ├── finance-banking/
│   ├── healthcare/
│   ├── manufacturing/
│   ├── overview/
│   ├── retail-ecommerce/
│   └── technology/
│
├── lab/                             # AI Lab experiments (12)
│   ├── analytics/
│   ├── battle-arena/
│   ├── debate-arena/
│   ├── dream-interpreter/
│   ├── emotion-visualizer/
│   ├── future-predictor/
│   ├── image-playground/
│   ├── music-generator/
│   ├── neural-art/
│   ├── personality-mirror/
│   ├── story-weaver/
│   └── voice-cloning/
│
├── legal/                           # Legal pages
│   ├── cookie-policy/
│   ├── payments-refunds/
│   ├── privacy-policy/
│   ├── reports/
│   └── terms-of-service/
│
├── payment/                         # Payment flow
│   ├── cancel/
│   └── success/
│
├── pricing/                         # Pricing pages
│   ├── overview/
│   └── per-agent/
│
├── resources/                       # Resources section
│   ├── apply-job/
│   ├── blog/
│   ├── careers/
│   ├── case-studies/
│   ├── documentation/
│   ├── news/
│   ├── tutorials/
│   └── webinars/
│
├── solutions/                       # Solution pages
│   ├── ai-security/
│   ├── enterprise-ai/
│   ├── overview/
│   ├── process-automation/
│   └── smart-analytics/
│
├── support/                         # Support pages
│   ├── book-consultation/
│   ├── contact-us/
│   ├── create-ticket/
│   ├── faqs/
│   ├── help-center/
│   └── live-support/
│
├── tools/                           # Developer tools (27 pages)
│   ├── layout.tsx
│   ├── page.tsx
│   ├── api-tester/
│   ├── base64/
│   ├── color-picker/
│   ├── data-generator/
│   ├── dns-lookup/
│   ├── dns-lookup-advanced/
│   ├── domain-availability/
│   ├── domain-reputation/
│   ├── domain-research/
│   ├── hash-generator/
│   ├── ip-geolocation/
│   ├── ip-info/
│   ├── ip-netblocks/
│   ├── json-formatter/
│   ├── mac-lookup/
│   ├── ping-test/
│   ├── port-scanner/
│   ├── regex-tester/
│   ├── speed-test/
│   ├── ssl-checker/
│   ├── threat-intelligence/
│   ├── timestamp-converter/
│   ├── traceroute/
│   ├── url-parser/
│   ├── uuid-generator/
│   ├── website-categorization/
│   └── whois-lookup/
│
├── contact/
├── dark-theme/
├── dashboard-advanced/
├── demo/
├── error/
├── rewards/
├── security/
├── signup/
├── status/
├── studio/
├── subscribe/
├── subscription-success/
├── voice-demo/
└── webinars/
```

### Components Directory

```
frontend/components/
├── 52 top-level .tsx files          # See full list below
│
├── ui/                              # UI primitives (Radix-based)
│   ├── avatar.tsx                   # (49)
│   ├── badge.tsx                    # (40)
│   ├── button.tsx                   # (57)
│   ├── card.tsx                     # (82)
│   ├── CodeBlock.tsx                # (113)
│   ├── index.ts                     # Re-exports
│   ├── input.tsx                    # (21)
│   ├── scroll-area.tsx              # (47)
│   ├── separator.tsx                # (30)
│   ├── textarea.tsx                 # (21)
│   ├── tooltip.tsx                  # (31)
│   │
│   └── viewers/                     # File preview viewers
│       ├── CodeViewer.tsx           # (219)
│       ├── FileViewer.tsx           # (295)
│       ├── ImageViewer.tsx          # (280)
│       ├── PDFViewer.tsx            # (440)
│       ├── VideoPlayer.tsx          # (448)
│       └── index.ts                 # Re-exports
│
└── universal-chat/                  # ★ Universal Chat system
    ├── UniversalAgentChat.tsx       # Main chat component (4,481)
    ├── EnhancedChatLayout.tsx       # Layout with panels (346)
    ├── ChatRightPanel.tsx           # Right panel (canvas toggle, settings) (144)
    ├── ChatSessionSidebar.tsx       # Session history sidebar (467)
    ├── ChatSettingsPanel.tsx        # Chat settings UI (513)
    ├── FilePreviewPanel.tsx         # File preview in chat (320)
    ├── QuickActionsPanel.tsx        # Quick action buttons (1,026)
    ├── RealtimeVoiceChat.tsx        # Voice chat interface (689)
    ├── ThemeContext.tsx              # Theme provider (115)
    ├── README.md                    # Component readme (105)
    │
    └── canvas-build/                # In-chat canvas IDE overlay
        └── (see canvas-build/ARCHITECTURE.md)
```

### Top-Level Components (52 files, sorted by size)

| File | Lines | Purpose |
|------|------:|---------|
| DoctorNetworkChat.tsx | 896 | Doctor network chat interface |
| AgentSettingsModal.tsx | 791 | Agent settings modal |
| VoiceInput.tsx | 633 | Voice input component |
| VoiceAgents.tsx | 477 | Voice agent interface |
| EnhancedFileUpload.tsx | 416 | File upload with preview |
| EmotionalTTSExample.tsx | 361 | Emotional TTS demo |
| EnhancedMarkdownFormatter.tsx | 358 | Rich markdown renderer |
| Footer.tsx | 343 | Site footer |
| AgentCardsMarquee.tsx | 333 | Agent cards marquee |
| ConfigValidator.tsx | 316 | Config validation UI |
| HeroSectionGSAP.tsx | 300 | GSAP-animated hero |
| HeroSectionUltra.tsx | 298 | Ultra hero section |
| Header.tsx | 293 | Site header/nav |
| AIShowcaseSection.tsx | 282 | AI showcase section |
| AgentSidebar.tsx | 281 | Agent selection sidebar |
| AdvancedCharts.tsx | 263 | Chart components |
| AgentSubscriptionGuard.tsx | 212 | Subscription gate |
| CommunityStats.tsx | 188 | Community statistics |
| TestimonialSection.tsx | 185 | Testimonials |
| NeuralLinkCard.tsx | 174 | Neural link card |
| SubscriptionGuard.tsx | 172 | General subscription gate |
| NewsletterSection.tsx | 160 | Newsletter signup |
| MessageWithActions.tsx | 159 | Message with action buttons |
| Navigation.tsx | 152 | Navigation component |
| ErrorPage.tsx | 146 | Error page |
| ContactForm.tsx | 146 | Contact form |
| SplashScreen.tsx | 145 | Splash screen |
| AgentCard.tsx | 141 | Agent display card |
| AgentDetailsModal.tsx | 139 | Agent details modal |
| SplashScreenWithLoading.tsx | 135 | Splash + loading state |
| PDFPreviewModal.tsx | 130 | PDF preview modal |
| FormattedDateTime.tsx | 128 | Date/time formatter |
| HeroSection.tsx | 127 | Default hero section |
| LanguageIndicator.tsx | 123 | Language indicator |
| SubscriptionStatus.tsx | 119 | Subscription status badge |
| SubscriptionPrompt.tsx | 100 | Subscription prompt |
| FeatureSection.tsx | 95 | Feature section |
| ThemeToggle.tsx | 94 | Theme toggle button |
| RSCErrorBoundary.tsx | 73 | RSC error boundary |
| ProtectedRoute.tsx | 55 | Auth-protected route |
| LockedCard.tsx | 49 | Locked content card |
| ConditionalFooter.tsx | 36 | Conditional footer |
| SubscriptionModal.tsx | 27 | Subscription modal |
| SplashScreenWrapper.tsx | 26 | Splash screen wrapper |
| AnalyticsProvider.tsx | 24 | Analytics context |
| UniversalAgentChat.tsx | 3 | Re-export from universal-chat/ |
| EnhancedChatLayout.tsx | 3 | Re-export |
| ChatSettingsPanel.tsx | 3 | Re-export |
| QuickActionsPanel.tsx | 2 | Re-export |
| ChatSessionSidebar.tsx | 2 | Re-export |
| ChatRightPanel.tsx | 2 | Re-export |
| CanvasMode.tsx | 2 | Re-export |

### Frontend Lib (51 files)

```
frontend/lib/
├── aiProviders.ts               # AI provider configurations
├── analytics.ts                 # Analytics client
├── billing-helpers.ts           # Billing utilities
├── crossDomainAuth.ts           # Cross-domain auth
├── dashboardAPI.ts              # Dashboard API client
├── dashboardMetrics.ts          # Dashboard metrics
├── emotional-tts-client.ts      # Emotional TTS API client
├── environment-checker.ts       # Environment validation
├── gamificationAPI.ts           # Gamification API client
├── lazy-loading.js              # Lazy loading utilities
├── loading-context.tsx          # Loading context provider
├── multimodal-ai-client.ts      # Multimodal AI client
├── multimodal-helper.ts         # Multimodal helpers
├── pdfExport.ts                 # PDF export utility
├── performance.js               # Performance monitoring
├── prisma.ts                    # Prisma client (frontend)
├── secure-api-client.ts         # Secure API client with CSRF
├── secure-auth-storage.ts       # Cookie-based auth storage (DB-backed)
├── sessionManager.ts            # Session management
├── social-config.ts             # Social media config
├── socket-client.ts             # Socket.io client
├── stripe-client.ts             # Stripe client setup
├── tracking-hooks.ts            # Analytics tracking hooks
├── utils.ts                     # General utilities
├── validateAuth.ts              # Auth validation
│
├── canvas/                      # Canvas bridge
│   ├── index.ts                 # Canvas exports
│   └── useEditorBridge.ts       # Editor bridge hook
│
├── gamification/                # Gamification system (10 files)
│   ├── achievement-system.ts    # Achievement definitions
│   ├── achievement-validation.ts # Achievement validation
│   ├── chat-integration.ts      # Chat gamification integration
│   ├── daily-challenges.ts      # Daily challenge system
│   ├── gamification-system.ts   # Core gamification engine
│   ├── leaderboard-system.ts    # Leaderboard logic
│   ├── realtime-metrics.ts      # Real-time metrics
│   ├── rewards-shop.ts          # Rewards shop items
│   ├── sync-service.ts          # DB sync (no localStorage)
│   └── tool-mastery.ts          # Tool mastery tracking
│
├── marketplace/                 # Marketplace system (10 files)
│   ├── ARCHITECTURE.md          # Marketplace architecture
│   ├── IMPLEMENTATION_SUMMARY.md
│   ├── INDEX.md
│   ├── README.md
│   ├── monetization.ts          # Revenue sharing/monetization
│   ├── plugin-system.ts         # Plugin lifecycle management
│   ├── reviews-system.ts        # Review/rating system
│   ├── tool-builder.ts          # Visual tool builder
│   ├── tool-library.ts          # Tool discovery/search
│   └── types.ts                 # Marketplace types
│
├── models/                      # Data models
│   ├── Debate.ts                # Debate model
│   ├── LabExperiment.js         # Lab experiment model
│   └── SupportChat.ts           # Support chat model
│
└── services/
    └── emailNotifications.ts    # Email notification service
```

### Frontend Contexts, Hooks, Services, Utils

```
frontend/contexts/               # 3 context providers
├── AuthContext.tsx               # Auth state (cookie+DB backed, NO localStorage)
├── EditorBridgeContext.tsx       # Editor bridge context
└── SubscriptionContext.tsx       # Subscription state

frontend/hooks/                  # 7 shared hooks
├── index.ts
├── useAgentSubscriptionStatus.ts
├── useAuth.ts
├── useCollaboration.ts
├── useHydrationSafe.ts
├── useSubscribeRedirect.ts
└── useSubscriptionStatus.ts

frontend/services/               # 5 API services
├── adminAnalyticsService.ts
├── agentSubscriptionService.ts
├── index.ts
├── profileService.ts
└── toolsService.ts

frontend/models/                 # 3 model types
├── AgentSubscription.ts
├── User.ts
└── analytics.ts

frontend/utils/                  # 3 utilities
├── chatStorage.ts               # Chat persistence (DB-backed, NO localStorage)
├── config.ts                    # Config constants
└── languageDetection.ts         # Language detection
```

---

## Universal Chat System

### Core Component: UniversalAgentChat.tsx (4,481 lines)

The main chat interface. Handles:
- Multi-agent conversation (18 agents)
- Tool execution display (188+ tools)
- File uploads (images, PDFs, documents, code)
- Voice input/output (RealtimeVoiceChat.tsx)
- Session management (ChatSessionSidebar.tsx)
- Canvas build overlay (CanvasPage.tsx via ChatRightPanel.tsx)
- Quick actions (QuickActionsPanel.tsx)
- Settings (ChatSettingsPanel.tsx)
- File preview (FilePreviewPanel.tsx)
- Theme switching (ThemeContext.tsx)

### Chat Layout Architecture

```
EnhancedChatLayout.tsx (346 lines)
├── ChatSessionSidebar.tsx (467)    # Left: session history
├── UniversalAgentChat.tsx (4,481)  # Center: main chat
├── ChatRightPanel.tsx (144)        # Right: toggles for:
│   ├── ChatSettingsPanel.tsx (513) #   Settings panel
│   ├── FilePreviewPanel.tsx (320)  #   File preview
│   └── CanvasPage.tsx (3,700)      #   Canvas build overlay
└── QuickActionsPanel.tsx (1,026)   # Bottom: quick actions
```

### Data Storage Policy

**ZERO localStorage** — All data is database-backed:

| Data | Storage Method |
|------|---------------|
| Auth tokens | HTTP-only cookies (`auth_token`, `session_id`) |
| User preferences | `GET/PUT /api/user/preferences` → Prisma `UserPreferences` |
| Chat sessions | `GET/POST /api/chat/sessions` → Prisma `ChatSession` + `ChatMessage` |
| Tool state | `GET/PUT /api/user/preferences/tool-state/:toolName` → Prisma `UserPreferences` JSON |
| Theme | Cookie (`theme`) + DB fallback |
| Canvas projects | `GET/POST /api/canvas-projects` → Prisma `CanvasBuildProject` (canvas-build) or `/api/canvas-builder/my-apps` → Prisma `CanvasProject` (canvas-app) |
| Gamification | `GET/POST /api/gamification` → Prisma via sync-service |

---

## Environment Variables

### Required

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `ALLOWED_ORIGINS` | CORS allowed origins |
| `JWT_SECRET` | JWT signing secret |

### AI Provider Keys

| Variable | Provider |
|----------|---------|
| `OPENAI_API_KEY` | OpenAI |
| `ANTHROPIC_API_KEY` | Anthropic |
| `GEMINI_API_KEY` | Google Gemini |
| `GROQ_API_KEY` | Groq |
| `CEREBRAS_API_KEY` | Cerebras |
| `MISTRAL_API_KEY` | Mistral |
| `XAI_API_KEY` | xAI (Grok) |
| `HUGGINGFACE_TOKEN` | HuggingFace |
| `FAL_KEY` | fal.ai (video/image generation) |
| `OLLAMA_API_URL` | Ollama (local inference) |

### Service Keys

| Variable | Service |
|----------|---------|
| `STRIPE_SECRET_KEY` | Stripe payments |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhooks |
| `AWS_ACCESS_KEY_ID` | AWS S3 |
| `AWS_SECRET_ACCESS_KEY` | AWS S3 |
| `AZURE_VISION_KEY` | Azure Computer Vision |
| `AZURE_VISION_ENDPOINT` | Azure Vision endpoint |
| `AZURE_VISION_REGION` | Azure Vision region (default: eastus) |

---

## Dev Workflow

```bash
# Install all dependencies
npm run install:all

# Development (frontend:3100 + backend:3005)
npm run dev

# Individual
cd frontend && npm run dev        # Next.js dev server
cd backend && npm run dev:watch   # Express with nodemon

# Build
npm run build

# Production
npm run start                     # Both via concurrently
# Or via PM2:
pm2 start ecosystem.config.cjs

# Database
npx prisma generate               # After schema changes
npx prisma db push                 # Sync schema to DB
npx prisma studio                  # Visual DB browser

# Linting
npm run lint                       # Both frontend + backend

# Testing
cd frontend && npm run test        # Playwright E2E
cd frontend && npm run test:ui     # Playwright UI mode
```

---

## Production Deployment

```bash
# Deploy
ssh -i one-last-ai.pem ubuntu@47.130.228.100
cd /home/ubuntu/shiny-friend-disco
git pull origin main
npm install --production
cd frontend && npm run build && cd ..
npx prisma db push
pm2 restart all
```

Server: `ubuntu@47.130.228.100`
Domain: `onelastai.co`
SSL: Let's Encrypt via NGINX

---

## Key File Sizes Reference

| File | Lines | Purpose |
|------|------:|---------|
| agent-tools-service.js | 12,233 | All 188+ tool implementations |
| UniversalAgentChat.tsx | 4,481 | Main chat component |
| CanvasPage.tsx | 3,700 | Canvas build overlay |
| archive-processing-service.js | 3,497 | Archive tool implementations |
| image-processing-service.js | 3,201 | Image tool implementations |
| models/index.js | 2,742 | Sequelize model registry (legacy) |
| web-dev-tools-service.js | 2,650 | Dev tools implementations |
| web-frontend-service.js | 2,579 | Web frontend tools |
| video-processing-service.js | 2,496 | Video tool implementations |
| agent-strict-prompts.js | 2,442 | Agent personality prompts |
| prisma/schema.prisma | 1,810 | Database schema |
| App.tsx (canvas-app) | 1,707 | Canvas Studio main |
| canvas-tool-executor.js | ~2,260 | Canvas tool execution |
| admin-dashboard.js | 1,342 | Admin dashboard API |
| user.js (routes) | 1,333 | User API routes |
| agent-chat-stream.js | 1,298 | Chat streaming API |
| chat.js (routes) | 1,298 | Chat API routes |
| agent-registry.ts | 1,231 | Agent definitions |
| VideoEditorPanel.tsx | 1,172 | Video editor UI |
| server-simple.js | 1,161 | Main server entry |
| canvas-routes.js | 1,153 | Canvas AI generation |
| canvas-builder-routes.js | 1,197 | Canvas builder API |
| agent-intelligence-service.js | 1,618 | Agent intelligence |
| QuickActionsPanel.tsx | 1,026 | Quick actions |
| canvas-tool-definitions.js | ~3,770 | Canvas tool schemas |
| canvas-deploy-routes.js | 996 | Canvas deployment |
| app-hosting-routes.js | 995 | App hosting API |
| email.js (services) | 974 | Email service |
| multimodal-ai-service.js | 958 | Multimodal AI |
| db.js | 943 | Legacy DB setup |
| marketplace-routes.js | 930 | Marketplace API |
