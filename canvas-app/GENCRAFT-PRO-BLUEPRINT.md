# 🚀 GenCraft Pro — Complete Platform Blueprint

> **You code. The agent runs everything else.**

---

## Table of Contents

1. [Vision](#1-vision)
2. [Complete File Tree](#2-complete-file-tree)
3. [Current State Audit](#3-current-state-audit)
4. [Architecture Overview](#4-architecture-overview)
5. [Frontend (TypeScript)](#5-frontend-typescript)
6. [Backend (Node.js)](#6-backend-nodejs)
7. [Database & State](#7-database--state)
8. [Sandbox Environments](#8-sandbox-environments)
9. [CI/CD Automation (The Brain)](#9-cicd-automation-the-brain)
10. [Asset Pipeline](#10-asset-pipeline)
11. [Editor-First Experience](#11-editor-first-experience)
12. [Monitoring & Recovery](#12-monitoring--recovery)
13. [AI Agent Role](#13-ai-agent-role)
14. [Implementation Phases](#14-implementation-phases)
15. [API Reference](#15-api-reference)
16. [Environment Variables](#16-environment-variables)

---

## 1. Vision

### Responsibility Split

| Developer (You) | Agent (System) |
|---|---|
| Write frontend & backend code | Build & compile |
| Design UI/UX | Test & validate |
| Use the web editor | Deploy & serve |
| | Infrastructure & scaling |
| | Asset optimization |
| | Sandbox environments |
| | Rollbacks & monitoring |
| | Security & SSL |

**The golden rule:** `git push → automatically live`

No servers. No YAML. No SSH. No DevOps headache.

---

## 2. Complete File Tree

### Current Source (30 files)

```
canvas-app/
├── .gitignore
├── ARCHITECTURE.md              # Aspirational architecture doc (571 lines)
├── GENCRAFT-PRO-BLUEPRINT.md    # THIS FILE — complete platform plan
├── README.md                    # Quick start guide
├── TODO.md                      # 6-phase task tracker
│
├── App.tsx                      # Main app — monolith (760 lines)
├── index.html                   # HTML shell (Inter font, ESM import map)
├── index.ts                     # Unused entry stub
├── index.tsx                    # React 19 entry point → mounts <App />
├── index.css                    # Tailwind v4 import
├── types.ts                     # Core UI types + re-export barrel
├── metadata.json                # App name, description, permissions
├── package.json                 # Dependencies & scripts
├── tsconfig.json                # TS config (ES2022, bundler resolution)
├── vite.config.ts               # Vite config (base: /canvas-app/, port 3000)
│
├── components/
│   ├── ChatBox.tsx              # Standalone chat UI (NOT used by App.tsx)
│   ├── CodeView.tsx             # Standalone code viewer (NOT used by App.tsx)
│   ├── ErrorBoundary.tsx        # React error boundary (NOT used anywhere)
│   ├── Preview.tsx              # Standalone preview with XSS validation (NOT used)
│   ├── VideoGenerator.tsx       # AI Video Studio (461 lines, NOT integrated)
│   │
│   ├── BuilderMode/
│   │   ├── BuilderMode.tsx      # Multi-file builder layout (529 lines, NOT wired)
│   │   └── index.ts             # Barrel export
│   │
│   ├── Editor/
│   │   ├── EditorPane.tsx       # Code editor (textarea, line numbers, ⌘S)
│   │   ├── EditorTabs.tsx       # Tab bar (dirty indicator, context menu)
│   │   └── index.ts             # Barrel export
│   │
│   └── FileTree/
│       ├── FileTree.tsx         # File tree (442 lines, context menu, search)
│       └── index.ts             # Barrel export
│
├── hooks/
│   ├── useProject.ts            # Project state manager (759 lines, full CRUD)
│   └── useFiles.ts              # File tree + editor tab state (446 lines)
│
├── services/
│   ├── aiService.ts             # AI generation proxy (POST /api/studio/chat)
│   ├── projectService.ts        # Project API client (420 lines, full CRUD)
│   └── speechService.ts         # Google Gemini TTS via @google/genai SDK
│
├── types/
│   ├── file.ts                  # File system types, icon mappings, templates
│   ├── generation.ts            # AI generation types, prompts, presets
│   └── project.ts               # Project, Page, Route, Build, Deploy types
│
└── dist/                        # Vite build output
    ├── index.html
    └── assets/
        ├── index-*.css          # ~50KB compiled CSS
        └── index-*.js           # ~230KB compiled JS
```

### Target Full Platform Tree

```
gencraft-pro/
├── canvas-app/                      # 🖥️ FRONTEND — Web Editor (Vite + React 19)
│   ├── App.tsx                      # Main shell (auth, layout, routing)
│   ├── index.html
│   ├── index.tsx
│   ├── index.css
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   │
│   ├── components/
│   │   ├── Shell/
│   │   │   ├── AppShell.tsx         # Main layout wrapper
│   │   │   ├── Sidebar.tsx          # Left sidebar (file tree, history)
│   │   │   ├── Toolbar.tsx          # Top toolbar (actions, model selector)
│   │   │   └── StatusBar.tsx        # Bottom status bar
│   │   │
│   │   ├── Editor/
│   │   │   ├── MonacoEditor.tsx     # Monaco editor integration
│   │   │   ├── EditorTabs.tsx       # Multi-tab file editing
│   │   │   ├── EditorPane.tsx       # Editor wrapper with toolbar
│   │   │   └── DiffView.tsx         # Side-by-side diff viewer
│   │   │
│   │   ├── FileTree/
│   │   │   ├── FileTree.tsx         # Recursive file tree
│   │   │   ├── FileIcon.tsx         # File type icons
│   │   │   └── ContextMenu.tsx      # Right-click file operations
│   │   │
│   │   ├── Preview/
│   │   │   ├── Preview.tsx          # Sandboxed iframe preview
│   │   │   ├── PreviewToolbar.tsx   # Responsive/device toggles
│   │   │   └── ConsolePanel.tsx     # Captured console.log output
│   │   │
│   │   ├── Chat/
│   │   │   ├── ChatPanel.tsx        # AI chat (iterative refinement)
│   │   │   ├── ChatMessage.tsx      # Individual message
│   │   │   ├── StarterPrompts.tsx   # Template prompt cards
│   │   │   └── ModelSelector.tsx    # Multi-provider model picker
│   │   │
│   │   ├── Deploy/
│   │   │   ├── DeployDrawer.tsx     # Deploy configuration panel
│   │   │   ├── SubdomainInput.tsx   # Subdomain picker + availability
│   │   │   ├── DeployStatus.tsx     # Build/deploy progress
│   │   │   └── DeployHistory.tsx    # Past deployments & rollback
│   │   │
│   │   ├── Terminal/
│   │   │   ├── Terminal.tsx         # Embedded terminal (xterm.js)
│   │   │   └── LogViewer.tsx        # Build log streaming
│   │   │
│   │   └── Settings/
│   │       ├── ProjectSettings.tsx  # Project config (name, framework)
│   │       ├── EnvVarEditor.tsx     # Environment variable management
│   │       └── CollabSettings.tsx   # Sharing & collaboration
│   │
│   ├── hooks/
│   │   ├── useProject.ts           # Project CRUD state
│   │   ├── useFiles.ts             # File tree + editor tabs
│   │   ├── useGeneration.ts        # AI code generation state
│   │   ├── useDeploy.ts            # Deploy workflow state
│   │   ├── useBuild.ts             # Build pipeline state
│   │   ├── useTerminal.ts          # Terminal session management
│   │   └── useCollaboration.ts     # Real-time collaboration
│   │
│   ├── services/
│   │   ├── aiService.ts            # AI generation (SSE + fallback)
│   │   ├── projectService.ts       # Project API client
│   │   ├── buildService.ts         # Build pipeline client
│   │   ├── deployService.ts        # Deploy & subdomain client
│   │   ├── fileService.ts          # File CRUD operations
│   │   ├── terminalService.ts      # WebSocket terminal proxy
│   │   ├── speechService.ts        # TTS via Gemini
│   │   └── assetService.ts         # Image/video upload & CDN
│   │
│   └── types/
│       ├── project.ts              # Project, Build, Deploy types
│       ├── file.ts                  # File system types
│       ├── generation.ts           # AI generation types
│       └── editor.ts               # Editor config types
│
├── backend/                         # ⚙️ BACKEND — Agent Brain (Node.js + Express)
│   ├── server.js                    # Express server entry
│   ├── package.json
│   │
│   ├── routes/
│   │   ├── canvas-projects.js       # Project CRUD API
│   │   ├── canvas-generate.js       # AI code generation
│   │   ├── canvas-build.js          # Build pipeline triggers
│   │   ├── canvas-deploy.js         # Deploy orchestration
│   │   ├── canvas-files.js          # File system CRUD
│   │   ├── canvas-assets.js         # Asset upload/processing
│   │   ├── canvas-terminal.js       # Terminal WebSocket proxy
│   │   ├── canvas-subdomains.js     # Subdomain management
│   │   └── canvas-monitoring.js     # Health, logs, metrics
│   │
│   ├── services/
│   │   ├── build-service.js         # Build orchestration
│   │   │   ├── queue.js             # BullMQ job queue
│   │   │   ├── builder.js           # Docker build runner
│   │   │   └── artifact-store.js    # Build artifact storage (S3)
│   │   │
│   │   ├── deploy-service.js        # Deploy orchestration
│   │   │   ├── container-manager.js # Docker/K8s container lifecycle
│   │   │   ├── nginx-config.js      # NGINX config generator
│   │   │   ├── ssl-manager.js       # Let's Encrypt SSL automation
│   │   │   └── dns-manager.js       # Wildcard DNS management
│   │   │
│   │   ├── sandbox-service.js       # Sandbox environment manager
│   │   │   ├── container-pool.js    # Pre-warmed container pool
│   │   │   ├── resource-limits.js   # CPU/memory/network limits
│   │   │   └── cleanup.js           # Auto-destroy expired sandboxes
│   │   │
│   │   ├── asset-service.js         # Asset pipeline
│   │   │   ├── image-processor.js   # Sharp — resize, compress, WebP
│   │   │   ├── video-processor.js   # FFmpeg — transcode, thumbnail
│   │   │   └── cdn-uploader.js      # S3 + CloudFront upload
│   │   │
│   │   ├── ai-service.js            # Multi-provider AI orchestration
│   │   │   ├── provider-router.js   # Route to Mistral/Anthropic/OpenAI
│   │   │   ├── prompt-engine.js     # Context-aware prompt assembly
│   │   │   └── code-parser.js       # Extract code from AI responses
│   │   │
│   │   ├── monitoring-service.js    # Health & recovery
│   │   │   ├── health-checker.js    # Periodic health probes
│   │   │   ├── log-aggregator.js    # Centralized log collection
│   │   │   ├── error-tracker.js     # Error detection & alerting
│   │   │   └── auto-rollback.js     # Automatic rollback on failure
│   │   │
│   │   └── migration-service.js     # Database migration runner
│   │
│   ├── lib/
│   │   ├── prisma.js                # Prisma client singleton
│   │   ├── redis.js                 # Redis client (cache + queues)
│   │   ├── s3.js                    # AWS S3 client
│   │   ├── docker.js                # Docker API client
│   │   └── stripe.js                # Billing integration
│   │
│   └── prisma/
│       └── schema.prisma            # Database schema (see §7)
│
├── sandbox/                         # 📦 SANDBOX — Isolated Build Environments
│   ├── Dockerfile.frontend          # Next.js/Vite build container
│   ├── Dockerfile.backend           # Node.js runtime container
│   ├── Dockerfile.fullstack         # Combined full-stack container
│   ├── docker-compose.sandbox.yml   # Sandbox orchestration
│   ├── templates/
│   │   ├── nextjs/                  # Next.js project template
│   │   │   ├── package.json
│   │   │   ├── tsconfig.json
│   │   │   ├── next.config.js
│   │   │   └── app/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx
│   │   │       └── globals.css
│   │   ├── vite-react/              # Vite + React template
│   │   ├── express-api/             # Express API template
│   │   └── fullstack/               # Combined template
│   └── scripts/
│       ├── init-sandbox.sh          # Initialize sandbox container
│       ├── build.sh                 # Run build inside container
│       ├── deploy.sh                # Deploy built artifacts
│       └── cleanup.sh               # Destroy sandbox & temp data
│
├── infra/                           # 🏗️ INFRASTRUCTURE — IaC & Config
│   ├── nginx/
│   │   ├── gencraft.conf            # Main NGINX config
│   │   ├── subdomain-template.conf  # Dynamic subdomain template
│   │   └── ssl-renewal.sh           # Certbot auto-renewal
│   ├── docker/
│   │   ├── docker-compose.prod.yml  # Production stack
│   │   └── docker-compose.dev.yml   # Development stack
│   ├── k8s/                         # Kubernetes manifests (future)
│   │   ├── namespace.yml
│   │   ├── deployment.yml
│   │   ├── service.yml
│   │   └── ingress.yml
│   └── scripts/
│       ├── setup-server.sh          # Initial server provisioning
│       ├── deploy-prod.sh           # Production deployment
│       └── backup-db.sh             # Database backup
│
└── docs/                            # 📚 DOCUMENTATION
    ├── api-reference.md             # Full API docs
    ├── deployment-guide.md          # How to deploy
    ├── contributing.md              # Developer guide
    └── security.md                  # Security model
```

---

## 3. Current State Audit

### What's Working ✅

| Feature | Status | Location |
|---|---|---|
| Auth gating (login + plan check) | ✅ Live | App.tsx:82-102 |
| Multi-provider model selection (5 models) | ✅ Live | App.tsx:33-55 |
| SSE streaming code generation | ✅ Live | App.tsx:112-175 |
| Fallback to non-streaming generation | ✅ Live | App.tsx:176-200 |
| Chat-style iterative refinement | ✅ Live | App.tsx:200-250 |
| Live preview in sandboxed iframe | ✅ Live | App.tsx:600+ |
| Code view with line numbers | ✅ Live | App.tsx:InlineCodeView |
| Split view (preview + code) | ✅ Live | App.tsx |
| Copy code to clipboard | ✅ Live | App.tsx |
| Download as .html | ✅ Live | App.tsx |
| Deploy to subdomain | ✅ Live | App.tsx deploy drawer |
| Subdomain availability checking | ✅ Live | App.tsx |
| Project history (localStorage, 30 max) | ✅ Live | App.tsx |
| 6 starter prompt templates | ✅ Live | App.tsx |
| Stripe subscription (weekly/monthly/yearly) | ✅ Live | /pricing page |

### Built but NOT Wired 🔧

| Feature | Status | Location |
|---|---|---|
| BuilderMode (multi-file layout) | 🔧 Complete, unused | components/BuilderMode/ |
| FileTree (full recursive tree) | 🔧 Complete, unused | components/FileTree/ |
| EditorPane + Tabs (multi-tab editor) | 🔧 Complete, unused | components/Editor/ |
| ChatBox (standalone chat) | 🔧 Complete, unused | components/ChatBox.tsx |
| Preview (standalone with XSS check) | 🔧 Complete, unused | components/Preview.tsx |
| ErrorBoundary | 🔧 Complete, unused | components/ErrorBoundary.tsx |
| VideoGenerator (AI video) | 🔧 Complete, unused | components/VideoGenerator.tsx |
| useProject hook (full CRUD) | 🔧 Complete, unused | hooks/useProject.ts |
| useFiles hook (tree + tabs) | 🔧 Complete, unused | hooks/useFiles.ts |
| projectService (full API client) | 🔧 Complete, unused | services/projectService.ts |
| Rich type system (file/project/gen) | 🔧 Complete, unused | types/ |

### Missing ❌

| Feature | Priority | Effort |
|---|---|---|
| Monaco Editor (replace textarea) | 🔴 High | Medium |
| Multi-file project generation | 🔴 High | Large |
| Build pipeline (Docker containers) | 🔴 High | Large |
| Sandbox environments | 🔴 High | Large |
| Database schema for canvas projects | 🟡 Medium | Small |
| Full-stack template generation | 🟡 Medium | Medium |
| Real-time collaboration | 🟢 Low | Large |
| AI video integration | 🟢 Low | Small |
| i18n system | 🟢 Low | Medium |
| Drag-and-drop file management | 🟢 Low | Small |
| All automated tests | 🟢 Low | Medium |

---

## 4. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     DEVELOPER (Browser)                      │
│  ┌───────────────────────────────────────────────────────┐   │
│  │              GenCraft Pro Web Editor                   │   │
│  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌──────────┐  │   │
│  │  │ File     │ │ Monaco   │ │Preview │ │ Chat     │  │   │
│  │  │ Tree     │ │ Editor   │ │(iframe)│ │ Panel    │  │   │
│  │  └──────────┘ └──────────┘ └────────┘ └──────────┘  │   │
│  │  ┌──────────┐ ┌──────────┐ ┌────────────────────┐   │   │
│  │  │Terminal  │ │ Deploy   │ │ Status & Logs      │   │   │
│  │  │(xterm)   │ │ Panel    │ │                    │   │   │
│  │  └──────────┘ └──────────┘ └────────────────────┘   │   │
│  └───────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS / WSS
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js)                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │ REST API │ │ WebSocket│ │ AI Agent │ │ Auth/Billing │  │
│  │ (Express)│ │ (Socket) │ │ (Brain)  │ │ (Stripe)     │  │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └──────┬───────┘  │
│       │             │            │               │          │
│  ┌────▼─────────────▼────────────▼───────────────▼───────┐  │
│  │               SERVICE LAYER                            │  │
│  │  Build │ Deploy │ Sandbox │ Assets │ Monitor │ AI     │  │
│  └────┬──────┬───────┬─────────┬────────┬─────────┬──────┘  │
└───────┼──────┼───────┼─────────┼────────┼─────────┼─────────┘
        │      │       │         │        │         │
   ┌────▼──┐ ┌─▼───┐ ┌▼──────┐ ┌▼─────┐ ┌▼─────┐ ┌▼──────┐
   │Docker │ │NGINX│ │K8s /  │ │S3 +  │ │Logs  │ │Mistral│
   │Build  │ │Proxy│ │Docker │ │CDN   │ │Redis │ │Claude │
   │Runner │ │     │ │Sandbox│ │      │ │      │ │OpenAI │
   └───────┘ └─────┘ └───────┘ └──────┘ └──────┘ └───────┘
        │                                    │
   ┌────▼────────────────────────────────────▼────────────┐
   │              DATABASE (PostgreSQL + Redis)             │
   │  Projects │ Files │ Builds │ Deploys │ Subs │ Assets  │
   └──────────────────────────────────────────────────────┘
```

### Data Flow

```
Developer writes code in editor
         │
         ▼
    [Save / Generate]
         │
    ┌────▼────┐
    │ Frontend │──── POST /api/canvas/generate ────▶ AI Service
    │ (Vite)  │◀─── SSE stream code chunks ────────  │
    └────┬────┘                                       │
         │                                            │
    [Deploy button]                                   │
         │                                            │
    ┌────▼────┐                                       │
    │ Backend │──── Create sandbox container           │
    │ (Node)  │──── Copy files into container          │
    │         │──── npm install + npm run build         │
    │         │──── Deploy to subdomain                │
    │         │──── Configure NGINX                    │
    │         │──── Issue SSL certificate              │
    └────┬────┘                                       │
         │                                            │
    ┌────▼────┐                                       │
    │ Live at │   https://myapp.gencraft.dev           │
    │ CDN     │   Auto-monitored & auto-rollback       │
    └─────────┘
```

---

## 5. Frontend (TypeScript)

### Tech Stack

| Tech | Purpose |
|---|---|
| **Vite 6** | Build tool & dev server |
| **React 19** | UI framework |
| **TypeScript 5.8** | Type safety |
| **Tailwind CSS 4** | Styling |
| **Monaco Editor** | Code editor (planned, currently textarea) |
| **xterm.js** | Embedded terminal (planned) |
| **Socket.io Client** | Real-time updates (planned) |

### What the Agent Does for Frontend

```
Developer pushes code
    │
    ▼
Agent automatically:
    ├── Detects framework (Next.js / Vite / plain)
    ├── Installs dependencies (npm ci)
    ├── Injects environment variables
    ├── Builds project (next build / vite build)
    ├── Optimizes assets (images → WebP, CSS → minified)
    ├── Deploys to CDN (S3 + CloudFront)
    ├── Creates preview URL per branch/PR
    ├── Purges CDN cache
    └── Monitors for errors post-deploy
```

### Key Frontend Files Explained

| File | Lines | What It Does |
|---|---|---|
| `App.tsx` | 760 | **Monolith.** Auth, chat, generation, preview, deploy — everything. Needs refactoring into components. |
| `hooks/useProject.ts` | 759 | Full project CRUD. Manages files, pages, routes, i18n, API routes, builds, deploys. Falls back to localStorage. |
| `hooks/useFiles.ts` | 446 | File tree UI state. Selected file, expanded folders, search, rename, create. Includes `useEditorTabs`. |
| `services/aiService.ts` | ~100 | AI proxy. Calls `POST /api/studio/chat`. Extracts code from markdown. |
| `services/projectService.ts` | 420 | Complete API client for `/api/canvas-builder/*`. All CRUD + build + deploy + export. |
| `services/speechService.ts` | ~80 | Text-to-speech via `@google/genai` Gemini SDK. Decodes PCM → Web Audio. |
| `types/file.ts` | ~200 | File types, icon mappings (30+ extensions), language detection, file templates. |
| `types/generation.ts` | ~300 | AI generation types, 5 model definitions, 9 system prompts, 5 presets. |
| `types/project.ts` | ~150 | Project, Page, Route, Build, Deploy, i18n types. |

---

## 6. Backend (Node.js)

### Tech Stack

| Tech | Purpose |
|---|---|
| **Express** | HTTP framework |
| **Socket.io** | Real-time updates |
| **Prisma** | Database ORM |
| **BullMQ** | Job queue (builds, deploys) |
| **Docker SDK** | Container management |
| **Stripe** | Billing |
| **Sharp** | Image processing |
| **FFmpeg** | Video processing |

### Current Backend APIs (Live)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/session` | GET | Auth check (session cookie) |
| `/api/agent/subscriptions/user/:id` | GET | Subscription validation |
| `/api/canvas/generate` | POST | SSE streaming code generation |
| `/api/canvas/generate/json` | POST | Non-streaming code generation |
| `/api/studio/chat` | POST | AI chat (alternate path) |
| `/api/canvas-builder/subdomains/check` | GET | Subdomain availability |
| `/api/canvas-builder/projects` | POST | Create project |
| `/api/canvas-builder/projects/:id/deploy` | POST | Deploy project |

### Planned Backend APIs

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/canvas/projects` | CRUD | Full project management |
| `/api/canvas/projects/:id/files` | CRUD | File management |
| `/api/canvas/projects/:id/build` | POST | Trigger build |
| `/api/canvas/projects/:id/build/status` | GET | Build status + logs |
| `/api/canvas/projects/:id/deploy` | POST | Trigger deploy |
| `/api/canvas/projects/:id/deploy/rollback` | POST | Rollback to previous |
| `/api/canvas/projects/:id/deploy/history` | GET | Deploy history |
| `/api/canvas/projects/:id/env` | CRUD | Environment variables |
| `/api/canvas/projects/:id/terminal` | WS | Terminal WebSocket |
| `/api/canvas/projects/:id/logs` | GET/WS | Build & runtime logs |
| `/api/canvas/assets/upload` | POST | Asset upload + processing |
| `/api/canvas/assets/:id` | GET | Retrieve processed asset |
| `/api/canvas/templates` | GET | Project templates |
| `/api/canvas/monitoring/:id/health` | GET | Project health status |

---

## 7. Database & State

### Current Schema (What Exists in Prisma)

```prisma
// Already in backend/prisma/schema.prisma:

model Agent {
  id            String   @id @default(cuid())
  agentId       String   @unique   // "gencraft-pro"
  name          String              // "GenCraft Pro"
  // ... standard agent fields
  subscriptions AgentSubscription[]
}

model AgentSubscription {
  id                   String   @id @default(cuid())
  userId               String
  agentId              String              // FK → Agent.agentId
  plan                 SubscriptionPlan    // daily | weekly | monthly | yearly
  price                Float
  status               SubscriptionStatus  // active | expired | cancelled
  startDate            DateTime
  expiryDate           DateTime
  stripeSubscriptionId String?
}
```

### Planned Schema (Canvas-Specific Models)

```prisma
// To be added to backend/prisma/schema.prisma:

model CanvasProject {
  id          String   @id @default(cuid())
  userId      String
  name        String
  slug        String   @unique          // URL-safe project name
  framework   String   @default("vite-react") // nextjs | vite-react | express
  description String?
  isPublic    Boolean  @default(false)
  status      String   @default("draft") // draft | building | deployed | error
  subdomain   String?  @unique          // myapp → myapp.gencraft.dev

  // Relations
  user        User          @relation(fields: [userId], references: [id])
  files       CanvasFile[]
  builds      CanvasBuild[]
  deploys     CanvasDeploy[]
  envVars     CanvasEnvVar[]
  assets      CanvasAsset[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([userId])
  @@index([subdomain])
}

model CanvasFile {
  id        String @id @default(cuid())
  projectId String
  path      String                    // "src/components/Header.tsx"
  content   String @db.Text           // File content
  language  String @default("typescript")
  size      Int    @default(0)
  hash      String?                   // Content hash for diffing

  project   CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([projectId, path])
  @@index([projectId])
}

model CanvasBuild {
  id         String   @id @default(cuid())
  projectId  String
  status     String   @default("queued") // queued | building | success | failed
  trigger    String   @default("manual") // manual | auto | webhook
  logs       String?  @db.Text
  duration   Int?                        // Build time in seconds
  artifactUrl String?                    // S3 URL of build output
  error      String?
  commitHash String?

  project    CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)

  startedAt  DateTime?
  finishedAt DateTime?
  createdAt  DateTime @default(now())

  @@index([projectId])
  @@index([status])
}

model CanvasDeploy {
  id         String   @id @default(cuid())
  projectId  String
  buildId    String
  status     String   @default("pending") // pending | deploying | live | rolled_back | failed
  url        String?                      // https://myapp.gencraft.dev
  version    Int      @default(1)
  isActive   Boolean  @default(true)      // Current live deploy

  project    CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)

  deployedAt DateTime?
  createdAt  DateTime @default(now())

  @@index([projectId])
  @@index([projectId, isActive])
}

model CanvasEnvVar {
  id        String @id @default(cuid())
  projectId String
  key       String
  value     String                       // Encrypted at rest
  isSecret  Boolean @default(false)

  project   CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@unique([projectId, key])
}

model CanvasAsset {
  id         String @id @default(cuid())
  projectId  String
  filename   String
  mimeType   String
  size       Int
  url        String                      // S3/CDN URL
  thumbnailUrl String?
  width      Int?
  height     Int?

  project    CanvasProject @relation(fields: [projectId], references: [id], onDelete: Cascade)

  createdAt  DateTime @default(now())

  @@index([projectId])
}
```

### State Management

| Layer | Technology | Purpose |
|---|---|---|
| **Client state** | React useState/useReducer | UI state, editor state |
| **Client cache** | localStorage | Offline history, unsaved work |
| **Server cache** | Redis | Session data, build status, rate limits |
| **Persistent** | PostgreSQL (Prisma) | Projects, files, builds, deploys, users |
| **Object store** | S3 | Build artifacts, assets, backups |
| **Queue** | BullMQ (Redis) | Build jobs, deploy jobs, asset processing |

---

## 8. Sandbox Environments

Every project/branch gets an isolated sandbox.

### Sandbox Lifecycle

```
[Create Sandbox]
    │
    ├── Spin up Docker container (from pre-warmed pool)
    ├── Mount project files
    ├── Inject env vars
    ├── Install dependencies (npm ci)
    ├── Start dev server
    │
[Active Sandbox]
    │
    ├── Developer edits code → hot reload
    ├── Terminal access (restricted)
    ├── Temporary database (auto-seeded)
    ├── Network isolation (no external access by default)
    │
[Destroy Sandbox]
    │
    ├── Auto-destroy after 30 min inactivity
    ├── Or manual cleanup
    ├── Temp database wiped
    └── Container removed
```

### Resource Limits per Sandbox

| Resource | Limit |
|---|---|
| CPU | 0.5 cores |
| Memory | 512 MB |
| Disk | 1 GB |
| Network | Internal only (no egress by default) |
| Lifetime | 30 min idle, 4 hour max |
| Processes | Max 50 |

### Tech Stack

| Tech | Purpose |
|---|---|
| **Docker** | Container isolation |
| **containerd** | Lightweight runtime (future) |
| **cgroup v2** | Resource limiting |
| **Network policies** | Sandbox-to-sandbox isolation |

---

## 9. CI/CD Automation (The Brain)

### Pipeline Flow

```
 1. Code change detected (save / git push / webhook)
         │
 2. ┌────▼────┐
    │ Install │  npm ci (cached node_modules)
    │  deps   │  ~5-15 seconds with cache
    └────┬────┘
         │
 3. ┌────▼────┐
    │  Lint   │  ESLint + TypeScript type check
    │ & Type  │  Fail fast on errors
    └────┬────┘
         │
 4. ┌────▼────┐
    │  Test   │  Unit tests (Vitest)
    │         │  Integration tests
    └────┬────┘
         │
 5. ┌────▼────┐
    │ Security│  npm audit
    │  Check  │  Secret scanning
    └────┬────┘
         │
 6. ┌────▼────────────────────────────┐
    │          BUILD                   │
    │  Frontend: next build / vite    │
    │  Backend: tsc + bundle          │
    │  Assets: optimize + upload CDN  │
    └────┬────────────────────────────┘
         │
 7. ┌────▼────┐
    │ Deploy  │  Zero-downtime rolling deploy
    │         │  Health check → swap traffic
    └────┬────┘
         │
 8. ┌────▼────┐
    │Monitor  │  Health probes every 30s
    │         │  Auto-rollback on failure
    └─────────┘
```

### Build Queue Architecture

```
┌──────────────────────────────────────────────┐
│                  BullMQ Queue                 │
│                                              │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐     │
│  │ Build   │  │ Build   │  │ Build   │     │
│  │ Job #1  │  │ Job #2  │  │ Job #3  │ ... │
│  └────┬────┘  └────┬────┘  └────┬────┘     │
│       │            │            │            │
└───────┼────────────┼────────────┼────────────┘
        │            │            │
   ┌────▼────┐  ┌────▼────┐  ┌────▼────┐
   │ Worker  │  │ Worker  │  │ Worker  │
   │ (Docker)│  │ (Docker)│  │ (Docker)│
   └─────────┘  └─────────┘  └─────────┘
```

---

## 10. Asset Pipeline

### Image Processing

```
Upload image (any format)
    │
    ├── Original → S3 (versioned)
    ├── Resize → multiple sizes (thumbnail, medium, large)
    ├── Convert → WebP + AVIF
    ├── Compress → quality optimization
    ├── Upload → CDN (CloudFront)
    └── Return → CDN URL + metadata
```

### Video Processing

```
Upload video
    │
    ├── Original → S3 (versioned)
    ├── Transcode → H.264 MP4 (720p, 1080p)
    ├── Thumbnail → Auto-generated poster frame
    ├── HLS → Adaptive streaming (future)
    ├── Upload → CDN
    └── Return → Playback URL + metadata
```

### Storage Architecture

| Layer | Technology | Purpose |
|---|---|---|
| **Hot storage** | S3 Standard | Recent assets, build artifacts |
| **CDN** | CloudFront | Global edge delivery |
| **Cold storage** | S3 Glacier (future) | Old versions, backups |
| **Cache** | Redis | CDN URL mappings, metadata |

---

## 11. Editor-First Experience

### What the Developer Sees

```
┌─────────────────────────────────────────────────────────────┐
│ ◉ ◉ ◉  GenCraft Pro            ▸ Run  │ ▸ Deploy  │ ⚙️    │
├────────┬──────────────────────────┬─────────────────────────┤
│        │  index.tsx  │ App.tsx  │ │                         │
│  FILES │─────────────────────────│      LIVE PREVIEW        │
│        │                         │                         │
│  📁 src│  import React from     │   ┌─────────────────┐   │
│  ├ App │    'react';             │   │                 │   │
│  ├ idx │                         │   │   Your App      │   │
│  📁 pub│  export default        │   │   Running Live   │   │
│  📁 sty│    function App() {    │   │                 │   │
│        │    return (             │   │                 │   │
│        │      <div>Hello</div>  │   └─────────────────┘   │
│        │    );                   │                         │
│        │  }                      │                         │
├────────┼──────────────────────────┼─────────────────────────┤
│  CHAT  │  TERMINAL               │   ERRORS (0)            │
│        │  $ npm run dev          │                         │
│  🤖 AI │  ✓ compiled in 1.2s    │   No errors! ✨         │
│        │  Server: localhost:3000 │                         │
│  Ask   │                         │                         │
│  me... │  $  █                   │                         │
└────────┴──────────────────────────┴─────────────────────────┘
```

### What the Developer NEVER Sees

- ❌ Server configuration (NGINX, Apache)
- ❌ Dockerfile or docker-compose
- ❌ CI/CD pipeline YAML
- ❌ SSL certificates
- ❌ DNS configuration
- ❌ SSH terminals
- ❌ Cloud console (AWS, GCP)
- ❌ Kubernetes manifests
- ❌ Load balancer settings
- ❌ Database admin panels

### Key UX Principles

1. **One-click deploy** — Click deploy, see a URL. Done.
2. **Human-readable errors** — "Your API endpoint `/users` is returning 500 because the database column `name` doesn't exist" instead of a stack trace.
3. **AI-first assistance** — The chat panel understands your project context and suggests fixes.
4. **Zero-config** — Framework detection, auto-install, auto-build. No config files to write.
5. **Preview-driven** — See changes live as you type. No manual refresh.

---

## 12. Monitoring & Recovery

### Automatic Monitoring

```
Deployed Project
    │
    ├── Health probes every 30 seconds
    │   └── HTTP GET / → expect 200
    │
    ├── Resource monitoring
    │   ├── CPU usage
    │   ├── Memory usage
    │   ├── Disk I/O
    │   └── Network traffic
    │
    ├── Error tracking
    │   ├── 5xx response rate
    │   ├── Unhandled exceptions
    │   ├── Memory leaks
    │   └── Crash loops
    │
    └── Log aggregation
        ├── stdout/stderr → centralized logs
        ├── Request logs → analytics
        └── Build logs → debug history
```

### Auto-Recovery Flow

```
Error detected (3 consecutive failed health checks)
    │
    ├── Is previous version available?
    │   ├── YES → Auto-rollback to last healthy deploy
    │   │         Notify developer: "Rolled back to v3 due to crash"
    │   │
    │   └── NO → Restart container
    │            If still failing → Mark as error
    │            Notify developer: "Project down, needs manual fix"
    │
    └── Log incident for post-mortem
```

---

## 13. AI Agent Role

### The Agent is Your DevOps Team

| Traditional Team | GenCraft Agent |
|---|---|
| DevOps Engineer | Build, deploy, infra automation |
| SRE | Monitoring, auto-rollback, uptime |
| DBA | Migrations, backups, scaling |
| Security Engineer | SSL, secrets, vulnerability scanning |
| Frontend Build Engineer | Asset optimization, CDN config |
| Platform Engineer | Container orchestration, scaling |

### Agent Capabilities

```
┌──────────────────────────────────────────────────┐
│               AI AGENT BRAIN                      │
│                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Code     │  │ Build    │  │ Infrastructure│  │
│  │ Analysis │  │ Pipeline │  │ Management    │  │
│  │          │  │          │  │              │  │
│  │ • Review │  │ • Detect │  │ • Provision  │  │
│  │ • Refact │  │ • Build  │  │ • Scale      │  │
│  │ • Debug  │  │ • Test   │  │ • Optimize   │  │
│  │ • Suggest│  │ • Deploy │  │ • Backup     │  │
│  └──────────┘  └──────────┘  └──────────────┘  │
│                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Config   │  │ Cost     │  │ Recovery      │  │
│  │ Generator│  │ Optimizer│  │ Manager       │  │
│  │          │  │          │  │              │  │
│  │ • Env    │  │ • Right  │  │ • Detect     │  │
│  │ • NGINX  │  │   size   │  │ • Rollback   │  │
│  │ • Docker │  │ • Cache  │  │ • Restart    │  │
│  │ • DB     │  │ • CDN    │  │ • Notify     │  │
│  └──────────┘  └──────────┘  └──────────────┘  │
└──────────────────────────────────────────────────┘
```

---

## 14. Implementation Phases

### Phase 1: Foundation (Current ✅)
- [x] Single-page code generation (SSE streaming)
- [x] Multi-provider AI (Mistral, Anthropic, OpenAI, xAI, Groq)
- [x] Auth gates + subscription billing
- [x] Live preview in sandboxed iframe
- [x] Code view + split view
- [x] Deploy to subdomain (basic)
- [x] Project history (localStorage)
- [x] Pricing page with Stripe checkout

### Phase 2: Multi-File Editor (Next 🔄)
- [ ] Wire BuilderMode into App.tsx (toggle between single/multi-file)
- [ ] Integrate Monaco Editor (replace textarea)
- [ ] Activate FileTree + EditorTabs
- [ ] Multi-file AI generation (scaffold entire projects)
- [ ] File persistence to backend API (not just localStorage)
- [ ] Push Prisma models: CanvasProject, CanvasFile

### Phase 3: Build Pipeline
- [ ] Docker-based build runner
- [ ] BullMQ job queue for builds
- [ ] Build log streaming (WebSocket)
- [ ] Build artifact storage (S3)
- [ ] Framework detection (Next.js / Vite / Express)
- [ ] Dependency caching (npm ci with cache)

### Phase 4: Deploy & Infrastructure
- [ ] Zero-downtime rolling deploys
- [ ] Subdomain DNS automation (wildcard)
- [ ] NGINX config generation per project
- [ ] SSL automation (Let's Encrypt)
- [ ] Deploy history + one-click rollback
- [ ] Container health monitoring

### Phase 5: Sandbox Environments
- [ ] Isolated Docker containers per project
- [ ] Pre-warmed container pool
- [ ] Temporary database per sandbox
- [ ] Resource limits (CPU, memory, disk)
- [ ] Auto-cleanup on inactivity
- [ ] Terminal access (xterm.js + WebSocket)

### Phase 6: Full-Stack & Advanced
- [ ] Backend code generation (Express/Fastify APIs)
- [ ] Database schema generation (Prisma)
- [ ] API route scaffolding
- [ ] Asset pipeline (image + video processing)
- [ ] Real-time collaboration (multiplayer editing)
- [ ] i18n system
- [ ] Custom domain support
- [ ] AI debugging assistant

---

## 15. API Reference

### Authentication
All APIs require a valid session cookie from `/api/auth/session`.

### GenCraft-Specific Subscription
- **Agent ID:** `gencraft-pro`
- **Plans:** Weekly ($7), Monthly ($19), Yearly ($120)
- **Stripe Products:**
  - Weekly: `prod_Tw36BsSKDR1veG` / `price_1SyB0lKFZS9GJlvaqVY5lrtn`
  - Monthly: `prod_Tw36SntVndsseC` / `price_1SyB0lKFZS9GJlvaLs7Tz50Z`
  - Yearly: `prod_Tw37kVk120znTf` / `price_1SyB0mKFZS9GJlvafQ7L63YN`

### Core Endpoints

```
# AI Generation
POST   /api/canvas/generate          # SSE streaming code generation
POST   /api/canvas/generate/json     # Non-streaming fallback
POST   /api/studio/chat              # AI chat endpoint

# Project CRUD
GET    /api/canvas-builder/projects
POST   /api/canvas-builder/projects
GET    /api/canvas-builder/projects/:id
PUT    /api/canvas-builder/projects/:id
DELETE /api/canvas-builder/projects/:id

# Files
GET    /api/canvas-builder/projects/:id/files
POST   /api/canvas-builder/projects/:id/files
PUT    /api/canvas-builder/projects/:id/files/:fileId
DELETE /api/canvas-builder/projects/:id/files/:fileId

# Build
POST   /api/canvas-builder/projects/:id/build
GET    /api/canvas-builder/projects/:id/build/status
GET    /api/canvas-builder/projects/:id/build/logs

# Deploy
POST   /api/canvas-builder/projects/:id/deploy
GET    /api/canvas-builder/projects/:id/deploy/status
POST   /api/canvas-builder/projects/:id/deploy/rollback
GET    /api/canvas-builder/projects/:id/deploy/history

# Subdomains
GET    /api/canvas-builder/subdomains/check?name=myapp

# Assets
POST   /api/canvas/assets/upload
GET    /api/canvas/assets/:id

# Subscriptions
GET    /api/agent/subscriptions/user/:userId?status=active
POST   /api/stripe/checkout
POST   /api/stripe/webhook
POST   /api/stripe/verify-session
```

---

## 16. Environment Variables

### Frontend (.env)
```bash
# API
VITE_API_BASE_URL=https://onelastai.co

# AI (client-side TTS only)
VITE_GEMINI_API_KEY=           # Google Gemini for text-to-speech
```

### Backend (.env)
```bash
# Database
DATABASE_URL=postgresql://...

# Redis
REDIS_URL=redis://...

# AI Providers
MISTRAL_API_KEY=               # Primary for canvas-app
ANTHROPIC_API_KEY=             # Fallback
OPENAI_API_KEY=                # Secondary
XAI_API_KEY=                   # Grok models
GROQ_API_KEY=                  # Fast inference

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_GENCRAFT-PRO_WEEKLY=price_1SyB0lKFZS9GJlvaqVY5lrtn
STRIPE_PRICE_GENCRAFT-PRO_MONTHLY=price_1SyB0lKFZS9GJlvaLs7Tz50Z
STRIPE_PRICE_GENCRAFT-PRO_YEARLY=price_1SyB0mKFZS9GJlvafQ7L63YN

# Storage
AWS_S3_BUCKET=
AWS_S3_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# Docker (Build Pipeline)
DOCKER_HOST=                   # Docker socket or remote host
SANDBOX_IMAGE=                 # Base sandbox Docker image
SANDBOX_MAX_LIFETIME=14400     # 4 hours in seconds
SANDBOX_IDLE_TIMEOUT=1800      # 30 min in seconds

# Deploy
DEPLOY_DOMAIN=gencraft.dev     # Wildcard domain for subdomains
NGINX_CONFIG_PATH=/etc/nginx/conf.d/
SSL_EMAIL=                     # Let's Encrypt email

# Monitoring
LOG_LEVEL=info
ERROR_WEBHOOK_URL=             # Slack/Discord webhook for alerts
```

---

## TL;DR

```
┌────────────────────────────┐     ┌────────────────────────────┐
│      DEVELOPER DOES        │     │      AGENT DOES            │
│                            │     │                            │
│  ✅ Write TypeScript code  │     │  ✅ Build everything       │
│  ✅ Design UI/UX           │     │  ✅ Test automatically     │
│  ✅ Use the web editor     │     │  ✅ Deploy to production   │
│  ✅ Ask AI for help        │     │  ✅ Manage infrastructure  │
│                            │     │  ✅ Scale when needed      │
│  ❌ No servers             │     │  ✅ Optimize assets        │
│  ❌ No YAML                │     │  ✅ Handle SSL/DNS         │
│  ❌ No SSH                 │     │  ✅ Monitor & auto-heal    │
│  ❌ No DevOps              │     │  ✅ Backup & rollback      │
│  ❌ No cloud console       │     │  ✅ Cost optimization      │
└────────────────────────────┘     └────────────────────────────┘
```

**Developer = UI/UX + code only**
**Platform = everything else**

---

*Last updated: February 7, 2026*
*Platform: GenCraft Pro — onelastai.co/canvas-app/*
