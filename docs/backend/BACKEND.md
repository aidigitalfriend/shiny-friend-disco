# One Last AI — Backend Documentation

> **Version:** 2.0.0  
> **Runtime:** Node.js 18+ · Express 5 · Prisma 6  
> **Database:** PostgreSQL (Amazon RDS Proxy)  
> **Cache:** Redis (Redis Cloud) + LRU in-memory fallback  
> **Port:** 3005 (production) · `localhost:3005` (development)  

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Tech Stack](#tech-stack)
3. [Directory Structure](#directory-structure)
4. [Server Entry Point](#server-entry-point)
5. [Middleware Stack](#middleware-stack)
6. [API Router & Routes](#api-router--routes)
7. [Database — PostgreSQL + Prisma](#database--postgresql--prisma)
8. [Database Schema (56 Models)](#database-schema-56-models)
9. [Caching & Rate Limiting](#caching--rate-limiting)
10. [AI Providers](#ai-providers)
11. [Real-Time — Socket.IO](#real-time--socketio)
12. [Background Jobs (BullMQ)](#background-jobs-bullmq)
13. [Agent System](#agent-system)
14. [Services Layer](#services-layer)
15. [Scripts](#scripts)
16. [Environment Variables](#environment-variables)
17. [PM2 Production Config](#pm2-production-config)
18. [Health & Status Endpoints](#health--status-endpoints)
19. [Error Handling](#error-handling)
20. [Development Workflow](#development-workflow)
21. [Deployment](#deployment)

---

## Architecture Overview

```
                    ┌──────────────┐
 Browser ──HTTPS──▶ │    NGINX     │
                    │  (reverse    │
                    │   proxy)     │
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
       ┌────────────┐ ┌────────┐ ┌───────────┐
       │  Frontend   │ │Backend │ │ Canvas App│
       │  Next.js    │ │Express │ │  Vite +   │
       │  :3000      │ │ :3005  │ │  React    │
       └──────┬─────┘ └───┬────┘ │  :3001    │
              │            │      └───────────┘
              │            │
              │     ┌──────┴──────┐
              │     ▼             ▼
              │ ┌────────┐  ┌─────────┐
              │ │PostgreSQL│ │  Redis  │
              │ │(RDS)    │ │ (Cloud) │
              │ └─────────┘ └─────────┘
              │        │
              │    ┌───┴────┐
              │    ▼        ▼
              │ ┌─────┐ ┌──────┐
              │ │ S3  │ │Stripe│
              │ └─────┘ └──────┘
              │
       ┌──────┴──────┐
       │  Socket.IO   │
       │  (real-time) │
       └─────────────┘
```

**Key principles:**
- Express 5 API server shares an HTTP server with Socket.IO
- All routes mount under `/api` via the centralized `api-router.js`
- PostgreSQL via Prisma ORM — ZERO localStorage, everything in the database
- Redis for caching + BullMQ job queues; LRU in-memory fallback when Redis is unavailable
- Standardized JSON responses: `{ success, message, data?, errors? }`

---

## Tech Stack

| Layer              | Technology                              |
| ------------------ | --------------------------------------- |
| Runtime            | Node.js ≥ 18                            |
| Framework          | Express 5.1                             |
| ORM                | Prisma 6.9 (`@prisma/client`)           |
| Database           | PostgreSQL (Amazon RDS Proxy)            |
| Cache              | Redis (ioredis) + LRU in-memory fallback |
| Real-time          | Socket.IO 4.8                           |
| Job Queue          | BullMQ 5.x (Redis-backed)               |
| Auth               | JWT (`jsonwebtoken`) + bcryptjs          |
| 2FA                | `otplib` + `speakeasy`                  |
| Payments           | Stripe 20.x                             |
| Email              | SendGrid (`@sendgrid/mail`) + Nodemailer |
| Storage            | AWS S3 (`@aws-sdk/client-s3`)            |
| AI — OpenAI        | `openai` 6.x                            |
| AI — Anthropic     | `@anthropic-ai/sdk` 0.71                |
| AI — Google        | `@google/genai` 1.38 + `@google/generative-ai` |
| AI — Groq          | `groq-sdk` 0.37                         |
| AI — Cohere        | `cohere-ai` 7.20                        |
| AI — Mistral       | `@mistralai/mistralai` 1.11             |
| AI — RunwayML      | `@runwayml/sdk` 3.11                    |
| Vector DBs         | Pinecone + Qdrant                        |
| Image Processing   | Sharp 0.34 + Jimp                        |
| Video Processing   | fluent-ffmpeg + ffmpeg-static            |
| OCR                | Tesseract.js 5.1                         |
| NLP                | `natural` 8.1 + `sentiment` 5.0         |
| Code Execution     | E2B Code Interpreter                     |
| Monitoring         | OpenTelemetry + Sentry + New Relic       |
| Security           | Helmet + CORS + express-rate-limit       |
| Validation         | express-validator + Zod                  |
| Logging            | Pino + Winston + Morgan                  |

---

## Directory Structure

```
backend/
├── server-simple.js           # Main entry point (Express + Socket.IO)
├── package.json               # Dependencies & scripts
├── prisma.config.ts           # Prisma config
├── eslint.config.mjs          # ESLint config
│
├── prisma/
│   └── schema.prisma          # Database schema (56 models)
│
├── lib/                       # Core libraries & utilities
│   ├── prisma.js              # Prisma client singleton + connection
│   ├── cache.js               # Redis/LRU cache + rate limiters
│   ├── auth-middleware.js      # JWT auth middleware
│   ├── auth-lockout.js         # Progressive auth lockout
│   ├── plan-middleware.js      # Subscription plan enforcement
│   ├── tracking-middleware.js  # Visitor/pageview/API tracking
│   ├── validation.js           # Request validation utils
│   ├── validation-utils.js     # Additional validation helpers
│   ├── stripe.js               # Stripe client instance
│   ├── db.js                   # Legacy DB utilities
│   ├── source-utils.js         # Source attribution helpers
│   ├── job-queue.js            # BullMQ queue manager
│   ├── job-workers.js          # BullMQ worker definitions
│   │
│   ├── agent-strict-prompts.js       # Agent personality prompts (18 agents)
│   ├── agent-intelligence-service.js # Agent decision engine + editor tools
│   ├── agent-memory-service.js       # Agent memory (learn/recall)
│   ├── agent-tools-service.js        # 188 tool execution engine
│   ├── agent-tools.js                # Tool definitions registry
│   ├── personality-integration.js    # Character enforcement wrapper
│   │
│   ├── ai-canvas-provider.js   # AI canvas/app generation
│   ├── multimodal-ai-service.js # Multi-provider AI routing
│   ├── canvas-tool-definitions.js # Canvas tool schema
│   ├── canvas-tool-executor.js    # Canvas tool execution
│   │
│   ├── analytics-tracker.js    # Event/metric tracking
│   ├── image-processing-service.js  # Sharp/Jimp image ops
│   ├── video-processing-service.js  # FFmpeg video ops
│   ├── archive-processing-service.js # ZIP/archive ops
│   ├── azure-vision-service.js      # Azure Computer Vision
│   ├── web-dev-tools-service.js     # Web dev utilities
│   └── web-frontend-service.js      # Frontend generation service
│
├── models/                    # Prisma-compatible model helpers
│   ├── User.js                # User CRUD operations
│   ├── Agent.js               # Agent CRUD
│   ├── AgentFile.js           # Agent file management
│   ├── AgentMemory.js         # Agent memory storage
│   ├── Analytics.js           # Analytics queries
│   ├── ChatSession.js         # Chat session CRUD
│   ├── ChatFeedback.js        # Chat feedback
│   ├── ChatSettings.js        # Per-user chat settings
│   ├── ChatQuickAction.js     # Quick action templates
│   ├── ChatCanvasFile.js      # Canvas file storage
│   ├── ChatCanvasHistory.js   # Canvas version history
│   ├── ChatCanvasProject.js   # Canvas project management
│   ├── Transaction.js         # Payment transactions
│   ├── UserFavorites.js       # User favorites
│   ├── CommunityPost.js       # Community posts (via Prisma)
│   ├── CommunitySuggestion.js # Community suggestions
│   ├── CommunityComment.js    # Community comments
│   ├── CommunityEvent.js      # Community events
│   ├── CommunityGroup.js      # Community groups
│   ├── CommunityLike.js       # Community likes
│   ├── CommunityMembership.js # Group memberships
│   ├── CommunityMetrics.js    # Community analytics
│   ├── CommunityModeration.js # Content moderation
│   ├── ContactMessage.js      # Contact form messages
│   ├── Consultation.js        # Consultation requests
│   ├── JobApplication.js      # Career applications
│   ├── SupportTicket.js       # Support tickets
│   ├── WebinarRegistration.js # Webinar signups
│   └── index.js               # Model barrel export
│
├── routes/                    # API route handlers (45 files)
│   ├── api-router.js          # ★ Central router — mounts all routes
│   ├── auth.js                # Authentication (signup/login/2FA/reset)
│   ├── user.js                # User profile & settings
│   ├── user-preferences.js    # User preferences (themes, chat history)
│   ├── user-memory.js         # User memory profile
│   ├── agents.js              # Agent CRUD & listing
│   ├── agent-chat-stream.js   # Streaming agent chat (SSE)
│   ├── agent-memory-routes.js # Agent memory & tools API
│   ├── agent-search.js        # Web search + AI summary
│   ├── agent-performance.js   # Agent usage metrics
│   ├── agent-system-routes.js # Orchestrator + specialized agents
│   ├── agentSubscriptions.js  # Agent plan subscriptions
│   ├── analytics.js           # Analytics data
│   ├── admin-dashboard.js     # Admin panel APIs
│   ├── admin-analytics.js     # Admin analytics
│   ├── billing.js             # Stripe billing/webhooks
│   ├── canvas-routes.js       # Canvas generation
│   ├── canvas-project-routes.js    # Canvas project CRUD
│   ├── canvas-builder-routes.js    # AI app builder
│   ├── canvas-deploy-routes.js     # Deploy to Vercel/Railway/Netlify/CF
│   ├── canvas-database-routes.js   # Schema inspect + query runner
│   ├── canvas-monitoring-routes.js # Logs, errors, health
│   ├── canvas-asset-routes.js      # Project asset management
│   ├── canvas-video-editor-routes.js # AI video editor
│   ├── chat.js                # Chat messages
│   ├── chat-sessions.js       # Chat session management
│   ├── studio.js              # AI Studio (multi-provider chat)
│   ├── community.js           # Community posts/comments/likes
│   ├── favorites.js           # User favorites
│   ├── gamification.js        # XP, levels, badges
│   ├── suggestions.js         # AI suggestions
│   ├── support.js             # Support tickets + contact
│   ├── careers.js             # Job postings & applications
│   ├── webinars.js            # Webinar management
│   ├── newsletter.js          # Newsletter + early access
│   ├── tools.js               # Platform tools API
│   ├── media-routes.js        # Image/video/audio processing
│   ├── uploads.js             # File uploads + proxy downloads
│   ├── video-router.js        # RunwayML video generation
│   ├── ai-core-routes.js      # RAG, LangChain, LangGraph
│   ├── marketplace-routes.js  # Plugin SDK, sandbox, permissions
│   ├── apps-routes.js         # App deployment hosting
│   ├── app-hosting-routes.js  # Hosting billing & usage
│   ├── sandbox-routes.js      # ECS container lifecycle
│   └── jobs.js                # Background job management
│
├── services/                  # Business logic & agent services
│   ├── orchestrator.js        # Multi-agent orchestrator
│   ├── build-agent.js         # Code build agent
│   ├── code-generation-agent.js # Code generation
│   ├── code-execution-service.js # E2B code execution
│   ├── debug-agent.js         # Debugging agent
│   ├── deploy-agent.js        # Deployment agent
│   ├── documentation-agent.js # Documentation agent
│   ├── filesystem-agent.js    # File system agent
│   ├── refactor-agent.js      # Refactoring agent
│   ├── test-agent.js          # Test generation agent
│   ├── ui-agent.js            # UI generation agent
│   ├── canvas-file-manager.js # Canvas file management
│   ├── email.js               # Email sending (SendGrid)
│   ├── langchain-service.js   # LangChain integration
│   ├── langgraph-service.js   # LangGraph workflows
│   ├── media-service.js       # Media processing
│   ├── permission-system.js   # Role-based permissions
│   ├── plugin-sdk.js          # Plugin system SDK
│   ├── rag-engine.js          # RAG (Retrieval-Augmented Generation)
│   ├── sandbox-loader.js      # ECS sandbox loader
│   ├── subscription-cron.js   # Subscription expiration cron
│   └── video-generation-service.js # RunwayML video generation
│
└── scripts/                   # Utility & seed scripts
    ├── seed-agents.js         # Seed 18 agents into database
    ├── seed-admins.cjs        # Seed admin users
    ├── seed-canvas-templates.js # Seed canvas templates
    ├── create-stripe-products-new.js # Create Stripe products
    ├── fix-stripe-monthly-prices.js  # Audit/fix Stripe prices
    ├── list-stripe-products.js       # List Stripe products
    └── check-tools.mjs               # Verify tool registrations
```

---

## Server Entry Point

**File:** `server-simple.js` (1,162 lines)

The main server file initializes everything in this order:

```
1. Load dotenv (.env)
2. Import Express, Socket.IO, AWS S3, os, crypto
3. Import Prisma client (lib/prisma.js)
4. Import middleware (tracking, cache, rate limiters)
5. Import api-router.js
6. Import subscription cron, agent services, job queue
7. Create Express app + HTTP server + Socket.IO
8. Apply middleware stack (see below)
9. Mount health/status endpoints directly on app
10. Mount API router at /api
11. Set up Socket.IO event handlers
12. Connect to PostgreSQL
13. Start subscription cron job
14. Initialize BullMQ job queue + workers
15. Listen on PORT (3005)
```

---

## Middleware Stack

Requests pass through middleware in this exact order:

```
1. helmet()                    — Security headers
2. cors()                      — CORS (ALLOWED_ORIGINS env)
3. express.json({ limit: 10mb }) — JSON body parsing
4. cookieParser()              — Cookie parsing
5. initializeTracking          — Initialize tracking context
6. trackVisitorMiddleware      — Assign/track visitor ID
7. trackPageViewMiddleware     — Record page views
8. trackApiMiddleware          — Record API usage
9. Metrics recorder            — Per-request latency & status tracking
10. Per-route rate limiters    — Applied at the route level
```

**Do not reorder** — cookie parsing must happen before tracking, tracking before routes.

---

## API Router & Routes

**File:** `routes/api-router.js` (647 lines)

All routes mount under `/api` via `app.use('/api', apiRouter)`.

### Route Map

| Prefix                    | Router                     | Description                      |
| ------------------------- | -------------------------- | -------------------------------- |
| `/api/health`             | inline                     | API health check                 |
| `/api/version`            | inline                     | API version info                 |
| `/api/auth`               | `auth.js`                  | Signup, login, 2FA, reset pass   |
| `/api/cookie-consent`     | inline                     | Cookie consent read/write        |
| `/api/user/memory`        | `user-memory.js`           | User memory profile              |
| `/api/user/preferences`   | `user-preferences.js`      | User preferences (DB-backed)     |
| `/api/users`, `/api/user` | `user.js`                  | User profile & settings          |
| `/api/agents`             | `agents.js`                | Agent CRUD & listing             |
| `/api/agents/*`           | `agent-memory-routes.js`   | Agent memory & tools             |
| `/api/agent/subscriptions`| `agentSubscriptions.js`    | Agent plan subscriptions         |
| `/api/agent/chat-stream`  | `agent-chat-stream.js`     | Streaming agent chat (SSE)       |
| `/api/agent/search`       | `agent-search.js`          | Web search + AI summary          |
| `/api/agent/performance`  | `agent-performance.js`     | Agent usage metrics              |
| `/api/agent/prompts`      | inline                     | Agent system prompts + tools     |
| `/api/media`              | `media-routes.js`          | Image/video/audio processing     |
| `/api/canvas`             | `canvas-routes.js`         | Canvas generation + deploy       |
| `/api/canvas-projects`    | `canvas-project-routes.js` | Canvas project CRUD              |
| `/api/canvas-builder`     | `canvas-builder-routes.js` | AI app builder                   |
| `/api/uploads`            | `uploads.js`               | File uploads + proxy downloads   |
| `/api/agent-system`       | `agent-system-routes.js`   | Orchestrator + agents            |
| `/api/ai-core`            | `ai-core-routes.js`        | RAG, LangChain, LangGraph        |
| `/api/marketplace`        | `marketplace-routes.js`    | Plugin SDK, sandbox              |
| `/api/newsletter`         | `newsletter.js`            | Newsletter + early access        |
| `/api/video`              | `video-router.js`          | RunwayML video generation        |
| `/api/apps`               | `apps-routes.js`           | App deployment hosting           |
| `/api/apps/hosting`       | `app-hosting-routes.js`    | Hosting billing & usage          |
| `/api/sandbox`            | `sandbox-routes.js`        | ECS container lifecycle          |
| `/api/admin/dashboard`    | `admin-dashboard.js`       | Admin panel APIs                 |
| `/api/admin/analytics`    | `admin-analytics.js`       | Admin analytics                  |
| `/api/tools`              | `tools.js`                 | Platform tools API               |
| `/api/database`           | `canvas-database-routes.js`| Schema inspection, query runner  |
| `/api/monitoring`         | `canvas-monitoring-routes.js` | Logs, errors, health          |
| `/api/assets`             | `canvas-asset-routes.js`   | Project asset management         |
| `/api/video-editor`       | `canvas-video-editor-routes.js` | AI video editor             |
| `/api/analytics`          | `analytics.js`             | Analytics data                   |
| `/api/gamification`       | `gamification.js`          | XP, levels, badges               |
| `/api/community`          | `community.js`             | Community posts/comments/likes   |
| `/api/support`            | `support.js`               | Support tickets                  |
| `/api/contact`            | `support.js`               | Contact form                     |
| `/api/billing`            | `billing.js`               | Stripe billing/webhooks          |
| `/api/careers`            | `careers.js`               | Job postings & applications      |
| `/api/webinars`           | `webinars.js`              | Webinar management               |
| `/api/favorites`          | `favorites.js`             | User favorites                   |
| `/api/suggestions`        | `suggestions.js`           | AI suggestions                   |
| `/api/chat`               | `chat.js`                  | Chat messages                    |
| `/api/chat/sessions`      | `chat-sessions.js`         | Chat session management          |
| `/api/studio`             | `studio.js`                | AI Studio (multi-provider chat)  |
| `/api/jobs`               | `jobs.js`                  | Background job management        |
| `/api/subscriptions`      | `agentSubscriptions.js`    | Subscription alias               |

### Response Format

All API responses follow this standard shape:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": { ... },
  "errors": []
}
```

---

## Database — PostgreSQL + Prisma

### Connection

| Property   | Value                                         |
| ---------- | --------------------------------------------- |
| Database   | PostgreSQL                                     |
| Hosting    | Amazon RDS Proxy                               |
| ORM        | Prisma 6.9                                     |
| Client     | Singleton from `backend/lib/prisma.js`         |
| Config     | `DATABASE_URL` environment variable            |
| Schema     | `backend/prisma/schema.prisma` (1,811 lines)   |

### Prisma Client (`lib/prisma.js`)

```javascript
import { PrismaClient } from '@prisma/client';

// Singleton — avoids multiple connections in development
const globalForPrisma = globalThis;
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['query', 'error', 'warn']
    : ['error'],
  errorFormat: 'pretty',
});
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

### Key Operations

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Push schema changes to database (no migration files)
npx prisma db push

# Create a migration (tracks changes in SQL files)
npx prisma migrate dev --name <description>

# Deploy migrations to production  
npx prisma migrate deploy

# Open Prisma Studio (visual DB browser)
npx prisma studio
```

---

## Database Schema (56 Models)

> **File:** `backend/prisma/schema.prisma` — 1,811 lines, 56 Prisma models

### User & Authentication (3 models)

| Model          | Description                                | Key Fields |
| -------------- | ------------------------------------------ | ---------- |
| `User`         | Core user account                          | id, email, name, password, authMethod, role, twoFactorEnabled, preferences (JSON), socialLinks (JSON) |
| `UserSecurity` | Extended security settings                 | userId (FK), loginHistory, securityQuestions |
| `AuthLockout`  | Progressive lockout tracking               | identifier, failedAttempts, lockoutUntil, lockoutLevel |

### Agent System (4 models)

| Model                  | Description              | Key Fields |
| ---------------------- | -------------------------| ---------- |
| `Agent`                | AI agent configuration   | agentId, name, personality, temperature, voiceId, specialty, status |
| `AgentSubscription`    | Agent plan subscriptions | userId (FK), agentId (FK), plan, status, stripeSubscriptionId |
| `AgentFile`            | Files attached to agents | agentId (FK), filename, url, mimeType |
| `AgentPersonalization` | Per-user agent customization | userId (FK), agentId (FK), nickname, customPrompt |

### Memory (3 models)

| Model               | Description              | Key Fields |
| -------------------- | ------------------------ | ---------- |
| `AgentMemory`        | Agent conversation memory | userId (FK), agentId, memoryType, content, importance |
| `UserMemoryProfile`  | User-level memory profile | userId (FK), displayName, personalContext, preferences (JSON) |
| `UserPreferences`    | User settings & themes   | userId (FK), theme, language, fontSize, chatHistory (JSON) |

### Chat System (6 models)

| Model                | Description              | Key Fields |
| -------------------- | ------------------------ | ---------- |
| `ChatSession`        | Conversation session     | userId (FK), agentId, title, messageCount, lastMessageAt |
| `ChatMessage`        | Individual message       | sessionId (FK), role, content, model, tokenCount |
| `ChatFeedback`       | Per-message feedback     | userId (FK), messageId, rating, comment |
| `ChatSettings`       | Per-user chat config     | userId (FK), defaultModel, temperature, maxTokens |
| `ChatQuickAction`    | Quick action templates   | userId (FK), label, prompt, category |
| `ChatAnalyticsInteraction` | Chat usage analytics | userId (FK), agentId, provider, model, tokenCount, responseTime |

### Canvas System (7 models)

| Model                  | Description              | Key Fields |
| ---------------------- | ------------------------ | ---------- |
| `ChatCanvasFile`       | Canvas-generated files   | sessionId, filename, content, language |
| `ChatCanvasHistory`    | Canvas version history   | canvasFileId (FK), content, version |
| `ChatCanvasProject`    | Canvas project metadata  | userId (FK), title, description, files (JSON) |
| `CanvasProject`        | Full canvas app project  | userId (FK), name, type, framework, status, files (JSON), settings (JSON) |
| `CanvasBuild`          | Build logs + artifacts   | projectId (FK), status, buildLog, duration |
| `CanvasDeployment`     | Deployment records       | projectId (FK), provider, url, status, environment |
| `CanvasTemplate`       | Reusable project templates | name, category, framework, files (JSON) |

### Canvas Infrastructure (5 models)

| Model                    | Description            | Key Fields |
| ------------------------ | ---------------------- | ---------- |
| `CanvasDeployCredential` | Deploy provider creds  | userId (FK), provider, encryptedToken |
| `CanvasAsset`            | Project assets (S3)    | projectId (FK), userId (FK), filename, s3Key, mimeType |
| `CanvasMonitoringLog`    | App monitoring logs    | projectId, level, message, metadata (JSON) |
| `CanvasErrorGroup`       | Grouped error tracking | projectId, fingerprint, count, lastOccurredAt |
| `AppHostingPlan`         | SaaS hosting plans     | userId (FK), projectId, plan, status, bandwidth, storage |

### Payments & Transactions (2 models)

| Model           | Description              | Key Fields |
| --------------- | ------------------------ | ---------- |
| `Transaction`   | Payment records          | userId (FK), type, amount, currency, stripePaymentId, status |
| `AppUsageRecord`| Usage-based billing data | userId (FK), planId (FK), metric, value, billedAt |

### Analytics & Tracking (7 models)

| Model             | Description              | Key Fields |
| ----------------- | ------------------------ | ---------- |
| `Visitor`         | Unique visitor tracking  | userId (FK), visitorId, ip, userAgent, firstVisit |
| `Session`         | Visit sessions           | visitorId, sessionId, startedAt, endedAt, pageCount |
| `PageView`        | Page view records        | userId (FK), path, referrer, duration |
| `AnalyticsEvent`  | Custom events            | userId (FK), eventType, eventData (JSON) |
| `ToolUsage`       | Tool usage tracking      | userId (FK), toolId, category, executionTime |
| `UserEvent`       | User lifecycle events    | userId (FK), eventType, metadata (JSON) |
| `ApiUsage`        | API call tracking        | userId (FK), endpoint, method, statusCode, responseTime |

### Community (8 models)

| Model                  | Description              | Key Fields |
| ---------------------- | ------------------------ | ---------- |
| `CommunityPost`       | User posts               | userId (FK), title, content, category, likes, comments |
| `CommunityComment`    | Post comments            | userId (FK), postId (FK), content |
| `CommunityLike`       | Post/comment likes       | userId (FK), postId (FK) |
| `CommunityGroup`      | Community groups         | name, description, category, memberCount |
| `CommunityMembership` | Group memberships        | userId (FK), groupId (FK), role |
| `CommunityEvent`      | Community events         | groupId (FK), title, date, location |
| `CommunityContent`    | Shared content           | userId, groupId, contentType, content |
| `CommunitySuggestion` | Feature suggestions      | userId (FK), title, description, votes, status |
| `CommunityModeration` | Moderation actions       | userId, contentType, action, reason |
| `CommunityMetrics`    | Community analytics      | groupId, metric, value, period |

### Support & Contact (3 models)

| Model            | Description              | Key Fields |
| ---------------- | ------------------------ | ---------- |
| `SupportTicket`  | Support tickets          | userId (FK), subject, description, status, priority |
| `ContactMessage` | Contact form messages    | name, email, subject, message, status |
| `NewsletterSubscriber` | Newsletter signups  | email, name, source, status |

### Careers & Events (3 models)

| Model                 | Description              | Key Fields |
| --------------------- | ------------------------ | ---------- |
| `JobApplication`      | Career applications      | name, email, position, resume, status |
| `Consultation`        | Consultation requests    | name, email, company, projectType |
| `WebinarRegistration` | Webinar signups          | userId (FK), webinarId, email |

### User Data (2 models)

| Model           | Description              | Key Fields |
| --------------- | ------------------------ | ---------- |
| `UserFavorites` | User favorites/bookmarks | userId (FK), itemType, itemId, metadata (JSON) |
| `LabExperiment` | AI Lab experiments       | userId, name, type, config (JSON), results (JSON) |

### Debate (1 model)

| Model    | Description              | Key Fields |
| -------- | ------------------------ | ---------- |
| `Debate` | AI debate sessions       | userId, topic, agent1Id, agent2Id, rounds (JSON), winner |

### Enums

```prisma
enum UserRole    { user, admin, moderator, premium }
enum AuthMethod  { password, google, github, magic_link }
```

---

## Caching & Rate Limiting

**File:** `backend/lib/cache.js` (356 lines)

### Redis Connection

- **Provider:** Redis Cloud (Redis Labs)
- **URL:** `REDIS_URL` environment variable
- **Fallback:** LRU in-memory cache when Redis is unavailable

### Rate Limiters

| Limiter      | Window    | Max Requests | Scope                     |
| ------------ | --------- | ------------ | ------------------------- |
| `global`     | 15 min    | 500/IP       | All requests              |
| `api`        | 15 min    | 2,000/IP     | API routes                |
| `auth`       | 15 min    | 10/IP        | Authentication attempts   |
| `upload`     | 1 hour    | 100/IP       | File uploads              |
| `search`     | 1 min     | 100/IP       | Search queries            |
| `agent`      | 1 min     | 60/IP        | AI agent interactions     |
| `community`  | 1 hour    | 50/IP        | Community posting         |

### Usage

```javascript
import { rateLimiters, cache } from './lib/cache.js';

// Apply rate limiter to a route
router.use('/agents', rateLimiters.agent);

// Use cache
await cache.set('key', value, ttlSeconds);
const cached = await cache.get('key');
```

---

## AI Providers

The backend integrates with 11 AI providers:

| Provider   | SDK                       | Models                         | Use Case |
| ---------- | ------------------------- | ------------------------------ | -------- |
| OpenAI     | `openai`                  | GPT-4, GPT-4o, GPT-4o-mini    | Chat, code, images |
| Anthropic  | `@anthropic-ai/sdk`       | Claude 3.5, Claude 3           | Chat, analysis |
| Google     | `@google/genai`           | Gemini 2.0 Flash, Gemini Pro   | Chat, multimodal |
| Groq       | `groq-sdk`                | Llama 3.3-70B                  | Fast inference |
| Cerebras   | REST API                  | Llama 3.3-70B                  | Ultra-fast inference |
| Cohere     | `cohere-ai`               | Command R+                     | RAG, embeddings |
| Mistral    | `@mistralai/mistralai`    | Mistral Large                  | Chat, code |
| RunwayML   | `@runwayml/sdk`           | Gen-3 Alpha                    | Video generation |
| ElevenLabs | REST API                  | Various voices                 | Text-to-speech |
| Azure      | `microsoft-cognitiveservices-speech-sdk` | Azure Vision | OCR, image analysis |
| Pinecone   | `@pinecone-database/pinecone` | Vector search             | RAG embeddings |

### Provider Routing

The `multimodal-ai-service.js` handles intelligent routing across providers based on:
- Model preference
- Token availability
- Rate limits
- Fallback chains

---

## Real-Time — Socket.IO

Socket.IO server shares the Express HTTP server on port 3005.

### Events

| Event              | Direction       | Description                     |
| ------------------ | --------------- | ------------------------------- |
| `join-room`        | client → server | Join a collaboration room       |
| `user-joined`      | server → room   | Notify room of new user         |
| `room-state`       | server → client | Send current room users         |
| `cursor-move`      | client → server | Send cursor position            |
| `cursor-update`    | server → room   | Broadcast cursor position       |
| `content-change`   | client → server | Send content edit               |
| `content-update`   | server → room   | Broadcast content edit          |
| `editor-state`     | client → server | Push editor state for AI agents |
| `typing-start`     | client → server | Typing indicator start          |
| `typing-stop`      | client → server | Typing indicator stop           |
| `user-typing`      | server → room   | Broadcast typing                |
| `user-left`        | server → room   | Notify room of disconnection    |

### CORS

Socket.IO CORS origins **must stay in sync** with Express CORS — both read from `ALLOWED_ORIGINS`.

---

## Background Jobs (BullMQ)

**Files:** `lib/job-queue.js`, `lib/job-workers.js`

- Backed by Redis (same `REDIS_URL`)
- Managed via `jobQueue.init(io)` — receives Socket.IO for real-time job status
- Workers registered at startup via `registerAllWorkers()`

### Recurring Jobs

| Job                | Schedule     | Description                |
| ------------------ | ------------ | -------------------------- |
| `session-cleanup`  | Daily 3 AM   | Clean expired sessions     |
| `analytics-rollup` | Daily 4 AM   | Aggregate daily analytics  |

---

## Agent System

### 18 AI Agents + 1 Random Selector

Defined in `lib/agent-strict-prompts.js`. Each agent has:
- Unique personality & system prompt
- Custom temperature (0.5–0.9)
- Assigned voice (OpenAI TTS)
- Specialty area

### 188 Tools Across 24 Categories

Tool definitions in `lib/agent-tools.js`, execution in `lib/agent-tools-service.js`.

Categories: Core Utilities, Document Parsing, Image Processing, Video Processing, Archive/ZIP, Developer Tools, Web & Frontend, Database, API & Integrations, AI & ML, Security, Agent Intelligence, File System, Content & Markdown, Analytics & Monitoring, Convenience, Finance & Accounting, Project Management, Communication & Email, CRM & Sales, HR & Recruiting, Legal & Compliance, Marketing & SEO, Data & BI.

### Agent Memory

- **Short-term:** Conversation context within session
- **Long-term:** Stored in `AgentMemory` table (PostgreSQL)
- **User profile:** `UserMemoryProfile` for cross-session preferences

See `docs/backend/AGENTS.md` for the full agent roster.

---

## Services Layer

`backend/services/` contains higher-level business logic:

| Service                       | Description                              |
| ----------------------------- | ---------------------------------------- |
| `orchestrator.js`             | Multi-agent task coordination            |
| `build-agent.js`              | Code building                            |
| `code-generation-agent.js`    | AI code generation                       |
| `code-execution-service.js`   | E2B sandboxed code execution             |
| `debug-agent.js`              | Automated debugging                      |
| `deploy-agent.js`             | Deployment automation                    |
| `documentation-agent.js`      | Documentation generation                 |
| `filesystem-agent.js`         | File system operations                   |
| `refactor-agent.js`           | Code refactoring                         |
| `test-agent.js`               | Automated test generation                |
| `ui-agent.js`                 | UI component generation                  |
| `canvas-file-manager.js`      | Canvas project file management           |
| `email.js`                    | SendGrid + Nodemailer email sending      |
| `langchain-service.js`        | LangChain chain execution                |
| `langgraph-service.js`        | LangGraph stateful workflows             |
| `media-service.js`            | Media processing pipeline                |
| `permission-system.js`        | Role-based access control                |
| `plugin-sdk.js`               | Plugin system SDK                        |
| `rag-engine.js`               | RAG with Pinecone/Qdrant vectors         |
| `sandbox-loader.js`           | ECS sandbox container loader             |
| `subscription-cron.js`        | Subscription expiration checker          |
| `video-generation-service.js` | RunwayML video generation pipeline       |

---

## Scripts

Run from `backend/` directory:

```bash
# Seed 18 AI agents
node scripts/seed-agents.js

# Seed admin users
node scripts/seed-admins.cjs

# Seed canvas templates
node scripts/seed-canvas-templates.js

# Create Stripe products & prices
node scripts/create-stripe-products-new.js

# Audit/fix Stripe monthly prices
node scripts/fix-stripe-monthly-prices.js --dry-run  # audit only
node scripts/fix-stripe-monthly-prices.js             # apply fixes

# List all Stripe products
node scripts/list-stripe-products.js

# Verify tool registrations
node scripts/check-tools.mjs
```

---

## Environment Variables

Required variables in `backend/.env`:

### Database
```
DATABASE_URL=postgresql://user:pass@host:5432/dbname
```

### Redis
```
REDIS_URL=redis://default:password@host:port
```

### Server
```
PORT=3005
NODE_ENV=production
ALLOWED_ORIGINS=https://onelastai.co,https://www.onelastai.co,https://apps.onelastai.co
```

### Authentication
```
JWT_SECRET=<random-secret>
ADMIN_ACCESS_KEY=<admin-key>
```

### AI Providers
```
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GEMINI_API_KEY=AI...
GROQ_API_KEY=gsk_...
CEREBRAS_API_KEY=csk-...
COHERE_API_KEY=...
MISTRAL_API_KEY=...
ELEVENLABS_API_KEY=...
RUNWAYML_API_KEY=...
```

### AWS
```
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=ap-southeast-1
AWS_S3_BUCKET=...
```

### Stripe
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_*_MONTHLY=price_...  (19 agent monthly prices)
STRIPE_PRICE_*_YEARLY=price_...   (19 agent yearly prices)
```

### Email
```
SENDGRID_API_KEY=SG...
```

### Monitoring
```
SENTRY_DSN=...
NEW_RELIC_LICENSE_KEY=...
```

---

## PM2 Production Config

**File:** `ecosystem.config.cjs`

| Process            | Port | CWD                          | Script               | Max Memory |
| ------------------ | ---- | ---------------------------- | -------------------- | ---------- |
| `shiny-frontend`   | 3000 | `frontend/`                  | `npm start`          | 500M       |
| `shiny-backend`    | 3005 | `backend/`                   | `server-simple.js`   | 500M       |
| `neural-link-backend` | 3200 | `Onelastai-neural-link/backend/` | `server.js`    | 500M       |
| `canvas-app`       | 3001 | `canvas-app/`                | `npx vite preview`   | 300M       |

All processes: fork mode, auto-restart, 10 max restarts, 4s restart delay.

---

## Health & Status Endpoints

### `GET /health` (unauthenticated)

Returns full infrastructure health:
```json
{
  "status": "healthy",
  "timestamp": "...",
  "environment": "production",
  "version": "2.0.0",
  "services": { "openai": true, "anthropic": true, ... },
  "infrastructure": {
    "redis": "connected",
    "postgresql": "connected",
    "postgresLatencyMs": 2,
    "s3": "connected"
  }
}
```

### `GET /api/health` (unauthenticated)

Simplified database-focused health:
```json
{
  "status": "healthy",
  "database": "postgresql",
  "latencyMs": 2,
  "timestamp": "..."
}
```

### `GET /api/status` (unauthenticated)

Full API status with all endpoints, agent statuses, AI provider statuses, response metrics.

---

## Error Handling

### API Router Error Handler

The centralized error handler in `api-router.js` catches:

| Error Type                     | HTTP Code | Response                    |
| ------------------------------ | --------- | --------------------------- |
| `ValidationError`              | 400       | Validation error + details  |
| `JsonWebTokenError`            | 401       | Invalid token               |
| `TokenExpiredError`            | 401       | Token expired               |
| `PrismaClientKnownRequestError`| 500      | Database error              |
| `PrismaClientValidationError`  | 500       | Database error              |
| Other                          | 500       | Internal server error       |

### Server-Level Error Handler

`server-simple.js` has a catch-all:
```javascript
app.use((err, req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});
```

### Graceful Shutdown

SIGTERM/SIGINT handlers:
1. Shut down BullMQ job queue
2. Disconnect Prisma (close DB pool)
3. Exit process

---

## Development Workflow

```bash
# From monorepo root
npm install          # Install all dependencies
npm run dev          # Start frontend (3100) + backend (watch)

# Backend only
cd backend
npm run dev          # Start server (no watch)
npm run dev:watch    # Start with nodemon (auto-restart on changes)

# Database operations
cd backend
npx prisma generate  # Regenerate client after schema changes
npx prisma db push   # Push schema to database
npx prisma studio    # Visual DB browser (localhost:5555)

# Linting
npm run lint         # ESLint fix
```

---

## Deployment

### Production Server

- **Host:** `ubuntu@47.130.228.100`
- **SSH:** `ssh -i one-last-ai.pem ubuntu@47.130.228.100`
- **Path:** `/home/ubuntu/shiny-friend-disco`

### Deploy Flow

```bash
# 1. Push changes
git push origin main

# 2. SSH into server
ssh -i one-last-ai.pem ubuntu@47.130.228.100

# 3. Pull & build
cd /home/ubuntu/shiny-friend-disco
git pull origin main
cd frontend && npm run build
cd ../canvas-app && npm run build

# 4. Sync schema (if changed)
cd ../backend && npx prisma db push

# 5. Restart processes
pm2 restart all
# or selectively:
pm2 restart shiny-frontend shiny-backend canvas-app
```

### Nginx Reverse Proxy

- `onelastai.co` → `shiny-frontend` (port 3000)
- `api.onelastai.co` → `shiny-backend` (port 3005)
- `apps.onelastai.co` → `canvas-app` (port 3001)
- `maula.onelastai.co` → `neural-link-backend` (port 3200)

---

*Last updated: February 2026*
