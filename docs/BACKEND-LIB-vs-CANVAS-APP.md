# Backend/Lib vs Canvas-App Usage Analysis

## Executive Summary

**backend/lib** contains 28 shared utility files used by:
- ✅ **Backend routes** (primary consumer via `/api/*` endpoints)
- 🔴 **Canvas-app** (browser SPA - CANNOT import directly, must use HTTP API)
- ✅ **Other backend services** (server-to-server imports)

Canvas-app should **NOT** import from backend/lib directly because it's a **browser application** that cannot run Node.js code. It must call backend endpoints instead.

---

## Backend/Lib File Inventory (28 files)

| # | File | Type | Primary Purpose | Can Canvas-App Use? | How? |
|---|------|------|---|---|---|
| 1 | **prisma.js** | DB ORM | PostgreSQL client initialization | 🔴 NO | Via `/api/*` routes that return data |
| 2 | **cache.js** | Cache/Redis | In-memory & Redis caching, rate limiters | 🔴 NO | Via routes with built-in rate limiting |
| 3 | **validation-utils.js** | Validation | Input validation helpers | 🔴 NO | Via form validation in frontend |
| 4 | **validation.js** | Validation | Validator class definitions | 🔴 NO | Via form validation in frontend |
| 5 | **auth-middleware.js** | Auth | `requireAuth()`, `optionalAuth()`, `requireAdmin()` | 🔴 NO | Via authenticated API endpoints |
| 6 | **tracking-middleware.js** | Analytics | User action tracking middleware | 🔴 NO | Via API calls (tracking happens server-side) |
| 7 | **analytics-tracker.js** | Analytics | Analytics events & metrics | 🔴 NO | Via `/api/analytics` route |
| 8 | **canvas-tool-definitions.js** | Tools | Canvas tool definitions (for AI) | ✅ YES* | Via canvasApi or API endpoints |
| 9 | **canvas-tool-executor.js** | Tools | Executes canvas tools | 🔴 NO | Via `/api/canvas/execute-tool` |
| 10 | **tool-definitions.js** | Tools | Generic tool definitions | ✅ MAYBE | Via API endpoints |
| 11 | **agent-tools-service.js** | Agents | Agent tool registration & execution | 🔴 NO | Via AI agent routes |
| 12 | **agent-memory-service.js** | Agents | Agent memory/context management | 🔴 NO | Server-side only |
| 13 | **agent-intelligence-service.js** | Agents | Agent reasoning & decision making | 🔴 NO | Server-side only |
| 14 | **agent-strict-prompts.js** | Agents | System prompts for agents | 🔴 NO | Server-side only |
| 15 | **ai-canvas-provider.js** | AI | Canvas-specific AI provider | ✅ MAYBE | Via canvasApi or `/api/canvas/ai` |
| 16 | **image-processing-service.js** | Processing | Image manipulation & optimization | 🔴 NO | Via `/api/media/process-image` |
| 17 | **video-processing-service.js** | Processing | Video manipulation & optimization | 🔴 NO | Via `/api/canvas/video/*` |
| 18 | **archive-processing-service.js** | Processing | Archive creation & extraction | 🔴 NO | Via `/api/archive/*` routes |
| 19 | **multimodal-ai-service.js** | AI | Multi-modal AI (images, text, etc) | 🔴 NO | Via `/api/ai/multimodal` |
| 20 | **personality-integration.js** | Integration | Personality/behavior system | 🔴 NO | Server-side only |
| 21 | **azure-vision-service.js** | AI | Azure Computer Vision API | 🔴 NO | Via routes that use it |
| 22 | **web-dev-tools-service.js** | Dev Tools | Web development utilities | 🔴 NO | Server-side only |
| 23 | **web-frontend-service.js** | Frontend | Frontend generation/management | 🔴 NO | Via build/deployment routes |
| 24 | **stripe.js** | Payment | Stripe payment configuration | 🔴 NO | Via `/api/billing/*` routes |
| 25 | **db.js** | DB Helper | Database query helpers | 🔴 NO | Via ORM/routes |
| 26 | **index.js** | Export Hub | Exports all above 25 files | ✅ YES | Via index for server imports |

