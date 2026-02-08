# 🎨 GenCraft Pro — Canvas App Architecture

> AI-Powered App Builder IDE  
> Stack: React 19 + Vite 6 + Tailwind 4 + Monaco Editor + Sandpack  
> Port: 3001 | Route: `/canvas-app/`

---

## Overview

GenCraft Pro is a browser-based IDE that lets users describe an app in natural language and generates full working code with live preview. Users can deploy apps to custom subdomains.

---

## Core Architecture

```
App.tsx (1,227 lines)
    │
    ├── Auth Check: GET /api/auth/session
    ├── Plan Check: GET /api/agent/subscriptions/user/:id
    │
    ├── Sidebar (9 tabs):
    │   ├── Chat      → AI conversation
    │   ├── Files     → File tree
    │   ├── Templates → Starter templates
    │   ├── History   → Version history
    │   ├── Build     → Build status
    │   ├── Assets    → Media/assets
    │   ├── Database  → DB schema
    │   ├── Monitor   → Error/perf monitoring
    │   └── Agent     → AI agent operations
    │
    ├── Editor: Monaco Editor (VS Code engine)
    │
    └── Preview: Sandpack Live Preview
```

---

## AI Models (5)

| Model | Provider | Purpose |
|-------|----------|---------|
| Claude 3.5 Sonnet | Anthropic | Primary code generation |
| GPT-4o | OpenAI | General code + reasoning |
| Grok 3 | xAI | Fast code generation |
| Codestral | Mistral | Specialized code gen |
| Llama 3.3 70B | Groq | Open-source alternative |

---

## Services (16 files)

| Service | File | Purpose |
|---------|------|---------|
| Agent Service | `agentService.ts` | 14 agent-ops endpoints (execute, diagnose, deploy, rollback) |
| Anthropic Service | `anthropicService.ts` | Claude API direct integration |
| Auth Service | `authService.ts` | Authentication management |
| Build Service | `buildService.ts` | Build pipeline with logs/errors/artifacts |
| Canvas Service | `canvasService.ts` | Main canvas AI interactions |
| Database Service | `databaseService.ts` | Tables, schema, query, migrations, seed, Prisma gen |
| Deployment Service | `deploymentService.ts` | 5-platform deploy (Maula, Vercel, Netlify, Railway, Cloudflare) |
| Editor Bridge | `editorBridge.ts` | Code ↔ file tree bidirectional sync |
| Git Service | `gitService.ts` | In-memory virtual git (init, stage, commit, diff) |
| History Service | `historyService.ts` | Version/change history management |
| i18n Service | `i18nService.ts` | Internationalization support |
| Monitoring Service | `monitoringService.ts` | Error tracking, performance, Web Vitals |
| Page Service | `pageService.ts` | Page/route management |
| Route Service | `routeService.ts` | API route management |
| Template Service | `templateService.ts` | Project templates |
| Testing Service | `testingService.ts` | Test generation/execution |

---

## Components

### Core Layout
| Component | Purpose |
|-----------|---------|
| Sidebar | Left sidebar with 9 tabs |
| Editor Panel | Monaco editor with multi-file support |
| Preview Panel | Live Sandpack preview |
| AI Chat Panel | Conversation thread with AI |

### Feature Panels
| Component | Purpose |
|-----------|---------|
| FileTree | Project file browser |
| TemplateGallery | Browse starter templates |
| BuildPanel | Build status, logs, artifacts |
| DeployPanel | Deploy to 5 platforms |
| DatabasePanel | Schema designer, query runner |
| MonitorPanel | Errors, performance, health |
| AgentPanel | Autonomous agent execution |
| HistoryPanel | Version history timeline |

---

## State Management (Zustand)

| Store | Manages |
|-------|---------|
| buildStore | Build status, logs, errors |
| deployStore | Deployment state, credentials, URLs |
| editorStore | Active file, cursor, content |
| projectStore | Files, pages, routes, settings |
| terminalStore | Terminal output, commands |

---

## API Endpoints Used

### Code Generation
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/canvas/generate` | One-shot code generation |
| POST | `/api/canvas/stream` | SSE streaming code generation |

### Project Management
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/canvas-projects` | List projects |
| POST | `/api/canvas-projects` | Create project |
| GET | `/api/canvas-projects/:id` | Get project |
| PUT | `/api/canvas-projects/:id` | Update project |
| DELETE | `/api/canvas-projects/:id` | Delete project |

### Deployment
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/canvas/deploy` | Deploy to platform |
| GET | `/api/canvas/credentials` | Get saved credentials |
| POST | `/api/canvas/credentials` | Save platform credential |

### Building
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/canvas-builder/build/:projectId` | Start build |
| GET | `/api/canvas-builder/build/:buildId/status` | Build status |

### Subdomains
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/canvas-builder/subdomains/check?subdomain=name` | Check availability |

---

## Deployment Flow

```
User clicks "Deploy" in canvas-app
    │
    ├── Static App (no backend):
    │   POST /api/canvas/deploy
    │       │
    │       ▼
    │   Write files to /var/www/apps/{slug}/
    │       │
    │       ▼
    │   NGINX serves at {slug}.apps.onelastai.co
    │
    └── Dynamic App (has backend):
        POST /api/canvas/deploy
            │
            ▼
        Build Docker image
            │
            ▼
        Deploy container → auto-port
            │
            ▼
        NGINX proxy → {slug}.apps.onelastai.co → container:port
```

---

## Deploy Platforms

| Platform | Config | Token Required |
|----------|--------|----------------|
| Maula (OneLast) | Built-in | No |
| Vercel | `VERCEL_TOKEN` | Yes |
| Netlify | `NETLIFY_TOKEN` | Yes |
| Railway | `RAILWAY_TOKEN` | Yes |
| Cloudflare Pages | `CLOUDFLARE_TOKEN` | Yes |

---

## Subdomain System

### Validation Rules
- 3-30 characters
- Pattern: `^[a-z0-9-]+$`
- No leading/trailing hyphens
- No consecutive hyphens
- Reserved names blocked: `www`, `api`, `admin`, `mail`, `app`, `dev`, `staging`, `test`, `blog`, `docs`, `help`, `support`, `status`

### Flow
```
User types "my-cool-app"
    │
    ▼
GET /api/canvas-builder/subdomains/check?subdomain=my-cool-app
    │
    ├── Available: ✅ Show green check
    │
    └── Taken: ❌ Show alternatives
        (my-cool-app-1, my-cool-app-pro, etc.)
```

---

## Database Schema (Canvas Models)

```sql
CanvasProject (25 fields)
    ├── files (JSON)        -- File tree
    ├── pages (JSON)        -- Route pages
    ├── subdomain (unique)  -- Deploy subdomain
    ├── hasBackend (bool)   -- Needs Docker?
    ├── database (JSON)     -- DB config
    ├── forkedFromId        -- Fork source
    └── status: draft | building | deployed | error

CanvasBuild (15 fields)
    ├── containerImage      -- Docker image
    ├── logs (text)         -- Build logs
    ├── duration            -- Build time (seconds)
    └── status: pending | building | success | failed

CanvasDeployment (17 fields)
    ├── type: static | container | serverless
    ├── containerImage      -- For Docker
    ├── containerPort       -- For Docker
    ├── requestCount        -- Traffic counter
    ├── bandwidthUsed       -- Bandwidth (BigInt)
    └── status: pending | deploying | live | failed | stopped

CanvasTemplate (14 fields)
    ├── category: landing | ecommerce | dashboard | blog | portfolio | saas
    ├── isPremium           -- Paid template?
    ├── price               -- Template price
    └── usageCount          -- Times used
```
