# One Last AI - Full Platform Architecture

> Complete tree map and structure reference for the entire project.
> Last updated: February 2026

---

## Root Project Structure

```
shiny-friend-disco/                         # Monorepo root
├── package.json                            # Root scripts: npm run dev (frontend:3100 + backend)
├── ecosystem.config.cjs                    # PM2 production config (shiny-frontend, shiny-backend)
├── deploy.sh                               # Deployment script
├── deploy-nginx.sh                         # NGINX deployment
├── one-last-ai.pem                         # SSH key for production server (47.130.228.100)
├── .github/
│   └── copilot-instructions.md             # Copilot workspace rules
├── backend/                                # Express API + Socket.io server (port 3005)
├── frontend/                               # Next.js app (port 3100)
├── canvas-app/                             # Standalone Vite + React canvas app
├── nginx/                                  # NGINX configs for onelastai.co
├── docs/                                   # Project documentation
│   ├── architecture/
│   ├── backend/
│   ├── canvas-app/
│   ├── changelog/
│   ├── frontend/
│   └── infrastructure/
└── scripts/
    └── deploy-production.sh
```

---

## Frontend (Next.js)

```
frontend/
├── package.json                            # Next.js deps, scripts: dev, build, start, lint, test
├── next.config.js                          # Next.js config (image domains, rewrites)
├── tailwind.config.js                      # Tailwind CSS config
├── postcss.config.js                       # PostCSS config
├── tsconfig.json                           # TypeScript config
├── playwright.config.ts                    # E2E test config
├── eslint.config.mjs                       # ESLint flat config
│
├── app/                                    # Next.js App Router
│   ├── layout.tsx                          # Root layout (providers, theme, fonts)
│   ├── page.tsx                            # Landing page (/)
│   ├── not-found.tsx                       # 404 page
│   ├── constants.ts                        # App-wide constants
│   │
│   ├── api/                                # API Routes (Next.js serverless)
│   │   ├── agent/
│   │   │   ├── chat-stream/
│   │   │   │   ├── route.ts                # ** MAIN CHAT STREAMING ** Provider cascade + LLM tool calling
│   │   │   │   └── tool-definitions.ts     # Tool definitions, types, executeToolCall()
│   │   │   ├── chat/                       #    anthropic -> openai -> mistral -> xai -> groq -> cerebras
│   │   │   ├── performance/                #    Real tool calling: model decides → backend executes → results fed back
│   │   │   └── subscriptions/
│   │   ├── canvas/
│   │   │   ├── generate/                   # Canvas code generation
│   │   │   └── stream/                     # Canvas streaming
│   │   ├── studio/
│   │   │   ├── chat/                       # Studio chat endpoint
│   │   │   └── session/                    # Studio sessions
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── logout/
│   │   │   ├── reset-password/
│   │   │   ├── verify/
│   │   │   ├── subdomain-redirect/
│   │   │   ├── subdomain-token/
│   │   │   └── error/
│   │   ├── stripe/
│   │   │   ├── checkout/
│   │   │   ├── verify-session/
│   │   │   └── webhook/
│   │   ├── chat/
│   │   │   ├── interactions/
│   │   │   └── sessions/
│   │   ├── analytics/
│   │   ├── admin/
│   │   ├── agent-collections/
│   │   ├── agent-subscriptions/
│   │   ├── agents/
│   │   ├── canvas-projects/
│   │   ├── community/
│   │   ├── contact/
│   │   ├── demo-request/
│   │   ├── doctor-network/
│   │   ├── gamification/
│   │   ├── ipinfo/
│   │   ├── job-applications/
│   │   ├── lab/
│   │   ├── live-support/
│   │   ├── newsletter/
│   │   ├── realtime/
│   │   ├── rewards/
│   │   ├── status/
│   │   ├── subscriptions/
│   │   ├── support/
│   │   ├── tools/
│   │   ├── tts/
│   │   ├── uploads/
│   │   ├── user/
│   │   └── voice/
│   │
│   ├── agents/                             # Agent pages (18 agents)
│   │   ├── agent-registry.ts               # ** SINGLE SOURCE OF TRUTH ** Agent UI metadata
│   │   ├── page.tsx                        #    AIProvider type, AIProviderConfig, AgentRecord
│   │   ├── ben-sega/                       #    All 18 agents: primary='anthropic', model='claude-sonnet-4'
│   │   ├── bishop-burger/
│   │   ├── chef-biew/
│   │   ├── chess-player/
│   │   ├── comedy-king/
│   │   ├── drama-queen/
│   │   ├── einstein/
│   │   ├── emma-emotional/
│   │   ├── fitness-guru/
│   │   ├── julie-girlfriend/
│   │   ├── knight-logic/
│   │   ├── lazy-pawn/
│   │   ├── mrs-boss/
│   │   ├── nid-gaming/
│   │   ├── professor-astrology/
│   │   ├── random/
│   │   ├── rook-jokey/
│   │   ├── shadcn-chat/
│   │   ├── tech-wizard/
│   │   └── travel-buddy/
│   │
│   ├── studio/                             # Studio page
│   ├── dashboard/                          # User dashboard
│   ├── dashboard-advanced/                 # Advanced dashboard
│   ├── admin/                              # Admin panel
│   ├── community/                          # Community features
│   ├── pricing/                            # Pricing page
│   ├── payment/                            # Payment flow
│   ├── subscribe/                          # Subscription flow
│   ├── subscription-success/
│   ├── about/
│   ├── contact/
│   ├── demo/
│   ├── docs/
│   ├── industries/
│   ├── lab/
│   ├── legal/
│   ├── resources/
│   ├── rewards/
│   ├── security/
│   ├── signup/
│   ├── solutions/
│   ├── status/
│   ├── support/
│   ├── tools/
│   ├── voice-demo/
│   ├── webinars/
│   └── dark-theme/
│
├── components/                             # React Components
│   ├── universal-chat/                     # ** UNIVERSAL CHAT SYSTEM ** (this directory)
│   │   ├── UniversalAgentChat.tsx          #   Main chat component (3303 lines)
│   │   ├── EnhancedChatLayout.tsx          #   3-panel layout (sidebar + chat + right panel)
│   │   ├── ChatRightPanel.tsx              #   Right panel (settings, canvas, details)
│   │   ├── ChatSettingsPanel.tsx           #   Settings UI (temp, tokens, mode)
│   │   ├── ChatSessionSidebar.tsx          #   Session history sidebar
│   │   ├── QuickActionsPanel.tsx           #   Quick action buttons
│   │   ├── ThemeContext.tsx                #   Dark/light theme toggle context
│   │   ├── RealtimeVoiceChat.tsx           #   Voice chat via WebRTC
│   │   ├── realtimeChatService.ts          #   Realtime chat service
│   │   ├── canvas-build/                   #   ** CANVAS BUILD ** (see canvas-build/ARCHITECTURE.md)
│   │   │   ├── CanvasMode.tsx              #     Canvas overlay mode
│   │   │   ├── components/                 #     Canvas UI components
│   │   │   ├── hooks/                      #     Canvas React hooks
│   │   │   └── types/                      #     Canvas TypeScript types
│   │   └── ARCHITECTURE.md                 #   This file
│   │
│   ├── canvas/
│   │   └── BridgedEditor.tsx               # Monaco editor bridge
│   ├── ui/                                 # Shadcn/Radix UI primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── textarea.tsx
│   │   ├── badge.tsx
│   │   ├── avatar.tsx
│   │   ├── tooltip.tsx
│   │   ├── scroll-area.tsx
│   │   ├── separator.tsx
│   │   ├── CodeBlock.tsx
│   │   ├── index.ts
│   │   └── viewers/
│   │
│   ├── AgentCard.tsx                       # Agent card for listing
│   ├── AgentCardsMarquee.tsx               # Scrolling agent cards
│   ├── AgentDetailsModal.tsx               # Agent detail modal
│   ├── AgentSettingsModal.tsx              # Agent settings (uses PROVIDER_MODEL_OPTIONS)
│   ├── AgentSidebar.tsx                    # Agent selection sidebar
│   ├── AgentSubscriptionGuard.tsx          # Subscription gate
│   ├── AnalyticsProvider.tsx               # Analytics context provider
│   ├── CanvasMode.tsx                      # Canvas mode wrapper
│   ├── ChatRightPanel.tsx                  # (duplicate export)
│   ├── ChatSessionSidebar.tsx
│   ├── ChatSettingsPanel.tsx
│   ├── CommunityStats.tsx
│   ├── ConditionalFooter.tsx
│   ├── ConfigValidator.tsx
│   ├── ContactForm.tsx
│   ├── DoctorNetworkChat.tsx
│   ├── EmotionalTTSExample.tsx
│   ├── EnhancedChatLayout.tsx
│   ├── EnhancedFileUpload.tsx
│   ├── EnhancedMarkdownFormatter.tsx
│   ├── FeatureSection.tsx
│   ├── Footer.tsx
│   ├── FormattedDateTime.tsx
│   ├── Header.tsx
│   ├── HeroSection.tsx
│   ├── HeroSectionGSAP.tsx
│   ├── HeroSectionUltra.tsx
│   ├── LanguageIndicator.tsx
│   ├── LockedCard.tsx
│   ├── MessageWithActions.tsx
│   ├── Navigation.tsx
│   ├── NeuralLinkCard.tsx
│   ├── NewsletterSection.tsx
│   ├── PDFPreviewModal.tsx
│   ├── ProtectedRoute.tsx
│   ├── QuickActionsPanel.tsx
│   ├── RSCErrorBoundary.tsx
│   ├── SplashScreen.tsx
│   ├── SplashScreenWithLoading.tsx
│   ├── SplashScreenWrapper.tsx
│   ├── SubscriptionGuard.tsx
│   ├── SubscriptionModal.tsx
│   ├── SubscriptionPrompt.tsx
│   ├── SubscriptionStatus.tsx
│   ├── TestimonialSection.tsx
│   ├── ThemeToggle.tsx
│   ├── UniversalAgentChat.tsx
│   ├── VoiceAgents.tsx
│   └── VoiceInput.tsx
│
├── lib/                                    # Shared Libraries
│   ├── aiProviders.ts                      # ** UNIFIED ** Provider cascade config (no per-agent duplication)
│   ├── analytics.ts                        # Analytics client
│   ├── billing-helpers.ts                  # Billing utilities
│   ├── crossDomainAuth.ts                  # Cross-domain auth
│   ├── dashboardAPI.ts                     # Dashboard API client
│   ├── dashboardMetrics.ts                 # Dashboard metrics
│   ├── emotional-tts-client.ts             # Emotional TTS
│   ├── environment-checker.ts              # Env validation
│   ├── lazy-loading.js                     # Lazy loading utils
│   ├── loading-context.tsx                 # Loading state context
│   ├── multimodal-ai-client.ts             # Multimodal AI client
│   ├── multimodal-helper.ts                # Multimodal helpers
│   ├── pdfExport.ts                        # PDF export
│   ├── performance.js                      # Performance monitoring
│   ├── prisma.ts                           # Prisma client (frontend)
│   ├── secure-api-client.ts                # Secure API wrapper
│   ├── secure-auth-storage.ts              # Auth storage
│   ├── sessionManager.ts                   # Session management
│   ├── social-config.ts                    # Social providers
│   ├── socket-client.ts                    # Socket.io client
│   ├── stripe-client.ts                    # Stripe client
│   ├── tracking-hooks.ts                   # Analytics hooks
│   ├── utils.ts                            # General utilities
│   ├── validateAuth.ts                     # Auth validation
│   ├── canvas/
│   │   ├── index.ts                        # Canvas utilities
│   │   └── useEditorBridge.ts              # Editor bridge hook
│   ├── gamification/                       # Gamification system
│   │   ├── achievement-system.ts
│   │   ├── achievement-validation.ts
│   │   ├── chat-integration.ts
│   │   ├── daily-challenges.ts
│   │   ├── gamification-system.ts
│   │   ├── leaderboard-system.ts
│   │   ├── realtime-metrics.ts
│   │   ├── rewards-shop.ts
│   │   ├── sync-service.ts
│   │   └── tool-mastery.ts
│   ├── marketplace/                        # API Marketplace
│   │   ├── tool-builder.ts
│   │   ├── tool-library.ts
│   │   ├── plugin-system.ts
│   │   ├── monetization.ts
│   │   ├── reviews-system.ts
│   │   ├── types.ts
│   │   ├── ARCHITECTURE.md
│   │   ├── IMPLEMENTATION_SUMMARY.md
│   │   ├── INDEX.md
│   │   └── README.md
│   ├── models/
│   │   ├── Debate.ts
│   │   ├── LabExperiment.js
│   │   └── SupportChat.ts
│   └── services/
│       └── emailNotifications.ts
│
├── contexts/                               # React Contexts
│   ├── AuthContext.tsx                      # Authentication state
│   ├── EditorBridgeContext.tsx              # Editor bridge state
│   └── SubscriptionContext.tsx              # Subscription state
│
├── hooks/                                  # Custom React Hooks
│   ├── index.ts
│   ├── useAgentSubscriptionStatus.ts
│   ├── useAuth.ts
│   ├── useCollaboration.ts
│   ├── useHydrationSafe.ts
│   ├── useSubscribeRedirect.ts
│   └── useSubscriptionStatus.ts
│
├── services/                               # Frontend Services
│   ├── index.ts
│   ├── agentSubscriptionService.ts
│   └── profileService.ts
│
├── utils/                                  # Utilities
│   ├── chatStorage.ts                      # Chat persistence
│   ├── config.ts                           # Runtime config
│   └── languageDetection.ts                # Language detection
│
├── styles/                                 # Global Styles
│   ├── globals.css                         # Main CSS (charcoal theme + dark-theme toggle)
│   └── neural-theme.css                    # Neural design system
│
├── prisma/
│   └── schema.prisma                       # Frontend Prisma schema
│
├── public/                                 # Static assets
└── tests/                                  # Playwright E2E tests
```