**Legend**: 
- ✅ YES = Canvas-app can directly use
- ✅ MAYBE = Can use in specific contexts
- 🔴 NO = Cannot use (Node.js only, or should use via HTTP)

---

## Detailed Usage Map

### A. What Canvas-App CAN'T Use (23/26 files)

#### 1. Database Layer (Can't use directly)
```
backend/lib/prisma.js
├─ Used by: All backend routes
├─ Canvas-app access: ❌ Via /api/* endpoints only
└─ Why: Browser can't run Prisma ORM directly
```

#### 2. Cache/Rate Limiting (Can't use directly)
```
backend/lib/cache.js
├─ Exports: cache, rateLimiters
├─ Used by: Rate-limited routes
├─ Canvas-app access: ❌ Built-in to API routes
└─ Why: Server-state, browser gets rate-limited responses
```

#### 3. Authentication (Can't use directly)
```
backend/lib/auth-middleware.js
├─ Exports: requireAuth, optionalAuth, requireAdmin
├─ Used by: Protected routes
├─ Canvas-app access: ❌ Via authenticated API calls
└─ Why: Auth is server-side, canvas-app sends auth tokens
```

#### 4. Validation (Can't use directly)
```
backend/lib/validation.js
backend/lib/validation-utils.js
├─ Used by: Backend routes for input validation
├─ Canvas-app access: ❌ Can do client-side validation in React
└─ Why: Different validation libraries/patterns
```

#### 5. Tracking/Analytics (Can't use directly)
```
backend/lib/tracking-middleware.js
backend/lib/analytics-tracker.js
├─ Used by: Routes to track events
├─ Canvas-app access: ❌ Via /api/analytics endpoint
└─ Why: Tracking happens server-side when API called
```

#### 6. Processing Services (Can't use directly)
```
backend/lib/image-processing-service.js
backend/lib/video-processing-service.js
backend/lib/archive-processing-service.js
├─ Used by: Routes handling media
├─ Canvas-app access: ❌ Via /api/media/* endpoints
└─ Why: Heavy lifting needs server resources
```

#### 7. Agent Services (Can't use directly)
```
backend/lib/agent-tools-service.js
backend/lib/agent-memory-service.js
backend/lib/agent-intelligence-service.js
backend/lib/agent-strict-prompts.js
├─ Used by: Agent orchestration routes
├─ Canvas-app access: ❌ Via /api/canvas/agent-stream
└─ Why: Server-side AI orchestration
```

#### 8. AI Services (Can't use directly)
```
backend/lib/ai-canvas-provider.js
backend/lib/multimodal-ai-service.js
backend/lib/azure-vision-service.js
├─ Used by: AI routes
├─ Canvas-app access: ❌ Via canvasApi wrapper
└─ Why: API keys are server-side only
```

#### 9. Other Services (Can't use directly)
```
backend/lib/personality-integration.js
backend/lib/web-dev-tools-service.js
backend/lib/web-frontend-service.js
backend/lib/stripe.js
backend/lib/db.js
├─ Purpose: Server logic
├─ Canvas-app access: ❌ Never directly
└─ Why: Core backend infrastructure
```

---

### B. Canvas-App HOW TO Access Backend/Lib Functionality

#### Pattern 1: Via canvasApi HTTP Wrapper ✅
```typescript
// canvas-app/hooks/useBuild.ts
import canvasApi from '../services/canvasApi';

// Behind the scenes, this calls:
// POST /api/canvas/build
// ↓ (backend route uses canvas-tool-definitions.js & buildService)
// ↓ (returns data to canvas-app)

const result = await canvasApi.build.startBuild(projectId, config);
```

#### Pattern 2: Via Direct API Endpoints ✅
```typescript
// canvas-app/stores/editorStore.ts

const saveProject = async (projectData) => {
  // POST /api/canvas/editor/save
  // ↓ (backend stored with prisma from lib/prisma.js)
  const response = await fetch('/api/canvas/editor/save', {
    method: 'POST',
    body: JSON.stringify(projectData),
  });
  return response.json();
};
```

#### Pattern 3: Via Authentication (built-in to all routes) ✅
```typescript
// Canvas-app sends cookies/tokens with every request
// Backend route uses auth-middleware.js to verify:

// fetch('/api/canvas/...', {
//   credentials: 'include', // sends cookies
//   headers: { 'Authorization': 'Bearer token' }
// })

// ↓ Backend validates with requireAuth()
// ↓ Proceeds with canvas logic
```

