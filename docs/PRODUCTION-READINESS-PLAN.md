# ONE LAST AI — Production Readiness Plan

> **Audit Date:** March 18, 2026  
> **Status:** Live Production (onelastai.co)  
> **Infrastructure:** AWS EC2 + Nginx + PM2 + PostgreSQL + Redis  

---

## Table of Contents

1. [Architecture Map](#1-architecture-map)
2. [Critical Fixes (Do First)](#2-critical-fixes)
3. [High-Priority Fixes](#3-high-priority-fixes)
4. [Medium-Priority Improvements](#4-medium-priority-improvements)
5. [What's Already Solid](#5-whats-already-solid)
6. [Implementation Checklist](#6-implementation-checklist)
7. [SSH Verification Steps](#7-ssh-verification-steps)
8. [Post-Fix Validation](#8-post-fix-validation)

---

## 1. Architecture Map

### 1.1 Process Map (PM2)

```
┌─────────────────────────────────────────────────────────────────────┐
│                          NGINX (ports 80/443)                       │
│   onelastai.co │ chat. │ studio. │ build. │ demo. │ apps. │ app.   │
└────────┬────────┴───┬───┴────┬────┴───┬────┴───┬───┴───┬───┴───┬───┘
         │            │        │        │        │       │       │
         ▼            ▼        ▼        ▼        ▼       ▼       ▼
┌─────────────┐ ┌──────────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
│  Frontend   │ │ Chat BE  │ │Studio│ │Canvas│ │ Demo │ │ Apps │
│  Next.js    │ │  :3008   │ │ BE   │ │  FE  │ │ FE   │ │  FE  │
│   :3000     │ │          │ │:3006 │ │:3101 │ │:3002 │ │:3001 │
└──────┬──────┘ └──────────┘ └──────┘ └──────┘ └──────┘ └──────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Hub Backend (server-simple.js) :3005          │
│    Auth │ Health │ Status │ Push │ Cookie Consent │ Billing      │
└────────┬───────────────────┬────────────────────────────────────┘
         │                   │
    ┌────▼────┐         ┌────▼────┐
    │PostgreSQL│         │  Redis  │
    │ (Prisma) │         │ (Cache) │
    └─────────┘         └─────────┘
```

### 1.2 Microservice Map

| # | Process Name              | Port | Subdomain / Path             | Entry File                                | Role                                        |
|---|---------------------------|------|------------------------------|-------------------------------------------|---------------------------------------------|
| 1 | `shiny-frontend`          | 3000 | onelastai.co                 | `frontend/` (Next.js)                     | Main frontend                               |
| 2 | `shiny-backend`           | 3005 | onelastai.co/api/            | `backend/server-simple.js`                | Hub: auth, health, status, push, billing    |
| 3 | `canvas-studio-backend`   | 3006 | studio.onelastai.co/api/     | `backend/canvas-studio-backend/server.js` | Canvas builder, editor, video, deploys      |
| 4 | `universal-canvas-backend`| 3007 | chat.onelastai.co (canvas)   | `backend/universal-canvas-backend/server.js`| Universal canvas embedded chat            |
| 5 | `universal-chat-backend`  | 3008 | chat.onelastai.co/api/       | `backend/universal-chat-backend/server.js`| Chat, studio, agents, Stripe billing        |
| 6 | `ai-studio-demo-backend`  | 3009 | demo.onelastai.co/api/       | `backend/ai-studio-demo-backend/server.js`| Demo site backend                          |
| 7 | `tools-backend`           | 3010 | onelastai.co/api/tools/      | `backend/tools-backend/server.js`         | Tools, user preferences                    |
| 8 | `community-backend`       | 3011 | onelastai.co/api/community/  | `backend/community-backend/server.js`     | Community, suggestions, user profiles       |
| 9 | `live-support-backend`    | 3012 | onelastai.co/api/support/    | `backend/live-support-backend/server.js`  | Luna AI chat, support tickets               |
| 10| `lab-backend`             | 3013 | onelastai.co/api/lab/        | `backend/lab-backend/server.js`           | Experiments, emotion viz, battle arena      |
| 11| `canvas-studio` (FE)      | 3001 | studio.onelastai.co          | `canvas-studio/` (Vite)                   | Canvas Studio GenCraft Pro frontend         |
| 12| `canvas` (FE)             | 3101 | build.onelastai.co           | `canvas/` (Vite)                          | Canvas frontend                             |
| 13| `ai-studio-demo` (FE)     | 3002 | demo.onelastai.co            | `ai-studio-demo/` (Next.js)              | Demo site frontend                          |

### 1.3 Nginx Config Map

| Config File               | Domain(s)                     | Proxies To       |
|---------------------------|-------------------------------|-------------------|
| `onelastai.co.conf`       | onelastai.co, www.            | :3000 + :3005     |
| `chat.onelastai.co.conf`  | chat.onelastai.co             | :3008 + :3007     |
| `studio.onelastai.co.conf`| studio.onelastai.co           | :3001 + :3006     |
| `build.onelastai.co.conf` | build.onelastai.co            | :3101             |
| `demo.onelastai.co.conf`  | demo.onelastai.co             | :3002 + :3009     |
| `apps.onelastai.co.conf`  | *.onelastai.co (wildcard)     | S3 static hosting |
| `app.onelastai.co.conf`   | app.onelastai.co              | :3000             |

### 1.4 Auth Flow

```
User → Nginx (HTTPS) → Backend :3005
  │
  ├─ POST /api/auth/login
  │   ├─ Check email lockout (3-tier progressive)
  │   ├─ Verify password (bcrypt 12 rounds)
  │   ├─ If 2FA enabled → return tempToken, require /verify-2fa
  │   ├─ If no 2FA → send email OTP, require /verify-login-otp
  │   └─ On verify success → set cookies:
  │       ├─ session_id (httpOnly, secure, sameSite=lax, 7d, .onelastai.co)
  │       ├─ sessionId  (same — backward compat)
  │       ├─ neural_link_session (JWT, httpOnly, secure, 7d, .onelastai.co)
  │       └─ neural_token (httpOnly, secure, session-only — backup)
  │
  ├─ All other backends verify auth via:
  │   1. JWT decode (neural_link_session cookie) → userId directly
  │   2. Session cookie → Prisma lookup (local DB)
  │   3. Cross-backend fallback → GET :3005/api/auth/session (central auth)
  │   4. On success → ensureLocalUser() upserts user in local DB
  │
  └─ POST /api/auth/logout → clear all cookies, null session in DB
```

### 1.5 Data Flow

```
┌──────────┐     ┌──────────────┐     ┌─────────────┐
│ Frontend │────▶│  Nginx SSL   │────▶│  Backend    │
│ Next.js  │◀────│  Reverse     │◀────│  Express    │
└──────────┘     │  Proxy       │     └──────┬──────┘
                 └──────────────┘            │
                                    ┌────────┼────────┐
                                    ▼        ▼        ▼
                              ┌─────────┐ ┌─────┐ ┌──────┐
                              │PostgreSQL│ │Redis│ │  S3  │
                              │ (Prisma) │ │Cache│ │Assets│
                              └─────────┘ └─────┘ └──────┘
                                    │
                              ┌─────┼──────────────┐
                              ▼     ▼              ▼
                          ┌──────┐ ┌──────┐  ┌──────────┐
                          │OpenAI│ │Claude│  │Stripe    │
                          │GPT-4 │ │  3   │  │Payments  │
                          └──────┘ └──────┘  └──────────┘
```

---

## 2. Critical Fixes

### 2.1 [CRIT-1] Add HSTS to All Nginx Configs

**Problem:** No `Strict-Transport-Security` header on any subdomain. Enables HTTPS downgrade attacks.

**Files to edit (7 total):**
- `nginx/onelastai.co.conf`
- `nginx/chat.onelastai.co.conf`
- `nginx/studio.onelastai.co.conf`
- `nginx/build.onelastai.co.conf`
- `nginx/demo.onelastai.co.conf`
- `nginx/apps.onelastai.co.conf`
- `nginx/app.onelastai.co.conf`

**Change:** Add this line inside each HTTPS `server {}` block, alongside existing security headers:
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
```

**Deployment:**
```bash
# On server:
sudo cp /etc/nginx/sites-available/*.conf /etc/nginx/backup/  # backup first
# Apply updated configs
sudo nginx -t && sudo systemctl reload nginx
```

**Risk:** None. Only strengthens existing HTTPS.

---

### 2.2 [CRIT-2] Remove JWT Hardcoded Fallback Strings

**Problem:** 8 backends fall back to `'one-last-ai-neural-link-jwt-secret-key'` if env var is missing. Anyone who reads the source code can forge auth tokens.

**Files to fix:**

| File | Current Code | Fix |
|------|-------------|-----|
| `backend/lib/auth-middleware.js:21` | `process.env.JWT_SECRET \|\| ... \|\| 'one-last-ai-neural-link-jwt-secret-key'` | Remove fallback string |
| `backend/ai-studio-demo-backend/routes/auth.js:27` | Same pattern | Crash on missing |
| `backend/ai-studio-demo-backend/lib/auth-middleware.js:21` | Same pattern | Crash on missing |
| `backend/community-backend/routes/user.js:55` | Same pattern | Crash on missing |
| `backend/community-backend/lib/auth-middleware.js:21` | Same pattern | Crash on missing |
| `backend/lab-backend/lib/auth-middleware.js:21` | Same pattern | Crash on missing |
| `backend/live-support-backend/lib/auth-middleware.js:21` | Same pattern | Crash on missing |
| `backend/tools-backend/lib/auth-middleware.js:21` | Same pattern | Crash on missing |
| `backend/canvas-backend/routes/canvasApp.js:40` | `\|\| 'dev-secret'` | Remove fallback |

**Replace pattern — every file gets:**
```javascript
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET or SESSION_SECRET must be set');
  process.exit(1);
}
```

**Pre-deploy check:** SSH into server and verify all `.env` files have `JWT_SECRET` set:
```bash
for dir in backend backend/ai-studio-demo-backend backend/community-backend backend/lab-backend backend/live-support-backend backend/tools-backend backend/canvas-backend; do
  echo "=== $dir ==="
  grep JWT_SECRET /home/ubuntu/shiny-friend-disco/$dir/.env 2>/dev/null || echo "MISSING!"
done
```

---

### 2.3 [CRIT-3] Add Crash Handlers to server-simple.js

**Problem:** Main hub backend has no `uncaughtException`/`unhandledRejection` handler. Unhandled errors crash silently with no logging.

**File:** `backend/server-simple.js` (before `initializeServer()` call)

**Add:**
```javascript
process.on('uncaughtException', (err) => {
  console.error('[shiny-backend] Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[shiny-backend] Unhandled rejection at:', promise, 'reason:', reason);
});
```

---

### 2.4 [CRIT-4] Remove Hardcoded Encryption Key Fallbacks

**Problem:** Canvas deploy credentials can be decrypted with known keys if env var is missing.

**Files:**

| File | Hardcoded Fallback | Fix |
|------|-------------------|-----|
| `backend/ai-studio-demo-backend/routes/canvas-deploy-routes.js:29` | `'onelastai-canvas-deploy-key-32ch'` | Crash or skip deploy if unset |
| `backend/canvas-backend/routes/canvasApp.js:617` | `'dev-encryption-key-32chars!!!!!'` | Same |

---

## 3. High-Priority Fixes

### 3.1 [HIGH-1] Lock Down Status Endpoints

**Problem:** `/api/status`, `/api/status/stream`, `/api/status/analytics` expose full infrastructure details (CPU, memory, cores, DB latency, AI provider keys configured, agent data) — completely unauthenticated.

**File:** `backend/server-simple.js`

**Fix:**
- `/health` and `/api/health` → keep public (load balancer probes), strip to `{ status: "healthy" }`
- `/api/status` → add `requireAdmin` middleware
- `/api/status/stream` → add `requireAdmin` + max 5 concurrent SSE connections
- `/api/status/analytics` → add `requireAdmin`

---

### 3.2 [HIGH-2] Reduce Auth Rate Limit

**Problem:** IP-level rate limit allows 10 auth attempts per 15 minutes (40/hour). Per-email lockout catches per-account attacks, but credential stuffing across many emails is possible.

**File:** `backend/lib/cache.js` line ~42

**Change:**
```javascript
// Before:
max: 10,

// After:
max: 5,
```

---

### 3.3 [HIGH-3] Cache Status/Stream DB Queries

**Problem:** `/api/status/stream` SSE runs 6+ database queries every 5 seconds per connected client. Multiple admin tabs = DB overload.

**File:** `backend/server-simple.js`

**Fix:** Cache the full status payload in memory with 10-second TTL. All SSE clients read from cache.

```javascript
let cachedStatus = null;
let cachedStatusTime = 0;
const STATUS_CACHE_TTL = 10000; // 10 seconds

async function getStatusData() {
  if (cachedStatus && Date.now() - cachedStatusTime < STATUS_CACHE_TTL) {
    return cachedStatus;
  }
  // ... existing query logic ...
  cachedStatus = result;
  cachedStatusTime = Date.now();
  return result;
}
```

---

## 4. Medium-Priority Improvements

### 4.1 [MED-1] Rename Tracking Session Cookie

**Problem:** `tracking-middleware.js` sets a `sessionId` cookie for analytics. `auth-middleware.js` reads `sessionId` cookie for authentication. Same name, different purposes.

**File:** `backend/lib/tracking-middleware.js`  
**Change:** Rename tracking cookie from `sessionId` to `trackingSessionId`

**Impact:** Analytics tracking. No auth impact if tracking and auth cookies have different names.

---

### 4.2 [MED-2] Plan CSP Migration (Multi-Day)

**Problem:** `unsafe-eval` and `unsafe-inline` in CSP weakens XSS protection.

**Plan:**
1. Audit all inline `<script>` tags in Next.js frontend
2. Move inline scripts to external files
3. Implement nonce-based CSP with Next.js `nonce` support
4. Remove `unsafe-eval` (may break some third-party widgets — test)
5. Update all 7 nginx configs

**Timeline:** Schedule for next sprint — requires frontend testing.

---

### 4.3 [MED-3] Add Permissions-Policy Header

**Files:** All 7 nginx configs

**Add:**
```nginx
add_header Permissions-Policy "geolocation=(), camera=(), microphone=(self), payment=()" always;
```

---

### 4.4 [MED-4] Add Compression Middleware to Express

**File:** `backend/server-simple.js`  
**Note:** `compression` is already in `package.json` dependencies.

```javascript
import compression from 'compression';
// ... after helmet, before routes:
app.use(compression());
```

---

## 5. What's Already Solid

| Area | Implementation | Status |
|------|---------------|--------|
| Password hashing | bcrypt, 12 rounds | ✅ Best practice |
| Auth lockout | 3-tier progressive (15min → 24hr → permanent) | ✅ Excellent |
| JWT tokens | HS256, 7-day expiry, httpOnly cookies | ✅ Solid |
| Session cookies | httpOnly, secure, sameSite=lax, .onelastai.co | ✅ Proper |
| CORS | Locked to `ALLOWED_ORIGINS` env var | ✅ Good |
| Helmet.js | Enabled on all Express servers | ✅ |
| HTTP → HTTPS | 301 redirects on all subdomains | ✅ |
| TLS config | TLS 1.2+, modern cipher suite | ✅ |
| Stripe webhooks | `constructEvent()` signature verification | ✅ Secure |
| 2FA | TOTP + backup codes, full flow | ✅ Complete |
| Email OTP | 6-digit, 10-min expiry, for non-2FA users | ✅ |
| Cross-subdomain auth | JWT bridge + central auth fallback + local DB sync | ✅ Elegant |
| Graceful shutdown | SIGTERM/SIGINT → job queue + DB disconnect | ✅ |
| PM2 config | Auto-restart, 500MB memory cap, 10 max restarts | ✅ |
| Background jobs | BullMQ — session cleanup, analytics rollup crons | ✅ |
| Rate limiting | Global (500/15m), API (2000/15m), auth (10/15m), agent (60/min) | ✅ |
| Sensitive files | .pem, .env, ecosystem.config all gitignored + not tracked | ✅ |
| Git history | No secrets found in historical commits | ✅ |
| Database | PostgreSQL via Prisma ORM, proper schema | ✅ |
| Redis cache | Automatic fallback to in-memory if Redis unavailable | ✅ Resilient |
| Login alerts | Email notification on each login with device/IP info | ✅ |

---

## 6. Implementation Checklist

### Phase 1 — Critical (Deploy Same Day)

- [ ] **CRIT-1** — Add HSTS header to all 7 nginx configs
- [ ] **CRIT-2** — Remove JWT hardcoded fallbacks from 8 backend files
- [ ] **CRIT-2 pre-check** — SSH verify all `.env` files have `JWT_SECRET`
- [ ] **CRIT-3** — Add uncaughtException/unhandledRejection to server-simple.js
- [ ] **CRIT-4** — Remove encryption key hardcoded fallbacks from 2 files
- [ ] Reload nginx: `sudo nginx -t && sudo systemctl reload nginx`
- [ ] Restart backends: `pm2 restart all`
- [ ] Verify `/health` still returns 200
- [ ] Verify login/signup flow works end-to-end

### Phase 2 — High Priority (Within 48 Hours)

- [ ] **HIGH-1** — Add `requireAdmin` to `/api/status`, `/api/status/stream`, `/api/status/analytics`
- [ ] **HIGH-2** — Reduce auth rate limit from 10 → 5
- [ ] **HIGH-3** — Cache status endpoint DB queries (10s TTL)
- [ ] Test admin status page still works after auth gate
- [ ] Verify rate limiting doesn't block legitimate users

### Phase 3 — Medium Priority (Within 1 Week)

- [ ] **MED-1** — Rename tracking `sessionId` cookie to `trackingSessionId`
- [ ] **MED-3** — Add `Permissions-Policy` header to all nginx configs
- [ ] **MED-4** — Add `compression()` middleware to server-simple.js
- [ ] Verify analytics tracking still works after cookie rename

### Phase 4 — Planned (Next Sprint)

- [ ] **MED-2** — CSP migration: audit inline scripts → nonce-based CSP
- [ ] Set up API key rotation policy (90-day cycle)
- [ ] Add Prometheus/CloudWatch security metrics (failed auths, rate limit hits)
- [ ] Consider moving secrets from `.env` files to AWS Secrets Manager

---

## 7. SSH Verification Steps

Run these **before deploying code changes** to verify the server state:

```bash
# Connect
ssh -i "myinstances.pem" ubuntu@ec2-44-195-167-8.compute-1.amazonaws.com

# 1. Check all PM2 processes are running
pm2 status

# 2. Verify JWT_SECRET is set in all backend .env files
for dir in backend backend/ai-studio-demo-backend backend/community-backend \
  backend/lab-backend backend/live-support-backend backend/tools-backend \
  backend/canvas-backend backend/canvas-studio-backend \
  backend/universal-chat-backend backend/universal-canvas-backend; do
  echo "=== $dir ==="
  grep -c "JWT_SECRET" /home/ubuntu/shiny-friend-disco/$dir/.env 2>/dev/null || echo "⚠️  NO .env or NO JWT_SECRET"
done

# 3. Check nginx config is valid
sudo nginx -t

# 4. Check Node.js version
node --version  # Should be >= 18

# 5. Check disk space
df -h /

# 6. Check memory
free -h

# 7. Check PM2 logs for recent errors
pm2 logs --lines 50 --nostream | grep -i "error\|fatal\|crash"

# 8. Check SSL cert expiry
echo | openssl s_client -servername onelastai.co -connect onelastai.co:443 2>/dev/null | openssl x509 -noout -dates

# 9. Test health endpoint
curl -s https://onelastai.co/api/health | jq .

# 10. Check for any listening ports that shouldn't be public
sudo ss -tlnp | grep -v "127.0.0.1"
```

---

## 8. Post-Fix Validation

After applying all Phase 1 fixes, verify:

```bash
# 1. HSTS header present
curl -sI https://onelastai.co | grep -i strict-transport

# 2. All backends running
pm2 status | grep -c "online"  # Should be 10+

# 3. Auth flow works (use browser — login + 2FA/OTP)

# 4. Health endpoint
curl -s https://onelastai.co/health | jq .status
# Expected: "healthy"

# 5. Status endpoint requires auth (should 401)
curl -s https://onelastai.co/api/status | jq .
# Expected: 401 unauthorized (after HIGH-1 is applied)

# 6. No hardcoded secrets in running code
pm2 restart shiny-backend
pm2 logs shiny-backend --lines 20 --nostream
# Should see "Server started successfully", NOT "FATAL: JWT_SECRET..."

# 7. Rate limiting works
for i in {1..6}; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST \
    https://onelastai.co/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
done
# 6th request should return 429 (after HIGH-2 rate limit change)
```

---

*This document is the single source of truth for the production hardening plan. Update the checkboxes as items are completed.*