---

## Backend (Express + Socket.io)

```
backend/
├── package.json                            # Express deps, scripts
├── server-simple.js                        # ** MAIN SERVER ** Express + Socket.io (port 3005)
│                                           #   - Helmet, CORS, JSON body, cookies
│                                           #   - Tracking middleware
│                                           #   - Health endpoints: /health, /api/health, /api/status
│                                           #   - Socket.io for realtime
├── prisma.config.ts                        # Prisma config
├── eslint.config.mjs
│
├── routes/                                 # API Route Handlers
│   ├── api-router.js                       # ** CENTRAL ROUTER ** Mounts all /api/* routes
│   ├── agents.js                           # Agent CRUD + prompt serving
│   ├── agent-memory-routes.js              # Agent memory management
│   ├── agent-system-routes.js              # Agent system routes
│   ├── agentSubscriptions.js               # Agent subscription management
│   ├── ai-core-routes.js                   # AI core operations
│   ├── analytics.js                        # Analytics endpoints
│   ├── admin-analytics.js                  # Admin analytics
│   ├── apps-routes.js                      # Apps management
│   ├── billing.js                          # Billing/Stripe endpoints
│   ├── canvas-builder-routes.js            # Canvas build operations
│   ├── canvas-deploy-routes.js             # Canvas deployment
│   ├── canvas-project-routes.js            # Canvas project CRUD
│   ├── canvas-routes.js                    # Canvas general routes
│   ├── careers.js                          # Job applications
│   ├── chat.js                             # Chat sessions/messages
│   ├── community.js                        # Community features
│   ├── favorites.js                        # User favorites
│   ├── gamification.js                     # Gamification system
│   ├── marketplace-routes.js               # Marketplace API
│   ├── media-routes.js                     # Media uploads
│   ├── newsletter.js                       # Newsletter subscriptions
│   ├── suggestions.js                      # AI suggestions
│   ├── support.js                          # Support tickets
│   ├── uploads.js                          # File uploads (S3)
│   ├── user.js                             # User profile
│   ├── video-router.js                     # Video generation
│   └── webinars.js                         # Webinar registrations
│
├── lib/                                    # Core Libraries
│   ├── prisma.js                           # ** Prisma Client ** singleton
│   ├── cache.js                            # Redis/in-memory cache + rate limiters
│   ├── db.js                               # Database connection
│   ├── stripe.js                           # Stripe SDK instance
│   ├── agent-strict-prompts.js             # ** AGENT PERSONALITIES ** Single source of truth
│   ├── agent-ai-provider-service.js        # AI provider routing service
│   ├── agent-memory-service.js             # Agent memory persistence
│   ├── agent-tools-service.js              # ** TOOL EXECUTION ENGINE ** (~4,450 lines)
│   │                                       #   executeTool() dispatcher, legacy image/video/audio funcs
│   │                                       #   Called via POST /api/agents/tools/execute
│   ├── agent-tools.js                      # Tool definitions (OpenAI function format)
│   ├── image-processing-service.js         # ** IMAGE PROCESSING ** (~2,000 lines)
│   │                                       #   10 consolidated tools: create, transform, convert,
│   │                                       #   compose, filter, analyze, batch, background, face, ai
│   │                                       #   Uses Sharp + AI vision (GPT-4o/Claude/Gemini)
│   ├── ai-canvas-provider.js               # Canvas AI provider
│   ├── analytics-tracker.js                # Server-side analytics
│   ├── aws-secrets-manager.js              # AWS Secrets Manager
│   ├── multimodal-ai-service.js            # Multimodal AI (vision, audio)
│   ├── personality-integration.js          # Personality system
│   ├── tracking-middleware.js              # Request tracking middleware
│   ├── validation.js                       # Input validation
│   └── validation-utils.js                 # Validation helpers
│
├── models/                                 # Sequelize/Legacy Models
│   ├── index.js                            # Model index
│   ├── User.js
│   ├── Agent.js
│   ├── AgentFile.js
│   ├── AgentMemory.js
│   ├── Analytics.js
│   ├── ChatCanvasFile.js
│   ├── ChatCanvasHistory.js
│   ├── ChatCanvasProject.js
│   ├── ChatFeedback.js
│   ├── ChatQuickAction.js
│   ├── ChatSession.js
│   ├── ChatSettings.js
│   ├── CommunityComment.js
│   ├── CommunityEvent.js
│   ├── CommunityGroup.js
│   ├── CommunityLike.js
│   ├── CommunityMembership.js
│   ├── CommunityMetrics.js
│   ├── CommunityModeration.js
│   ├── CommunityPost.js
│   ├── CommunitySuggestion.js
│   ├── Consultation.js
│   ├── ContactMessage.js
│   ├── JobApplication.js
│   ├── LabExperiment.js
│   ├── SupportTicket.js
│   ├── Transaction.js
│   ├── UserFavorites.js
│   └── WebinarRegistration.js
│
├── services/                               # Business Logic Services
│   ├── aiProviderService.js                # AI provider orchestration
│   ├── aiServices.js                       # AI service wrappers
│   ├── email.js                            # Email sending
│   ├── media-service.js                    # Media processing
│   ├── subscription-cron.js                # Subscription cron jobs
│   ├── video-generation-service.js         # Video generation
│   ├── agentCollectionHub.js               # Agent collection management
│   ├── agent-system/                       # Agent System
│   │   ├── orchestrator.js                 # Agent orchestration
│   │   ├── code-execution-service.js       # Code execution sandbox
│   │   └── agents/                         # Agent definitions
│   ├── ai-core/                            # AI Core Services
│   │   ├── langchain-service.js            # LangChain integration
│   │   ├── langgraph-service.js            # LangGraph workflows
│   │   └── rag-engine.js                   # RAG engine
│   ├── canvas/
│   │   └── canvas-file-manager.js          # Canvas file management
│   └── marketplace/
│       ├── permission-system.js            # Marketplace permissions
│       ├── plugin-sdk.js                   # Plugin SDK
│       └── sandbox-loader.js              # Plugin sandbox
│
├── prisma/                                 # Database Schema
│   ├── schema.prisma                       # ** PRISMA SCHEMA ** (see Database section below)
│   └── migrations/                         # Database migrations
│
└── scripts/                                # Utility Scripts
    ├── seed-agents.js                      # Seed agent data
    ├── seed-canvas-templates.js            # Seed canvas templates
    ├── cleanup-stripe-products.js          # Stripe cleanup
    ├── create-agent-products.js            # Create Stripe products
    ├── create-stripe-products-new.js       # New Stripe products
    └── list-stripe-products.js             # List Stripe products
```

