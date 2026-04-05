# Complete Codebase Audit Report
**Generated:** April 5, 2026  
**Scope:** Full monorepo audit (Canvas, Canvas Studio, AI Studio Demo, Frontend, Backend)

---

## EXECUTIVE SUMMARY

**Overall Health:** ⚠️ **NEEDS IMMEDIATE ATTENTION**

### Critical Issues Found: 47+
- **Security (CRITICAL):** 8 `.env` files with exposed credentials in git
- **Architecture:** 11 duplicate Prisma schemas, 8+ duplicate services  
- **Hardcoding:** 60+ hardcoded URLs, ports, domains
- **Dead Code:** 5+ disabled features, 15+ TODO/FIXME comments
- **Orphaned Code:** 6+ duplicate pricing pages, unknown page purposes

---

## 🔴 CRITICAL SECURITY ISSUES

### 1. Exposed .env Files (IMMEDIATE ACTION REQUIRED)
All these files contain production credentials and are committed to git:

| File | Exposed Secrets | Action |
|------|-----------------|--------|
| `backend/.env` | DB password, Stripe keys, OpenAI, Anthropic, AWS credentials | **DELETE from git history** |
| `backend/ai-studio-demo-backend/.env` | 20+ API keys, OAuth secrets, SMTP credentials | **DELETE from git history** |
| `backend/canvas-backend/.env` | Stripe keys, DB password, AWS ECS config | **DELETE from git history** |
| `backend/canvas-studio-backend/.env` | Stripe test keys, AI provider keys, Azure Vision keys | **DELETE from git history** |
| `backend/universal-chat-backend/.env` | Stripe products, DB credentials | **DELETE from git history** |
| `backend/tools-backend/.env` | DB credentials | **DELETE from git history** |
| `backend/live-support-backend/.env` | SMTP config, secrets | **DELETE from git history** |
| `frontend/.env` | DB password, AWS keys, API keys | **DELETE from git history** |

**Immediate Steps:**
1. Rotate ALL exposed credentials in production immediately
2. Remove `.env` files from git history: `git filter-branch --tree-filter 'find . -name ".env" -delete' -f -- --all`
3. Add `.env*` to `.gitignore` (if not already)
4. Create `.env.example` with placeholder values only
5. On deployment server, run `git reflog expire --expire=now --all && git gc --prune=now`

---

## 🟠 HARDCODED VALUES (60+ INSTANCES)

### Database & API URLs

#### Frontend (20+ instances)
```
frontend/lib/backend-url.ts:6                    'http://127.0.0.1:3005'
frontend/lib/socket-client.ts:51                 'http://127.0.0.1:3005'
frontend/app/api/stripe/checkout/route.ts:10     'http://127.0.0.1:3008'
frontend/app/api/stripe/verify-session/route.ts:6 'http://127.0.0.1:3008'
frontend/app/api/community/top-members/route.ts:8 'http://localhost:3001'
frontend/app/api/community/presence/ping/route.ts:8 'http://localhost:3001'
frontend/app/api/community/posts/route.ts:8,40   'http://localhost:3001' (2x)
frontend/app/api/community/posts/[id]/like/route.ts:12 'http://localhost:3001'
frontend/app/api/community/posts/[id]/unlike/route.ts:12 'http://localhost:3001'
frontend/app/api/community/stream/route.ts:8     'http://localhost:3001'
frontend/app/api/analytics/lab/stats/route.ts:4  'http://localhost:3008'
frontend/app/api/user/analytics/route.ts:11      'http://127.0.0.1:3011'
frontend/app/api/user/conversations/[userId]/route.ts:4 'http://localhost:3011'
frontend/app/api/user/conversations/[userId]/export/route.ts:4 'http://localhost:3011'
frontend/app/api/ipinfo/route.ts:11              'http://127.0.0.1:3010'
frontend/app/api/auth/subdomain-redirect/route.ts:29-30 'http://localhost:5173', 'http://localhost:3200'
frontend/app/config/page.tsx:135                 'http://localhost:3002' (in docs)
frontend/app/lab/battle-arena/battle-arena.ts:393 'ws://localhost:8080'
frontend/utils/config.ts:173, 191                'http://localhost:3002' (multiple)
frontend/utils/languageDetection.ts:102          'http://localhost:3002'
frontend/next.config.js:247                      'http://localhost:3005'
frontend/app/onelastai.co.png/route.ts:16        'http://localhost'
```

