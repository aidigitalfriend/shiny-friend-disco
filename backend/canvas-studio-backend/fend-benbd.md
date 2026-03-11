# Canvas Studio — Frontend & Backend Documentation

> **App Name**: Canvas Studio (GenCraft)  
> **Backend Port**: 3006  
> **Frontend Port**: 3001 (Vite dev) / static build  
> **Domain**: studio.onelastai.co  
> **PM2 Processes**: canvas-studio (frontend, id=2), canvas-studio-backend (backend, id=3)  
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

Canvas Studio (GenCraft) is the flagship AI-powered code generation IDE for One Last AI. It provides a full-featured browser-based development environment with AI agent chat, Monaco code editor, Sandpack live preview, real-time collaboration, project management, deployment, video editing, and billing integration.

**Key Features:**
- **Full IDE**: Monaco editor, file tree, terminal, search/replace, problems panel
- **AI Chat**: SSE streaming code generation with multi-provider cascade
- **Live Preview**: Sandpack-based preview with device frames, console, network panel
- **Real-time Collaboration**: Socket.IO cursor sharing, typing indicators, content sync
- **Project Management**: Create, save, template, draft, history
- **Deployment**: Vercel, Netlify, Cloudflare, Railway, Render, GitHub Pages
- **Video Editor**: RunwayML + fal.ai integration
- **AI Features**: Explain, Refactor, Test Writer, Autofix panels
- **Billing**: Subscription + credit-based, Stripe integration
- **PWA**: Progressive Web App with manifest + service worker
- **4-Icon Toolbar**: Create, Dev Tools, Editor, Canvas toolbars

---

## 2. Complete File Tree

### Frontend (`canvas-studio/`)