---

## Canvas App (Standalone Vite + React)

```
canvas-app/                                 # Standalone app at onelastai.co/canvas-app/
├── package.json                            # Vite + React deps
├── vite.config.ts                          # Vite config (base: /canvas-app/)
├── tsconfig.json                           # TypeScript config
├── index.html                              # Entry HTML
├── index.tsx                               # React entry (createRoot)
├── App.tsx                                 # ** MAIN APP ** Dark cyberpunk theme (#0a0a0a)
├── types.ts                                # Shared types
├── metadata.json                           # App metadata
├── styles.css                              # Global styles
│
├── components/                             # UI Components
│   ├── AnalyticsDrawer.tsx                 # Analytics panel
│   ├── ChatBox.tsx                         # Chat interface
│   ├── CodeEditor.tsx                      # Monaco code editor
│   ├── CodeView.tsx                        # Code viewer
│   ├── DeployPanel.tsx                     # Deployment panel
│   ├── FileTree.tsx                        # File tree navigator
│   ├── ImageToCode.tsx                     # Image-to-code converter
│   ├── Overlay.tsx                         # Loading/modal overlay
│   ├── PlanStatusBar.tsx                   # Build plan status
│   ├── Preview.tsx                         # Live preview
│   ├── PricingPaywall.tsx                  # Subscription gate
│   ├── SandpackPreview.tsx                 # Sandpack live preview
│   ├── TemplatesPanel.tsx                  # Project templates
│   ├── VoiceInput.tsx                      # Voice input
│   ├── ai/                                 # AI-specific components
│   ├── billing/                            # Billing components
│   ├── deploy/                             # Deploy components
│   ├── editor/                             # Editor components
│   ├── preview/                            # Preview components
│   ├── shared/                             # Shared components
│   └── sidebar/                            # Sidebar components
│
├── hooks/                                  # React Hooks
│   ├── useAuth.ts
│   ├── useBuild.ts
│   ├── useEditor.ts
│   ├── useProject.ts
│   ├── useSandbox.ts
│   └── useTerminal.ts
│
├── services/                               # Services
│   ├── agentProcessor.ts                   # Agent AI processor
│   ├── agentService.ts                     # Agent service layer
│   ├── anthropicService.ts                 # Anthropic API
│   ├── assetService.ts                     # Asset management
│   ├── buildService.ts                     # Build pipeline
│   ├── canvasAppsService.ts                # Canvas apps API
│   ├── canvasS3FilesService.ts             # S3 file storage
│   ├── databaseService.ts                  # Database operations
│   ├── deploymentService.ts                # Deployment to prod
│   ├── editorBridge.ts                     # Editor bridge
│   ├── gitService.ts                       # Git operations
│   ├── monitoringService.ts                # App monitoring
│   ├── projectBundler.ts                   # Project bundler
│   ├── sandboxService.ts                   # Code sandbox
│   ├── speechService.ts                    # Speech-to-text
│   └── terminalService.ts                  # Terminal emulation
│
├── stores/                                 # State Management (Zustand)
│   ├── buildStore.ts
│   ├── deployStore.ts
│   ├── editorStore.ts
│   ├── projectStore.ts
│   └── terminalStore.ts
│
└── public/                                 # Static assets
```

