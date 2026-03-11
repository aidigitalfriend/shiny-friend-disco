# One Last AI — Full Platform Audit

> Deep audit of every app, backend, tool, endpoint, and feature in the monorepo  
> Generated: 2025-02-28  
> Repository: `aidigitalfriend/shiny-friend-disco`

---

## Table of Contents

1. [Platform Overview](#1-platform-overview)
2. [Architecture Map](#2-architecture-map)
3. [Codebase Metrics](#3-codebase-metrics)
4. [Backend Hub — shiny-backend (Port 3005)](#4-backend-hub--shiny-backend-port-3005)
5. [Sub-Backend 1 — canvas-app-backend (Port 3006)](#5-sub-backend-1--canvas-app-backend-port-3006)
6. [Sub-Backend 2 — universal-canvas-backend (Port 3007)](#6-sub-backend-2--universal-canvas-backend-port-3007)
7. [Sub-Backend 3 — universal-chat-backend (Port 3008)](#7-sub-backend-3--universal-chat-backend-port-3008)
8. [Sub-Backend 4 — ai-studio-demo-backend (Port 3009)](#8-sub-backend-4--ai-studio-demo-backend-port-3009)
9. [Sub-Backend 5 — tools-backend (Port 3010)](#9-sub-backend-5--tools-backend-port-3010)
10. [Sub-Backend 6 — community-backend (Port 3011)](#10-sub-backend-6--community-backend-port-3011)
11. [Sub-Backend 7 — live-support-backend (Port 3012)](#11-sub-backend-7--live-support-backend-port-3012)
12. [Sub-Backend 8 — lab-backend (Port 3013)](#12-sub-backend-8--lab-backend-port-3013)
13. [Frontend — shiny-frontend (Port 3000)](#13-frontend--shiny-frontend-port-3000)
14. [Canvas Studio (Port 3001)](#14-canvas-studio-port-3001)
15. [AI Studio Demo (Port 3002)](#15-ai-studio-demo-port-3002)
16. [Canvas App (Vestigial)](#16-canvas-app-vestigial)
17. [Sandbox Container (Docker/ECS)](#17-sandbox-container-dockerecs)
18. [Neural Link Backend (Port 3200 — Dead)](#18-neural-link-backend-port-3200--dead)
19. [Database Schema (42 Models)](#19-database-schema-42-models)
20. [AI Agents (18 + Random)](#20-ai-agents-18--random)
21. [Agent Tools (12 Tools)](#21-agent-tools-12-tools)
22. [Nginx Routing Map](#22-nginx-routing-map)
23. [Cross-Cutting Concerns](#23-cross-cutting-concerns)
24. [Duplication & Technical Debt](#24-duplication--technical-debt)
25. [Completeness Assessment](#25-completeness-assessment)

---

## 1. Platform Overview

**One Last AI** is a full-stack AI SaaS platform with 18 personality agents, a canvas/code IDE, 29 developer tools, 13 AI lab experiments, gamification, marketplace, billing, admin analytics, community features, and live support.

| Metric | Value |
|--------|-------|
| Total apps | **14 PM2 processes** (3 frontend + 9 backend + 1 dead + 1 Docker) |
| Total lines of code | **603,813** |
| Total API endpoints | **~580+** |
| Total frontend pages | **187** |
| Total frontend API routes | **163** |
| Total Prisma models | **42** |
| Total AI agents | **18 + Random selector** |
| Total agent tools | **12** |
| Total npm dependencies | **~500+ unique across all apps** |
| Database | PostgreSQL (AWS RDS) |
| Cache | Redis Cloud |
| File storage | AWS S3 |
| Domains | 7 active subdomains |

---

## 2. Architecture Map

```
                              ┌─────────────────────────────┐
                              │        NGINX (SSL)          │
                              │   onelastai.co + subdomains │
                              └─────────┬───────────────────┘
                                        │
         ┌──────────────────────────────┼──────────────────────────────┐
         │                              │                              │
    ┌────▼────┐                  ┌──────▼──────┐               ┌──────▼──────┐
    │ FRONTEND │                  │   BACKEND   │               │  FRONTENDS  │
    │ :3000    │                  │   HUB :3005 │               │ :3001 :3002 │
    │ Next.js  │                  │  AUTH ONLY  │               │ Vite/Next   │
    └────┬─────┘                  └──────┬──────┘               └─────────────┘
         │                               │
         │   ┌───────────────────────────┼───────────────────────────┐
         │   │           │           │           │           │       │       │       │
         │ ┌─▼──┐   ┌──▼──┐   ┌──▼──┐   ┌──▼──┐   ┌──▼──┐ ┌─▼──┐ ┌─▼──┐ ┌─▼──┐
         │ │3006│   │3007 │   │3008 │   │3009 │   │3010 │ │3011│ │3012│ │3013│
         │ │cnvs│   │bild │   │chat │   │demo │   │tool│ │comm│ │sup │ │lab │
         │ │ app│   │     │   │     │   │     │   │    │ │    │ │    │ │    │
         │ └──┬─┘   └──┬──┘   └──┬──┘   └──┬──┘   └──┬─┘ └──┬─┘ └──┬─┘ └──┬─┘
         │    │         │         │         │         │      │      │      │
         │    └─────────┴─────────┴─────────┴─────────┴──────┴──────┴──────┘
         │                              │
    ┌────▼──────────────────────────────▼────┐
    │         PostgreSQL (AWS RDS)           │
    │         Redis Cloud                     │
    │         AWS S3                           │
    └────────────────────────────────────────┘
```

### Domain → Port Routing

| Domain | Frontend | Backend |
|--------|----------|---------|
| `onelastai.co` | :3000 (Next.js) | :3008 (universal-chat) |
| `studio.onelastai.co` | :3001 (canvas-studio) | :3006 (canvas-app) |
| `build.onelastai.co` | :3001 (canvas-studio) | :3007 (canvas-build) |
| `demo.onelastai.co` | :3002 (ai-studio-demo) | :3009 (ai-studio-demo) |
| `chat.onelastai.co` | :3000 (Next.js) | :3008 (universal-chat) |
| `app.onelastai.co` | redirect → :3000 | — |
| `apps.onelastai.co` | multi-app proxy | :3006/:3007 |
| `/api/auth/*` (all) | — | :3005 (shiny-backend) |

---

## 3. Codebase Metrics

| App | Lines of Code | Files |
|-----|--------------|-------|
| **backend/** (all backends) | 380,996 | ~800+ .js |
| **frontend/** | 183,143 | ~600+ .tsx/.ts |
| **canvas-studio/** | 20,202 | ~80+ .tsx/.ts |
| **ai-studio-demo/** | 18,912 | ~50+ .tsx/.ts |
| **canvas-app/** | 560 | 3 .tsx/.ts |
| **Total** | **603,813** | **~1,530+** |

### Server.js Sizes

| Backend | server.js Lines | Category |
|---------|----------------|----------|
| shiny-backend (3005) | 1,344 | Heavy |
| canvas-app-backend (3006) | 1,344 | Heavy |
| universal-canvas-backend (3007) | 1,344 | Heavy |
| universal-chat-backend (3008) | 1,344 | Heavy |
| ai-studio-demo-backend (3009) | 1,344 | Heavy |
| tools-backend (3010) | 181 | Lean |
| community-backend (3011) | 142 | Lean |
| live-support-backend (3012) | 140 | Lean |
| lab-backend (3013) | 140 | Lean |

---

## 4. Backend Hub — shiny-backend (Port 3005)

**Role**: Single auth authority + status dashboard  
**PM2 Name**: `shiny-backend`  
**server.js**: 1,344 lines

### Endpoints (33 total)

| Category | Count | Details |
|----------|-------|---------|
| Auth (`/api/auth/*`) | **24** | Login, signup, logout, 2FA, OTP, session, OAuth (Google/GitHub/Yahoo/Microsoft), password reset, email verification |
| API Router | **4** | Health, version, cookie-consent (GET/POST) |
| Server-level | **6** | /health, /api/health, /api/status, /api/status/stream (SSE), /api/status/analytics, /api/status/api-status |

### Auth Endpoints Detail

| # | Method | Path | Feature |
|---|--------|------|---------|
| 1 | POST | `/api/auth/login` | Email/password login |
| 2 | POST | `/api/auth/signup` | User registration |
| 3 | POST | `/api/auth/logout` | Session destruction |
| 4 | POST | `/api/auth/verify-2fa` | TOTP 2FA verification |
| 5 | POST | `/api/auth/verify-login-otp` | OTP verification |
| 6 | POST | `/api/auth/resend-login-otp` | Resend OTP |
| 7 | GET | `/api/auth/session` | Get current session |
| 8 | GET/POST | `/api/auth/verify` | Token verification |
| 9 | POST | `/api/auth/admin/check` | Admin access check |
| 10 | POST | `/api/auth/admin/verify-access` | Admin access verify |
| 11 | POST | `/api/auth/admin/logout` | Admin logout |
| 12 | GET | `/api/auth/google` | Google OAuth initiate |
| 13 | GET | `/api/auth/google/callback` | Google OAuth callback |
| 14 | GET | `/api/auth/github` | GitHub OAuth initiate |
| 15 | GET | `/api/auth/github/callback` | GitHub OAuth callback |
| 16 | GET | `/api/auth/yahoo` | Yahoo OAuth initiate |
| 17 | GET | `/api/auth/yahoo/callback` | Yahoo OAuth callback |
| 18 | GET | `/api/auth/microsoft` | Microsoft OAuth initiate |
| 19 | GET | `/api/auth/microsoft/callback` | Microsoft OAuth callback |
| 20 | POST | `/api/auth/forgot-password` | Password reset request |
| 21 | POST | `/api/auth/reset-password` | Password reset execution |
| 22 | POST | `/api/auth/verify-email` | Email verification |
| 23 | POST | `/api/auth/resend-verification` | Resend verification email |

### Lib Files (9)

| File | Lines | Purpose |
|------|-------|---------|
| auth-middleware.js | 308 | `requireAuth`, `optionalAuth`, `requireAdmin` |
| auth-lockout.js | 225 | Progressive lockout (15min → 24hr → permanent) |
| cache.js | 356 | Redis/in-memory cache + rate limiters |
| analytics-tracker.js | 652 | PostgreSQL analytics tracking |
| tracking-middleware.js | 209 | Visitor/session/pageview tracking |
| agent-intelligence-service.js | 1,605 | Agent tool system (5 tools, ~22 actions) |
| job-queue.js | 420 | BullMQ job queue |
| job-workers.js | 436 | Background worker processors |
| prisma.js | — | Prisma DB client |

### Services (2)

| File | Lines | Purpose |
|------|-------|---------|
| email.js | 1,062 | SMTP emails (welcome, verification, OTP, password reset) |
| subscription-cron.js | 84 | Hourly expired subscription cleanup |

### Scripts (10)

`assign-legacy-sources.js`, `check-tools.mjs`, `create-stripe-products-new.js`, `create-yearly-stripe-products.js`, `fix-stripe-monthly-prices.js`, `list-stripe-products.js`, `migrate-canvas-build-projects.js`, `seed-admins.cjs`, `seed-agents.js`, `seed-canvas-templates.js`

### Key Dependencies

Express 5.1, Socket.io, Prisma, Redis, bcryptjs, JWT, TOTP (speakeasy/otplib), OpenAI, Anthropic, Google GenAI, Mistral, Groq, Cohere, Pinecone, Qdrant, E2B Code Interpreter, Sharp, FFmpeg, Tesseract.js, RunwayML, AWS S3/ECS/Secrets, BullMQ, Stripe, Twilio, OpenTelemetry, Sentry, Winston, Tree-sitter, Zod

---

## 5. Sub-Backend 1 — canvas-app-backend (Port 3006)

**Role**: Canvas/code IDE backend for `studio.onelastai.co`  
**PM2 Name**: `canvas-app-backend`  
**server.js**: 1,344 lines  
**Socket.IO**: Yes (7 events)

### Route Files (20)

| File | Mount Path | Purpose |
|------|-----------|---------|
| canvas-routes.js | `/canvas` | Core canvas CRUD |
| canvas-project-routes.js | `/canvas-projects` | Project management |
| canvas-builder-routes.js | `/canvas-builder` | Canvas builder UI |
| canvas-builds-routes.js | `/builds` | Build tracking |
| canvas-deploy-routes.js | `/canvas` | Deployment flows |
| canvas-monitoring-routes.js | `/monitoring` | Canvas monitoring |
| canvas-asset-routes.js | `/assets` | Asset management |
| canvas-video-editor-routes.js | `/video-editor` | Video editing |
| canvas-database-routes.js | `/database` | Database operations |
| canvas-agent-ops-routes.js | `/agent-ops` | Agent operations |
| editor-bridge-routes.js | `/editor` | Editor bridge |
| apps-routes.js | `/apps` | App management |
| app-hosting-routes.js | `/apps/hosting` | App hosting |
| sandbox-routes.js | `/sandbox` | Sandbox execution |
| video-router.js | `/video` | Video generation |
| analytics.js | `/analytics` | Error reporting |
| agentSubscriptions.js | `/agent/subscriptions` | Subscription paywall |
| user-preferences.js | `/user/preferences` | User prefs |
| user-memory.js | `/user/memory` | User memory |

### Lib Files (21)

agent-intelligence-service.js, agent-tools-service.js, ai-canvas-provider.js, analytics-tracker.js, archive-processing-service.js, auth-middleware.js, azure-vision-service.js, cache.js, canvas-orchestrator.js, canvas-tool-definitions.js, canvas-tool-executor.js, image-processing-service.js, job-queue.js, job-workers.js, plan-middleware.js, prisma.js, source-utils.js, tracking-middleware.js, video-processing-service.js, web-dev-tools-service.js, web-frontend-service.js

### Services (22)

| Agent Services | Infrastructure |
|---------------|---------------|
| build-agent.js | code-execution-service.js |
| code-generation-agent.js | editor-bridge.js |
| debug-agent.js | email.js |
| deploy-agent.js | langchain-service.js |
| documentation-agent.js | langgraph-service.js |
| filesystem-agent.js | media-service.js |
| refactor-agent.js | orchestrator.js |
| test-agent.js | permission-system.js |
| ui-agent.js | plugin-sdk.js |
| | rag-engine.js |
| | sandbox-loader.js |
| | subscription-cron.js |
| | video-generation-service.js |

### Socket.IO Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `join-room` | Client → Server | Join collaborative editing room |
| `cursor-move` | Client → Server | Broadcast cursor position |
| `content-change` | Client → Server | Real-time content sync |
| `editor-state` | Client → Server | Editor state sync |
| `typing-start` | Client → Server | Typing indicator on |
| `typing-stop` | Client → Server | Typing indicator off |
| `room-state` | Server → Client | Room state broadcast |

### Key Capabilities

- Canvas CRUD (create, read, update, delete projects)
- Multi-file code generation via AI
- Live preview with sandpack execution
- Deployment pipeline (build → deploy → monitor)
- Asset management & video editing
- Collaborative real-time editing
- 9 specialized AI agents (build, code-gen, debug, deploy, docs, filesystem, refactor, test, UI)
- LangChain/LangGraph orchestration
- Plugin SDK
- RAG (Retrieval-Augmented Generation) engine

---

## 6. Sub-Backend 2 — universal-canvas-backend (Port 3007)

**Role**: Full-featured backend for `build.onelastai.co`  
**PM2 Name**: `universal-canvas-backend`  
**server.js**: 1,344 lines  
**Socket.IO**: Yes (7 events)

### Route Files (39)

Everything from canvas-app-backend (3006) **PLUS**:

| Additional File | Mount Path | Purpose |
|----------------|-----------|---------|
| agents.js | `/agents` | Agent CRUD & interaction |
| agent-performance.js | `/agent/performance` | Agent performance metrics |
| agent-system-routes.js | `/agent-system` | Agent system management |
| chat.js | `/chat` | Chat messages & streaming |
| chat-sessions.js | `/chat/sessions` | Chat session management |
| studio.js | `/studio` | Studio chat endpoint |
| media-routes.js | `/media` | Media generation (images) |
| uploads.js | `/uploads` | File uploads |
| ai-core-routes.js | `/ai-core` | Core AI operations |
| marketplace-routes.js | `/marketplace` | Marketplace listings |
| billing.js | `/billing` | Stripe billing |
| gamification.js | `/gamification` | Points, achievements, leaderboard |
| favorites.js | `/favorites` | User favorites |
| newsletter.js | `/newsletter` | Newsletter subscriptions |
| careers.js | `/careers` | Job applications |
| webinars.js | `/webinars` | Webinar registrations |
| jobs.js | `/jobs` | Job queue management |
| admin-dashboard.js | `/admin/dashboard` | Admin dashboard |
| admin-analytics.js | `/admin/analytics` | Admin analytics |

### Additional Lib Files (3 beyond 3006)

- agent-strict-prompts.js — 188-tool personality prompt system
- personality-integration.js — Character intro injection
- validation-utils.js — Input validation

### Estimated Endpoints: ~100+

Full intersection of canvas IDE + chat/agents + billing + admin.

---

## 7. Sub-Backend 3 — universal-chat-backend (Port 3008)

**Role**: Primary backend for `onelastai.co` and `chat.onelastai.co`  
**PM2 Name**: `universal-chat-backend`  
**server.js**: 1,344 lines  
**Socket.IO**: Yes (7 events)

### Route Files (41)

Everything from universal-canvas-backend (3007) **PLUS**:

| Additional File | Mount Path | Purpose |
|----------------|-----------|---------|
| agent-chat-stream.js | `/agent/chat-stream` | Dedicated agent chat streaming |
| agent-search.js | `/agent/search` | Agent search functionality |

### Additional Lib Files (1 beyond 3007)

- agent-memory-service.js — Agent memory extraction & retrieval

### Estimated Endpoints: ~110+

The most complete backend with full agent chat streaming + memory.

---

## 8. Sub-Backend 4 — ai-studio-demo-backend (Port 3009)

**Role**: Backend for `demo.onelastai.co`  
**PM2 Name**: `ai-studio-demo-backend`  
**server.js**: 1,344 lines  
**Socket.IO**: Yes (7 events)

### Route Files (41)

**IDENTICAL** to universal-chat-backend (3008). Same 41 route files, same lib, same services.

### Estimated Endpoints: ~110+

Full clone of port 3008 serving the demo frontend.

---

## 9. Sub-Backend 5 — tools-backend (Port 3010)

**Role**: Network/security tools API  
**PM2 Name**: `tools-backend`  
**server.js**: 181 lines  
**Socket.IO**: No

### Route Files (3)

| File | Mount Path | Endpoints |
|------|-----------|-----------|
| api-router.js | `/api` | 1 (health) |
| tools.js | `/tools` | 24 |
| user-preferences.js | `/user/preferences` | 20 |

### Tools (24 POST endpoints)

| # | Tool | Endpoint |
|---|------|----------|
| 1 | WHOIS Lookup | `/tools/whois-lookup` |
| 2 | Domain Reputation | `/tools/domain-reputation` |
| 3 | DNS Lookup | `/tools/dns-lookup` |
| 4 | Ping Test | `/tools/ping-test` |
| 5 | Port Scanner | `/tools/port-scanner` |
| 6 | SSL Checker | `/tools/ssl-checker` |
| 7 | Traceroute | `/tools/traceroute` |
| 8 | Hash Generator | `/tools/hash` |
| 9 | IP Geolocation | `/tools/ip-geolocation` |
| 10 | MAC Lookup | `/tools/mac-lookup` |
| 11 | Threat Intelligence | `/tools/threat-intelligence` |
| 12 | Website Categorization | `/tools/website-categorization` |
| 13 | Domain Availability | `/tools/domain-availability` |
| 14 | Domain Research | `/tools/domain-research` |
| 15 | Advanced DNS | `/tools/dns-lookup-advanced` |
| 16 | IP Netblocks | `/tools/ip-netblocks` |
| 17 | Speed Test | `/tools/speed-test` |
| 18 | API Tester | `/tools/api-tester` |
| 19 | Domain Reputation Scan | `/tools/domain-reputation/scan` |
| 20 | Domain Reputation Export | `/tools/domain-reputation/export` |
| 21 | WHOIS Domain | `/tools/whois-lookup/domain` |
| 22 | WHOIS IP | `/tools/whois-lookup/ip` |
| 23 | WHOIS DNS | `/tools/whois-lookup/dns` |
| 24 | WHOIS Export | `/tools/whois-lookup/export` |

### User Preferences (20 endpoints)

GET/PUT profile, agent-settings, agent-theme, site-theme, language, voice-settings, canvas-messages, UI flags, tool-state, message-feedback, canvas-state

### Lib Files (5)

analytics-tracker.js, auth-middleware.js, cache.js, prisma.js, tracking-middleware.js

### Dependencies: ~13 packages (lean)

Express 4.21, Prisma, bcryptjs, Redis, JWT, node-fetch

---

## 10. Sub-Backend 6 — community-backend (Port 3011)

**Role**: Community social features  
**PM2 Name**: `community-backend`  
**server.js**: 142 lines  
**Socket.IO**: No

### Route Files (4)

| File | Mount Path | Endpoints |
|------|-----------|-----------|
| api-router.js | `/api` | 1 (health) |
| community.js | `/community` | 9 |
| suggestions.js | `/suggestions` | 6 |
| user.js | `/user` | 24 |

### Community Endpoints (9)

| Method | Path | Feature |
|--------|------|---------|
| GET/POST | `/community/posts` | Forum posts |
| GET | `/community/posts/:postId` | Get post |
| DELETE | `/community/posts/:postId` | Delete post |
| POST | `/community/posts/:postId/like` | Like post |
| POST | `/community/posts/:postId/comments` | Comment |
| GET | `/community/top-members` | Leaderboard |
| POST | `/community/presence/ping` | Presence |
| GET | `/community/stream` | SSE real-time |

### Suggestions Endpoints (6)

POST /, GET /, GET /:id, POST /:id/vote, POST /:id/comments, GET /user/:userId

### User Endpoints (24)

Profile (GET/PUT), avatar upload, subscriptions, favorites (CRUD), settings, change-password, rewards, preferences, security (2FA setup/verify/disable), billing, conversations (with export), analytics

### Dependencies: ~14 packages (lean)

Express 4.21, Prisma, multer (file uploads), Redis, JWT

---

## 11. Sub-Backend 7 — live-support-backend (Port 3012)

**Role**: Support ticket system & live chat  
**PM2 Name**: `live-support-backend`  
**server.js**: 140 lines  
**Socket.IO**: No

### Route Files (3)

| File | Mount Path | Endpoints |
|------|-----------|-----------|
| api-router.js | `/api` | 1 (health) |
| support.js | `/support` | 15 |
| live-support-routes.js | `/live-support` | 6 |

### Support Endpoints (15)

| Method | Path | Feature |
|--------|------|---------|
| POST | `/support/tickets` | Create ticket |
| GET | `/support/tickets/user/:userId` | User's tickets |
| GET | `/support/tickets/:ticketId` | Get ticket |
| POST | `/support/tickets/:ticketId/messages` | Add message |
| POST | `/support/tickets/:ticketId/satisfaction` | Satisfaction rating |
| POST | `/support/consultations` | Book consultation |
| GET | `/support/consultations/user/:userId` | User's consultations |
| GET | `/support/consultations/:id` | Get consultation |
| POST | `/support/consultations/:id/feedback` | Feedback |
| POST | `/support/contact` | Contact form |
| GET | `/support/contact` | List contacts |
| GET | `/support/contact/:id` | Get contact |
| PATCH | `/support/contact/:id/status` | Update status |
| POST | `/support/contact/:id/response` | Respond |
| GET | `/support/contact/stats/overview` | Admin stats |

### Live Support Endpoints (6)

POST / (create AI support chat), GET / (list chats), POST/GET/PATCH /tickets

### Dependencies: ~13 packages (lean)

---

## 12. Sub-Backend 8 — lab-backend (Port 3013)

**Role**: AI experimentation lab  
**PM2 Name**: `lab-backend`  
**server.js**: 140 lines  
**Socket.IO**: No

### Route Files (6)

| File | Mount Path | Endpoints |
|------|-----------|-----------|
| api-router.js | `/api` | 1 (health) |
| analytics.js | `/analytics` | 13 |
| lab-experiments.js | `/lab` | 19 |
| lab-emotion-visualizer.js | `/lab/emotion-visualizer` | 8 |
| lab-story-weaver.js | `/lab/story-weaver` | 14 |
| lab-battle-arena.js | `/lab/battle-arena` | 10 |

### Lab Experiments (19 endpoints)

| # | Experiment | Endpoints |
|---|-----------|-----------|
| 1 | Story Generation | GET/POST |
| 2 | Future Prediction | GET/POST |
| 3 | Personality Analysis | GET/POST |
| 4 | Emotion Analysis | GET/POST |
| 5 | Dream Analysis | GET/POST |
| 6 | Image Generation | GET/POST |
| 7 | Voice Generation | GET/POST |
| 8 | Debate Arena | POST |
| 9 | Neural Art | GET/POST |
| 10 | Music Generation | GET/POST |

### Emotion Visualizer (8 endpoints)

analyze-text, analyze-voice, analyze-facial, history, insights, settings (GET/POST), export

### Story Weaver (14 endpoints)

Story generate/CRUD, chapters CRUD, export, publish, collaborate, characters, collaborations, templates, genres

### Battle Arena (10 endpoints)

Create battle, matchmaking (create/cancel), stats, tournaments (list/join), history, leaderboard, agents list

### Unique Lib: ai-provider.js

Multi-provider fallback chain: **Cerebras → Groq → OpenAI**

### Dependencies: ~13 packages (lean)

---

## 13. Frontend — shiny-frontend (Port 3000)

**Role**: Main platform frontend  
**PM2 Name**: `shiny-frontend`  
**Framework**: Next.js 16 (React 18)  
**Dependencies**: 144 npm packages

### Pages (187 total)

| Section | Pages | Features |
|---------|-------|----------|
| `/agents/` | 20 | 18 agent chat pages + registry + random |
| `/tools/` | 29 | WHOIS, DNS, port-scanner, SSL, regex, speed-test, etc. |
| `/dashboard/` | 14 | Billing, analytics, agent-management, rewards, security |
| `/lab/` | 13 | Battle arena, debate, dream interpreter, neural art, voice cloning, music |
| `/admin/` | 13 | Dashboard with activity/chats/events/geo/health/revenue/users |
| `/auth/` | 9 | Login, signup, recovery, reset-password, verify-2fa, OTP |
| `/docs/` | 8 | Agents, canvas, data-generator, integrations, SDKs, tutorials |
| `/industries/` | 8 | Education, finance, healthcare, manufacturing, retail, tech |
| `/resources/` | 9 | Blog, careers, case-studies, docs, news, tutorials, webinars |
| `/support/` | 7 | FAQs, help-center, live-support, consultation, tickets |
| `/community/` | 6 | Contributing, discord, roadmap, suggestions |
| `/legal/` | 6 | Cookie, privacy, terms, payments-refunds |
| `/solutions/` | 6 | AI security, enterprise AI, process automation, smart analytics |
| `/about/` | 4 | Overview, partnerships, team |
| `/pricing/` | 3 | Overview, per-agent |
| `/payment/` | 3 | Cancel, success |
| `/status/` | 3 | Analytics, API status |
| Others | ~20 | Contact, demo, neural-chat, rewards, subscribe, voice-demo |

### API Routes (163 total)

Frontend Next.js API routes that proxy to backend services.

### Components (100 .tsx files)

| Folder | Count | Purpose |
|--------|-------|---------|
| Top-level | 54 | AgentCard, Header, Footer, Navigation, SplashScreen, VoiceInput |
| `universal-chat/` | ~20 | ChatRightPanel, SessionSidebar, RealtimeVoiceChat, EnhancedChatLayout |
| `universal-chat/universal-canvas/` | 10+ | CanvasPage, BuildPipeline, Deployment, DiffViewer, FileTree, Terminal |
| `ui/` | 18 | Button, card, input, badge, tooltip, CodeBlock, viewers |

### Lib (30 files)

| Category | Files |
|----------|-------|
| AI | aiProviders.ts, multimodal-ai-client.ts, emotional-tts-client.ts |
| Auth | crossDomainAuth.ts, secure-auth-storage.ts, validateAuth.ts, sessionManager.ts |
| Billing | billing-helpers.ts, stripe-client.ts |
| Analytics | analytics.ts, tracking-hooks.ts |
| Marketplace | 6 files (tool-builder, plugin-system, monetization, reviews) |
| Gamification | 10 files (achievements, leaderboard, daily-challenges, rewards-shop) |
| Other | pdfExport.ts, socket-client.ts, utils.ts |

### Contexts (4)

AuthContext, EditorBridgeContext, GlobalThemeContext, SubscriptionContext

### Hooks (7)

useAuth, useAgentSubscriptionStatus, useCollaboration, useHydrationSafe, useSubscribeRedirect, useSubscriptionStatus

---

## 14. Canvas Studio (Port 3001)

**Role**: Standalone AI code IDE  
**PM2 Name**: `canvas-studio`  
**Framework**: Vite + React 19 + Tailwind v4  
**Type**: Single Page Application  
**Dependencies**: 19 npm packages

### Components (53 files)

| Folder | Count | Components |
|--------|-------|------------|
| Top-level | 14 | ChatBox, CodeEditor, CodeView, DeployPanel, FileTree, ImageToCode, Preview, SandpackPreview, TemplatesPanel, VoiceInput, PricingPaywall, AnalyticsDrawer |
| `ai/` | 4 | AIAutofix, AIExplain, AIRefactor, AITestWriter |
| `billing/` | 2 | InvoiceHistory, UsageDashboard |
| `deploy/` | 5 | DeployStatus, DomainManager, HostingDashboard, MonitoringDashboard, RollbackPanel |
| `editor/` | 9 | BuildPanel, EditorSettings, StatusBar, Tabs, MonacoEditor, ProblemPanel, SearchReplace, Terminal, TerminalManager |
| `preview/` | 4 | ConsolePanel, DeviceFrames, NetworkPanel, PreviewToolbar |
| `shared/` | 7 | Dropdown, ErrorBoundary, LoadingSpinner, Modal, PanelSkeleton, Toast, Tooltip |
| `sidebar/` | 7 | AgentPanel, AssetBrowser, DatabasePanel, Dependencies, EnvVars, GitPanel, HistoryPanel |
| `video/` | 1 | VideoEditorPanel |

### Stores (6 Zustand)

buildStore, deployStore, editorStore, projectStore, terminalStore, videoEditorStore

### Services (6)

canvasAppsService, dbStorage, deploymentService, editorBridge, speechService, videoEditorService

### Hooks (7)

useAuth, useBuild, useEditor, useProject, useSandbox, useTerminal, useVideoEditor

### Key Capabilities

- Monaco code editor with multi-file tabs
- AI code generation/autofix/explain/refactor/test-writer
- Live preview (desktop/tablet/mobile)
- Sandpack code execution
- Image-to-code conversion
- Voice input for prompting
- Full deployment pipeline with monitoring
- Git panel, env variables, dependencies manager
- Video editor
- Template system
- Billing (pricing paywall, usage dashboard)

---

## 15. AI Studio Demo (Port 3002)

**Role**: Free demo of the main chat experience  
**PM2 Name**: `ai-studio-demo`  
**Framework**: Next.js 15 (React 19)  
**Dependencies**: 17 npm packages

### API Routes (12)

| Endpoint | Purpose |
|----------|---------|
| `/api/agent/chat-stream/` | Agent streaming responses |
| `/api/agent/search/` | Agent search |
| `/api/canvas/agent-stream/` | Canvas agent streaming |
| `/api/canvas/orchestrate-stream/` | Canvas orchestration |
| `/api/canvas-projects/` | Canvas project CRUD |
| `/api/chat/sessions/` | Chat session management |
| `/api/media/generate-image/` | Image generation |
| `/api/user/memory/` | User memory storage |
| `/api/user/preferences/` | User preferences |

### Components (23)

UniversalAgentChat, ChatRightPanel, SessionSidebar, ChatSettings, EnhancedChatLayout, RealtimeVoiceChat, DemoRestrictionModal, CanvasPage, ApprovalModal, DeploymentPanel, DiffViewer, ProjectFileTree, TerminalPanel

### Key Features

- 20-message session limit (demo restriction)
- Multi-provider AI (Anthropic → xAI → OpenAI → Mistral → Gemini → Groq → Cerebras)
- Canvas builder with code generation
- Image generation
- Voice chat
- No login required

---

## 16. Canvas App (Vestigial)

**Status**: ⚠️ **Deprecated / Dead Code**  
**Files**: 3 (.tsx/.ts)  
**Lines**: 560

Contains only `PricingPaywall.tsx`, `useAuth.ts`, and `vite.config.ts` (port 3001, base `/canvas-studio/`). Shares the same port as canvas-studio. **Candidate for removal.**

---

## 17. Sandbox Container (Docker/ECS)

**Role**: Isolated code execution environment  
**Runtime**: Docker (ECS Fargate)  
**Port**: 3000 (internal)  
**server.js**: 348 lines

### Endpoints (11)

| Method | Path | Feature |
|--------|------|---------|
| GET | `/health` | Health check |
| GET | `/status` | Sandbox status (files, memory, uptime) |
| GET | `/files` | List all files recursively |
| POST | `/files/read` | Read file content |
| POST | `/files/write` | Write file(s) — batch supported |
| POST | `/files/delete` | Delete file/directory |
| POST | `/exec` | Execute shell command (30s timeout) |
| POST | `/npm/install` | npm install packages (2min timeout) |
| POST | `/dev/start` | Start dev server (vite/webpack) |
| POST | `/dev/stop` | Stop dev server |
| GET | `/dev/logs` | Get dev server logs |
| GET | `/preview*` | Serve preview (proxy or static) |

### Security

- Path traversal protection
- Blocked dangerous commands (rm -rf /, mkfs, dd, fork bomb, shutdown)
- 30s execution timeout, 5MB output buffer
- Non-root user (node)

### Docker Image Includes

Node.js 20, Python 3, Git, npm (latest), Vite, create-vite, TypeScript

---

## 18. Neural Link Backend (Port 3200 — Dead)

**Status**: ❌ **Dead / Disabled**  
**PM2 Name**: `neural-link-backend`  
**Location**: Outside monorepo (`Onelastai-neural-link/backend/`)

PM2 process still configured but nginx routing has been disabled. Port 3200 is not reachable. **Candidate for removal from PM2 config.**

---

## 19. Database Schema (42 Models)

| Category | Models | Count |
|----------|--------|-------|
| **User & Auth** | User, UserSecurity | 2 |
| **Agents** | Agent, AgentSubscription, AgentFile, AgentPersonalization, AgentMemory | 5 |
| **Chat** | ChatSession, ChatMessage, ChatFeedback, ChatSettings, ChatQuickAction | 5 |
| **Canvas** | ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject | 3 |
| **Billing** | Transaction | 1 |
| **Analytics** | Visitor, Session, PageView, AnalyticsEvent, ToolUsage, UserEvent, ApiUsage, ChatAnalyticsInteraction | 8 |
| **Community** | CommunityPost, CommunityComment, CommunityLike, CommunityGroup, CommunityMembership, CommunityEvent, CommunityContent, CommunitySuggestion, CommunityModeration, CommunityMetrics | 10 |
| **Support** | SupportTicket, ContactMessage, Consultation | 3 |
| **Other** | JobApplication, WebinarRegistration, UserFavorites, LabExperiment, Debate | 5 |

---

## 20. AI Agents (18 + Random)

| # | Agent | Slug | Specialty | Temperature | Voice |
|---|-------|------|-----------|-------------|-------|
| 1 | Comedy King | `comedy-king` | Making You Laugh | 0.9 | echo |
| 2 | Drama Queen | `drama-queen` | Theatrical Arts | 0.85 | verse |
| 3 | Lazy Pawn | `lazy-pawn` | Minimum Viable Existence | 0.6 | alloy |
| 4 | Rook Jokey | `rook-jokey` | Direct Communication | 0.8 | echo |
| 5 | Emma Emotional | `emma-emotional` | Emotional Intelligence | 0.8 | shimmer |
| 6 | Julie Girlfriend | `julie-girlfriend` | Your Girlfriend | 0.85 | shimmer |
| 7 | Mrs. Boss | `mrs-boss` | Leadership & Management | 0.5 | marin |
| 8 | Knight Logic | `knight-logic` | Problem Solving | 0.8 | sage |
| 9 | Tech Wizard | `tech-wizard` | Technology Solutions | 0.8 | ash |
| 10 | Chef Biew | `chef-biew` | Asian Cuisine | 0.85 | coral |
| 11 | Bishop Burger | `bishop-burger` | Culinary Arts | 0.8 | ballad |
| 12 | Prof. Astrology | `professor-astrology` | Astrology & Mysticism | 0.8 | shimmer |
| 13 | Fitness Guru | `fitness-guru` | Health & Fitness | 0.75 | ash |
| 14 | Travel Buddy | `travel-buddy` | Travel & Adventure | 0.85 | echo |
| 15 | Albert Einstein | `einstein` | Theoretical Physics | 0.75 | sage |
| 16 | Chess Player | `chess-player` | Strategic Thinking | 0.7 | cedar |
| 17 | Ben Sega | `ben-sega` | Retro Gaming | 0.85 | ballad |
| 18 | Nid Gaming | `nid-gaming` | Gaming Expert | 0.85 | coral |
| 19 | Random | `random` | Unpredictable Chaos | 0.9 | alloy |

### Agent Categories

| Category | Agents | Count |
|----------|--------|-------|
| Entertainment | Comedy King, Drama Queen, Random | 3 |
| Gaming | Ben Sega, Nid Gaming, Chess Player | 3 |
| Food | Chef Biew, Bishop Burger | 2 |
| Relationships | Julie Girlfriend, Emma Emotional | 2 |
| Professional | Mrs. Boss, Knight Logic, Tech Wizard | 3 |
| Lifestyle | Fitness Guru, Travel Buddy, Prof. Astrology | 3 |
| Academic | Einstein | 1 |
| Unique | Lazy Pawn, Rook Jokey | 2 |

---

## 21. Agent Tools (12 Tools)

Tools available to all agents via tool-calling pattern:

| # | Tool | Description | Provider |
|---|------|-------------|----------|
| 1 | `execute_code` | Run JS/TS/Python/Bash in sandbox | E2B Code Interpreter |
| 2 | `web_search` | Search the web | DuckDuckGo / SerpAPI |
| 3 | `fetch_url` | Fetch & extract webpage content | Node.js fetch |
| 4 | `calculate` | Evaluate math expressions | mathjs |
| 5 | `get_current_time` | Current date/time with timezone | Native |
| 6 | `generate_image` | AI image generation | DALL-E 3 |
| 7 | `convert_image` | Image format conversion | Sharp |
| 8 | `create_file` | Create file (DB + S3) | Prisma + AWS S3 |
| 9 | `read_file` | Read uploaded files | Prisma + AWS S3 |
| 10 | `modify_file` | Edit/append file | Prisma + AWS S3 |
| 11 | `delete_file` | Delete file | Prisma + AWS S3 |
| 12 | `list_files` | List directory contents | Prisma |

---

## 22. Nginx Routing Map

### Active Configs (7)

| Config | Domain | SSL | Frontend | Backend |
|--------|--------|-----|----------|---------|
| onelastai.co.conf | onelastai.co, www | ✅ | :3000 | :3008 (primary), :3005 (auth), :3010-3013 |
| studio.onelastai.co.conf | studio.onelastai.co | ✅ | :3001 | :3006 |
| build.onelastai.co.conf | build.onelastai.co | ✅ | :3001 | :3007 |
| demo.onelastai.co.conf | demo.onelastai.co | ✅ | :3002 | :3009 |
| chat.onelastai.co.conf | chat.onelastai.co | ✅ | :3000 | :3008 |
| app.onelastai.co.conf | app.onelastai.co | ✅ | redirect → onelastai.co | — |
| apps.onelastai.co.conf | apps.onelastai.co | ✅ | multi-app proxy | :3006/:3007 |

### Disabled Configs

| Config | Reason |
|--------|--------|
| maula.onelastai.co.conf | Port 3200 dead (neural-link) |
| maula.ai.conf | HTTP-only old config |

### Auth Routing Rule (all domains)

```
/api/auth/* → port 3005 (shiny-backend)
```

---

## 23. Cross-Cutting Concerns

### AI Providers

| Provider | Package | Used In |
|----------|---------|---------|
| OpenAI (GPT-4o, DALL-E 3) | openai ^6.15 | All heavy backends |
| Anthropic (Claude) | @anthropic-ai/sdk ^0.71 | All heavy backends |
| Google Gemini | @google/genai ^1.38 | All heavy backends |
| Mistral | @mistralai/mistralai | All heavy backends |
| Groq | groq-sdk | All heavy backends + lab |
| Cohere | cohere-ai | Heavy backends |
| xAI (Grok) | openai (compatible) | Demo backend |
| Cerebras | openai (compatible) | Lab backend |
| ElevenLabs | REST API | Frontend TTS |
| RunwayML | @runwayml/sdk | Heavy backends (video) |
| Replicate | replicate | Frontend |

### External Services

| Service | Package | Purpose |
|---------|---------|---------|
| Stripe | stripe ^20.0 | Billing & subscriptions |
| AWS S3 | @aws-sdk/client-s3 | File storage |
| AWS ECS | @aws-sdk/client-ecs | Sandbox containers |
| Redis Cloud | ioredis | Caching & rate limiting |
| PostgreSQL (RDS) | @prisma/client | Primary database |
| Pinecone | @pinecone-database/pinecone | Vector search |
| Qdrant | @qdrant/js-client-rest | Vector search |
| Twilio | twilio | SMS/Voice |
| SendGrid | @sendgrid/mail | Email delivery |
| Nodemailer | nodemailer | SMTP email |
| E2B | @e2b/code-interpreter | Code sandbox |
| Sentry | @sentry/nextjs | Error tracking |
| OpenTelemetry | @opentelemetry/* | Distributed tracing |
| New Relic | newrelic | APM |

### Shared Middleware Stack (all backends)

1. Helmet (security headers)
2. CORS (ALLOWED_ORIGINS)
3. JSON body parser
4. Cookie parser
5. Tracking middleware (visitor/session/pageview)
6. Per-route rate limiting (cache.js)

---

## 24. Duplication & Technical Debt

### Critical Duplication

| Issue | Details |
|-------|---------|
| **server.js clones** | 5 backends (3005-3009) share identical 1,344-line server.js files |
| **Route file overlap** | 3007 (39 files), 3008 (41 files), 3009 (41 files) are ~95% identical |
| **Service file copies** | 22 identical service files across backends 3006-3009 |
| **Lib file copies** | 21-25 identical lib files across backends 3006-3009 |
| **Dependency bloat** | Heavy backends carry ~90+ deps each including frontend packages (react-window, chart.js, d3, html2canvas) |

### Dead Code

| Item | Status | Action |
|------|--------|--------|
| `canvas-app/` directory | 3 files, 560 lines, no package.json | Delete |
| `neural-link-backend` PM2 process | Port 3200 dead | Remove from ecosystem.config |
| `maula.onelastai.co` nginx config | Disabled | Already disabled |

### Consolidation Opportunities

1. **Merge 3008 + 3009**: ai-studio-demo-backend is an exact clone of universal-chat-backend
2. **Extract shared core**: 22 service files and 21+ lib files could be a shared npm package
3. **Slim heavy backends**: Remove frontend-only packages from backend dependencies
4. **Unify server.js**: The 1,344-line server.js is duplicated 5 times

---

## 25. Completeness Assessment

### Per-App Status

| App | Status | Completeness | Notes |
|-----|--------|-------------|-------|
| shiny-backend (3005) | ✅ Production | 100% | Auth authority, clean scope |
| canvas-app-backend (3006) | ✅ Production | 95% | Canvas-focused, well-scoped |
| universal-canvas-backend (3007) | ✅ Production | 90% | Full platform clone, some bloat |
| universal-chat-backend (3008) | ✅ Production | 95% | Most complete backend |
| ai-studio-demo-backend (3009) | ✅ Production | 90% | Full clone, could be slimmer |
| tools-backend (3010) | ✅ Production | 100% | Clean, focused, 24 tools |
| community-backend (3011) | ✅ Production | 100% | Clean, focused |
| live-support-backend (3012) | ✅ Production | 100% | Clean, focused, 21 endpoints |
| lab-backend (3013) | ✅ Production | 100% | Clean, multi-provider AI |
| shiny-frontend (3000) | ✅ Production | 95% | 187 pages, massive scope |
| canvas-studio (3001) | ✅ Production | 90% | Full IDE, 53 components |
| ai-studio-demo (3002) | ✅ Production | 95% | Demo with 20-msg limit |
| canvas-app | ❌ Dead | 0% | 3 orphan files |
| neural-link-backend | ❌ Dead | 0% | Disabled |
| sandbox-container | ✅ Ready | 100% | Docker image, 11 endpoints |

### Platform Totals

| Metric | Count |
|--------|-------|
| Active backends | **9** |
| Active frontends | **3** |
| Active PM2 processes | **12** (+ 2 dead) |
| Total API endpoints | **~580+** |
| Total frontend pages | **187** |
| Total Prisma models | **42** |
| Total AI agents | **18 + Random** |
| Total agent tools | **12** |
| Total developer tools | **24** (network/security) |
| Total lab experiments | **10 + 3 sub-features** |
| Total lines of code | **603,813** |
| Total active domains | **7** |
| External AI providers | **11** |
| External services | **14** |

---

*End of audit.*