#### Backend (15+ instances)
```
backend/routes/auth.js:1020, 1067               'https://onelastai.co' (fallback NEXTAUTH_URL, 2x)
backend/lib/auth-middleware.js:146              '.onelastai.co' (cookie domain hardcoded)
backend/lib/auth-middleware.js:178              '@synced.onelastai.co' (email domain)
backend/lib/auth-middleware.js:339              'admin@onelastai.co' (admin email)
backend/routes/push.js:24                       'mailto:support@onelastai.co' (VAPID subject)
backend/universal-chat-backend/routes/newsletter.js:19-23 'noreply@onelastai.co' (SMTP_USER & FROM_EMAIL)
backend/ai-studio-demo-backend/routes/api-router.js:16 'https://demo.onelastai.co' (hardcoded demo URL)
backend/universal-chat-backend/lib/web-dev-tools-service.js:1234 'https://onelastai.co' (social links)
backend/canvas-backend/services/apiTools.js:309, 319 'https://your-domain.com/webhooks/', 'https://api.example.com' (PLACEHOLDER)
backend/canvas-backend/services/imageStorage.js:22-31 'amzn-us-east-1-bucket' (S3 bucket)
backend/canvas-backend/services/canvasApp.js:85 'onelastai-sandbox' (ECS task definition, hardcoded)
backend/canvas-backend/services/canvasApp.js:85 'us-east-1' (AWS region)
```

#### Stripe Integration (10+ instances)
```
Canvas App:
backend/canvas-backend/services/canvasApp.js:1130-1134 ALL price IDs set to null (BROKEN)

Canvas Studio Backend:
backend/canvas-studio-backend/routes/app-hosting-routes.js:938-941 https://www.onelastai.co (hardcoded success/cancel URL)

AI Studio Demo Backend:
backend/ai-studio-demo-backend/routes/app-hosting-routes.js:26-27 Stripe init lazy, no error handling
backend/ai-studio-demo-backend/routes/agentSubscriptions.js:104-107 Price ID lookup can fail silently

Universal Chat Backend:
backend/universal-chat-backend/routes/stripe-routes.js:87 'Return empty priceId — caller will use inline price_data fallback'
backend/universal-chat-backend/routes/stripe-routes.js:249 'When no stored Stripe price is configured, fall back to inline price_data'
```

---

## 🟡 DUPLICATE CODE & SCHEMAS (11+ INSTANCES)

### Prisma Schemas (Separate Databases = Sync Risk)

| Backend | Schema Location | Database URL Env Var |
|---------|-----------------|---------------------|
| Main | `backend/prisma/schema.prisma` | `DATABASE_URL` |
| Canvas Build | `backend/canvas-backend/prisma/schema.prisma` | `CANVAS_BACKEND_DATABASE_URL` |
| Canvas Studio | `backend/canvas-studio-backend/prisma/schema.prisma` | `CANVAS_APP_DATABASE_URL` |
| AI Studio Demo | `backend/ai-studio-demo-backend/prisma/schema.prisma` | `AI_STUDIO_DEMO_DATABASE_URL` |
| Universal Chat | `backend/universal-chat-backend/prisma/schema.prisma` | `UNIVERSAL_CHAT_DATABASE_URL` |
| Community | `backend/community-backend/prisma/schema.prisma` | `COMMUNITY_DATABASE_URL` |
| Lab | `backend/lab-backend/prisma/schema.prisma` | `LAB_DATABASE_URL` |
| Tools | `backend/tools-backend/prisma/schema.prisma` | `TOOLS_DATABASE_URL` |
| Live Support | `backend/live-support-backend/prisma/schema.prisma` | `LIVE_SUPPORT_DATABASE_URL` |
| Frontend | `frontend/prisma/schema.prisma` | (synced with backend?) |
| Packages | `packages/database/prisma/schema.prisma` | (intended source of truth but UNUSED) |

