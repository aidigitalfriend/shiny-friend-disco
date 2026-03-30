# Universal Chat — Frontend & Backend Documentation

> **App Name**: Universal Chat  
> **Backend Port**: 3008  
> **Frontend**: Part of `frontend/` (Next.js) at `components/universal-chat/`  
> **Domain**: onelastai.co (main platform)  
> **PM2 Process**: universal-chat-backend  
> **Database**: PostgreSQL via Prisma ORM  
> **Runtime**: Node.js (ESM) + Express + Socket.IO

---

## Table of Contents

1. [Overview](#1-overview)
2. [Complete File Tree](#2-complete-file-tree)
3. [Backend Details](#3-backend-details)
4. [Frontend Details](#4-frontend-details)
5. [Database Models](#5-database-models)
6. [API Endpoints](#6-api-endpoints)
7. [Services & Tools](#7-services--tools)
8. [Environment Variables](#8-environment-variables)
9. [Configuration](#9-configuration)

---

## 1. Overview

Universal Chat is the main AI chat backend for the One Last AI platform. It powers the primary chat experience at onelastai.co with 18 specialized AI agents, each with distinct personality prompts, a multi-agent orchestrator, RAG engine, LangChain/LangGraph integration, marketplace plugin system, gamification, Stripe billing for per-agent subscriptions, admin dashboard, and community features.

**Key Features:**
- **18 AI Agents** with personality system and strict prompts
- **Multi-agent Orchestrator**: Coordinates specialist agents
- **RAG Engine**: Retrieval-Augmented Generation with embeddings
- **LangChain/LangGraph**: Advanced AI chain and graph workflows
- **Code Agents**: Generation, refactoring, debugging, testing, filesystem, documentation, UI agents
- **Plugin SDK**: Marketplace plugin system for extensibility
- **Permission System**: Role-based access control
- **Gamification**: Points, achievements, leaderboards
- **Stripe Billing**: 18 agent products × 4 billing cycles (daily/weekly/monthly/yearly)
- **Admin Dashboard**: Analytics, user management, system monitoring
- **Media Generation**: DALL-E, Sharp, RunwayML, fal.ai
- **Favorites & Newsletter**: Content bookmarking, email subscriptions
- **Careers & Webinars**: Job applications, webinar registrations

---

## 2. Complete File Tree

### Backend (`backend/universal-chat-backend/`)

```
backend/universal-chat-backend/
├── server.js                          # Main Express server (1161+ lines, port 3008)
├── package.json                       # Dependencies & scripts
├── .env                               # Environment variables (60+ vars)
│
├── prisma/
│   └── schema.prisma                  # Database schema (57 models)
│
├── models/
│   ├── index.js                       # Model barrel export
│   ├── User.js                        # User model helpers
│   ├── Analytics.js                   # Analytics model
│   ├── AgentFile.js                   # Agent file storage
│   ├── AgentMemory.js                 # Agent memory model
│   ├── ChatFeedback.js                # Chat feedback/ratings
│   ├── ChatQuickAction.js             # Quick action shortcuts
│   ├── ChatSession.js                 # Chat session model
│   ├── ChatSettings.js                # Per-user chat settings
│   ├── Transaction.js                 # Financial transactions
│   ├── JobApplication.js              # Job application model
│   ├── WebinarRegistration.js         # Webinar registration model
│   └── UserFavorites.js               # User favorites model
│
├── lib/
│   ├── prisma.js                      # Prisma client singleton
│   ├── cache.js                       # Redis/in-memory cache + rate limiters
│   ├── auth-middleware.js             # JWT authentication middleware
│   ├── tracking-middleware.js         # Visitor/pageview/API tracking
│   ├── plan-middleware.js             # Subscription plan enforcement
│   ├── validation-utils.js            # Input validation helpers
│   ├── source-utils.js                # Source identification utils
│   ├── analytics-tracker.js           # Analytics event tracker
│   ├── agent-intelligence-service.js  # Agent intelligence + Socket.IO bridge
│   ├── agent-memory-service.js        # Agent long-term memory
│   ├── agent-tools-service.js         # Agent tool routing
│   ├── agent-strict-prompts.js        # 18 agent personality prompts
│   ├── personality-integration.js     # Personality system integration
│   ├── image-processing-service.js    # Sharp image processing
│   ├── video-processing-service.js    # Video generation
│   ├── archive-processing-service.js  # Archive processing
│   ├── web-frontend-service.js        # Web component generation
│   ├── web-dev-tools-service.js       # Dev tools
│   ├── azure-vision-service.js        # Azure Computer Vision
│   ├── job-queue.js                   # BullMQ job queue
│   └── job-workers.js                 # BullMQ workers
│
├── routes/
│   ├── api-router.js                  # Central API router (mounts all routes)
│   │
│   │ — Chat & Studio —
│   ├── chat.js                        # /api/chat/* (messages, history)
│   ├── chat-sessions.js               # /api/chat/sessions/* (CRUD)
│   ├── studio.js                      # /api/studio/* (studio chat endpoint)
│   ├── agent-chat-stream.js           # /api/agent/chat-stream (SSE)
│   ├── agent-search.js                # /api/agent/search
│   │
│   │ — Agent System —
│   ├── agents.js                      # /api/agents/* (agent CRUD)
│   ├── agent-system-routes.js         # /api/agent-system/* (system management)
│   ├── agent-performance.js           # /api/agent/performance/*
│   │
│   │ — AI Core —
│   ├── ai-core-routes.js             # /api/ai-core/* (core AI operations)
│   │
│   │ — Media —
│   ├── media-routes.js                # /api/media/* (image/video gen)
│   ├── video-router.js                # /api/video/* (video operations)
│   ├── uploads.js                     # /api/uploads/* (file upload)
│   │
│   │ — Billing & Commerce —
│   ├── billing.js                     # /api/billing/* (billing management)
│   ├── stripe-routes.js               # /api/stripe/* (Stripe integration)
│   ├── agentSubscriptions.js          # /api/subscriptions/* (plans)
│   │
│   │ — User —
│   ├── user-preferences.js            # /api/user/preferences/*
│   ├── user-memory.js                 # /api/user/memory/*
│   ├── favorites.js                   # /api/favorites/*
│   │
│   │ — Analytics & Admin —
│   ├── analytics.js                   # /api/analytics/*
│   ├── admin-dashboard.js             # /api/admin/dashboard/*
│   ├── admin-analytics.js             # /api/admin/analytics/*
│   │
│   │ — Community & Content —
│   ├── gamification.js                # /api/gamification/*
│   ├── marketplace-routes.js          # /api/marketplace/*
│   ├── newsletter.js                  # /api/newsletter/*
│   ├── careers.js                     # /api/careers/*
│   ├── webinars.js                    # /api/webinars/*
│   └── jobs.js                        # /api/jobs/*
│
├── services/
│   │ — Agent Services —
│   ├── orchestrator.js                # Multi-agent orchestrator
│   ├── code-generation-agent.js       # Code generation specialist
│   ├── refactor-agent.js              # Code refactoring agent
│   ├── debug-agent.js                 # Debugging agent
│   ├── test-agent.js                  # Test writing agent
│   ├── filesystem-agent.js            # File system agent
│   ├── documentation-agent.js         # Documentation agent
│   ├── ui-agent.js                    # UI/frontend agent
│   │
│   │ — AI Services —
│   ├── rag-engine.js                  # RAG (Retrieval-Augmented Generation)
│   ├── langchain-service.js           # LangChain integration
│   ├── langgraph-service.js           # LangGraph workflow integration
│   │
│   │ — Platform Services —
│   ├── plugin-sdk.js                  # Marketplace plugin SDK
│   ├── permission-system.js           # Role-based permissions
│   ├── sandbox-loader.js              # Sandbox code loader
│   ├── media-service.js               # Media generation orchestration
│   ├── email.js                       # SMTP email service
│   └── subscription-cron.js           # Subscription expiration cron
│
└── sandbox-container/
    ├── sandbox-server.js              # Sandboxed code execution
    └── Dockerfile                     # Sandbox Docker image
```

### Frontend (`frontend/components/universal-chat/`)

```
frontend/components/universal-chat/
├── App.tsx                            # Main chat app component
├── ARCHITECTURE.md                    # Architecture documentation
├── README.md                          # Component documentation
├── types.ts                           # TypeScript type definitions
├── constants.tsx                      # Constants and config
│
├── UniversalAgentChat.tsx             # Agent chat interface
├── EnhancedChatLayout.tsx             # Multi-panel chat layout
├── ChatRightPanel.tsx                 # Right panel (canvas toggle, settings)
├── ChatSessionSidebar.tsx             # Session list sidebar
├── ChatSettingsPanel.tsx              # Chat settings UI
├── QuickActionsPanel.tsx              # Quick action shortcuts
├── FilePreviewPanel.tsx               # File preview panel
├── RealtimeVoiceChat.tsx              # Voice input/output
├── ThemeContext.tsx                    # Theme provider (dark/light)
│
├── components/
│   ├── ChatBox.tsx                    # Main chat input/output box
│   ├── CanvasAppDrawer.tsx            # Canvas app drawer
│   ├── Header.tsx                     # App header
│   ├── Footer.tsx                     # App footer
│   ├── Sidebar.tsx                    # Main sidebar
│   ├── NavigationDrawer.tsx           # Navigation drawer
│   ├── SettingsPanel.tsx              # Settings panel
│   └── Overlay.tsx                    # Modal overlay
│
├── services/
│   ├── chatService.ts                 # Chat API client
│   └── geminiService.ts              # Gemini-specific client
│
└── canvas-build/
    ├── CanvasMode.tsx                 # Canvas mode entry
    ├── ARCHITECTURE.md                # Canvas architecture docs
    ├── README.md                      # Canvas component docs
    │
    ├── components/
    │   ├── CanvasPage.tsx             # Main canvas page
    │   ├── ProjectFileTree.tsx        # File tree
    │   ├── TerminalPanel.tsx          # Terminal
    │   ├── BuildPipelinePanel.tsx     # Build pipeline
    │   ├── DeploymentPanel.tsx        # Deployment
    │   ├── DeployCredentialsPanel.tsx # Credentials
    │   ├── SearchPanel.tsx            # Code search
    │   ├── ApprovalModal.tsx          # Approval modal
    │   ├── DiffViewer.tsx             # Diff viewer
    │   └── ToastContainer.tsx         # Toasts
    │
    ├── hooks/
    │   ├── useCanvasAgent.ts          # Canvas agent hook
    │   ├── useCanvasProjects.ts       # Projects hook
    │   ├── useCanvasBuildPipeline.ts  # Build pipeline hook
    │   ├── useDeployment.ts           # Deployment hook
    │   ├── useEditorBridge.ts         # Editor bridge hook
    │   ├── useEditorStateSync.ts      # Editor state sync
    │   └── README.md
    │
    └── types/
        ├── canvas-agent-protocol.ts   # Agent protocol types
        └── canvas-types.ts            # Canvas types
```

---

## 3. Backend Details

### 3.1 Server Architecture

- **Framework**: Express.js with ESM modules
- **HTTP Server**: Node.js `createServer` wrapping Express
- **WebSocket**: Socket.IO for real-time chat
- **Process Manager**: PM2

### 3.2 Middleware Stack

1. **helmet()** — Security headers
2. **cors()** — CORS with `ALLOWED_ORIGINS`
3. **express.json({ limit: '10mb' })** — JSON body parser
4. **cookieParser()** — Cookie parsing
5. **initializeTracking** — Tracking init
6. **trackVisitorMiddleware** — Visitor fingerprinting
7. **trackPageViewMiddleware** — Page views
8. **trackApiMiddleware** — API tracking
9. **Per-route rate limiters** — apiLimiter from `lib/cache.js`

### 3.3 Agent Personality System (lib/agent-strict-prompts.js)

18 specialized AI agents with distinct personality prompts:

Each agent has:
- Unique name & avatar
- System prompt defining expertise
- Behavioral constraints
- Response formatting rules
- Domain-specific knowledge

### 3.4 Multi-Agent Orchestrator (services/orchestrator.js)

Coordinates multiple specialist agents:
1. Analyzes user intent
2. Routes to appropriate specialist(s)
3. Aggregates responses
4. Manages agent state and memory

### 3.5 Code Agent System

7 specialized code agents:

| Agent | File | Specialty |
|-------|------|-----------|
| Code Generator | `code-generation-agent.js` | Write new code from requirements |
| Refactorer | `refactor-agent.js` | Improve existing code structure |
| Debugger | `debug-agent.js` | Find and fix bugs |
| Tester | `test-agent.js` | Generate unit/integration tests |
| Filesystem | `filesystem-agent.js` | File operations and management |
| Documenter | `documentation-agent.js` | Generate docs and comments |
| UI Agent | `ui-agent.js` | Frontend/UI code generation |

### 3.6 RAG Engine (services/rag-engine.js)

Retrieval-Augmented Generation:
- Document embedding and indexing
- Semantic search across user content
- Context injection into agent prompts
- Vector similarity scoring

### 3.7 LangChain/LangGraph

- **LangChain** (`services/langchain-service.js`): Chain-based AI workflows, tool integration
- **LangGraph** (`services/langgraph-service.js`): Graph-based agent workflows, state machines

### 3.8 Plugin SDK (services/plugin-sdk.js)

Marketplace plugin system:
- Plugin registration and lifecycle
- API endpoint injection
- Permission-scoped access
- Configuration management

### 3.9 Permission System (services/permission-system.js)

Role-based access control:
- Admin, moderator, user, guest roles
- Feature-level permissions
- Agent access control per subscription tier

---

## 4. Frontend Details

### 4.1 Integration Point

Universal Chat frontend lives in `frontend/components/universal-chat/` and is rendered at the main platform route. The main entry is `App.tsx` which provides the full chat experience.

### 4.2 Key Components

| Component | Purpose |
|-----------|---------|
| `App.tsx` | Root chat application |
| `UniversalAgentChat.tsx` | Agent chat with model/agent selection |
| `EnhancedChatLayout.tsx` | Multi-panel layout (sidebar + chat + right panel) |
| `ChatRightPanel.tsx` | Canvas mode, settings, file preview |
| `ChatSessionSidebar.tsx` | Chat session list and management |
| `ChatSettingsPanel.tsx` | Chat preferences and model config |
| `RealtimeVoiceChat.tsx` | Web Speech API voice input |
| `QuickActionsPanel.tsx` | Quick action shortcuts |
| `ChatBox.tsx` | Main chat input with file upload, speech, send |
| `CanvasAppDrawer.tsx` | Canvas app integration drawer |

### 4.3 Services

| Service | Purpose |
|---------|---------|
| `chatService.ts` | Chat API client (`POST /api/studio/chat`) |
| `geminiService.ts` | Gemini-specific API integration |

### 4.4 Canvas Build Integration

The `canvas-build/` subdirectory provides the full canvas IDE experience within the chat UI, with same components as the standalone canvas-build frontend.

---

## 5. Database Models

**ORM**: Prisma  
**Database**: PostgreSQL (shared RDS)  
**Schema**: `backend/universal-chat-backend/prisma/schema.prisma`  
**Total Models**: 57 (shared platform schema)

### Model Categories

| Category | Models |
|----------|--------|
| **User & Auth** | User, Session, AuthLockout, UserSecurity, UserPreferences, UserEvent, UserMemoryProfile |
| **Chat** | ChatSession, ChatMessage, ChatSettings, ChatFeedback, ChatQuickAction, ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject, ChatAnalyticsInteraction |
| **Agents** | Agent, AgentFile, AgentMemory, AgentPersonalization, AgentSubscription |
| **Canvas** | CanvasProject, CanvasBuildProject, CanvasBuild, CanvasDeployment, CanvasDeployCredential, CanvasAsset, CanvasTemplate, CanvasErrorGroup, CanvasMonitoringLog |
| **Analytics** | AnalyticsEvent, ApiUsage, ToolUsage |
| **Platform** | AppHostingPlan, AppUsageRecord, Transaction, Visitor, PageView |
| **Community** | CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityContent, CommunityMetrics, CommunityModeration, CommunitySuggestion |
| **Other** | Consultation, ContactMessage, Debate, JobApplication, LabExperiment, NewsletterSubscriber, SupportTicket, WebinarRegistration, UserFavorites |

---

## 6. API Endpoints

**Base URL**: `http://localhost:3008/api`

### Health & Meta

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/version` | API version |
| POST | `/cookie-consent` | Save consent |
| GET | `/cookie-consent` | Get consent |
| GET | `/agent/prompts` | Get all agent personality prompts |

### Chat (`/api/chat/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/chat/sessions` | List user's sessions |
| POST | `/chat/sessions` | Create session |
| GET | `/chat/sessions/:id` | Get session with messages |
| PUT | `/chat/sessions/:id` | Update session |
| DELETE | `/chat/sessions/:id` | Delete session |
| POST | `/chat/message` | Send message |
| GET | `/chat/history/:sessionId` | Message history |

### Studio (`/api/studio/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/studio/chat` | Main chat endpoint (SSE streaming) |

### Agent System

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/agent/chat-stream` | SSE agent stream |
| GET | `/agent/search` | Search agents |
| GET | `/agents` | List all agents |
| GET | `/agents/:id` | Get agent details |
| POST | `/agents` | Create agent |
| PUT | `/agents/:id` | Update agent |
| DELETE | `/agents/:id` | Delete agent |
| GET | `/agent-system/*` | Agent system management |
| GET | `/agent/performance/*` | Agent performance metrics |

### AI Core (`/api/ai-core/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai-core/generate` | AI text generation |
| POST | `/ai-core/embed` | Text embedding |
| POST | `/ai-core/analyze` | Content analysis |

### Media (`/api/media/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/media/generate-image` | Generate image (DALL-E) |
| POST | `/media/analyze-image` | Analyze image (Azure Vision) |
| POST | `/media/process-image` | Process image (Sharp) |

### Video (`/api/video/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/video/providers` | List video providers |
| POST | `/video/generate` | Generate video |
| GET | `/video/status/:id` | Generation status |

### Billing & Stripe

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/billing/*` | Billing management |
| POST | `/stripe/checkout` | Create Stripe checkout session |
| POST | `/stripe/webhook` | Stripe webhook handler |
| GET | `/stripe/subscription/:id` | Get subscription details |
| POST | `/stripe/cancel/:id` | Cancel subscription |
| GET | `/subscriptions/*` | Agent subscription management |

### User

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/user/preferences` | Get preferences |
| PUT | `/user/preferences` | Update preferences |
| GET | `/user/memory` | Get agent memory |
| POST | `/user/memory` | Save agent memory |
| GET | `/favorites` | Get user favorites |
| POST | `/favorites` | Add favorite |
| DELETE | `/favorites/:id` | Remove favorite |

### Gamification (`/api/gamification/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/gamification/points` | Get user points |
| GET | `/gamification/achievements` | Get achievements |
| GET | `/gamification/leaderboard` | Global leaderboard |
| POST | `/gamification/claim` | Claim reward |

### Marketplace (`/api/marketplace/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/marketplace/plugins` | List plugins |
| GET | `/marketplace/plugins/:id` | Get plugin details |
| POST | `/marketplace/plugins` | Submit plugin |
| POST | `/marketplace/plugins/:id/install` | Install plugin |

### Admin (`/api/admin/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/dashboard` | Admin dashboard data |
| GET | `/admin/dashboard/users` | User management |
| GET | `/admin/dashboard/agents` | Agent management |
| GET | `/admin/analytics` | Platform analytics |
| GET | `/admin/analytics/usage` | Usage analytics |
| GET | `/admin/analytics/revenue` | Revenue analytics |

### Community & Content

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/*` | Public analytics |
| POST | `/newsletter/subscribe` | Subscribe to newsletter |
| POST | `/newsletter/unsubscribe` | Unsubscribe |
| GET | `/careers` | List open positions |
| POST | `/careers/apply` | Submit application |
| GET | `/webinars` | List webinars |
| POST | `/webinars/register` | Register for webinar |
| GET | `/jobs` | Job listings |

### Uploads

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/uploads` | Upload file (multipart) |
| GET | `/uploads/:id` | Get uploaded file |

---

## 7. Services & Tools

### 7.1 AI Providers

Same 7-provider cascade: Mistral → xAI → OpenAI → Gemini → Cerebras → Groq

### 7.2 Agent Personality System

18 agents with strict personality prompts in `lib/agent-strict-prompts.js`. Each agent has unique expertise domains, communication style, and behavioral rules.

### 7.3 Specialist Agent Services

| Service | Purpose |
|---------|---------|
| `orchestrator.js` | Multi-agent coordination and task routing |
| `code-generation-agent.js` | Write new code from specifications |
| `refactor-agent.js` | Improve code structure and patterns |
| `debug-agent.js` | Bug detection and fixing |
| `test-agent.js` | Test generation (unit, integration, e2e) |
| `filesystem-agent.js` | File CRUD and project structure |
| `documentation-agent.js` | Generate docs, README, comments |
| `ui-agent.js` | Frontend component generation |

### 7.4 RAG Engine

- Document chunking and embedding
- Vector similarity search
- Context window management
- Source attribution

### 7.5 LangChain / LangGraph

- **LangChain**: Sequential chain workflows, tool use, memory management
- **LangGraph**: Stateful multi-step agent graphs, conditional branching

### 7.6 Stripe Billing

60+ environment variables for 18 agent products:

| Pattern | Example |
|---------|---------|
| `STRIPE_AGENT_{NAME}_PRODUCT` | Product ID per agent |
| `STRIPE_AGENT_{NAME}_DAILY` | Daily price ID |
| `STRIPE_AGENT_{NAME}_WEEKLY` | Weekly price ID |
| `STRIPE_AGENT_{NAME}_MONTHLY` | Monthly price ID |
| `STRIPE_AGENT_{NAME}_YEARLY` | Yearly price ID |

---

## 8. Environment Variables

### Core

| Variable | Purpose |
|----------|---------|
| `PORT` | Server port (default: 3008) |
| `NODE_ENV` | Environment |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret |
| `REDIS_URL` | Redis connection |
| `ALLOWED_ORIGINS` | CORS origins |

### AI Providers

| Variable | Purpose |
|----------|---------|
| `OPENAI_API_KEY` | OpenAI |
| `ANTHROPIC_API_KEY` | Anthropic |
| `GEMINI_API_KEY` | Google Gemini |
| `MISTRAL_API_KEY` | Mistral |
| `XAI_API_KEY` | xAI (Grok) |
| `GROQ_API_KEY` | Groq |
| `CEREBRAS_API_KEY` | Cerebras |

### AWS

| Variable | Purpose |
|----------|---------|
| `AWS_ACCESS_KEY_ID` | S3 access |
| `AWS_SECRET_ACCESS_KEY` | S3 secret |
| `AWS_REGION` | Region |
| `AWS_S3_BUCKET` | Bucket name |

### Email

| Variable | Purpose |
|----------|---------|
| `SMTP_HOST` | SMTP server |
| `SMTP_PORT` | SMTP port |
| `SMTP_USER` | Username |
| `SMTP_PASS` | Password |
| `SMTP_FROM` | Sender |

### Media

| Variable | Purpose |
|----------|---------|
| `RUNWAYML_API_KEY` | RunwayML |
| `FAL_API_KEY` | fal.ai |
| `AZURE_VISION_ENDPOINT` | Azure Vision |
| `AZURE_VISION_KEY` | Azure Vision key |

### Stripe (60+ vars)

| Variable | Purpose |
|----------|---------|
| `STRIPE_SECRET_KEY` | Stripe API key |
| `STRIPE_WEBHOOK_SECRET` | Webhook secret |
| `STRIPE_AGENT_*_PRODUCT` | Per-agent product IDs (×18) |
| `STRIPE_AGENT_*_DAILY` | Per-agent daily price (×18) |
| `STRIPE_AGENT_*_WEEKLY` | Per-agent weekly price (×18) |
| `STRIPE_AGENT_*_MONTHLY` | Per-agent monthly price (×18) |
| `STRIPE_AGENT_*_YEARLY` | Per-agent yearly price (×18) |

---

## 9. Configuration

### 9.1 PM2

```javascript
{
  name: 'universal-chat-backend',
  script: 'server.js',
  cwd: './backend/universal-chat-backend',
  env: { NODE_ENV: 'production', PORT: 3008 }
}
```

### 9.2 NGINX (onelastai.co)

```nginx
server {
    server_name onelastai.co www.onelastai.co;
    
    location /api/ {
        proxy_pass http://localhost:3008;
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:3008;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
    
    location / {
        proxy_pass http://localhost:3000; # Next.js frontend
    }
}
```

### 9.3 Chat Service Connection

Frontend `chatService.ts` connects to:
- **REST**: `POST /api/studio/chat` (SSE streaming)
- **Socket**: `ws://localhost:3008/socket.io/` (real-time events)

### 9.4 Agent Subscription Billing Flow

1. User selects agent → `/api/agents` lists available agents
2. User picks plan → `/api/stripe/checkout` creates Stripe session
3. Stripe webhook → `/api/stripe/webhook` activates subscription
4. Agent access checked via `plan-middleware.js` on each request
5. Expiration → `subscription-cron.js` deactivates expired plans

---

*Last updated: 2025*
