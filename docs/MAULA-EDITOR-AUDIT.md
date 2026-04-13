# Maula Editor — Complete App Audit

**Date:** April 12, 2026  
**Frontend:** `maula-editor/` (Vite + React 19, port 3104)  
**Backend:** `backend/maula-editor-backend/` (Express, port 3204)  
**Database:** PostgreSQL via Prisma (separate DB from main OneLast AI)  
**Live URL:** https://maula.onelastai.co/maula-editor/

---

## Executive Summary

| Category | Count | Production-Ready | Placeholder/Stub | Incomplete | Dead Code |
|----------|-------|-----------------|-------------------|------------|-----------|
| **Frontend Components** | 55+ | 25 | 5 | 10 | 0 |
| **Frontend Services** | 40+ | 15 | 8 | 12 | 0 |
| **Backend Endpoints** | 100+ | ~70 | 6 | 10 | 0 |
| **Backend Tool Services** | 50+ | 6 (real) | 4 (100% stub engines) | ~40 (tool defs w/o exec) | 4 engines |
| **Database Models** | 25+ | 25+ | 0 | 0 | 0 |
| **Legacy/Junk Files** | 4 | - | - | - | 3 CSS backups + 1 py script |

**Overall Verdict:** Core features (AI chat, auth, billing, projects, editor) are **production-ready**. Advanced features (collaboration, debugging, remote dev, sandbox execution, extension marketplace) have **real frontend UIs but missing/stub backends**.

---

## 1. PRODUCTION-READY (Working End-to-End)

### 1.1 Authentication System ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `AuthModal.tsx` + `auth.tsx` service — login, register, OAuth |
| Backend | ✅ | Full auth: email/OTP, password, Google/GitHub/Yahoo/Microsoft OAuth, 2FA (TOTP) |
| Database | ✅ | `User`, `LoginAttempt` models with lockout (3 tiers), OTP, reset tokens |

### 1.2 AI Chat & Streaming ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `AIChat.tsx` — multi-provider chat, SSE streaming, credit tracking |
| Backend | ✅ | `POST /chat/send`, `POST /ai/chat`, `POST /ai/chat/stream` — Mistral, xAI, OpenAI with failover |
| Database | ✅ | `ChatSession`, `ChatMessage`, `UsageLog` with full token/credit tracking |

### 1.3 Credit/Billing System ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `BillingPanel.tsx`, `UsageDashboard.tsx`, `MaulaNavDrawer.tsx` |
| Backend | ✅ | Stripe checkout, webhooks, credit packages, 12.5× multiplier pricing |
| Database | ✅ | `UserCredits`, `CreditTransaction`, `BillingHistory`, `CreditPricing`, `CreditPackage` |

### 1.4 Code Editor (Monaco) ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `CodeEditor.tsx` — 14 languages, 50+ extensions, themes, minimap |
| Backend | N/A | Client-side Monaco (no backend needed) |

### 1.5 Project & File Management ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `FileExplorer.tsx`, `FileProjectManager.tsx`, `filesApi.ts` service |
| Backend | ✅ | `GET/POST/DELETE /v1/projects/*`, `GET/POST/DELETE /v1/files/*` with in-memory fallback |
| Database | ✅ | `Project`, `ProjectFile`, `ProjectVersion` |

### 1.6 Git Integration ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `GitPanel.tsx` — commit, push, pull, branches, diff |
| Backend | ✅ | `routes/project.js` — isomorphic-git, webhook handlers |
| Database | ✅ | Stored in `Project` model |

### 1.7 Image Generation ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | Via AI chat interface |
| Backend | ✅ | `POST /ai/image/generate` (DALL-E 3), `/ai/image/edit`, `/ai/image/variation` |
| Database | ✅ | `VideoGeneration` model (covers images too) |

### 1.8 File Upload & Extraction ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | File upload in chat and editor |
| Backend | ✅ | `routes/files.js` — PDF, DOCX, XLSX, CSV extraction; S3 upload |
| Database | ✅ | `Asset` model with S3 keys |

### 1.9 Live Preview (WebContainer) ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `LivePreview.tsx` + `webcontainer.ts` — runs Node.js in browser |
| Backend | N/A | Runs entirely client-side via WebContainer API |

### 1.10 Terminal ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `IntegratedTerminalAdvanced.tsx` — xterm.js, SSH, WebSocket |
| Backend | ✅ | Socket.io terminal sessions via `socketService` |

### 1.11 Templates ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `TemplateGallery.tsx`, `PrebuiltTemplatesGallery.tsx` — 20+ full templates, 14+ language starters |
| Backend | ✅ | `GET /templates` returns template definitions |