---

## Database Schema (PostgreSQL via Prisma)

```
DATABASE (PostgreSQL via Prisma ORM)
│
├── User Management
│   ├── User                                # id, email, password, name, avatar, role, subscription
│   └── UserSecurity                        # userId, twoFactorEnabled, backupCodes, loginHistory
│
├── Agent System
│   ├── Agent                               # id, name, type, personality, capabilities, settings
│   ├── AgentSubscription                   # userId, agentId, plan, status, stripeSubscriptionId
│   ├── AgentFile                           # agentId (nullable FK→Agent), filename, content, userId
│   ├── AgentPersonalization                # agentId, userId, customSettings
│   └── AgentMemory                         # agentId, userId, key, value, type, context
│
├── Chat System
│   ├── ChatSession                         # id, userId, agentId, title, metadata
│   ├── ChatMessage                         # sessionId, role, content, provider, model, tokens
│   ├── ChatFeedback                        # messageId, userId, rating, comment
│   ├── ChatSettings                        # userId, agentId, temperature, maxTokens
│   └── ChatQuickAction                     # userId, agentId, label, prompt
│
├── Canvas System
│   ├── ChatCanvasFile                      # sessionId, filename, content, language
│   ├── ChatCanvasHistory                   # fileId, version, content, diff
│   ├── ChatCanvasProject                   # userId, name, files, settings
│   ├── CanvasProject                       # userId, name, description, template, status
│   ├── CanvasBuild                         # projectId, buildNumber, status, logs
│   ├── CanvasDeployment                    # projectId, url, status, environment
│   └── CanvasTemplate                      # name, description, files, category
│
├── Analytics
│   ├── Transaction                         # userId, type, amount, provider, status
│   ├── Visitor                             # ip, userAgent, referrer, country
│   ├── Session                             # visitorId, startTime, endTime, pages
│   ├── PageView                            # sessionId, path, duration
│   ├── AnalyticsEvent                      # type, name, data, userId
│   ├── ToolUsage                           # userId, tool, count, lastUsed
│   ├── UserEvent                           # userId, event, data, timestamp
│   ├── ApiUsage                            # userId, endpoint, method, status
│   └── ChatAnalyticsInteraction            # userId, agentId, provider, model, tokens, duration
│
├── Community
│   ├── CommunityPost                       # userId, title, content, likes, comments
│   ├── CommunityComment                    # postId, userId, content
│   ├── CommunityLike                       # postId, userId
│   ├── CommunityGroup                      # name, description, ownerId
│   ├── CommunityMembership                 # groupId, userId, role
│   ├── CommunityEvent                      # groupId, title, date
│   ├── CommunityContent                    # groupId, type, content
│   ├── CommunitySuggestion                 # userId, suggestion, status
│   ├── CommunityModeration                 # postId, reason, moderatorId
│   └── CommunityMetrics                    # groupId, members, posts, engagement
│
├── Support & Contact
│   ├── SupportTicket                       # userId, subject, description, status, priority
│   ├── ContactMessage                      # name, email, subject, message
│   └── NewsletterSubscriber                # email, status, source
│
├── Business
│   ├── JobApplication                      # name, email, position, resume
│   ├── Consultation                        # name, email, topic, scheduledAt
│   └── WebinarRegistration                 # userId, webinarId, email
│
├── User Features
│   ├── UserFavorites                       # userId, agentId, type
│   ├── LabExperiment                       # userId, name, config, results
│   └── Debate                              # userId, topic, participants, messages
│
└── Connection: DATABASE_URL env variable
    Provider: postgresql
    ORM: Prisma Client (backend/lib/prisma.js)
```

