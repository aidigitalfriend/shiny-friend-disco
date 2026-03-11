# Universal Canvas — Frontend & Backend Documentation

> **App Name**: Universal Canvas  
> **Backend Port**: 3007  
> **Frontend**: Part of `frontend/components/universal-chat/universal-canvas/`  
> **Domain**: chat.onelastai.co (embedded panel)  
> **PM2 Process**: universal-canvas-backend  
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

Universal Canvas is the code generation and project building backend for the One Last AI platform. It powers the universal-canvas mode inside the universal chat interface, providing AI-driven code generation with SSE streaming, project management, build pipelines, deployment to multiple cloud providers, and a full workspace IDE experience.

**Key Features:**
- AI-powered code generation via SSE streaming (`/api/canvas/agent-stream`)
- Multi-file project management with file tree
- Build pipeline execution and tracking
- Deployment to Vercel, Netlify, Cloudflare, Railway, Render, GitHub Pages
- Video editor integration (RunwayML, fal.ai)
- Database management per project
- Error monitoring and logging
- Asset management (S3 upload/storage)
- Sandbox code execution (Docker containers)
- Billing and subscription management
- Workspace hosting with custom domains

---

## 2. Complete File Tree

```
backend/universal-canvas-backend/
├── server.js                          # Main Express server (port 3007)
├── package.json                       # Dependencies & scripts
├── .env                               # Environment variables
│
├── prisma/
│   └── schema.prisma                  # Database schema (57 models)
│
├── models/
│   ├── index.js                       # Model barrel export
│   ├── User.js                        # User model helpers
│   ├── Analytics.js                   # Analytics model
│   ├── AgentFile.js                   # Agent file storage model
│   └── Transaction.js                 # Financial transaction model
│
├── lib/
│   ├── prisma.js                      # Prisma client singleton
│   ├── cache.js                       # Redis/in-memory cache + rate limiters
│   ├── auth-middleware.js             # JWT authentication middleware
│   ├── tracking-middleware.js         # Visitor/pageview/API tracking
│   ├── plan-middleware.js             # Subscription plan enforcement
│   ├── source-utils.js                # Source identification utils
│   ├── analytics-tracker.js           # Analytics event tracker
│   ├── ai-canvas-provider.js          # AI provider abstraction (7 providers)
│   ├── canvas-orchestrator.js         # Multi-agent canvas orchestration
│   ├── canvas-tool-definitions.js     # 201+ tool definitions for LLM
│   ├── canvas-tool-executor.js        # Tool execution engine
│   ├── agent-intelligence-service.js  # Agent intelligence + Socket.IO bridge
│   ├── agent-tools-service.js         # Agent tool routing
│   ├── image-processing-service.js    # Sharp image processing
│   ├── video-processing-service.js    # Video generation (RunwayML, fal.ai)
│   ├── archive-processing-service.js  # Archive/export processing
│   ├── web-frontend-service.js        # Web component generation
│   ├── web-dev-tools-service.js       # Dev tools (lint, format, bundle)
│   ├── azure-vision-service.js        # Azure Computer Vision integration
│   ├── job-queue.js                   # BullMQ job queue setup
│   └── job-workers.js                 # BullMQ worker definitions
│
├── routes/
│   ├── api-router.js                  # Central API router (mounts all routes)
│   ├── canvas-routes.js               # /api/canvas/* (agent-stream SSE)
│   ├── canvas-project-routes.js       # /api/canvas-projects/* (CRUD)
│   ├── canvas-builder-routes.js       # /api/canvas-builder/* (project builder)
│   ├── canvas-builds-routes.js        # /api/builds/* (build management)
│   ├── canvas-deploy-routes.js        # /api/canvas/deploy/* (deployment)
│   ├── canvas-asset-routes.js         # /api/assets/* (asset management)
│   ├── canvas-video-editor-routes.js  # /api/video-editor/* (video ops)
│   ├── canvas-database-routes.js      # /api/database/* (project DB)
│   ├── canvas-monitoring-routes.js    # /api/monitoring/* (error tracking)
│   ├── canvas-agent-ops-routes.js     # /api/agent-ops/* (agent operations)
│   ├── editor-bridge-routes.js        # /api/editor/* (editor state sync)
│   ├── uploads.js                     # /api/uploads/* (file upload)
│   ├── apps-routes.js                 # /api/apps/* (hosted app CRUD)
│   ├── app-hosting-routes.js          # /api/apps/hosting/* (hosting mgmt)
│   ├── workspace-hosting-routes.js    # /api/workspace/* (workspace mgmt)
│   ├── sandbox-routes.js              # /api/sandbox/* (code sandbox)
│   ├── analytics.js                   # /api/analytics/* (usage data)
│   ├── billing.js                     # /api/billing/* (billing/payments)
│   ├── agentSubscriptions.js          # /api/subscriptions/* (plans)
│   └── user-preferences.js            # /api/user/preferences/*
│
├── services/
│   ├── email.js                       # SMTP email service
│   ├── editor-bridge.js               # Editor state bridge service
│   └── subscription-cron.js           # Subscription expiration cron
│
├── sandbox-container/
│   ├── sandbox-server.js              # Sandboxed code execution server
│   └── Dockerfile                     # Sandbox Docker image
│
└── uploads/                           # User file uploads directory
```