### 1.12 Settings & Themes ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `SettingsPanel.tsx` — 14+ themes, fonts, terminal config, AI settings |
| Backend | N/A | Stored in Zustand + localStorage persist |

### 1.13 Extensions System ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `ExtensionsPanel.tsx` — enable/disable/uninstall, `extensionHost.ts` event API |
| Backend | Partial | Default extensions only; marketplace is hardcoded (see section 2) |

### 1.14 Content Safety ✅
| Layer | Status | Details |
|-------|--------|---------|
| Backend | ✅ | Azure AI Content Safety middleware on all `/api/` routes |

### 1.15 Deploy Panel (Multi-Provider) ✅
| Layer | Status | Details |
|-------|--------|---------|
| Frontend | ✅ | `DeployPanel.tsx` — Vercel, Railway, Netlify, Cloudflare |
| Backend | ✅ | `DeployCredential` model with AES-256-GCM encrypted tokens |
| Database | ✅ | `DeployCredential`, `Deployment`, `StaticDeploy` models |

### 1.16 Agent Orchestrator ✅
| Layer | Status | Details |
|-------|--------|---------|
| Backend | ✅ | `agentOrchestrator.js` — Manager + Worker agents, parallel execution |
| Database | ✅ | `AgentState`, `AgentTask` models persist state |

### 1.17 Email Service ✅
| Layer | Status | Details |
|-------|--------|---------|
| Backend | ✅ | `emailService.js` — Gmail SMTP; verification, password reset, purchase alerts |

---

## 2. INCOMPLETE (Frontend Built, Backend Missing/Stub)

### 2.1 Agentic AI (Tool-Use Agent) ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ⚠️ Designed | `AgenticAIChat.tsx` + `aiAgent.ts` — XML tag parsing for file_create/edit/delete |
| Backend | ✅ Exists | `POST /canvas/stream`, `POST /canvas/agent-stream` — working SSE with tool events |
| Gap | **Frontend not wired** | TODO in code: "should migrate to /api/canvas/stream SSE agent tool loop". Currently runs file ops locally in Zustand |

### 2.2 Collaboration ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ Real UI | `CollaborationPanel.tsx` — WebSocket + Y.js CRDT, invite codes, presence, voice chat |
| Backend | ❌ Missing | **No `/collaboration/*` endpoints exist**. Socket.io events for collaboration not implemented |
| Database | ✅ Ready | `ProjectCollaborator` model exists with invite tokens, roles |

### 2.3 Debugging ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ Real UI | `DebugPanel.tsx` — DAP protocol, breakpoints, variables, call stack |
| Backend | ❌ Missing | **No debug endpoints exist**. No Debug Adapter Protocol server |

### 2.4 Remote Development ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ Real UI | `RemoteDevelopmentPanel.tsx` — SSH, WSL, Docker, database connections |
| Backend | ❌ Missing | **No remote dev endpoints exist** |

### 2.5 Sandbox Execution ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ | `CloudPreview.tsx`, `sandboxService.ts` |
| Backend | ⚠️ Stubs | `POST /sandbox/start`, `/sandbox/:id/stop` etc. exist BUT: `proxy/exec` returns `"Would execute: {command}"` — **mock only**, in-memory sessions, no real ECS integration |
| Infrastructure | ✅ | `sandbox-server.js` (real Fargate container) + `aws-infrastructure.yaml` (CloudFormation) are ready but not connected |

### 2.6 Extension Marketplace ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ Real UI | `ExtensionMarketplacePanel.tsx` — search, install, uninstall |
| Backend | ⚠️ Stub | `GET /extensions/marketplace` returns hardcoded 10-item catalog. `POST /extensions/install` is a stub |

### 2.7 LSP (Code Intelligence) ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Frontend | ✅ | `codeIntelligence.ts`, `CodeIntelligencePanel.tsx` |
| Backend | ⚠️ Lightweight | `POST /lsp/completion`, `/lsp/hover`, `/lsp/definition`, `/lsp/references`, `/lsp/diagnostics` exist but are basic — **not a real LSP server** |

### 2.8 Image Generation Status ⚠️
| Layer | Status | Issue |
|-------|--------|-------|
| Backend | ⚠️ Stub | `GET /ai/image/status` returns hardcoded response — no real job tracking |

---

## 3. PLACEHOLDERS (UI Exists, No Real Functionality)

### 3.1 Analytics Panel
- `AnalyticsPanel.tsx` — Real Web Vitals & crash tracking UI
- **No backend `/analytics/track` endpoint** — data not persisted
- `PageView`, `VisitorSession` tables exist but aren't populated by this panel

### 3.2 Packaging Panel
- `PackagingPanel.tsx` — Electron app packaging UI (icons, platform selection)
- **No backend packaging endpoint** — relies on client-side `electronService` only