```
canvas-studio/
├── App.tsx                            # Root app (~3000+ lines, all core logic)
├── index.tsx                          # React entry point
├── index.html                         # HTML shell
├── styles.css                         # Global styles + Tailwind
├── types.ts                           # TypeScript type definitions
├── metadata.json                      # App metadata
├── ARCHITECTURE.md                    # Architecture documentation
├── ROADMAP.md                         # Development roadmap
├── package.json                       # Dependencies (Vite, React 19, etc.)
├── vite.config.ts                     # Vite build configuration
├── tsconfig.json                      # TypeScript config
├── capacitor.config.ts                # Capacitor mobile config
│
├── components/
│   ├── ChatBox.tsx                    # Main AI chat interface
│   ├── CodeEditor.tsx                 # Code editor wrapper
│   ├── CodeView.tsx                   # Code view panel
│   ├── FileTree.tsx                   # Project file tree navigator
│   ├── Preview.tsx                    # Preview container
│   ├── SandpackPreview.tsx            # Sandpack live preview
│   ├── ImageToCode.tsx                # Image-to-code converter
│   ├── VoiceInput.tsx                 # Speech-to-text input
│   ├── PlanStatusBar.tsx              # Subscription plan indicator
│   ├── PricingPaywall.tsx             # Pricing/upgrade paywall
│   ├── TemplatesPanel.tsx             # Project templates gallery
│   ├── DeployPanel.tsx                # Deployment main panel
│   ├── AnalyticsDrawer.tsx            # Analytics side drawer
│   ├── Overlay.tsx                    # Modal overlay
│   │
│   ├── ai/
│   │   ├── AIExplain.tsx              # AI code explanation panel
│   │   ├── AIRefactor.tsx             # AI refactoring suggestions
│   │   ├── AITestWriter.tsx           # AI test generation
│   │   └── AIAutofix.tsx              # AI auto-fix for errors
│   │
│   ├── billing/
│   │   ├── InvoiceHistory.tsx         # Invoice/receipt history
│   │   └── UsageDashboard.tsx         # Usage analytics dashboard
│   │
│   ├── deploy/
│   │   ├── DeployStatus.tsx           # Deployment status display
│   │   ├── RollbackPanel.tsx          # Version rollback UI
│   │   ├── DomainManager.tsx          # Custom domain management
│   │   ├── HostingDashboard.tsx       # Hosting overview
│   │   └── MonitoringDashboard.tsx    # Uptime & performance monitoring
│   │
│   ├── editor/
│   │   ├── MonacoEditor.tsx           # Monaco editor instance
│   │   ├── EditorTabs.tsx             # File tab bar
│   │   ├── EditorSettings.tsx         # Editor preferences
│   │   ├── EditorStatusBar.tsx        # Status bar (line, col, lang)
│   │   ├── Terminal.tsx               # Integrated terminal (xterm.js)
│   │   ├── TerminalManager.tsx        # Multi-terminal management
│   │   ├── SearchReplace.tsx          # Search & replace panel
│   │   ├── BuildPanel.tsx             # Build output panel
│   │   └── ProblemPanel.tsx           # Error/warning problems panel
│   │
│   ├── preview/
│   │   ├── PreviewToolbar.tsx         # Preview action toolbar
│   │   ├── DeviceFrames.tsx           # Device frame overlays
│   │   ├── ConsolePanel.tsx           # Console output panel
│   │   └── NetworkPanel.tsx           # Network request panel
│   │
│   ├── sidebar/
│   │   ├── AgentPanel.tsx             # Agent selection/config
│   │   ├── AssetBrowser.tsx           # Asset file browser
│   │   ├── DatabasePanel.tsx          # Database management
│   │   ├── DependenciesPanel.tsx      # NPM dependency manager
│   │   ├── EnvironmentVars.tsx        # Environment variable editor
│   │   ├── GitPanel.tsx               # Git integration
│   │   └── HistoryPanel.tsx           # Change history
│   │
│   ├── shared/
│   │   ├── Modal.tsx                  # Reusable modal
│   │   ├── Toast.tsx                  # Toast notifications
│   │   ├── Tooltip.tsx                # Tooltips
│   │   ├── Dropdown.tsx               # Dropdown menu
│   │   ├── LoadingSpinner.tsx         # Loading indicator
│   │   ├── PanelSkeleton.tsx          # Panel loading skeleton
│   │   └── ErrorBoundary.tsx          # Error boundary
│   │
│   └── video/
│       └── VideoEditorPanel.tsx       # Video editor interface
│
├── hooks/
│   ├── useAuth.ts                     # Authentication hook
│   ├── useProject.ts                  # Project management hook
│   ├── useEditor.ts                   # Editor state hook
│   ├── useBuild.ts                    # Build pipeline hook
│   ├── useTerminal.ts                 # Terminal management hook
│   ├── useVideoEditor.ts             # Video editor hook
│   └── useSandbox.ts                  # Sandbox execution hook
│
├── stores/                            # Zustand state stores
│   ├── projectStore.ts                # Project state
│   ├── editorStore.ts                 # Editor state
│   ├── buildStore.ts                  # Build pipeline state
│   ├── terminalStore.ts               # Terminal state
│   ├── deployStore.ts                 # Deployment state
│   ├── draftsStore.ts                 # Drafts state
│   └── videoEditorStore.ts            # Video editor state
│
├── services/
│   ├── canvasAppsService.ts           # Canvas app API client
│   ├── dbStorage.ts                   # IndexedDB local storage
│   ├── editorBridge.ts                # Editor ↔ backend bridge
│   ├── videoEditorService.ts          # Video editor API client
│   ├── speechService.ts              # Speech recognition/TTS service
│   └── deploymentService.ts           # Deployment API client
│
└── public/
    ├── manifest.json                  # PWA manifest
    ├── favicon.svg                    # Favicon
    └── icons/                         # PWA icons (48-512px)
        ├── icon-48x48.png
        ├── icon-72x72.png
        ├── icon-96x96.png
        ├── icon-128x128.png
        ├── icon-144x144.png
        ├── icon-152x152.png
        ├── icon-192x192.png
        ├── icon-384x384.png
        └── icon-512x512.png
```

### Backend (`backend/canvas-studio-backend/`)