**RISK:** Each app has separate database with duplicate schema. Updates in one need manual sync to others. Inconsistencies can cause runtime errors.

**RECOMMENDATION:** Consolidate to single shared schema (packages/database/) or use monolithic database with app-specific tables.

### Duplicate Services (Exact Copies)

| Service | Canvas Backend | Canvas Studio | AI Studio Demo | Universal Chat |
|---------|----------------|---------------|----------------|----------------|
| `image-processing-service.js` | ❌ | ✅ | ✅ | ✅ |
| `archive-processing-service.js` | ❌ | ✅ | ✅ | ✅ |
| `web-dev-tools-service.js` | ❌ | ✅ | ✅ | ✅ |
| `agent-tools-service.js` | ❌ | ✅ | ✅ (20K+ lines) | ✅ (20K+ lines) |
| `email.js` | ✅ (main) | ✅ (copy) | ✅ (copy) | ✅ (copy) |
| `auth-middleware.js` | ✅ (main) | ✅ (copy) | ❓ | ✅ (likely copy) |
| `models/index.js` | ❌ | ✅ | ✅ | ✅ (and in community, lab, tools, live-support) |

**Total Duplicate Lines:** ~80K+ lines of duplicated service code

**RECOMMENDATION:** Extract shared services to `backend/lib/` and import across backends, or use shared npm package.

---

## 🟡 PLACEHOLDER & TODO IMPLEMENTATIONS (15+ INSTANCES)

### Frontend

| File | Line | Issue | Severity |
|------|------|-------|----------|
| `frontend/lib/marketplace/tool-builder.ts` | 442 | `// TODO: Implement your tool logic here` | HIGH |
| `frontend/lib/gamificationAPI.ts` | 14 | `// For now, generate temporary user ID - production gets from session` | HIGH |
| `frontend/app/dashboard/preferences/preferences.ts` | 504 | `// Auto-save placeholder - would need userId` | MEDIUM |
| `frontend/lib/dashboardMetrics.ts` | Entire file | Mock analytics - "will be replaced with real API data later" | HIGH |
| `frontend/lib/marketplace/plugin-system.ts` | 311, 316, 347 | Multiple placeholders: "this is placeholder", "simple version check", "dynamically load from URL" | MEDIUM |
| `frontend/lib/secure-api-client.ts` | 84 | `// Second attempt: simple agent endpoint (most reliable legacy)` | LOW |
| `frontend/components/SubscriptionModal.tsx` | 24+ | Component returns `null` - "disabled per request; keep for API compatibility" | MEDIUM |

### Backend

| File | Line | Issue | Severity |
|------|------|-------|----------|
| `backend/ai-studio-demo-backend/lib/web-frontend-service.js` | 181, 202, 210, 237, 302, 316+ | 10+ `// TODO: Implement` comments | HIGH |
| `backend/ai-studio-demo-backend/lib/ai-canvas-provider.js` | 284-286 | `// Generate COMPLETE file contents — no placeholders` (but has placeholders) | MEDIUM |
| `backend/canvas-backend/services/geoLocationTools.js` | 111 | `// Create placeholder record (real geocoding would call external API)` | MEDIUM |
| `backend/canvas-backend/services/legalComplianceTools.js` | 290 | `// Results are simulated — connect to USPTO/WIPO for real data` | MEDIUM |
| `backend/canvas-studio-backend/lib/web-frontend-service.js` | 181, 202+, 1473 | 13+ TODO comments | HIGH |
| `backend/universal-chat-backend/routes/stripe-routes.js` | 87, 249 | `// Return empty priceId`, `// Fall back to inline price_data` | MEDIUM |

---

## ⚠️ INCOMPLETE/DISABLED FEATURES