### 3.3 Tech Stack Panel
- `TechStackPanel.tsx` — Project tech detection and monitoring
- **Client-side only** — no backend analysis

### 3.4 Copilot Inline Suggestions
- `InlineCodeSuggestion.tsx` — Ghost text autocomplete UI
- **Not connected to a real completion engine** — `aiCopilot.getSuggestion()` depends on local logic

### 3.5 Task Runner
- `TaskRunnerPanel.tsx` — NPM scripts, custom tasks
- **Partially connected** — depends on Socket.io but no dedicated backend handler

### 3.6 CI/CD Pipelines
- Database models (`CiPipeline`, `CiPipelineRun`) exist
- **No frontend UI or backend endpoints** expose them

---

## 4. DEAD CODE & LEGACY FILES

### 4.1 100% Stub Engine Services (Backend)
These files contain ONLY `{ success: false, error: '...not implemented yet' }`:

| File | Stub Functions | Action |
|------|---------------|--------|
| `services/videoEngine.js` | 17 functions | Delete or implement |
| `services/archiveEngine.js` | 13 functions | Delete or implement |
| `services/codeEngine.js` | 13 functions | Delete or implement |
| `services/backendEngine.js` | 11 functions | Delete or implement |

**Critical Risk:** These are registered in `toolsHeadquarters.js`, meaning AI agents CAN invoke them but they ALL fail silently. The tool definitions in `videoTools.js`, `archiveTools.js`, `codeTools.js`, `backendTools.js` should be removed from the tool registry or flagged as unavailable.

### 4.2 Legacy CSS Backups (Frontend)
| File | Status |
|------|--------|
| `index.css.backup` | Identical to active `index.css` — DELETE |
| `index.css.backup2` | Identical to active `index.css` — DELETE |
| `index.css.backup3` | Identical to active `index.css` — DELETE |

### 4.3 Utility Script
| File | Status |
|------|--------|
| `write-glass-css.py` | One-time CSS generation script — can be archived |

### 4.4 Disconnected Sub-Apps
| Directory | Contents | Status |
|-----------|----------|--------|
| `desktop/` | Electron shell (main.js, preload.js) | Functional but not part of main build |
| `server/` | Separate NestJS backend | Parallel to `backend/maula-editor-backend/` — potential confusion |
| `spaces/` | AI Project Generator module | Separate feature, maintained independently |

---

## 5. DATABASE AUDIT

### 5.1 Active & Used Models (17)
`User`, `UserCredits`, `CreditTransaction`, `ChatSession`, `ChatMessage`, `UsageLog`, `BillingHistory`, `ApiKey`, `HostedApp`, `HostedAppVersion`, `Project`, `ProjectFile`, `ProjectVersion`, `Deployment`, `DeployCredential`, `UserSecret`, `LoginAttempt`

### 5.2 Schema-Ready But No UI/Backend (8)
| Model | Has Backend | Has Frontend | Status |
|-------|------------|-------------|--------|
| `AgentState` | ✅ | ❌ | Backend-only state tracking |
| `AgentTask` | ✅ | ❌ | Backend-only task tracking |
| `AgentMemory` | ✅ | ❌ | Agent memories stored but no UI to view |
| `ProjectCollaborator` | ❌ | ✅ (UI only) | Waiting for backend collab endpoints |
| `ProjectDatabase` | ❌ | ❌ | Schema exists, nothing uses it |
| `DockerBuild` | ❌ | ❌ | Schema exists, no Docker build API |
| `DockerContainer` | ❌ | ❌ | Schema exists, no container management API |
| `CiPipeline` / `CiPipelineRun` | ❌ | ❌ | Schema exists, no CI/CD API |

### 5.3 Analytics Tables (3)
`PageView`, `VisitorSession`, `AdminActivity` — populated by server middleware but no dedicated analytics API for the editor.

### 5.4 Schema Quality
- ✅ Proper indexing on frequently queried fields
- ✅ Foreign keys with cascade deletes
- ✅ Decimal types for financial data
- ✅ App isolation via `sourceApp` field on all multi-tenant tables
- ✅ Encrypted storage for secrets and deploy credentials (AES-256-GCM)

---

## 6. SECURITY ASSESSMENT