---

## Provider Cascade + Tool Calling System

```
PROVIDER CASCADE (chat-stream/route.ts)
│
├── 1. Anthropic (PRIMARY) ⚡ TOOL CALLING ENABLED
│   ├── claude-sonnet-4-20250514
│   ├── claude-3-5-sonnet-20241022
│   └── claude-3-5-haiku-20241022
│   ├── Max tokens: 8,192
│   └── Tool format: { name, input_schema } → tool_use content blocks
│
├── 2. OpenAI (fallback) ⚡ TOOL CALLING ENABLED
│   ├── gpt-4o
│   ├── gpt-4o-mini
│   └── gpt-4-turbo
│   ├── Max tokens: 16,384
│   ├── Backup API key support
│   └── Tool format: { type: "function", function: {name, parameters} } → tool_calls delta
│
├── 3. Mistral (fallback, text only)
│   ├── mistral-large-latest
│   ├── mistral-small-latest
│   └── codestral-latest
│   └── Max tokens: 16,384
│
├── 4. xAI (fallback, text only)
│   ├── grok-2-latest
│   └── grok-3-mini-fast
│   └── Max tokens: 32,768
│
├── 5. Groq (fallback, text only)
│   ├── llama-3.3-70b-versatile
│   └── llama-3.1-8b-instant
│   └── Max tokens: 8,192
│
└── 6. Cerebras (fallback, text only)
    ├── llama-3.3-70b
    └── llama3.1-8b
    └── Max tokens: 8,192

CASCADE BEHAVIOR:
  - Always starts from Anthropic, cascades down on failure
  - If provider hits token limit mid-response, next provider continues seamlessly
  - Failed models cached for 5 minutes (prevents repeated failures)
  - NEVER returns error until ALL providers exhausted
  - Default maxTokens: 4,096 (from frontend)

TOOL CALLING FLOW:
  1. User sends message → route.ts builds messages + tool definitions
  2. LLM receives tools via API parameter (not system prompt)
  3. LLM decides to call tool → returns tool_use/tool_calls block
  4. route.ts calls backend POST /api/agents/tools/execute (passes userId + agentId)
  5. Backend agent-tools-service.js runs the actual function
  6. Result fed back to LLM as tool_result message
  7. LLM writes final response incorporating tool data
  8. Max 3 tool rounds per request (prevents infinite loops)
  9. Consecutive tool failures tracked — after 2 failures of same tool, LLM told to stop retrying
  10. Frontend just renders — zero tool routing logic
  11. Tool call limits: generate_image(3), generate_video(2), create_file(3), read_file(3), list_files(3)
  12. Tool notification tokens (🔧 *Using tool...*) cleaned from display by cleanRoleplayActions()

AVAILABLE TOOLS (tool-definitions.ts → backend agent-tools-service.js):
  ├── Core
  │   ├── web_search         → DuckDuckGo/SerpAPI search
  │   ├── fetch_url          → Fetch & extract webpage content
  │   ├── execute_code       → Sandboxed JS/TS/Python/Bash execution
  │   ├── calculate          → Math expression evaluation
  │   └── get_current_time   → Current date/time with timezone
  │
  ├── File Operations (12 tools)
  │   ├── create_file        → Create file (DB + S3)
  │   ├── read_file          → Read file contents
  │   ├── modify_file        → Edit/append file
  │   ├── delete_file        → Delete file
  │   ├── list_files         → List directory contents
  │   ├── move_file          → Move/relocate file
  │   ├── copy_file          → Duplicate file
  │   ├── rename_file        → Rename file
  │   ├── create_folder      → Create directory
  │   ├── list_folders        → List directories
  │   ├── zip_files          → Compress files to ZIP
  │   └── unzip_files        → Extract ZIP archive
  │
  ├── Image Processing (11 consolidated tools → image-processing-service.js)
  │   ├── image_create       → Blank, gradient, pattern, placeholder, SVG, text, sprite sheet
  │   ├── image_transform    → Resize, crop, rotate, flip, extend, trim
  │   ├── image_convert      → Format, compress, responsive, thumbnail, auto-orient
  │   ├── image_compose      → Text overlay, watermark, composite, merge, collage, shadow
  │   ├── image_filter       → 25+ filters pipeline (blur, sepia, noise, vintage, emboss, etc.)
  │   ├── image_analyze      → Metadata, stats, validate, hash, colors, histogram, EXIF, corruption, phash, similarity
  │   ├── image_batch        → Bulk pipeline across multiple files
  │   ├── image_background   → Background remove/replace/blur (AI segmentation)
  │   ├── image_face         → Face detect/blur/crop/landmarks (AI vision)
  │   ├── image_export       → ASCII art, base64, data URL, raw pixels
  │   └── image_ai           → AI describe/analyze/OCR/compare/classify/QA
  │
  ├── AI Image (legacy, kept separate)
  │   ├── generate_image     → DALL-E 3 image generation
  │   └── ocr_image          → Tesseract text extraction
  │
  ├── Document Processing
  │   ├── parse_pdf          → Extract PDF content
  │   ├── parse_docx         → Extract DOCX content
  │   ├── parse_csv          → Parse CSV data
  │   └── extract_text       → Generic text extraction
  │
  ├── Code Operations
  │   ├── analyze_code       → AST analysis (Tree-sitter)
  │   └── format_code        → Code formatting (Prettier)
  │
  └── Media
      ├── generate_video     → AI video generation
      ├── convert_video      → Video format conversion
      ├── trim_video         → Video trimming
      ├── extract_frames     → Frame extraction
      ├── transcribe_audio   → Audio transcription (Whisper)
      └── convert_audio      → Audio format conversion
```

