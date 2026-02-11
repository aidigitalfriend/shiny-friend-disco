# 🌳 Complete Project Tree

> Every file and folder in the One Last AI monorepo  
> Last updated: February 8, 2026

```
shiny-friend-disco/                          ← MONOREPO ROOT
│
├── package.json                             ← Root scripts: npm run dev (runs both)
├── ecosystem.config.cjs                     ← PM2 production config (4 processes)
├── one-last-ai.pem                          ← SSH key for production server
├── s3-cors-config.json                      ← AWS S3 CORS policy
├── deploy.sh                               ← Production deployment script
├── deploy-nginx.sh                          ← NGINX deployment script
│
├── docs/                                    ← PROJECT DOCUMENTATION (you are here)
│   ├── README.md
│   ├── architecture/
│   ├── backend/
│   ├── frontend/
│   ├── canvas-app/
│   ├── infrastructure/
│   └── changelog/
│
├── nginx/                                   ← NGINX CONFIGURATION
│   ├── onelastai.co.conf                    ← Main site config (ports 3000/3005/3001)
│   ├── onelastai-updated.conf               ← Updated version
│   └── maula.onelastai.co.conf              ← Neural Link subdomain config
│
├── scripts/                                 ← DEPLOYMENT SCRIPTS
│   └── deploy-production.sh
│
│
│ ┌─────────────────────────────────────────────────────────┐
│ │                    BACKEND (Express.js)                  │
│ │           Port 3005 · PM2: shiny-backend                │
│ └─────────────────────────────────────────────────────────┘
│
├── backend/
│   ├── package.json                         ← Express + Prisma + AI SDKs
│   ├── server-simple.js                     ← Main Express server entry point
│   ├── prisma.config.ts                     ← Prisma configuration
│   │
│   ├── prisma/                              ← DATABASE
│   │   └── schema.prisma                    ← 30+ models (User, Agent, Canvas, etc.)
│   │
│   ├── lib/                                 ← CORE LIBRARIES
│   │   ├── prisma.js                        ← Prisma client singleton
│   │   ├── cache.js                         ← Redis/in-memory cache + rate limiters
│   │   ├── db.js                            ← Database connection helper
│   │   ├── stripe.js                        ← Stripe payment integration
│   │   ├── agent-strict-prompts.js          ← 19 agent personality prompts
│   │   ├── agent-ai-provider-service.js     ← Multi-provider AI routing
│   │   ├── agent-memory-service.js          ← Agent conversation memory
│   │   ├── agent-tools-service.js           ← Agent tool execution
│   │   ├── agent-tools.js                   ← Tool definitions
│   │   ├── ai-canvas-provider.js            ← Canvas code generation AI
│   │   ├── multimodal-ai-service.js         ← Vision/audio/multimodal AI
│   │   ├── personality-integration.js       ← Agent personality engine
│   │   ├── analytics-tracker.js             ← Usage analytics
│   │   ├── aws-secrets-manager.js           ← AWS Secrets Manager
│   │   ├── tracking-middleware.js           ← Request tracking
│   │   ├── validation.js                    ← Input validation
│   │   ├── validation-utils.js              ← Validation helpers
│   │   └── rate-limit.js                    ← Rate limiting
│   │
│   ├── routes/                              ← API ROUTES (28 route files)
│   │   ├── api-router.js                    ← Central router (mounts all routes)
│   │   │
│   │   ├── ── CANVAS APP ──
│   │   ├── canvas-routes.js                 ← /api/canvas/generate, /stream, /status
│   │   ├── canvas-builder-routes.js         ← /api/canvas-builder/* (19 endpoints)
│   │   ├── canvas-deploy-routes.js          ← /api/canvas/deploy, credentials (6 endpoints)
│   │   ├── canvas-project-routes.js         ← /api/canvas-projects/* CRUD (12 endpoints)
│   │   │
│   │   ├── ── AI AGENTS ──
│   │   ├── agents.js                        ← /api/agents/* (agent registry, chat)
│   │   ├── agent-memory-routes.js           ← /api/agent/memory/*
│   │   ├── agent-system-routes.js           ← /api/agent-ops/* (orchestrator)
│   │   ├── agentSubscriptions.js            ← /api/agent/subscriptions/*
│   │   ├── ai-core-routes.js                ← /api/ai/* (LangChain, RAG)
│   │   │
│   │   ├── ── CHAT & COMMUNICATION ──
│   │   ├── chat.js                          ← /api/chat/* (sessions, messages)
│   │   ├── community.js                     ← /api/community/* (posts, groups)
│   │   │
│   │   ├── ── USER & AUTH ──
│   │   ├── user.js                          ← /api/user/* (profile, settings)
│   │   │
│   │   ├── ── BUSINESS ──
│   │   ├── billing.js                       ← /api/billing/* (Stripe)
│   │   ├── analytics.js                     ← /api/analytics/*
│   │   ├── admin-analytics.js               ← /api/admin/analytics/*
│   │   ├── marketplace-routes.js            ← /api/marketplace/*
│   │   │
│   │   ├── ── CONTENT ──
│   │   ├── apps-routes.js                   ← /api/apps/*
│   │   ├── careers.js                       ← /api/careers/*
│   │   ├── favorites.js                     ← /api/favorites/*
│   │   ├── gamification.js                  ← /api/gamification/*
│   │   ├── media-routes.js                  ← /api/media/*
│   │   ├── newsletter.js                    ← /api/newsletter/*
│   │   ├── suggestions.js                   ← /api/suggestions/*
│   │   ├── support.js                       ← /api/support/*
│   │   ├── uploads.js                       ← /api/uploads/*
│   │   ├── video-router.js                  ← /api/video/*
│   │   └── webinars.js                      ← /api/webinars/*
│   │
│   ├── services/                            ← BUSINESS LOGIC SERVICES
│   │   ├── aiProviderService.js             ← Multi-provider AI routing
│   │   ├── aiServices.js                    ← AI service aggregator
│   │   ├── agentCollectionHub.js            ← Agent collection management
│   │   ├── email.js                         ← Email service
│   │   ├── media-service.js                 ← Media upload/processing
│   │   ├── subscription-cron.js             ← Subscription expiry cron
│   │   ├── video-generation-service.js      ← Video generation
│   │   │
│   │   ├── agent-system/                    ← AI AGENT ORCHESTRATOR
│   │   │   ├── orchestrator.js              ← Intent → Plan → Execute pipeline
│   │   │   ├── code-execution-service.js    ← Sandboxed code execution
│   │   │   └── agents/                      ← Individual agent implementations
│   │   │
│   │   ├── ai-core/                         ← ADVANCED AI
│   │   │   ├── langchain-service.js         ← LangChain integration
│   │   │   ├── langgraph-service.js         ← LangGraph workflows
│   │   │   └── rag-engine.js               ← RAG (Retrieval Augmented Generation)
│   │   │
│   │   ├── canvas/                          ← CANVAS FILE MANAGEMENT
│   │   │   └── canvas-file-manager.js       ← S3 file management for canvas
│   │   │
│   │   └── marketplace/                     ← MARKETPLACE SERVICES
│   │
│   ├── models/                             ← DATABASE MODELS (Mongoose legacy)
│   │   ├── index.js                         ← Model exports
│   │   ├── User.js, Agent.js, Analytics.js
│   │   ├── ChatSession.js, ChatSettings.js, ChatFeedback.js
│   │   ├── CommunityPost.js, CommunityGroup.js, etc.
│   │   ├── ChatCanvasProject.js, ChatCanvasFile.js, ChatCanvasHistory.js
│   │   ├── SupportTicket.js, ContactMessage.js
│   │   ├── Transaction.js, Consultation.js
│   │   └── ... (25+ models)
│   │
│   └── canvas-projects/                     ← Canvas project file storage
│
│
│ ┌─────────────────────────────────────────────────────────┐
│ │                   FRONTEND (Next.js)                     │
│ │           Port 3000 · PM2: shiny-frontend               │
│ └─────────────────────────────────────────────────────────┘
│
├── frontend/
│   ├── package.json                         ← Next.js 16 + Tailwind + Radix
│   ├── next.config.js                       ← Next.js configuration
│   ├── tailwind.config.js                   ← Tailwind CSS config
│   ├── tsconfig.json                        ← TypeScript config
│   ├── playwright.config.ts                 ← E2E test config
│   │
│   ├── app/                                 ← NEXT.JS APP ROUTER
│   │   ├── page.tsx                         ← Homepage
│   │   ├── layout.tsx                       ← Root layout
│   │   ├── not-found.tsx                    ← 404 page
│   │   ├── constants.ts                     ← Shared constants
│   │   │
│   │   ├── ── PAGES ──
│   │   ├── about/                           ← About page
│   │   ├── agents/                          ← AI Agents page
│   │   ├── auth/                            ← Login/Signup (Next-Auth)
│   │   ├── signup/                          ← Signup flow
│   │   ├── community/                       ← Community hub
│   │   ├── contact/                         ← Contact form
│   │   ├── dashboard/                       ← User dashboard
│   │   ├── dashboard-advanced/              ← Advanced analytics dashboard
│   │   ├── demo/                            ← Demo page
│   │   ├── docs/                            ← Documentation
│   │   ├── industries/                      ← Industry solutions
│   │   ├── lab/                             ← AI Lab experiments
│   │   ├── legal/                           ← Terms, Privacy, etc.
│   │   ├── payment/                         ← Payment flow
│   │   ├── pricing/                         ← Pricing page
│   │   ├── resources/                       ← Resources hub
│   │   │   └── blog/                        ← AI History Blog (52 posts, 1936-2025)
│   │   │       ├── page.tsx                 ← 15,966 lines, all eras
│   │   │       └── content/                 ← 44 content files
│   │   ├── rewards/                         ← Gamification rewards
│   │   ├── security/                        ← Security page
│   │   ├── solutions/                       ← Solutions page
│   │   ├── status/                          ← System status
│   │   ├── studio/                          ← AI Studio (main chat)
│   │   ├── subscribe/                       ← Subscription flow
│   │   ├── subscription-success/            ← Post-purchase confirmation
│   │   ├── support/                         ← Support center
│   │   ├── tools/                           ← AI Tools
│   │   ├── voice-demo/                      ← Voice AI demo
│   │   ├── webinars/                        ← Webinars page
│   │   │
│   │   ├── ── API ROUTES ──
│   │   ├── api/
│   │   │   ├── agent/                       ← Agent API routes
│   │   │   │   └── chat-stream/route.ts     ← Main chat streaming endpoint
│   │   │   ├── auth/                        ← Auth API routes
│   │   │   ├── realtime/
│   │   │   │   └── token/route.ts           ← OpenAI Realtime ephemeral tokens
│   │   │   └── ...
│   │   │
│   │   └── admin/                           ← Admin panel
│   │
│   ├── components/                          ← SHARED COMPONENTS (55+)
│   │   ├── Header.tsx                       ← Navigation header
│   │   ├── Footer.tsx                       ← Site footer
│   │   ├── Navigation.tsx                   ← Nav logic
│   │   ├── HeroSection.tsx                  ← Landing page hero
│   │   ├── HeroSectionUltra.tsx             ← Enhanced hero
│   │   ├── AgentCard.tsx                    ← Agent display card
│   │   ├── AgentCardsMarquee.tsx            ← Scrolling agent showcase
│   │   ├── AgentDetailsModal.tsx            ← Agent detail popup
│   │   ├── AgentSidebar.tsx                 ← Agent navigation
│   │   ├── UniversalAgentChat.tsx           ← Main chat component (~2,977 lines)
│   │   ├── EnhancedChatLayout.tsx           ← Chat layout wrapper
│   │   ├── ChatRightPanel.tsx               ← Chat right sidebar
│   │   ├── ChatSessionSidebar.tsx           ← Chat history sidebar
│   │   ├── SubscriptionModal.tsx            ← Subscription UI
│   │   ├── SubscriptionGuard.tsx            ← Auth+Sub protection
│   │   ├── ProtectedRoute.tsx               ← Route protection
│   │   ├── VoiceAgents.tsx                  ← Voice agent selector
│   │   ├── SplashScreen.tsx                 ← App loading screen
│   │   │
│   │   ├── universal-chat/                  ← UNIVERSAL CHAT SYSTEM
│   │   │   ├── UniversalAgentChat.tsx       ← Core chat engine
│   │   │   ├── RealtimeVoiceChat.tsx        ← OpenAI Realtime voice (~686 lines)
│   │   │   ├── EnhancedChatLayout.tsx       ← Layout wrapper
│   │   │   ├── ChatRightPanel.tsx           ← Right panel (canvas, tools)
│   │   │   ├── ChatSessionSidebar.tsx       ← Session history
│   │   │   ├── ChatSettingsPanel.tsx        ← Chat settings
│   │   │   ├── QuickActionsPanel.tsx        ← Quick action buttons
│   │   │   ├── ThemeContext.tsx             ← Theme management
│   │   │   ├── realtimeChatService.ts       ← Realtime WebSocket service
│   │   │   └── canvas-build/               ← Canvas overlay builder
│   │   │
│   │   ├── canvas/                          ← Canvas-specific UI
│   │   └── ui/                              ← Base UI components (Radix)
│   │
│   ├── contexts/                            ← React contexts
│   ├── hooks/                               ← Custom hooks
│   ├── lib/                                 ← Utility libraries
│   │   └── marketplace/                     ← Marketplace SDK
│   ├── services/                            ← Frontend services
│   ├── utils/                               ← Utility functions
│   ├── styles/                              ← Global styles
│   ├── public/                              ← Static assets
│   ├── prisma/                              ← Frontend Prisma (shared schema)
│   ├── models/                              ← Frontend models
│   └── tests/                               ← Playwright E2E tests
│
│
│ ┌─────────────────────────────────────────────────────────┐
│ │                 CANVAS APP (GenCraft Pro)                │
│ │           Port 3001 · PM2: canvas-app                   │
│ └─────────────────────────────────────────────────────────┘
│
├── canvas-app/
│   ├── package.json                         ← React 19 + Vite 6 + Tailwind 4
│   ├── vite.config.ts                       ← Vite config (base: /canvas-app/)
│   ├── tsconfig.json                        ← TypeScript config
│   ├── types.ts                             ← 648 lines of type definitions
│   ├── index.html                           ← HTML entry
│   ├── index.tsx                            ← React entry
│   ├── App.tsx                              ← Main app (1,227 lines)
│   ├── styles.css                           ← Global styles
│   │
│   ├── components/                          ← UI COMPONENTS
│   │   ├── ChatBox.tsx                      ← AI chat panel
│   │   ├── CodeEditor.tsx                   ← Monaco editor wrapper
│   │   ├── CodeView.tsx                     ← Code display
│   │   ├── DeployPanel.tsx                  ← Deployment UI
│   │   ├── FileTree.tsx                     ← File explorer
│   │   ├── ImageToCode.tsx                  ← Screenshot → code
│   │   ├── Overlay.tsx                      ← Intro overlay
│   │   ├── PlanStatusBar.tsx                ← Subscription status
│   │   ├── Preview.tsx                      ← Legacy preview
│   │   ├── PricingPaywall.tsx               ← Pricing wall
│   │   ├── SandpackPreview.tsx              ← Live preview engine
│   │   ├── TemplatesPanel.tsx               ← 21 templates
│   │   ├── VoiceInput.tsx                   ← Voice-to-code
│   │   │
│   │   ├── ai/                              ← AI FEATURES
│   │   │   ├── AIAutofix.tsx                ← Auto-fix errors
│   │   │   ├── AIExplain.tsx                ← Code explanation
│   │   │   ├── AIRefactor.tsx               ← Code refactoring
│   │   │   └── AITestWriter.tsx             ← Test generation
│   │   │
│   │   ├── billing/                         ← BILLING UI
│   │   │   ├── InvoiceHistory.tsx           ← Invoice list
│   │   │   └── UsageDashboard.tsx           ← Usage metrics
│   │   │
│   │   ├── deploy/                          ← DEPLOYMENT UI
│   │   │   ├── DeployStatus.tsx             ← Deploy progress
│   │   │   ├── DomainManager.tsx            ← Custom domain config
│   │   │   ├── HostingDashboard.tsx         ← Hosting analytics
│   │   │   ├── MonitoringDashboard.tsx      ← Logs/errors/health
│   │   │   └── RollbackPanel.tsx            ← Version rollback
│   │   │
│   │   ├── editor/                          ← CODE EDITOR
│   │   │   ├── BuildPanel.tsx               ← Build pipeline UI
│   │   │   ├── EditorSettings.tsx           ← Editor config
│   │   │   ├── EditorStatusBar.tsx          ← Status bar
│   │   │   ├── EditorTabs.tsx               ← File tabs
│   │   │   ├── MonacoEditor.tsx             ← Monaco wrapper
│   │   │   ├── ProblemPanel.tsx             ← Error/warning panel
│   │   │   ├── SearchReplace.tsx            ← Find & replace
│   │   │   ├── Terminal.tsx                 ← Built-in terminal
│   │   │   └── TerminalManager.tsx          ← Terminal management
│   │   │
│   │   ├── preview/                         ← PREVIEW MODES
│   │   ├── shared/                          ← SHARED COMPONENTS
│   │   │
│   │   └── sidebar/                         ← SIDEBAR PANELS
│   │       ├── AgentPanel.tsx               ← AI agent commands
│   │       ├── AssetBrowser.tsx             ← File/asset browser
│   │       ├── DatabasePanel.tsx            ← DB management
│   │       ├── DependenciesPanel.tsx        ← Package management
│   │       ├── EnvironmentVars.tsx          ← Env var editor
│   │       ├── GitPanel.tsx                 ← Virtual git UI
│   │       └── HistoryPanel.tsx             ← Version history
│   │
│   ├── services/                            ← CANVAS SERVICES (14 files)
│   │   ├── agentService.ts                  ← Agent API client (14 endpoints)
│   │   ├── assetService.ts                  ← Asset management
│   │   ├── buildService.ts                  ← Build pipeline client
│   │   ├── canvasAppsService.ts             ← App CRUD + localStorage fallback
│   │   ├── canvasS3FilesService.ts          ← S3 file operations
│   │   ├── databaseService.ts              ← Database management client
│   │   ├── deploymentService.ts             ← Deploy to 5 platforms (571 lines)
│   │   ├── editorBridge.ts                  ← Code ↔ file tree bridge
│   │   ├── gitService.ts                    ← Virtual git operations
│   │   ├── monitoringService.ts             ← Error/health monitoring
│   │   ├── projectBundler.ts                ← Project bundling
│   │   ├── sandboxService.ts                ← Sandpack sandbox
│   │   ├── speechService.ts                 ← Voice input service
│   │   └── terminalService.ts               ← Terminal emulation
│   │
│   ├── hooks/                               ← REACT HOOKS
│   │   ├── useAuth.ts                       ← Authentication hook
│   │   ├── useBuild.ts                      ← Build state hook
│   │   ├── useEditor.ts                     ← Editor state hook
│   │   ├── useProject.ts                    ← Project state hook
│   │   ├── useSandbox.ts                    ← Sandbox hook
│   │   └── useTerminal.ts                   ← Terminal hook
│   │
│   ├── stores/                              ← ZUSTAND STORES
│   │   ├── buildStore.ts                    ← Build state
│   │   ├── deployStore.ts                   ← Deployment state
│   │   ├── editorStore.ts                   ← Editor state
│   │   ├── projectStore.ts                  ← Project state
│   │   └── terminalStore.ts                 ← Terminal state
│   │
│   └── public/                              ← Static assets
│
│
│ ┌─────────────────────────────────────────────────────────┐
│ │               NEURAL LINK (maula.onelastai.co)          │
│ │           Port 3200 · PM2: neural-link-backend          │
│ └─────────────────────────────────────────────────────────┘
│
└── (External: Onelastai-neural-link/)
    └── backend/server.js                    ← Neural Link API server
```

## File Counts

| Directory             | Files    | Lines (est.) |
| --------------------- | -------- | ------------ |
| backend/routes/       | 28       | ~12,000      |
| backend/lib/          | 17       | ~5,000       |
| backend/services/     | 15+      | ~4,000       |
| backend/models/       | 25+      | ~3,000       |
| backend/prisma/       | 1        | ~1,500       |
| frontend/app/ (pages) | 35+ dirs | ~20,000      |
| frontend/components/  | 55+      | ~15,000      |
| canvas-app/           | 45+      | ~10,000      |
| **Total**             | **220+** | **~70,000**  |