| Area | Status | Details |
|------|--------|---------|
| Authentication | ✅ | JWT + OTP + 2FA + OAuth; account lockout (15min → 24hr → permanent) |
| Password Storage | ✅ | bcrypt hashed |
| Rate Limiting | ✅ | Express rate-limit on auth and AI endpoints |
| Content Safety | ✅ | Azure AI Content Safety middleware (severity ≥ 4 blocked) |
| Secrets Encryption | ✅ | AES-256-GCM for deploy credentials and user secrets |
| CORS | ✅ | Restricted to known domains |
| Input Validation | ✅ | Zod validation on auth routes |
| Cross-Domain SSO | ✅ | Shared session lookup across maula.ai main DB |
| SSL Configuration | ⚠️ | `.replace(/sslmode=[^&]*/g)` workaround for pg library |

---

## 7. PRIORITY ACTION ITEMS

### P0 — Fix Now (Silent Failures)
1. **Remove stub tool engines from tool registry** — AI agents invoke `videoEngine`, `archiveEngine`, `codeEngine`, `backendEngine` which ALL fail silently. Either remove from `toolsHeadquarters.js` or make them return proper "not available" responses
2. **Wire AgenticAIChat to backend** — Frontend SSE agent exists but isn't connected to the working `/canvas/stream` endpoint

### P1 — Complete Backend for Existing UI
3. **Collaboration endpoints** — Frontend Y.js CRDT UI is ready; build Socket.io collaboration events + backend handlers; `ProjectCollaborator` DB model is ready
4. **Sandbox execution** — Connect sandbox routes to real ECS infrastructure (CloudFormation template + `sandbox-server.js` already exist)
5. **Extension marketplace** — Replace hardcoded catalog with dynamic extension registry

### P2 — Cleanup
6. **Delete** `index.css.backup`, `index.css.backup2`, `index.css.backup3`
7. **Delete or flag** stub engines: `videoEngine.js`, `archiveEngine.js`, `codeEngine.js`, `backendEngine.js`
8. **Clarify** `maula-editor/server/` vs `backend/maula-editor-backend/` — two separate backends for the same app is confusing; consolidate or document the relationship

### P3 — Future Features
9. **Debug endpoints** — Build DAP server to match `DebugPanel.tsx` UI
10. **Remote dev endpoints** — Build SSH/Docker remote dev server
11. **CI/CD API** — Build endpoints for `CiPipeline`/`CiPipelineRun` models
12. **Docker build API** — Build endpoints for `DockerBuild`/`DockerContainer` models
13. **Analytics API** — Build `/analytics/track` to persist `PageView`/`VisitorSession` from editor usage

---

## 8. ARCHITECTURE SUMMARY

```
┌─────────────────────────────────────────────────────────────┐
│                    MAULA EDITOR ARCHITECTURE                  │
├──────────────────────┬──────────────────────────────────────┤
│   FRONTEND (3104)    │   BACKEND (3204)                      │
├──────────────────────┼──────────────────────────────────────┤
│ ✅ Monaco Editor     │ ✅ Auth (email/OAuth/2FA/OTP)          │
│ ✅ AI Chat           │ ✅ AI Chat (Mistral/xAI/OpenAI)       │
│ ✅ Billing Panel     │ ✅ Stripe Billing                      │
│ ✅ File Explorer     │ ✅ Project/File CRUD                   │
│ ✅ Git Panel         │ ✅ Git (isomorphic-git)                │
│ ✅ Deploy Panel      │ ✅ Deploy Credentials                  │
│ ✅ Live Preview      │ ✅ Image Gen (DALL-E 3)                │
│ ✅ Terminal          │ ✅ Canvas Streaming (SSE)              │
│ ✅ Templates         │ ✅ Agent Orchestrator                  │
│ ✅ Extensions        │ ✅ Content Safety                      │
│ ✅ Settings          │ ✅ Email Service                       │
│ ✅ Auth Modal        │ ✅ LSP (lightweight)                   │
├──────────────────────┼──────────────────────────────────────┤
│ ⚠️ Agentic AI Chat  │→│ ✅ /canvas/stream (NOT WIRED)       │
│ ⚠️ Collaboration    │→│ ❌ No endpoints                      │
│ ⚠️ Debug Panel      │→│ ❌ No endpoints                      │
│ ⚠️ Remote Dev       │→│ ❌ No endpoints                      │
│ ⚠️ Sandbox          │→│ ⚠️ Stub (mock exec)                 │
│ ⚠️ Ext Marketplace  │→│ ⚠️ Hardcoded catalog                │
│ ⚠️ Analytics        │→│ ❌ No track endpoint                 │
│ ⚠️ Packaging        │→│ ❌ No endpoints                      │
├──────────────────────┼──────────────────────────────────────┤
│ DATABASE (PostgreSQL via Prisma)                             │
│ ✅ 17 active models  │ ⚠️ 8 models unused by any endpoint   │
│ ✅ 25+ total models  │ ✅ Proper indexing & encryption       │
└──────────────────────┴──────────────────────────────────────┘
```