---

## Code Execution & Language Support

### execute_code Tool — Full Stack

The `execute_code` tool follows the standard tool calling rule:

```
Backend defines tools → LLM decides which to use → Backend executes → Results sent to frontend
```

**Frontend (tool-definitions.ts):**

```
execute_code input_schema:
  ├── code: string (required)      — The code to execute
  └── language: enum               — 'javascript' | 'typescript' | 'python' | 'bash'
```

**Backend (agent-tools.js → code-execution-service.js):**

```
EXECUTORS map:
  ├── javascript  → writes .js file → runs `node <file>`
  ├── typescript  → writes .ts file → runs `npx tsx <file>`
  ├── python      → writes .py file → runs `python3 <file>`
  └── bash        → writes .sh file → runs `bash <file>`
```

**Security:** All code runs in a sandboxed temp directory with:

- 30-second execution timeout
- Resource limits (memory/CPU)
- Blocked dangerous commands
- Temp directory cleanup after execution

### Canvas Build — Multi-Language IDE

The canvas-build system (see `canvas-build/ARCHITECTURE.md`) supports 25 file languages for its in-chat IDE. Key files:

| File                         | Purpose                  | Languages Supported               |
| ---------------------------- | ------------------------ | --------------------------------- |
| `canvas-types.ts`            | `FileLanguage` type      | 25 languages + 37 extensions      |
| `canvas-templates.ts`        | AI prompt templates      | 24 templates across 13 categories |
| `canvas-tool-definitions.js` | 13 canvas tools          | Multi-language system prompt      |
| `canvas-tool-executor.js`    | Tool execution engine    | Detects all language file types   |
| `DiffViewer.tsx`             | Diff viewer highlighting | 27+ extension mappings            |

### Canvas App — Standalone IDE

The standalone canvas-app (`/canvas-app/`) supports 9 target languages:

| Language   | Templates | Prompt Additions | Monaco Detection |
| ---------- | --------- | ---------------- | ---------------- |
| JavaScript | 1         | ✅               | ✅               |
| TypeScript | 1         | ✅               | ✅               |
| Python     | 2         | ✅               | ✅               |
| PHP        | 2         | ✅               | ✅               |
| Go         | 3         | ✅               | ✅               |
| Java       | 2         | ✅               | ✅               |
| Bash       | 2         | ✅               | ✅               |
| C          | 2         | ✅               | ✅               |
| C++        | 2         | ✅               | ✅               |

---

## Environment Variables

```
Backend (.env):
  DATABASE_URL              # PostgreSQL connection string
  REDIS_URL                 # Redis connection (caching + rate limits)
  ALLOWED_ORIGINS           # CORS origins
  OPENAI_API_KEY            # OpenAI API key
  OPENAI_API_KEY_BACKUP     # OpenAI backup key
  ANTHROPIC_API_KEY          # Anthropic API key
  MISTRAL_API_KEY            # Mistral API key
  XAI_API_KEY                # xAI API key
  GROQ_API_KEY               # Groq API key
  CEREBRAS_API_KEY           # Cerebras API key
  STRIPE_SECRET_KEY          # Stripe secret
  STRIPE_WEBHOOK_SECRET      # Stripe webhook
  AWS_ACCESS_KEY_ID          # AWS (S3, Secrets Manager)
  AWS_SECRET_ACCESS_KEY
  AWS_REGION
  JWT_SECRET                 # JWT signing

Frontend (.env.local):
  NEXT_PUBLIC_API_URL        # Backend API URL
  NEXT_PUBLIC_SOCKET_URL     # Socket.io URL
  NEXT_PUBLIC_STRIPE_KEY     # Stripe publishable key
  BACKEND_API_URL            # Backend internal URL (for API routes)
  OPENAI_API_KEY             # (duplicated for Next.js API routes)
  ANTHROPIC_API_KEY
  MISTRAL_API_KEY
  XAI_API_KEY
  GROQ_API_KEY
  CEREBRAS_API_KEY
```

---

## Infrastructure

```
Production Server: ubuntu@47.130.228.100
├── PM2 Process Manager
│   ├── shiny-frontend (Next.js, port 3100)
│   └── shiny-backend  (Express, port 3005)
├── NGINX Reverse Proxy
│   └── onelastai.co -> frontend:3100 + /api -> backend:3005
├── PostgreSQL Database
├── Redis Cache
└── S3 (file storage, canvas assets)
```

---

## Implementation Progress

### ✅ Phase 1 — Tool Calling Refactor (Complete)

| What                                             | Status  | Details                                                                   |
| ------------------------------------------------ | ------- | ------------------------------------------------------------------------- |
| `route.ts` — Provider cascade + tool calling     | ✅ Done | Anthropic primary, 6 fallbacks, 3 tool rounds max, failure tracking       |
| `tool-definitions.ts` — TOOL_DEFINITIONS array   | ✅ Done | 19 tools with `input_schema` (Anthropic format)                           |
| Backend `agent-tools.js` — AVAILABLE_TOOLS       | ✅ Done | Mirrors frontend definitions                                              |
| Backend `agent-tools-service.js` — executeTool() | ✅ Done | 4,410 lines — actual tool execution engine                                |
| Backend `code-execution-service.js` — EXECUTORS  | ✅ Done | JavaScript, TypeScript, Python, Bash sandboxed execution                  |
| SSE streaming protocol                           | ✅ Done | `{ token }`, `{ tool_start }`, `{ tool_result }`, `{ done }`, `{ error }` |
| Frontend renders only — zero tool routing        | ✅ Done | Was: frontend decided tool usage. Now: LLM decides                        |

### ✅ Phase 2 — execute_code Language Expansion (Complete)

| What                                                  | Status    | Details                                                                                     |
| ----------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------- |
| `tool-definitions.ts` execute_code enum               | ✅ Done   | Expanded from `['javascript', 'python']` → `['javascript', 'typescript', 'python', 'bash']` |
| `agent-tools.js` execute_code description + enum      | ✅ Done   | Explicit enum matching backend EXECUTORS                                                    |
| `code-execution-service.js` already supported 4 langs | ✅ Was OK | EXECUTORS: javascript, typescript, python, bash                                             |
| `docs/backend/AGENTS.md` — tool list updated          | ✅ Done   | Full tool list with correct descriptions                                                    |

### ✅ Canvas Build — Multi-Language IDE (Complete)

See `canvas-build/ARCHITECTURE.md` for full details:

- 25 `FileLanguage` values with 37 file extensions
- 24 AI templates across 13 categories (web + programming languages)
- Multi-language system prompt, diff viewer, Monaco editor mapping

### ✅ Canvas App — Standalone IDE (Complete)

See `canvas-app/ARCHITECTURE.md` for full details:

- 40+ `ProgrammingLanguage` values
- 9 languages in picker with templates
- Tool calling via shared `/api/canvas/agent-stream` endpoint
- Dead code removed (agentProcessor.ts, anthropicService.ts)

### ✅ Phase 3 — File/Folder Tools Wiring (Complete)

| What                                              | Status    | Details                                                                                |
| ------------------------------------------------- | --------- | -------------------------------------------------------------------------------------- |
| `tool-definitions.ts` — 7 file/folder tools added | ✅ Done   | move_file, copy_file, rename_file, create_folder, list_folders, zip_files, unzip_files |
| `agent-tools.js` — 3 missing definitions added    | ✅ Done   | rename_file, create_folder, list_folders (executor already had them)                   |
| `agent-tools-service.js` — already complete       | ✅ Was OK | All 12 file/folder cases already handled                                               |
| Tool count: 12 → 19 in `tool-definitions.ts`      | ✅ Done   | 5 file tools → 12 file tools, full parity with backend                                 |
| Tool count: 37 → 40 in `agent-tools.js`           | ✅ Done   | Added 3 definitions that executor already supported                                    |
| Canvas shared backend — 2 tools added             | ✅ Done   | canvas_file_copy + canvas_list_directory (13 → 15 tools)                               |

