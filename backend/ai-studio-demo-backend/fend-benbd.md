# AI Studio Demo — Frontend & Backend Documentation

> **App Name**: AI Studio Demo  
> **Backend Port**: 3009  
> **Frontend Port**: 3002 (Next.js)  
> **Domain**: demo.onelastai.co  
> **PM2 Process**: ai-studio-demo-backend  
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

AI Studio Demo is a standalone showcase application for the One Last AI platform. It provides an agent-based AI chat experience with canvas code generation, project management, media generation, and deployment capabilities. It serves as a demo/trial version with restricted features compared to the full platform.

**Key Features:**
- Multi-agent AI chat with 7 provider cascade (Mistral → xAI → OpenAI → Gemini → Cerebras → Groq)
- Canvas code generation with SSE streaming
- Project file management (create, edit, deploy)
- Image generation (DALL-E, Sharp, Azure Vision)
- Video generation (RunwayML, fal.ai)
- Agent memory & personalization
- BullMQ job queue for async operations
- Real-time collaboration via Socket.IO
- Auth with email OTP, 2FA, and progressive lockout

---

## 2. Complete File Tree

```
backend/ai-studio-demo-backend/
├── server.js                          # Main Express server (port 3009)
├── preload.js                         # Preload/bootstrap script
├── package.json                       # Dependencies & scripts
├── ecosystem.ai-demo.config.cjs       # PM2 process config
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
│   ├── AgentMemory.js                 # Agent memory/context model
│   ├── ChatCanvasFile.js              # Canvas file model
│   ├── ChatCanvasHistory.js           # Canvas generation history
│   ├── ChatCanvasProject.js           # Canvas project model
│   ├── ChatFeedback.js                # Chat feedback/ratings
│   ├── ChatQuickAction.js             # Quick action shortcuts
│   ├── ChatSession.js                 # Chat session model
│   └── ChatSettings.js                # Per-user chat settings
│
├── lib/
│   ├── prisma.js                      # Prisma client singleton
│   ├── cache.js                       # Redis/in-memory cache + rate limiters
│   ├── auth-middleware.js             # JWT authentication middleware
│   ├── auth-lockout.js                # Progressive account lockout
│   ├── tracking-middleware.js         # Visitor/pageview/API tracking
│   ├── plan-middleware.js             # Subscription plan enforcement
│   ├── validation-utils.js            # Input validation helpers
│   ├── source-utils.js                # Source identification utils
│   ├── analytics-tracker.js           # Analytics event tracker
│   ├── ai-canvas-provider.js          # AI provider abstraction (7 providers)
│   ├── canvas-orchestrator.js         # Multi-agent canvas orchestration
│   ├── canvas-tool-definitions.js     # 292+ tool definitions for LLM
│   ├── canvas-tool-executor.js        # Tool execution engine
│   ├── agent-intelligence-service.js  # Agent intelligence + Socket.IO bridge
│   ├── agent-memory-service.js        # Agent long-term memory service
│   ├── agent-tools-service.js         # Agent tool routing
│   ├── agent-strict-prompts.js        # Agent personality prompts (18 agents)
│   ├── personality-integration.js     # Personality system integration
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
│   ├── auth.js                        # /api/auth/* (signup, login, OTP, 2FA)
│   ├── chat.js                        # /api/chat/* (messages, history)
│   ├── chat-sessions.js               # /api/chat/sessions/* (CRUD)
│   ├── agent-chat-stream.js           # /api/agent/chat-stream (SSE)
│   ├── agent-search.js                # /api/agent/search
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
│   ├── media-routes.js                # /api/media/* (image/video gen)
│   ├── uploads.js                     # /api/uploads/* (file upload)
│   ├── apps-routes.js                 # /api/apps/* (hosted app CRUD)
│   ├── app-hosting-routes.js          # /api/apps/hosting/* (hosting mgmt)
│   ├── sandbox-routes.js              # /api/sandbox/* (code sandbox)
│   ├── analytics.js                   # /api/analytics/* (usage data)
│   ├── agentSubscriptions.js          # /api/subscriptions/* (billing)
│   ├── user-preferences.js            # /api/user/preferences/*
│   └── user-memory.js                 # /api/user/memory/*
│
├── services/
│   ├── email.js                       # SMTP email service (Namecheap)
│   ├── media-service.js               # Media generation orchestration
│   ├── editor-bridge.js               # Editor state bridge service
│   └── subscription-cron.js           # Subscription expiration cron job
│
├── sandbox-container/
│   ├── sandbox-server.js              # Sandboxed code execution server
│   └── Dockerfile                     # Sandbox Docker image
│
└── uploads/                           # User file uploads directory
```