**Frontend (integrated in main frontend app):**
```
frontend/components/universal-chat/canvas-build/
├── CanvasMode.tsx                     # Canvas mode entry point
├── ARCHITECTURE.md                    # Architecture documentation
├── README.md                          # Component documentation
│
├── components/
│   ├── CanvasPage.tsx                 # Main canvas page layout
│   ├── ProjectFileTree.tsx            # File tree navigator
│   ├── TerminalPanel.tsx              # Integrated terminal
│   ├── BuildPipelinePanel.tsx         # Build pipeline UI
│   ├── DeploymentPanel.tsx            # Deployment configuration
│   ├── DeployCredentialsPanel.tsx     # Credential management
│   ├── SearchPanel.tsx                # Code search
│   ├── ApprovalModal.tsx              # Code change approval
│   ├── DiffViewer.tsx                 # Diff/merge viewer
│   └── ToastContainer.tsx             # Toast notifications
│
├── hooks/
│   ├── useCanvasAgent.ts              # Canvas agent connection hook
│   ├── useCanvasProjects.ts           # Project management hook
│   ├── useCanvasBuildPipeline.ts      # Build pipeline hook
│   ├── useDeployment.ts               # Deployment management hook
│   ├── useEditorBridge.ts             # Editor bridge hook
│   ├── useEditorStateSync.ts          # Editor state synchronization
│   └── README.md                      # Hooks documentation
│
└── types/
    ├── canvas-agent-protocol.ts       # Agent communication protocol types
    └── canvas-types.ts                # Canvas type definitions
```

---

## 3. Backend Details

### 3.1 Server Architecture

- **Framework**: Express.js with ESM modules
- **HTTP Server**: Node.js `createServer` wrapping Express
- **WebSocket**: Socket.IO (CORS-aware, credentials enabled)
- **Process Manager**: PM2

### 3.2 Middleware Stack (order matters)

1. **helmet()** — Security headers
2. **cors()** — CORS with `ALLOWED_ORIGINS` env
3. **express.json({ limit: '10mb' })** — JSON body parser
4. **cookieParser()** — Cookie parsing
5. **initializeTracking** — Tracking session init
6. **trackVisitorMiddleware** — Visitor fingerprinting
7. **trackPageViewMiddleware** — Page view recording
8. **trackApiMiddleware** — API call tracking
9. **Per-route rate limiters** — apiLimiter from `lib/cache.js`

### 3.3 Rate Limiting