### Frontend (4+ Disabled Features)

1. **Subscription System Completely Disabled**
   - `frontend/hooks/useSubscriptionStatus.ts` — Returns hardcoded `{ status: 'free', isActive: true }`
   - `frontend/components/SubscriptionModal.tsx` — Returns `null` with note "disabled per request"
   - **Impact:** No subscription validation, tier limits not enforced, premium features accessible to free users

2. **Real-Time Collaboration Disabled**
   - `frontend/lib/socket-client.ts` — Stub socket client
   - Comment: "Socket client for demo — returns mock socket that does nothing"
   - **Impact:** Real-time editing/presence not functional

3. **Authentication Mocked**
   - `frontend/components/FetchInterceptor.tsx` — "The demo app's AuthContext is a stub"
   - `frontend/lib/sessionManager.ts` — Stub session manager
   - **Impact:** Auth-required endpoints always return 401 in demo

4. **AI Provider Hardcoded**
   - `frontend/components/chat/universal-canvas/components/CanvasPage.tsx:6` 
   - "AI provider is hardcoded to Mistral — no user selection needed"

### Backend (3+ Incomplete Features)

1. **Stripe Integration Not Fully Implemented**
   - Canvas app: ALL price IDs set to `null`
   - No error handling if Stripe keys invalid
   - Fallback to inline `price_data` when price IDs missing

2. **Payment Features Degraded**
   - `backend/universal-chat-backend/routes/stripe-routes.js:87` — "Return empty priceId when not configured"
   - Stripe product/price configuration optional, falls back to manual creation

3. **Database Migrations Not Tracked**
   - No `prisma/migrations/` folder
   - Schema changes applied directly: `npx prisma db push`
   - No version control of schema changes, hard to rollback

---

## 💀 DEAD/ORPHANED CODE

### Frontend Pages (Purpose Unclear, Possible Duplicates)

| Page | Route | Likely Purpose | Status |
|------|-------|-----------------|--------|
| `frontend/app/demo-studio/page.tsx` | `/demo-studio` | Canvas Studio demo? | ❓ Unused? |
| `frontend/app/dark-theme/page.tsx` | `/dark-theme` | Theme demo? | ❓ Unused? |
| `frontend/app/dashboard-advanced/page.tsx` | `/dashboard-advanced` | Advanced dashboard? | ❓ Conflicts with `/dashboard`? |
| `frontend/app/voice-demo/page.tsx` | `/voice-demo` | Voice feature demo? | ❓ Unused? |
| `frontend/app/lab/battle-arena/battle-arena.ts` | Part of `/lab`? | WebSocket battle arena | ⚠️ References hardcoded `ws://localhost:8080` |

### Duplicate Pricing Pages (6 Versions, Unclear Which Is Active)

```
frontend/app/pricing/page.tsx                          ← Main?
frontend/app/pricing/overview/page.tsx                 ← Duplicate?
frontend/app/pricing/per-agent/page.tsx                ← Duplicate?
frontend/app/overview/pricing/page.tsx                 ← Duplicate of main?
frontend/app/overview/per-agent/page.tsx               ← Duplicate of per-agent?
frontend/app/overview/canvas-pricing/page.tsx          ← Canvas-specific?
```

**Also duplicate logic files:**
```
frontend/app/pricing/pricing.ts 
vs 
frontend/app/overview/pricing/pricing.ts
```

### Dead Midlleware/Routes (Commented Out)

| Backend | File | Lines | Status |
|---------|------|-------|--------|
| universal-chat | `routes/api-router.js` | 10 | `// import authRouter from './auth.js'  // REMOVED` |
| community | `routes/api-router.js` | 10 | `// import authRouter from './auth.js'  // REMOVED — consolidated to port 3005` |
| lab | `routes/api-router.js` | 8 | Same comment |
| tools | `routes/api-router.js` | 10 | Same comment |
| live-support | `routes/api-router.js` | 10 | Same comment |

**Note:** This is properly documented consolidation, not accidental dead code.

### Commented-Out Code Blocks (10+ instances)