**Frontend (ai-studio-demo/):**
```
ai-studio-demo/
├── next.config.js                     # Next.js configuration
├── package.json                       # Frontend dependencies
├── tailwind.config.js                 # Tailwind CSS config
├── postcss.config.js                  # PostCSS config
├── tsconfig.json                      # TypeScript config
├── .env                               # Frontend env vars
│
├── app/
│   ├── layout.tsx                     # Root layout (AuthProvider)
│   ├── page.tsx                       # Main page (UniversalAgentChat)
│   ├── globals.css                    # Global Tailwind styles
│   ├── agents/
│   │   └── agent-registry.ts          # Agent configuration registry
│   └── api/
│       ├── canvas-projects/
│       │   ├── route.ts               # Canvas project API proxy
│       │   └── [...id]/route.ts       # Dynamic project routes
│       ├── canvas/
│       │   ├── agent-stream/route.ts  # SSE agent stream proxy
│       │   └── orchestrate-stream/route.ts # Orchestration stream proxy
│       ├── chat/sessions/
│       │   ├── route.ts               # Chat sessions proxy
│       │   └── [...id]/route.ts       # Dynamic session routes
│       ├── agent/
│       │   ├── chat-stream/route.ts   # Agent chat stream proxy
│       │   └── search/route.ts        # Agent search proxy
│       ├── media/
│       │   └── generate-image/route.ts # Image generation proxy
│       └── user/
│           ├── preferences/
│           │   ├── route.ts           # User preferences proxy
│           │   └── [...path]/route.ts # Dynamic preference routes
│           └── memory/route.ts        # User memory proxy
│
├── components/
│   ├── FetchInterceptor.tsx           # Global fetch interceptor
│   ├── FormattedDateTime.tsx          # Date/time formatter
│   ├── chat/
│   │   ├── UniversalAgentChat.tsx     # Main chat component
│   │   ├── EnhancedChatLayout.tsx     # Enhanced chat layout w/ panels
│   │   ├── ChatRightPanel.tsx         # Right panel (canvas, settings)
│   │   ├── ChatSessionSidebar.tsx     # Session list sidebar
│   │   ├── ChatSettingsPanel.tsx      # Chat settings UI
│   │   ├── QuickActionsPanel.tsx      # Quick action shortcuts
│   │   ├── FilePreviewPanel.tsx       # File preview panel
│   │   ├── RealtimeVoiceChat.tsx      # Voice input/output
│   │   ├── ThemeContext.tsx           # Theme provider
│   │   ├── Overlay.tsx               # Modal overlay
│   │   ├── DemoRestrictionModal.tsx   # Demo restriction popup
│   │   └── canvas-build/
│   │       ├── CanvasMode.tsx         # Canvas mode entry point
│   │       ├── components/
│   │       │   ├── CanvasPage.tsx     # Main canvas page
│   │       │   ├── ProjectFileTree.tsx # File tree navigator
│   │       │   ├── TerminalPanel.tsx  # Integrated terminal
│   │       │   ├── DeploymentPanel.tsx # Deployment UI
│   │       │   ├── DeployCredentialsPanel.tsx # Credential mgmt
│   │       │   ├── SearchPanel.tsx    # Code search
│   │       │   ├── ApprovalModal.tsx  # Code approval modal
│   │       │   ├── DiffViewer.tsx     # Diff/merge viewer
│   │       │   └── ToastContainer.tsx # Toast notifications
│   │       ├── hooks/
│   │       │   ├── useCanvasAgent.ts  # Canvas agent hook
│   │       │   ├── useCanvasProjects.ts # Projects hook
│   │       │   ├── useDeployment.ts   # Deployment hook
│   │       │   ├── useEditorBridge.ts # Editor bridge hook
│   │       │   ├── useEditorStateSync.ts # Editor state sync
│   │       │   └── README.md
│   │       └── types/
│   │           ├── canvas-agent-protocol.ts # Agent protocol types
│   │           └── canvas-types.ts    # Canvas type definitions
│   │
│   └── UniversalAgentChat.tsx         # (Duplicate/wrapper)
│
├── contexts/
│   └── AuthContext.tsx                # Auth context provider
│
├── hooks/
│   └── useSubscriptionStatus.ts      # Subscription status hook
│
├── lib/
│   ├── sessionManager.ts             # Session/token management
│   └── socket-client.ts              # Socket.IO client setup
│
└── public/
    ├── audio-processor.js             # Web Audio API processor
    └── images/logos/company-logo.png  # Company logo
```