```
backend/canvas-studio-backend/
├── server.js                          # Main Express server (1400+ lines, port 3006)
├── package.json                       # Dependencies & scripts
├── .env                               # Environment variables
│
├── prisma/
│   └── schema.prisma                  # Database schema (57 models)
│
├── models/
│   └── AgentFile.js                   # Agent file storage model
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
│   ├── canvas-tool-definitions.js     # Tool definitions for LLM
│   ├── canvas-tool-executor.js        # Tool execution engine
│   ├── agent-intelligence-service.js  # Agent intelligence + Socket.IO bridge
│   ├── agent-tools-service.js         # Agent tool routing
│   ├── image-processing-service.js    # Sharp image processing
│   ├── video-processing-service.js    # Video generation (RunwayML, fal.ai)
│   ├── archive-processing-service.js  # Archive/export processing
│   ├── web-frontend-service.js        # Web component generation
│   ├── web-dev-tools-service.js       # Dev tools (lint, format, bundle)
│   ├── azure-vision-service.js        # Azure Computer Vision
│   ├── job-queue.js                   # BullMQ job queue setup
│   └── job-workers.js                 # BullMQ worker definitions
│
├── routes/
│   ├── api-router.js                  # Central API router
│   ├── canvas-routes.js               # /api/canvas/* (agent-stream SSE)
│   ├── canvas-project-routes.js       # /api/canvas-projects/*
│   ├── canvas-builder-routes.js       # /api/canvas-builder/*
│   ├── canvas-builds-routes.js        # /api/builds/*
│   ├── canvas-deploy-routes.js        # /api/canvas/deploy/*
│   ├── canvas-asset-routes.js         # /api/assets/*
│   ├── canvas-video-editor-routes.js  # /api/video-editor/*
│   ├── canvas-database-routes.js      # /api/database/*
│   ├── canvas-monitoring-routes.js    # /api/monitoring/*
│   ├── canvas-agent-ops-routes.js     # /api/agent-ops/*
│   ├── editor-bridge-routes.js        # /api/editor/*
│   ├── apps-routes.js                 # /api/apps/*
│   ├── app-hosting-routes.js          # /api/apps/hosting/*
│   ├── sandbox-routes.js              # /api/sandbox/*
│   ├── analytics.js                   # /api/analytics/*
│   ├── agentSubscriptions.js          # /api/subscriptions/*
│   └── user-preferences.js            # /api/user/preferences/*
│
├── services/
│   ├── email.js                       # SMTP email service
│   ├── editor-bridge.js               # Editor state bridge
│   └── subscription-cron.js           # Subscription expiration cron
│
└── sandbox-container/
    ├── sandbox-server.js              # Sandboxed code execution
    └── Dockerfile                     # Sandbox Docker image
```

---

## 3. Backend Details

### 3.1 Server Architecture

- **Framework**: Express.js with ESM modules
- **HTTP Server**: Node.js `createServer` wrapping Express
- **WebSocket**: Socket.IO for real-time collaboration
- **Process Manager**: PM2 (canvas-studio-backend, id=3)
- **Port**: 3006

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

### 3.3 Socket.IO Real-time Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `cursor-move` | Bidirectional | Collaborative cursor positions |
| `content-change` | Bidirectional | Code content changes |
| `editor-state` | Server → Client | Editor state synchronization |
| `typing` | Client → Server | Typing indicator |
| `build-progress` | Server → Client | Build pipeline status |
| `agent-thinking` | Server → Client | Agent processing indicator |
| `file-operations` | Server → Client | File system changes |
| `deploy-status` | Server → Client | Deployment progress |

### 3.4 Status Endpoints (built into server.js)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/status` | JSON status (uptime, memory, providers) |
| GET | `/api/status/stream` | SSE real-time status stream |
| GET | `/api/status/analytics` | Server analytics data |

### 3.5 Authentication

JWT token validation via shared `auth-middleware.js`. Auth is handled by the main platform or canvas-backend — this server validates tokens only.

---

## 4. Frontend Details

### 4.1 Tech Stack