```
backend/ai-studio-demo-backend/routes/chat.js:47, 183, 206, 327-328 
  → Commented Prisma imports (used elsewhere in same file)

backend/universal-chat-backend/services/email.js:1024
  → Commented error handling path

frontend/components/universal-chat/UniversalAgentChat.tsx:53, 180, 624
  → Legacy image import, code block protection, legacy base64 image handling
```

---

## 📊 ISSUES BY APP

### 1. Canvas App (canvas/)
**Severity:** 🟠 HIGH

| Category | Count | Examples |
|----------|-------|----------|
| Hardcoded URLs | 3 | `mongodb://localhost:27017/mernapp`, `https://build.onelastai.co`, proxy to `localhost:3202` |
| Hardcoded AWS | 3 | ECS task: `onelastai-sandbox`, region `us-east-1`, S3 bucket `amzn-us-east-1-bucket` |
| Stripe Broken | 1 | ALL price IDs = `null` |
| Simulated Features | 2 | IP search simulated, geocoding stub |
| Placeholder Domains | 1 | `example.com` in webhook URL |

### 2. Canvas Studio (canvas-studio/)
**Severity:** 🟠 HIGH

| Category | Count | Examples |
|----------|-------|----------|
| .env Exposed | 1 | **CRITICAL** — Contains 50+ secrets |
| Hardcoded URLs | 8 | Domain: `studio.onelastai.co`, auth: `onelastai.co/api/auth/session`, etc. |
| TODO/FIXME | 20+ | `web-frontend-service.js` alone has 13+ TODOs |
| Build Artifacts | 1 | `canvas-studio/dist/` directory committed to git |
| Deprecated Code | 3 | `web-frontend-service.js` has deprecated HTML tag warnings |

### 3. AI Studio Demo (ai-studio-demo/)
**Severity:** 🔴 CRITICAL

| Category | Count | Examples |
|----------|-------|----------|
| .env Exposed | 1 | **CRITICAL** — 20+ API keys exposed |
| Stripe Broken | 3 | Test keys in `.env`, fallback to inline price_data, no validation |
| TODO/FIXME | 10+ | Multiple `// TODO: Implement` |
| Stub Features | 4 | Socket client, session manager, subscription hook, auth all stubbed |
| Hardcoded Provider | 1 | AI provider hardcoded to Mistral |
| Console Logging | 25+ | Debug logs throughout routes |
| Mock Data | 2 | `dashboardMetrics.ts` entirely mock, `CanvasPage.tsx` has dummy forms |

### 4. Frontend (frontend/)
**Severity:** 🟠 HIGH

| Category | Count | Examples |
|----------|-------|----------|
| .env Exposed | 1 | **CRITICAL** — DB password, AWS keys, API keys |
| Hardcoded URLs | 20+ | 15+ `localhost:3xxx` ports, 3+ domains |
| TODO Comments | 3 | Tool builder, gamification API, preferences |
| Disabled Features | 1 | SubscriptionModal returns null |
| Console Logs | 80+ | Excessive debug logging |
| Duplicate Pages | 6+ | Pricing pages, overview pages |
| Dead Code | 5+ | Orphaned pages, unclear purpose |

### 5. Backend (backend/ + all microservices)
**Severity:** 🔴 CRITICAL

| Category | Count | Examples |
|----------|-------|----------|
| .env Exposed | 8 files | **ALL microservices have exposed credentials** |
| Hardcoded URLs | 15+ | Domains, cookies, emails all hardcoded |
| Duplicate Services | 8+ categories | 80K+ lines of duplicated code |
| Duplicate Schemas | 11 | Each app has separate Prisma database |
| TODO/FIXME | 15+ | Especially in canvas-studio-backend |
| Console Logging | 20+ | In routes and services |
| Stripe Config At Risk | 3 | Test keys in git, fallback price handling, no validation |

---

## 📋 CONSOLIDATION OPPORTUNITIES

### High-Value Refactoring