### ✅ Phase 4 — Image Processing Consolidation (Complete)

| What                                                                                                      | Status  | Details                                                                         |
| --------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------- |
| `image-processing-service.js` created                                                                     | ✅ Done | ~2,900 lines — 11 consolidated image tools with shared helpers                  |
| `image_create` — blank, gradient, pattern, placeholder, SVG, text, sprite                                 | ✅ Done | 7 actions, sprite_sheet builds grid/strip from multiple inputs                  |
| `image_transform` — resize, crop, rotate, flip, extend, trim                                              | ✅ Done | Smart crop (attention/entropy), percentage resize, EXIF rotation                |
| `image_convert` — format, compress, responsive, thumbnail, auto_orient                                    | ✅ Done | 7 formats, size-target compression, responsive, EXIF auto-orientation           |
| `image_compose` — text overlay, watermark, composite, merge, collage, shadow                              | ✅ Done | 6 actions, tiled watermarks, blend modes, drop shadow with blur+offset          |
| `image_filter` — 25+ filters pipeline                                                                     | ✅ Done | + noise, vintage (preset), warm, cool, emboss, edge_detect                      |
| `image_analyze` — metadata, stats, validate, hash, colors, histogram, exif, corruption, phash, similarity | ✅ Done | 10 actions, full EXIF read, integrity check, perceptual hash, image comparison  |
| `image_batch` — bulk pipeline                                                                             | ✅ Done | Chain operations across multiple files, fail-safe/stop modes                    |
| `image_background` — remove, replace, blur                                                                | ✅ Done | AI segmentation via @imgly or Sharp color-threshold fallback, portrait blur     |
| `image_face` — detect, blur_faces, crop_face, landmarks, count                                            | ✅ Done | AI vision (GPT-4o/Claude/Gemini) — no local models, bounding box ops            |
| `image_export` — ascii, base64, data_url, raw_pixels                                                      | ✅ Done | Convert images to non-image formats: ASCII art, encoded strings, raw pixel data |
| `image_ai` — describe, analyze, extract_text, compare, classify, qa                                       | ✅ Done | Multi-provider vision (OpenAI→Anthropic→Gemini), 6 actions, zero new deps       |
| `agent-tools-service.js` — dispatch wired                                                                 | ✅ Done | 11 new cases + legacy cases kept for backward compat                            |
| `agent-tools.js` — 11 new tool definitions                                                                | ✅ Done | Replaced 4 fragmented tools with 11 consolidated, mediaTools updated            |
| `tool-definitions.ts` — 11 new tool definitions                                                           | ✅ Done | Full input_schema with action enums and options descriptions                    |
| `mediaTools` array updated                                                                                | ✅ Done | 11 image tools + generate_image + ocr_image, all agents get full access         |
| `generate_image` + `ocr_image` kept                                                                       | ✅ Done | AI-powered tools stay separate (DALL-E, Tesseract)                              |

### ✅ Phase 5 — Critical Tool Calling & Rendering Fixes (Complete)

| What                                                    | Status  | Details                                                                         |
| ------------------------------------------------------- | ------- | ------------------------------------------------------------------------------- |
| `schema.prisma` — AgentFile FK made optional            | ✅ Done | `agentId String?` + `agent Agent?` — was causing FK violation on create_file    |
| `route.ts` — agentId passed through tool chain          | ✅ Done | `executeToolCall(name, input, userId, agentId)` — files linked to correct agent |
| `route.ts` — MAX_TOOL_ROUNDS reduced 5→3               | ✅ Done | Prevents 23-minute wait when tools fail persistently                            |
| `route.ts` — Consecutive tool failure tracking          | ✅ Done | `toolFailureCounts{}` — after 2 failures, LLM told to stop retrying            |
| `route.ts` — Tool call limits expanded                  | ✅ Done | create_file(3), read_file(3), list_files(3) added to TOOL_CALL_LIMITS          |
| `tool-definitions.ts` — executeToolCall accepts agentId | ✅ Done | 4th param `agentId?: string` passed to backend                                 |
| `agent-tools-service.js` — createFile default null      | ✅ Done | `agentId = null` instead of `agentId = 'general'` (no FK violation)            |
| `models/index.js` — $or query support                   | ✅ Done | AgentFileAdapter.findOne() + findOneAndUpdate() handle Mongo $or → Prisma OR   |
| `models/index.js` — convertMongoToPrisma $or/$and       | ✅ Done | Global query converter now handles $or and $and operators                       |
| `UniversalAgentChat.tsx` — Tool token cleanup            | ✅ Done | Strips 🔧 *Using tool...* notifications from displayed content                 |

**Root Cause Analysis:**
1. **create_file never worked** — `AgentFile.agentId` had FK constraint to `Agent.agentId`, default was `'general'` which doesn't exist in Agent table
2. **23-minute responses** — Tool failure caused model to retry 5 rounds × multiple models × 6 providers. Each round streamed "Let me try again" text
3. **Broken markdown** — Multiple providers streaming overlapping retry text + tool emojis created a mess that looked like raw markdown

### ⬜ What's Next

- [ ] Add tool calling support to Mistral, xAI, Groq, Cerebras providers (currently text-only fallbacks)
- [ ] Extract `UniversalAgentChat.tsx` monolith (3,370 lines) into sub-components
- [ ] Add Go/Java/PHP/C/C++/Rust support to `code-execution-service.js` EXECUTORS
- [ ] Voice chat tool calling integration (currently text-only)
- [ ] Canvas-build: extract CanvasPage.tsx monolith (3,494 lines)
- [ ] Canvas-build: remove legacy dead code (processAgentResponse, AgentBridgeAction types)
- [ ] Canvas-app: add Ruby/Rust to language picker