| Limiter | Window | Max Requests | Applied To |
|---------|--------|-------------|------------|
| apiLimiter | 15 min | 100 | All /api/* routes |

### 3.4 Authentication

- **JWT**: Token-based auth via `auth-middleware.js`
- **No direct auth routes**: Auth is handled by the main platform backend; this backend validates JWT tokens only

### 3.5 Job Queue (BullMQ)

Workers for async processing:
- Build pipeline execution
- Asset processing
- Video generation
- Archive/export operations
- Deployment pipeline

### 3.6 Socket.IO Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `editor-state` | Server → Client | Real-time editor content sync |
| `build-progress` | Server → Client | Build pipeline status updates |
| `agent-thinking` | Server → Client | Agent processing indicator |
| `file-operations` | Server → Client | File system change notifications |
| `deploy-status` | Server → Client | Deployment progress |

---

## 4. Frontend Details

### 4.1 Integration Point

Canvas Build frontend is embedded within the Universal Chat component at `frontend/components/universal-chat/canvas-build/`. It's activated when the user switches to "Canvas Mode" from the chat interface.

### 4.2 Key Components

| Component | Purpose |
|-----------|---------|
| `CanvasMode.tsx` | Root component for canvas build mode |
| `CanvasPage.tsx` | Main IDE layout (file tree + editor + preview) |
| `ProjectFileTree.tsx` | Project file navigation tree |
| `TerminalPanel.tsx` | Integrated terminal for commands |
| `BuildPipelinePanel.tsx` | Build pipeline visualization |
| `DeploymentPanel.tsx` | Deployment config and status |
| `DeployCredentialsPanel.tsx` | Cloud provider credential management |
| `DiffViewer.tsx` | Side-by-side code diff viewer |
| `ApprovalModal.tsx` | AI-generated code approval workflow |
| `SearchPanel.tsx` | Code search across project files |

### 4.3 Hooks

| Hook | Purpose |
|------|---------|
| `useCanvasAgent` | SSE connection to `/api/canvas/agent-stream` |
| `useCanvasProjects` | CRUD operations for canvas projects |
| `useCanvasBuildPipeline` | Build pipeline status and control |
| `useDeployment` | Deployment to cloud providers |
| `useEditorBridge` | Monaco editor state bridge |
| `useEditorStateSync` | Real-time editor sync via Socket.IO |

---

## 5. Database Models

**ORM**: Prisma  
**Database**: PostgreSQL (shared RDS)  
**Schema**: `backend/universal-canvas-backend/prisma/schema.prisma`  
**Total Models**: 57 (shared schema with other apps)

### Core Models (same as shared platform schema)

| Category | Models |
|----------|--------|
| **User & Auth** | User, Session, AuthLockout, UserSecurity, UserPreferences, UserEvent |
| **Canvas & Projects** | CanvasProject, CanvasBuildProject, CanvasBuild, CanvasDeployment, CanvasDeployCredential, CanvasAsset, CanvasTemplate, CanvasErrorGroup, CanvasMonitoringLog |
| **Chat** | ChatSession, ChatMessage, ChatSettings, ChatFeedback, ChatQuickAction, ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject |
| **Agents** | Agent, AgentFile, AgentMemory, AgentPersonalization, AgentSubscription |
| **Analytics** | AnalyticsEvent, ApiUsage, ChatAnalyticsInteraction, ToolUsage |
| **Platform** | AppHostingPlan, AppUsageRecord, Transaction, Visitor, PageView |
| **Community** | CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityContent, CommunityMetrics, CommunityModeration, CommunitySuggestion |
| **Other** | Consultation, ContactMessage, Debate, JobApplication, LabExperiment, NewsletterSubscriber, SupportTicket, WebinarRegistration, UserFavorites, UserMemoryProfile |

---

## 6. API Endpoints

**Base URL**: `http://localhost:3007/api`

### Health & Meta

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/version` | API version info |
| POST | `/cookie-consent` | Save cookie consent |
| GET | `/cookie-consent` | Get cookie consent |

### Canvas (`/api/canvas/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/canvas/agent-stream` | SSE canvas code generation stream |
| POST | `/canvas/orchestrate-stream` | Multi-agent orchestration stream |
| POST | `/canvas/deploy/vercel` | Deploy project to Vercel |
| POST | `/canvas/deploy/netlify` | Deploy project to Netlify |
| POST | `/canvas/deploy/cloudflare` | Deploy to Cloudflare Pages |
| POST | `/canvas/deploy/railway` | Deploy to Railway |
| POST | `/canvas/deploy/render` | Deploy to Render |
| POST | `/canvas/deploy/github-pages` | Deploy to GitHub Pages |
| GET | `/canvas/deploy/credentials` | List deploy credentials |
| POST | `/canvas/deploy/credentials` | Save deploy credential |
| DELETE | `/canvas/deploy/credentials/:id` | Remove credential |
| GET | `/canvas/builds` | List builds (alias) |

### Canvas Projects (`/api/canvas-projects/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/canvas-projects` | List projects |
| POST | `/canvas-projects` | Create project |
| GET | `/canvas-projects/:id` | Get project |
| PUT | `/canvas-projects/:id` | Update project |
| DELETE | `/canvas-projects/:id` | Delete project |
| GET | `/canvas-projects/:id/files` | Get project files |
| POST | `/canvas-projects/:id/files` | Add/update file |

### Canvas Builder (`/api/canvas-builder/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/canvas-builder/projects` | List builder projects |
| POST | `/canvas-builder/projects` | Create builder project |
| GET | `/canvas-builder/projects/:id` | Get builder project |
| PUT | `/canvas-builder/projects/:id` | Update builder project |

### Builds (`/api/builds/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/builds` | List builds |
| POST | `/builds` | Trigger build |
| GET | `/builds/:id` | Get build details |
| DELETE | `/builds/:id` | Cancel/delete build |

### Monitoring (`/api/monitoring/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/monitoring/errors` | List error groups |
| GET | `/monitoring/errors/:id` | Error details |
| POST | `/monitoring/errors` | Report error |
| GET | `/monitoring/logs` | Monitoring logs |

### Assets (`/api/assets/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/assets` | List assets |
| POST | `/assets/upload` | Upload asset |
| DELETE | `/assets/:id` | Delete asset |

### Video Editor (`/api/video-editor/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/video-editor/providers` | List providers |
| POST | `/video-editor/generate` | Generate video |
| GET | `/video-editor/status/:id` | Generation status |
| GET | `/video-editor/history` | Video history |

### Database (`/api/database/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/database/schemas` | List schemas |
| POST | `/database/query` | Execute query |
| POST | `/database/migrate` | Run migration |

### Editor (`/api/editor/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/editor/state` | Push editor state |
| GET | `/editor/state` | Get editor state |

### Workspace & Hosting

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/workspace/*` | Workspace management |
| GET | `/hosting/*` | Hosting configuration |
| GET | `/apps` | List hosted apps |
| POST | `/apps` | Create hosted app |
| GET | `/apps/hosting/plans` | Hosting plans |

### Billing (`/api/billing/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/billing/history` | Billing history |
| POST | `/billing/checkout` | Create checkout session |
| POST | `/billing/webhook` | Stripe webhook handler |

### Other

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/*` | Analytics data |
| GET | `/subscriptions/*` | Subscription management |
| GET | `/agent/subscriptions/*` | Agent subscriptions |
| GET | `/user/preferences` | User preferences |
| PUT | `/user/preferences` | Update preferences |
| GET | `/sandbox/*` | Sandbox execution |
| GET | `/uploads/*` | File upload management |

---

## 7. Services & Tools

### 7.1 AI Providers (lib/ai-canvas-provider.js)

| Provider | Models | Env Key |
|----------|--------|---------|
| Anthropic | claude-sonnet-4-20250514 | `ANTHROPIC_API_KEY` |
| OpenAI | gpt-4.1, gpt-4o | `OPENAI_API_KEY` |
| Gemini | gemini-2.5-pro, gemini-2.0-flash | `GEMINI_API_KEY` |
| Mistral | mistral-large-2501, codestral | `MISTRAL_API_KEY` |
| xAI | grok-3, grok-3-fast | `XAI_API_KEY` |
| Groq | llama-3.3-70b-versatile | `GROQ_API_KEY` |
| Cerebras | llama-3.3-70b | `CEREBRAS_API_KEY` |

### 7.2 Canvas Tool Definitions (201+ tools)

Defined in `lib/canvas-tool-definitions.js`. Same categories as ai-studio-demo with focus on build/deploy operations:

| Category | Examples |
|----------|----------|
| File Operations | createFile, readFile, updateFile, deleteFile |
| Project Management | createProject, listFiles, setConfig |
| Code Generation | generateComponent, generateAPI, generateTest |
| Build Pipeline | runBuild, getBuildStatus, cancelBuild |
| Deployment | deployVercel, deployNetlify, configDomain |
| Database | createTable, addColumn, runQuery |
| Git | gitCommit, gitPush, createBranch |
| Dependencies | addDependency, removeDependency, updatePackage |
| Monitoring | reportError, getMetrics, setAlert |

### 7.3 Email Service (services/email.js)

SMTP via Namecheap Private Email (mail.privateemail.com:587)

### 7.4 Editor Bridge (services/editor-bridge.js)

Synchronizes editor state between frontend Monaco editor and backend agent intelligence service. Tracks:
- Open files and active file
- Cursor position
- Selection ranges
- Editor content changes

---

## 8. Environment Variables

| Variable | Purpose |
|----------|---------|
| `PORT` | Server port (default: 3007) |
| `NODE_ENV` | Environment |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret |
| `REDIS_URL` | Redis connection |
| `ALLOWED_ORIGINS` | CORS origins |
| `OPENAI_API_KEY` | OpenAI API key |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `MISTRAL_API_KEY` | Mistral API key |
| `XAI_API_KEY` | xAI (Grok) API key |
| `GROQ_API_KEY` | Groq API key |
| `CEREBRAS_API_KEY` | Cerebras API key |
| `AWS_ACCESS_KEY_ID` | AWS S3 access key |
| `AWS_SECRET_ACCESS_KEY` | AWS S3 secret key |
| `AWS_REGION` | AWS region |
| `AWS_S3_BUCKET` | S3 bucket name |
| `SMTP_HOST` | SMTP server |
| `SMTP_PORT` | SMTP port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | Sender email |
| `SUPPORT_EMAIL` | Support email |
| `RUNWAYML_API_KEY` | RunwayML key |
| `FAL_API_KEY` | fal.ai key |
| `AZURE_VISION_ENDPOINT` | Azure Vision endpoint |
| `AZURE_VISION_KEY` | Azure Vision key |
| `STRIPE_SECRET_KEY` | Stripe payments |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhooks |

---

## 9. Configuration

### 9.1 PM2

```javascript
{
  name: 'universal-canvas-backend',
  script: 'server.js',
  cwd: './backend/canvas-build-backend',
  env: { NODE_ENV: 'production', PORT: 3007 }
}
```

### 9.2 NGINX (build.onelastai.co)

```nginx
server {
    server_name build.onelastai.co;
    
    location /api/ {
        proxy_pass http://localhost:3007;
    }
    
    location / {
        proxy_pass http://localhost:3000; # Main frontend
    }
}
```

### 9.3 Sandbox Container

Docker-based sandboxed code execution:
- `sandbox-container/Dockerfile` — Isolated Node.js environment
- `sandbox-container/sandbox-server.js` — Express server for code execution
- Supports: JavaScript, TypeScript, Python execution
- Resource limits: Memory, CPU, timeout constraints

---

*Last updated: 2025*