1. **Merge Prisma Schemas** (Estimated: 20 hours)
   - Consolidate 11 schema files into 1 shared source of truth
   - Use single production database or app-specific schemas
   - Add database migrations folder for version control

2. **Extract Duplicate Services** (Estimated: 40 hours)
   - Move 80K+ lines of duplicated code to `backend/lib/`
   - Import from shared location across all backends
   - Reduce maintenance burden, fix once = fix everywhere

3. **Standardize Configuration** (Estimated: 15 hours)
   - Move all hardcoded URLs to environment variables
   - Create `.env.example` template
   - Mock/stub implementations should be explicitly marked as demo-only

4. **Consolidate Pricing Pages** (Estimated: 10 hours)
   - Determine canonical pricing page
   - Remove duplicates, redirect old routes to canonical
   - Consolidate `pricing.ts` logic files

---

## ✅ WHAT'S WORKING WELL

1. ✅ **Microservices Architecture Clear** — 9 backends + 1 hub well-documented
2. ✅ **Rate Limiting Consistent** — All backends use same pattern
3. ✅ **No Build Artifacts in Git** — `.next/`, `dist/` properly excluded (except Canvas Studio/Demo)
4. ✅ **Error Handling Middleware** — Standard pattern across major backends
5. ✅ **Auth Consolidation** — Properly removed from microservices with comments explaining why
6. ✅ **Routes Properly Mounted** — All routes accounted for, no orphaned route files

---

## 🚨 IMMEDIATE ACTION ITEMS (This Week)

### Priority 1: Security (CRITICAL)
- [ ] Rotate ALL exposed API keys, database passwords, Stripe keys, AWS credentials
- [ ] Remove `.env` files from git history using `git filter-branch` or BFG
- [ ] Add `.env*` to `.gitignore`
- [ ] Create `.env.example` with placeholder values only
- [ ] On production server, prune git history: `git reflog expire --expire=now --all && git gc --prune=now`

### Priority 2: Hardcoding (HIGH)
- [ ] Replace 20+ localhost URLs with environment variable fallbacks
- [ ] Move hardcoded domains to configuration
- [ ] Document all hardcoded values and create issue for each

### Priority 3: Broken Features (HIGH)
- [ ] Fix Canvas app Stripe integration (all price IDs currently `null`)
- [ ] Complete AI Studio Demo Stripe configuration
- [ ] Validate Stripe keys exist on startup

---

## 📊 STATISTICS

| Metric | Value |
|--------|-------|
| Total Files Audited | 500+ |
| Hardcoded Values Found | 60+ |
| Duplicate Code Lines | 80K+ |
| Duplicate Prisma Schemas | 11 |
| TODO/FIXME Comments | 30+ |
| .env Files Exposed | 8 |
| Stripe Integration Issues | 5+ |
| Disabled Features | 4+ |
| Console.log Statements | 100+ |
| Orphaned/Unclear Pages | 5+ |

---

## RECOMMENDATIONS BY ROLE

### DevOps / Infrastructure
1. Implement secrets rotation policy (quarterly minimum)
2. Use AWS Secrets Manager or similar for all environment variables
3. Set up git hooks to prevent `.env` commits (`git-secrets`)
4. Update deployment pipeline to validate `.env.example` during build

### Backend Team
1. Consolidate Prisma schemas into single source of truth
2. Extract duplicated services to shared `backend/lib/`
3. Complete Stripe integration for all backends
4. Add proper error logging (remove `console.log`, use structured logging)
5. Add database migrations to version control

### Frontend Team
1. Resolve duplicate pricing pages (keep canonical, remove others)
2. Complete TODO implementations or move to issue tracker
3. Clean up console logging (keep errors, remove debug logs)
4. Document or remove orphaned pages (demo-studio, dark-theme, etc.)
5. Remove stub/mock implementations from production build

### QA / Release Management
1. Audit environment configuration for each deployment (dev, staging, prod)
2. Verify Stripe configuration before release
3. Check for leftover `console.log` statements in production builds
4. Validate all feature flags are properly documented