---

## 3. Backend Details

### 3.1 Server Architecture

- **Framework**: Express.js with ESM modules
- **HTTP Server**: Node.js `createServer` wrapping Express
- **WebSocket**: Socket.IO (CORS-aware, credentials enabled)
- **Process Manager**: PM2 (ecosystem.ai-demo.config.cjs)

### 3.2 Middleware Stack (order matters)

1. **helmet()** — Security headers
2. **cors()** — CORS with `ALLOWED_ORIGINS` env
3. **express.json({ limit: '10mb' })** — JSON body parser
4. **cookieParser()** — Cookie parsing
5. **initializeTracking** — Tracking session init
6. **trackVisitorMiddleware** — Visitor fingerprinting
7. **trackPageViewMiddleware** — Page view recording
8. **trackApiMiddleware** — API call tracking
9. **Per-route rate limiters** — apiLimiter / authLimiter from `lib/cache.js`

### 3.3 Rate Limiting

| Limiter | Window | Max Requests | Applied To |
|---------|--------|-------------|------------|
| apiLimiter | 15 min | 100 | All /api/* routes |
| authLimiter | 15 min | 20 | /api/auth/* routes |

### 3.4 Authentication System

- **JWT**: Signed tokens (HS256) via `JWT_SECRET`
- **OTP**: 6-digit codes via email for signup verification + login 2FA
- **Progressive Lockout**: 5 fails → 15min, 7 fails → 24hr, 10+ fails → permanent
- **Session Tracking**: LoginAttempt records for audit trail

### 3.5 Job Queue (BullMQ)

Queue workers for async operations:
- Image generation (DALL-E)
- Video generation (RunwayML, fal.ai)
- Email dispatch (SMTP)
- Canvas build & deploy
- Archive/export processing
- Analytics aggregation
- Cleanup jobs

### 3.6 Socket.IO Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `editor-state` | Server → Client | Editor content updates |
| `build-progress` | Server → Client | Build pipeline status |
| `agent-thinking` | Server → Client | Agent processing indicator |
| `file-operations` | Server → Client | File system changes |

---

## 4. Frontend Details

### 4.1 Tech Stack

- **Framework**: Next.js 15.3.3 (App Router)
- **React**: 19.x
- **Styling**: Tailwind CSS
- **Editor**: Monaco Editor (code editing)
- **State**: React Context (AuthContext)
- **Socket**: socket.io-client

### 4.2 Key Components

| Component | Purpose |
|-----------|---------|
| `UniversalAgentChat.tsx` | Main chat interface with agent selection |
| `EnhancedChatLayout.tsx` | Multi-panel layout (sidebar, chat, right panel) |
| `ChatRightPanel.tsx` | Canvas mode toggle, settings, file preview |
| `CanvasMode.tsx` | Full canvas IDE with file tree, editor, preview |
| `RealtimeVoiceChat.tsx` | Speech-to-text input via Web Audio API |
| `DemoRestrictionModal.tsx` | Demo feature limitation popup |
| `AuthContext.tsx` | JWT auth state management |

### 4.3 API Proxying

Frontend Next.js API routes proxy to backend (port 3009):
- `/api/canvas/agent-stream` → SSE stream proxy
- `/api/chat/sessions` → Session CRUD
- `/api/canvas-projects` → Project management
- `/api/agent/chat-stream` → Agent conversation stream
- `/api/media/generate-image` → Image generation

---

## 5. Database Models

**ORM**: Prisma  
**Database**: PostgreSQL (shared RDS)  
**Schema**: `backend/ai-studio-demo-backend/prisma/schema.prisma`  
**Total Models**: 57

### Core Models

| Model | Purpose |
|-------|---------|
| `User` | User accounts (email, OAuth, lockout, verification) |
| `Session` | Active login sessions |
| `LoginAttempt` | Login audit trail |
| `AuthLockout` | Account lockout state |
| `UserSecurity` | 2FA settings, security preferences |
| `UserPreferences` | User interface/notification preferences |
| `UserMemoryProfile` | Agent memory context per user |
| `UserEvent` | User activity events |

### Chat & Agents

| Model | Purpose |
|-------|---------|
| `ChatSession` | Chat conversation sessions |
| `ChatMessage` | Individual messages in sessions |
| `ChatSettings` | Per-user chat configuration |
| `ChatFeedback` | Message ratings/feedback |
| `ChatQuickAction` | Custom quick action shortcuts |
| `ChatAnalyticsInteraction` | Chat usage analytics |
| `Agent` | Agent definitions (18 agents) |
| `AgentFile` | Agent-associated files |
| `AgentMemory` | Agent long-term memory entries |
| `AgentPersonalization` | Per-user agent customizations |
| `AgentSubscription` | Agent access subscriptions |

### Canvas & Projects

| Model | Purpose |
|-------|---------|
| `CanvasProject` | Canvas project metadata |
| `CanvasBuildProject` | Build pipeline projects |
| `CanvasBuild` | Individual build records |
| `CanvasDeployment` | Deployment records |
| `CanvasDeployCredential` | Encrypted deploy credentials |
| `CanvasAsset` | Uploaded project assets |
| `CanvasTemplate` | Project templates |
| `CanvasErrorGroup` | Grouped error tracking |
| `CanvasMonitoringLog` | Project monitoring logs |
| `ChatCanvasFile` | Canvas file snapshots |
| `ChatCanvasHistory` | Canvas generation history |
| `ChatCanvasProject` | Canvas project from chat |

### Platform

| Model | Purpose |
|-------|---------|
| `AnalyticsEvent` | Platform analytics |
| `ApiUsage` | API call tracking |
| `AppHostingPlan` | Hosting plan definitions |
| `AppUsageRecord` | Per-app usage records |
| `Transaction` | Financial transactions |
| `ToolUsage` | Tool invocation records |
| `Visitor` | Anonymous visitor tracking |
| `PageView` | Page view tracking |

### Community & Content

| Model | Purpose |
|-------|---------|
| `CommunityPost` | Community posts |
| `CommunityComment` | Post comments |
| `CommunityLike` | Post/comment likes |
| `CommunityGroup` | Community groups |
| `CommunityMembership` | Group memberships |
| `CommunityEvent` | Community events |
| `CommunityContent` | Shared content |
| `CommunityMetrics` | Community engagement metrics |
| `CommunityModeration` | Moderation actions |
| `CommunitySuggestion` | User suggestions |
| `Consultation` | Consultation bookings |
| `ContactMessage` | Contact form submissions |
| `Debate` | AI debate sessions |
| `JobApplication` | Career applications |
| `LabExperiment` | Lab experiment records |
| `NewsletterSubscriber` | Newsletter subscriptions |
| `SupportTicket` | Support tickets |
| `WebinarRegistration` | Webinar sign-ups |
| `UserFavorites` | User bookmarks/favorites |

---

## 6. API Endpoints

**Base URL**: `http://localhost:3009/api`

### Authentication (`/api/auth/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Register new user |
| POST | `/auth/verify-email` | Verify email with OTP |
| POST | `/auth/resend-code` | Resend verification code |
| POST | `/auth/login` | Login (returns JWT + triggers OTP) |
| POST | `/auth/verify-login-otp` | Verify login 2FA OTP |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/verify-reset-token` | Verify reset token |
| POST | `/auth/reset-password` | Set new password |
| POST | `/auth/logout` | Logout (clear cookie) |
| GET | `/auth/me` | Get current user profile |

### Chat (`/api/chat/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/chat/sessions` | List user's chat sessions |
| POST | `/chat/sessions` | Create new session |
| GET | `/chat/sessions/:id` | Get session with messages |
| PUT | `/chat/sessions/:id` | Update session |
| DELETE | `/chat/sessions/:id` | Delete session |
| POST | `/chat/message` | Send chat message |
| GET | `/chat/history/:sessionId` | Get message history |

### Agent Chat Stream (`/api/agent/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/agent/chat-stream` | SSE streaming agent response |
| GET | `/agent/search` | Search agents |
| GET | `/agent/prompts` | Get all agent personality prompts |

### Canvas (`/api/canvas/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/canvas/agent-stream` | SSE canvas code generation |
| POST | `/canvas/orchestrate-stream` | Multi-agent orchestration stream |
| POST | `/canvas/deploy/vercel` | Deploy to Vercel |
| POST | `/canvas/deploy/netlify` | Deploy to Netlify |
| POST | `/canvas/deploy/cloudflare` | Deploy to Cloudflare Pages |
| GET | `/canvas/deploy/credentials` | List deploy credentials |
| POST | `/canvas/deploy/credentials` | Save deploy credential |
| DELETE | `/canvas/deploy/credentials/:id` | Remove credential |

### Canvas Projects (`/api/canvas-projects/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/canvas-projects` | List user's projects |
| POST | `/canvas-projects` | Create project |
| GET | `/canvas-projects/:id` | Get project details |
| PUT | `/canvas-projects/:id` | Update project |
| DELETE | `/canvas-projects/:id` | Delete project |
| GET | `/canvas-projects/:id/files` | List project files |
| POST | `/canvas-projects/:id/files` | Add file to project |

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
| GET | `/builds` | List builds for project |
| POST | `/builds` | Trigger new build |
| GET | `/builds/:id` | Get build details |
| DELETE | `/builds/:id` | Cancel/delete build |

### Monitoring (`/api/monitoring/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/monitoring/errors` | List error groups |
| GET | `/monitoring/errors/:id` | Get error details |
| POST | `/monitoring/errors` | Report new error |
| GET | `/monitoring/logs` | Get monitoring logs |

### Assets (`/api/assets/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/assets` | List project assets |
| POST | `/assets/upload` | Upload asset (multipart) |
| DELETE | `/assets/:id` | Delete asset |

### Video Editor (`/api/video-editor/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/video-editor/providers` | List video providers |
| POST | `/video-editor/generate` | Generate video |
| GET | `/video-editor/status/:id` | Get generation status |
| GET | `/video-editor/history` | Get video history |

### Database (`/api/database/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/database/schemas` | List project schemas |
| POST | `/database/query` | Execute query |
| POST | `/database/migrate` | Run migration |

### Media (`/api/media/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/media/generate-image` | Generate image (DALL-E) |
| POST | `/media/analyze-image` | Analyze image (Azure Vision) |
| POST | `/media/process-image` | Process image (Sharp) |

### Apps & Hosting (`/api/apps/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/apps` | List hosted apps |
| POST | `/apps` | Create hosted app |
| GET | `/apps/:id` | Get app details |
| DELETE | `/apps/:id` | Delete hosted app |
| GET | `/apps/hosting/plans` | List hosting plans |

### Other

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/version` | API version info |
| POST | `/cookie-consent` | Save cookie consent |
| GET | `/cookie-consent` | Get cookie consent |
| GET | `/analytics/*` | Analytics data |
| GET | `/subscriptions/*` | Subscription management |
| GET | `/user/preferences` | Get user preferences |
| PUT | `/user/preferences` | Update user preferences |
| GET | `/user/memory` | Get agent memory for user |
| POST | `/user/memory` | Save agent memory |

---

## 7. Services & Tools

### 7.1 AI Providers (lib/ai-canvas-provider.js)

| Provider | Models | Env Key |
|----------|--------|---------|
| Anthropic | claude-sonnet-4-20250514 | `ANTHROPIC_API_KEY` |
| OpenAI | gpt-4.1, gpt-4o, o3-mini | `OPENAI_API_KEY` |
| Gemini | gemini-2.5-pro, gemini-2.0-flash | `GEMINI_API_KEY` |
| Mistral | mistral-large-2501, codestral | `MISTRAL_API_KEY` |
| xAI | grok-3, grok-3-fast, grok-3-mini | `XAI_API_KEY` |
| Groq | llama-3.3-70b-versatile, llama-3.1-8b | `GROQ_API_KEY` |
| Cerebras | llama-3.3-70b, llama3.1-8b | `CEREBRAS_API_KEY` |

### 7.2 Canvas Tool Categories (292+ tools)

| Category | Tool Count | Examples |
|----------|-----------|----------|
| Core File System | 15+ | createFile, readFile, deleteFile, moveFile |
| Canvas Workspace | 20+ | createProject, addDependency, setEntryPoint |
| Component Gen | 10+ | generateReactComponent, generatePage |
| Styling | 8+ | addTailwindCSS, generateTheme |
| API/Backend | 12+ | generateAPI, createEndpoint, addMiddleware |
| Database | 10+ | createSchema, runMigration, seedData |
| Git | 8+ | gitInit, gitCommit, gitPush, createBranch |
| Deployment | 10+ | deployVercel, deployNetlify, deployCloudflare |
| Image/Media | 8+ | generateImage, resizeImage, optimizeImage |
| Video | 6+ | generateVideo, editVideo |
| Testing | 8+ | generateTest, runTests |
| Code Analysis | 10+ | analyzeCode, lintCode, formatCode |
| Documentation | 6+ | generateDocs, generateReadme |
| Security | 8+ | scanVulnerabilities, hashPassword |
| Terminal | 5+ | executeCommand, installPackage |
| Search | 5+ | webSearch, codeSearch |
| Archive | 5+ | exportProject, importProject |
| Agent Control | 5+ | switchAgent, delegateTask |

### 7.3 Email Service (services/email.js)

**SMTP**: mail.privateemail.com:587 (Namecheap Private Email)

| Template | Purpose |
|----------|---------|
| Verification Code | Email + 6-digit OTP |
| Login OTP | 2FA code after password |
| Welcome Email | Post-signup welcome |
| Login Alert | New device notification |
| Password Reset | Reset link email |
| Password Changed | Confirmation alert |

### 7.4 Media Service (services/media-service.js)

- **DALL-E 3** — Image generation via OpenAI
- **Sharp** — Server-side image processing (resize, crop, format)
- **Azure Vision** — Image analysis and OCR
- **RunwayML** — Video generation
- **fal.ai** — Alternative video generation

### 7.5 Agent Personality System (lib/agent-strict-prompts.js)

18 specialized AI agents with distinct personality prompts configuring behavior, expertise, and response style for different use cases.

---

## 8. Environment Variables

| Variable | Purpose |
|----------|---------|
| `PORT` | Server port (default: 3009) |
| `NODE_ENV` | Environment (development/production) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret |
| `REDIS_URL` | Redis connection for cache/queues |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |
| `OPENAI_API_KEY` | OpenAI API key |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `MISTRAL_API_KEY` | Mistral API key |
| `XAI_API_KEY` | xAI (Grok) API key |
| `GROQ_API_KEY` | Groq API key |
| `CEREBRAS_API_KEY` | Cerebras API key |
| `AWS_ACCESS_KEY_ID` | AWS S3 access key |
| `AWS_SECRET_ACCESS_KEY` | AWS S3 secret key |
| `AWS_REGION` | AWS region (us-east-1) |
| `AWS_S3_BUCKET` | S3 bucket name |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP port (587) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | Sender email address |
| `SUPPORT_EMAIL` | Support email address |
| `RUNWAYML_API_KEY` | RunwayML video generation |
| `FAL_API_KEY` | fal.ai video generation |
| `AZURE_VISION_ENDPOINT` | Azure Vision endpoint |
| `AZURE_VISION_KEY` | Azure Vision API key |
| `STRIPE_SECRET_KEY` | Stripe payment key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret |

---

## 9. Configuration

### 9.1 PM2 (ecosystem.ai-demo.config.cjs)

```javascript
module.exports = {
  apps: [{
    name: 'ai-studio-demo-backend',
    script: 'server.js',
    cwd: './backend/ai-studio-demo-backend',
    env: { NODE_ENV: 'production', PORT: 3009 }
  }]
};
```

### 9.2 NGINX (demo.onelastai.co)

```nginx
server {
    server_name demo.onelastai.co;
    
    location /api/ {
        proxy_pass http://localhost:3009;
    }
    
    location / {
        proxy_pass http://localhost:3002; # Next.js frontend
    }
}
```

### 9.3 Prisma Config

- **Generator**: `prisma-client-js` (output: `./node_modules/.prisma/client`)
- **Provider**: `postgresql`
- **Connection**: `DATABASE_URL` env var

### 9.4 Frontend (next.config.js)

- **Port**: 3002
- **Image Domains**: Configured for S3 bucket, onelastai.co
- **Rewrites**: API routes proxy to backend:3009

---

*Last updated: 2025*