---

## Current Canvas-App Usage of Backend/Lib

### What canvas-app IS Currently Using:

**Only via HTTP API calls (CORRECT ✅):**

| Canvas-App File | Functionality | Backend/Lib Used | How |
|---|---|---|---|
| `hooks/useBuild.ts` | Build projects | buildService (uses cache.js) | Via `/api/canvas/build` |
| `hooks/useTerminal.ts` | Execute commands | terminalService (uses validation) | Via `/api/canvas/terminal/*` |
| `hooks/useVideoEditor.ts` | Process videos | videoEditorService (uses videoProcessing) | Via `/api/canvas/video/*` |
| `hooks/useEditor.ts` | Save projects | routes (uses prisma.js) | Via `/api/canvas/editor/*` |
| `stores/editorStore.ts` | Project persistence | Routes + prisma | Via API endpoints |

### What canvas-app should NOT be doing:

🔴 **Never do this in canvas-app:**
```typescript
// ❌ WRONG: Browser can't run Node.js
import { prisma } from '../../backend/lib/prisma.js';
import agent from '../../backend/lib/agent-tools-service.js';
import cache from '../../backend/lib/cache.js';
```

---

## Summary Table: Backend/Lib Access from Canvas-App

```
┌─────────────────────────────────────────────────────────────┐
│                    CANVAS-APP ARCHITECTURE                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Canvas-App (Browser SPA)                                  │
│  ├── React hooks                                           │
│  ├── Zustand stores                                        │
│  ├── TypeScript components                                │
│  └── canvasApi wrapper                                    │
│           ↓ (HTTP only)                                   │
│  ┌──────────────────────────────────────┐                 │
│  │ Backend HTTPEndpoints (/api/*)      │                 │
│  │ ├── /api/canvas/build               │                 │
│  │ ├── /api/canvas/terminal/*          │                 │
│  │ ├── /api/canvas/video/*             │                 │
│  │ ├── /api/canvas/editor/*            │                 │
│  │ └── /api/canvas/agent-stream        │                 │
│  └──────────────────────────────────────┘                 │
│           ↓ (routes)                                      │
│  ┌───────────────────────────────────────┐                │
│  │ Backend Services (40+)                │                │
│  │ ├── buildService                      │                │
│  │ ├── videoEditorService                │                │
│  │ ├── terminalService                   │                │
│  │ └── ... etc                           │                │
│  └───────────────────────────────────────┘                │
│           ↓ (uses)                                        │
│  ┌────────────────────────────────────────┐               │
│  │ Backend/Lib (28 files)                 │               │
│  │ ├── prisma.js (ORM)                    │               │
│  │ ├── cache.js (Redis/memory)            │               │
│  │ ├── validation*.js                     │               │
│  │ ├── auth-middleware.js                 │               │
│  │ ├── agent-tools-service.js             │               │
│  │ ├── ai-*.js                            │               │
│  │ ├── *-processing-service.js            │               │
│  │ └── ... etc (server-only utilities)    │               │
│  └────────────────────────────────────────┘               │
│           ↓ (uses)                                        │
│  ┌────────────────────────────────────────┐               │
│  │ External Services/APIs                 │               │
│  │ ├── PostgreSQL (Prisma)                │               │
│  │ ├── Redis (caching)                    │               │
│  │ ├── OpenAI/Claude/Gemini (AI)          │               │
│  │ ├── AWS S3 (storage)                   │               │
│  │ └── Stripe (payments)                  │               │
│  └────────────────────────────────────────┘               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Conclusion

| Layer | Access Level | Method |
|---|---|---|
| Canvas-App ↔ Backend/Lib | 🔴 NEVER DIRECT | HTTP API endpoints only |
| Backend Routes ↔ Backend/Lib | ✅ FULL ACCESS | `import { ... } from '../lib/...'` |
| Backend Services ↔ Backend/Lib | ✅ FULL ACCESS | `import { ... } from '../lib/...'` |

**Key Rule**: Canvas-app is a **browser SPA**. It can ONLY communicate with backend via HTTP. It cannot import Node.js modules directly. All backend/lib functionality is accessed through `/api/*` routes.