- **Framework**: Vite 6.2 + React 19
- **Language**: TypeScript
- **State**: Zustand (7 stores)
- **Editor**: Monaco Editor (@monaco-editor/react)
- **Preview**: Sandpack (@codesandbox/sandpack-react)
- **Terminal**: xterm.js
- **Styling**: Tailwind CSS
- **Routing**: Single-page app (no router)
- **PWA**: Web manifest + service worker icons

### 4.2 App.tsx Architecture (~3000+ lines)

The main App.tsx contains all core application logic:

**State Management:**
- `currentApp` — Active project/app state
- `leftToolbarOpen` / `devToolbarOpen` / `rightToolbarOpen` / `canvasToolbarOpen` — 4 toolbar states
- `showAuthPrompt` — Dismissable auth popup (replaces login wall)
- `messageHistory` / `isStreaming` — Chat state
- Editor mode, view mode, language selection

**4-Icon Toolbar System:**
| Icon | Color | Name | Tabs |
|------|-------|------|------|
| Sparkle | Purple | Create | Chat, Quick Start, Templates, Drafts, History, Search + prompt |
| Code2 | Green | Dev Tools | Files, Build, Assets, DB, Git, Deps, Env, Monitor, Agent, Video, AI, Billing |
| Settings | Blue | Editor | Language, View modes, Terminal, Editor Settings |
| Paintbrush | Amber | Canvas | Voice, Image to Code, Hosting, Rollback, Analytics, Intro, Deploy |

### 4.3 Key Hooks

| Hook | Store | Purpose |
|------|-------|---------|
| `useAuth` | — | JWT auth (login, signup, token refresh) |
| `useProject` | `projectStore` | Project CRUD, file management |
| `useEditor` | `editorStore` | Monaco editor state, file tabs |
| `useBuild` | `buildStore` | Build pipeline control |
| `useTerminal` | `terminalStore` | Terminal sessions |
| `useVideoEditor` | `videoEditorStore` | Video editor state |
| `useSandbox` | — | Code sandbox execution |

### 4.4 Services

| Service | Purpose |
|---------|---------|
| `canvasAppsService.ts` | API client for canvas app CRUD |
| `dbStorage.ts` | IndexedDB offline storage |
| `editorBridge.ts` | Editor ↔ backend state sync |
| `videoEditorService.ts` | Video editor API calls |
| `speechService.ts` | Web Speech API + OpenAI TTS |
| `deploymentService.ts` | Deployment API integration |

### 4.5 Type System (types.ts)

Key types: `ChatMessage`, `FileOperation`, `ModelOption`, `GenerationState`, `DeploymentPlatform`, `FileNode`, `BuildStatus`, `ProjectTemplate`, `DeviceFrame`

---

## 5. Database Models

**ORM**: Prisma  
**Database**: PostgreSQL (shared RDS)  
**Schema**: `backend/canvas-studio-backend/prisma/schema.prisma`  
**Total Models**: 57 (shared platform schema)

### Model Categories

| Category | Models |
|----------|--------|
| **User & Auth** | User, Session, AuthLockout, UserSecurity, UserPreferences, UserEvent, UserMemoryProfile |
| **Canvas & Projects** | CanvasProject, CanvasBuildProject, CanvasBuild, CanvasDeployment, CanvasDeployCredential, CanvasAsset, CanvasTemplate, CanvasErrorGroup, CanvasMonitoringLog |
| **Chat** | ChatSession, ChatMessage, ChatSettings, ChatFeedback, ChatQuickAction, ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject, ChatAnalyticsInteraction |
| **Agents** | Agent, AgentFile, AgentMemory, AgentPersonalization, AgentSubscription |
| **Analytics** | AnalyticsEvent, ApiUsage, ToolUsage |
| **Platform** | AppHostingPlan, AppUsageRecord, Transaction, Visitor, PageView |
| **Community** | CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityContent, CommunityMetrics, CommunityModeration, CommunitySuggestion |
| **Other** | Consultation, ContactMessage, Debate, JobApplication, LabExperiment, NewsletterSubscriber, SupportTicket, WebinarRegistration, UserFavorites |

---

## 6. API Endpoints

**Base URL**: `http://localhost:3006/api`

### Health & Meta

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/version` | API version |
| GET | `/status` | Server status + uptime |
| GET | `/status/stream` | SSE status stream |
| GET | `/status/analytics` | Server analytics |
| POST | `/cookie-consent` | Save consent |
| GET | `/cookie-consent` | Get consent |

### Canvas (`/api/canvas/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/canvas/agent-stream` | SSE canvas code generation |
| POST | `/canvas/orchestrate-stream` | Multi-agent orchestration |
| POST | `/canvas/deploy/*` | Deployment operations |
| GET | `/canvas/deploy/credentials` | List credentials |
| POST | `/canvas/deploy/credentials` | Save credential |
| GET | `/canvas/builds` | List builds (alias) |

### Canvas Projects (`/api/canvas-projects/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/canvas-projects` | List projects |
| POST | `/canvas-projects` | Create project |
| GET | `/canvas-projects/:id` | Get project |
| PUT | `/canvas-projects/:id` | Update project |
| DELETE | `/canvas-projects/:id` | Delete project |

### Canvas Builder (`/api/canvas-builder/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/canvas-builder/projects` | List builder projects |
| POST | `/canvas-builder/projects` | Create builder project |
| GET | `/canvas-builder/projects/:id` | Get builder project |
| PUT | `/canvas-builder/projects/:id` | Update builder project |

### Builds, Monitoring, Assets, Video, Database, Editor

Same endpoint patterns as canvas-build-backend (see that app's documentation).

### Apps & Hosting

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/apps` | List hosted apps |
| POST | `/apps` | Create hosted app |
| GET | `/apps/hosting/*` | Hosting management |
| GET | `/sandbox/*` | Sandbox operations |

### Subscriptions & Preferences

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/subscriptions/*` | Subscription management |
| GET | `/agent/subscriptions/*` | Agent subscriptions |
| GET | `/user/preferences` | Get preferences |
| PUT | `/user/preferences` | Update preferences |
| GET | `/analytics/*` | Analytics data |

---

## 7. Services & Tools

### 7.1 AI Providers

Same 7-provider cascade as other canvas backends:
Mistral → xAI → OpenAI → Gemini → Cerebras → Groq (all tools.slice(0,128))

### 7.2 Canvas Tools

Tool definitions in `lib/canvas-tool-definitions.js` — shared tool set with canvas-build-backend.

### 7.3 Build Pipeline

- `lib/job-queue.js` — BullMQ queue setup
- `lib/job-workers.js` — Worker registrations
- Build tracking via `CanvasBuild` model

### 7.4 Editor Bridge

Real-time state sync between frontend Monaco editor and backend:
- File open/close tracking
- Cursor position
- Content changes
- Active file switching

---

## 8. Environment Variables

| Variable | Purpose |
|----------|---------|
| `PORT` | Server port (default: 3006) |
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
// ecosystem.config.cjs
{
  name: 'canvas-studio',
  script: 'npx',
  args: 'vite preview --port 3001 --host',
  cwd: './canvas-studio'
},
{
  name: 'canvas-studio-backend',
  script: 'server.js',
  cwd: './backend/canvas-studio-backend',
  env: { NODE_ENV: 'production', PORT: 3006 }
}
```

### 9.2 Vite Build (vite.config.ts)

```typescript
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist' },
  server: { port: 3001, host: true }
});
```

### 9.3 NGINX (studio.onelastai.co)

```nginx
server {
    server_name studio.onelastai.co;
    
    location /api/ {
        proxy_pass http://localhost:3006;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:3006;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
    
    location / {
        proxy_pass http://localhost:3001;
    }
}
```

### 9.4 PWA Manifest

```json
{
  "name": "GenCraft Studio",
  "short_name": "GenCraft",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0a0a0a",
  "theme_color": "#8b5cf6",
  "icons": [ /* 48-512px */ ]
}
```

### 9.5 Deploy Command

```bash
# Build frontend
cd canvas-studio && npx vite build

# Restart PM2 processes
pm2 restart canvas-studio canvas-studio-backend
```

---

*Last updated: 2025*
