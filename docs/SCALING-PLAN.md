# OneLast AI — Scaling & Optimization Plan

> Generated: April 19, 2026
> Server: EC2 t3.large (2 vCPU, 8GB RAM) — ap-southeast-1
> Current capacity: ~10-15 concurrent active users across all 5 apps

---

## Current System Overview

| App | Frontend Port | Backend Port(s) | Idle Memory | Per Active User |
|-----|--------------|-----------------|-------------|-----------------|
| Universal Chat (18 agents) | 3000 | 3005, 3008, 3010, 3011, 3012, 3013 | 1,314MB | 80-150MB |
| Maula Editor (cloud IDE) | 3104 | 3204 | 194MB | 100-200MB |
| Canvas (app builder) | 3002 | 3202 | 165MB | 60-100MB |
| Canvas Studio (pro builder) | 3001 | 3006 | 354MB | 150-300MB |
| AI Studio Demo (free demo) | 3003 | 3009 | 354MB | 80-120MB |
| **TOTAL** | **5 frontends** | **10 backends** | **~2,381MB** | |

### Critical Issues Found

- **Redis NOT running** — all 15 processes use isolated in-memory cache
- **No swap memory** — OOM kills cause cascade restarts
- **ulimit 1024** — file descriptor ceiling too low for WebSocket apps
- **All processes in fork mode** — no clustering, no horizontal scaling
- **950 restarts** on ai-studio-demo, **850** on canvas-studio (memory leaks)
- **Disk 77% full** — 6.7GB remaining
- **68 idle DB connections** — no connection_limit configured
- **Nginx worker_connections 768** — too low for 5 real-time apps

---

## PHASE 1 — Emergency Stabilization (Day 1)

**Goal:** Stop crashes, prevent OOM kills, enable proper caching
**Cost:** $0
**Expected improvement:** System stops crashing, handles 20-25 concurrent users

### 1.1 Install & Start Redis

```bash
sudo apt update && sudo apt install -y redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server
redis-cli ping  # Should return PONG
```

**Why:** All 15 Node processes currently run their own in-memory Map() cache. Rate limiters don't work across processes. Redis gives shared cache, shared rate limiting, shared sessions.

### 1.2 Add 4GB Swap

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
sudo sysctl vm.swappiness=10
echo 'vm.swappiness=10' | sudo tee -a /etc/sysctl.conf
```

**Why:** With 7.6GB RAM and 2.4GB idle usage, any 3-4 active AI streams push past RAM limit → OOM killer randomly kills processes → cascade restarts. Swap buys survival time.

### 1.3 Raise File Descriptor Limits

```bash
# Add to /etc/security/limits.conf
echo 'ubuntu soft nofile 65535' | sudo tee -a /etc/security/limits.conf
echo 'ubuntu hard nofile 65535' | sudo tee -a /etc/security/limits.conf
echo 'www-data soft nofile 65535' | sudo tee -a /etc/security/limits.conf
echo 'www-data hard nofile 65535' | sudo tee -a /etc/security/limits.conf

# Add to /etc/sysctl.conf
echo 'fs.file-max = 131072' | sudo tee -a /etc/sysctl.conf
sudo sysctl -p

# Restart PM2 to pick up new limits
pm2 kill && pm2 start ecosystem.config.cjs
```

**Why:** Current limit 1024. Each WebSocket connection = 1 FD. 15 processes + Nginx + DB connections + user WebSockets = hits ceiling at ~30 users.

### 1.4 Add connection_limit to DATABASE_URL

Edit `/home/ubuntu/shiny-friend-disco/backend/.env`:

```
DATABASE_URL="postgresql://onelastai_app:PASSWORD@maula-ai-db.c7akgeqe4ruu.ap-southeast-1.rds.amazonaws.com:5432/onelastai_platform?sslmode=require&connection_limit=3"
```

Also update the same in every backend `.env` that has its own DATABASE_URL.

**Why:** 15 processes × 5 default Prisma pool = 75 idle connections. With spikes = 150+. RDS max is 402. Adding `connection_limit=3` per process = 45 max idle, leaves room for spikes.

### 1.5 Fix Node Memory Limits for Crashing Apps

Edit `ecosystem.config.cjs` — add `node_args` for the crashers:

```javascript
// For ai-studio-demo:
{
  name: 'ai-studio-demo',
  script: 'npm',
  args: 'start -- -p 3003',
  cwd: '/home/ubuntu/shiny-friend-disco/ai-studio-demo',
  node_args: '--max-old-space-size=256',
  env: { NODE_ENV: 'production' },
  max_restarts: 20,
  restart_delay: 3000,
  max_memory_restart: '300M',
},

// For canvas-studio:
{
  name: 'canvas-studio',
  script: 'npm',
  args: 'run preview -- --port 3001',
  cwd: '/home/ubuntu/shiny-friend-disco/canvas-studio',
  node_args: '--max-old-space-size=256',
  env: { NODE_ENV: 'production' },
  max_restarts: 20,
  restart_delay: 3000,
  max_memory_restart: '300M',
},
```

Also add `max_memory_restart: '400M'` to all heavy backends (canvas-studio-backend, ai-studio-demo-backend, tools-backend, community-backend, live-support-backend).

### 1.6 Clean Disk Space

```bash
# Remove old PM2 logs
pm2 flush

# Remove old node_modules caches
npm cache clean --force

# Find large files
du -sh /home/ubuntu/shiny-friend-disco/*/node_modules 2>/dev/null
du -sh /var/log/nginx/*.log

# Rotate nginx logs
sudo logrotate -f /etc/logrotate.d/nginx

# Target: get disk below 60%
```

### Phase 1 Verification

```bash
# After all changes:
redis-cli ping                    # PONG
free -h                           # Should show swap
ulimit -n                         # Should show 65535
pm2 restart ecosystem.config.cjs
pm2 list                          # All online, restart counters reset
df -h /                           # Below 65%
```

---

## PHASE 2 — Nginx & Network Optimization (Day 2)

**Goal:** Nginx can handle more concurrent connections, proper WebSocket support, static caching
**Cost:** $0
**Expected improvement:** 25-35 concurrent users

### 2.1 Update Nginx Main Config

Edit `/etc/nginx/nginx.conf`:

```nginx
worker_processes auto;  # Keep (2 workers for 2 CPU)
pid /run/nginx.pid;

worker_rlimit_nofile 65535;  # ADD THIS

events {
    worker_connections 4096;  # WAS 768
    multi_accept on;          # ADD
    use epoll;                # ADD
}

http {
    # ... existing cloudflare real_ip settings ...

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;           # ADD
    types_hash_max_size 2048;

    # Keepalive to backends (ADD this block)
    upstream shiny_backend {
        server 127.0.0.1:3005;
        keepalive 16;
    }

    upstream universal_chat_backend {
        server 127.0.0.1:3008;
        keepalive 16;
    }

    upstream canvas_studio_backend {
        server 127.0.0.1:3006;
        keepalive 16;
    }

    # Gzip (ensure these exist)
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_comp_level 5;
    gzip_types text/plain text/css text/xml text/javascript
               application/javascript application/json application/xml
               application/wasm image/svg+xml;

    # Timeouts
    proxy_connect_timeout 60s;
    proxy_send_timeout 300s;
    proxy_read_timeout 300s;

    # Buffer sizes
    proxy_buffer_size 128k;
    proxy_buffers 4 256k;
    proxy_busy_buffers_size 256k;

    include /etc/nginx/mime.types;
    include /etc/nginx/sites-enabled/*;
}
```

### 2.2 Add Static Asset Caching

In each site config, ensure `_next/static` and Vite build assets have long cache:

```nginx
# For Next.js apps (studio.onelastai.co)
location /_next/static {
    proxy_pass http://127.0.0.1:3000/_next/static;
    proxy_cache_valid 200 60m;
    add_header Cache-Control "public, max-age=31536000, immutable";
    add_header X-Content-Type-Options "nosniff" always;
}

# For Vite apps (canvas, canvas-studio, maula-editor)
location /assets/ {
    proxy_cache_valid 200 60m;
    add_header Cache-Control "public, max-age=31536000, immutable";
}
```

### 2.3 Add PM2 Log Rotation

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 5
pm2 set pm2-logrotate:compress true
```

### Phase 2 Verification

```bash
sudo nginx -t && sudo systemctl reload nginx
# Test: curl -I https://studio.onelastai.co/_next/static/... (check Cache-Control header)
```

---

## PHASE 3 — Backend Consolidation (Day 3-5)

**Goal:** Reduce 10 backend processes to 5-6, free ~900MB RAM
**Cost:** $0 (code changes only)
**Expected improvement:** 35-50 concurrent users

### 3.1 Consolidation Map

Currently 6 backends serve Universal Chat features:

| Process | Port | Memory | What It Does |
|---------|------|--------|-------------|
| `shiny-backend` | 3005 | 149MB | Main API, auth, health, socket.io |
| `universal-chat-backend` | 3008 | 166MB | Chat, agents, streaming, gamification |
| `tools-backend` | 3010 | 232MB | Tools marketplace, tool execution |
| `community-backend` | 3011 | 232MB | Community posts, comments, likes |
| `live-support-backend` | 3012 | 242MB | Support tickets, live chat |
| `lab-backend` | 3013 | 228MB | Lab experiments |

**Proposed consolidation:**

| New Process | Absorbs | Estimated Memory | Savings |
|-------------|---------|-----------------|---------|
| `shiny-backend` (keep) | + community routes + lab routes | ~250MB | Eliminates 2 processes (~460MB) |
| `universal-chat-backend` (keep) | + tools routes | ~280MB | Eliminates 1 process (~232MB) |
| `live-support-backend` (keep) | Stays separate (WebSocket-heavy) | 242MB | — |

**Total savings: ~692MB RAM, 3 fewer processes, ~15 fewer DB connections**

### 3.2 Implementation Steps

1. In `shiny-backend` (`server-simple.js`), import and mount:
   - Community routes from `community-backend/routes/`
   - Lab routes from `lab-backend/routes/`
2. In `universal-chat-backend` (`server.js`), import and mount:
   - Tools routes from `tools-backend/routes/`
3. Update Nginx configs to proxy the consolidated ports
4. Remove old processes from `ecosystem.config.cjs`
5. Test all endpoints via Nginx

### 3.3 Nginx Updates After Consolidation

```nginx
# community routes now on port 3005 instead of 3011
location /api/community/ {
    proxy_pass http://127.0.0.1:3005/api/community/;
    # ... same headers ...
}

# tools routes now on port 3008 instead of 3010
location /api/tools/ {
    proxy_pass http://127.0.0.1:3008/api/tools/;
    # ... same headers ...
}

# lab routes now on port 3005 instead of 3013
location /api/lab/ {
    proxy_pass http://127.0.0.1:3005/api/lab/;
    # ... same headers ...
}
```

---

## PHASE 4 — Server Upgrade (Day 6-7)

**Goal:** Double hardware capacity
**Cost:** ~$60/mo increase ($60 → $120/mo)
**Expected improvement:** 50-80 concurrent users

### 4.1 Upgrade EC2 Instance

```bash
# From AWS Console or CLI:
# 1. Stop instance i-00d70297d629926b1
# 2. Change instance type: t3.large → t3.xlarge
# 3. Start instance

# t3.xlarge specs:
# - 4 vCPU (was 2)
# - 16GB RAM (was 8GB)
# - Same EBS, same network
# - ~$120/mo (was ~$60/mo)
```

### 4.2 Enable PM2 Cluster Mode

After upgrade (4 CPUs available), update `ecosystem.config.cjs`:

```javascript
{
  name: 'shiny-backend',
  script: 'server-simple.js',
  cwd: '/home/ubuntu/shiny-friend-disco/backend',
  instances: 2,           // ADD — 2 instances on 4-core
  exec_mode: 'cluster',   // ADD — cluster mode
  node_args: '--experimental-specifier-resolution=node',
  env: { NODE_ENV: 'production' },
  max_restarts: 10,
  restart_delay: 5000,
},

{
  name: 'universal-chat-backend',
  script: 'server.js',
  cwd: '/home/ubuntu/shiny-friend-disco/backend/universal-chat-backend',
  instances: 2,           // ADD
  exec_mode: 'cluster',   // ADD
  env: { NODE_ENV: 'production' },
  max_restarts: 10,
  restart_delay: 5000,
},
```

**Note:** Only cluster the 2 heaviest-traffic backends. Clustering requires sticky sessions for Socket.io — add `@socket.io/sticky` or use Redis adapter.

### 4.3 Adjust Redis Config

```bash
# /etc/redis/redis.conf
maxmemory 512mb
maxmemory-policy allkeys-lru
```

### Phase 4 Verification

```bash
nproc        # Should show 4
free -h      # Should show ~16GB
pm2 list     # shiny-backend should show 2 instances
```

---

## PHASE 5 — Application-Level Optimization (Week 2) ✅ COMPLETED

**Goal:** Reduce per-request resource consumption
**Cost:** $0 (code changes)
**Expected improvement:** 80-120 concurrent users on t3.xlarge
**Completed:** June 2025

### 5.1 Lazy-Load Tool Definitions ✅

**Problem:** Universal Chat sent 287 tools (60K+ tokens) to every AI call regardless of agent.

**Solution:** Created `backend/universal-chat-backend/lib/agent-tool-mapping.js` with per-agent tool filtering:
- 13 CORE_TOOLS every agent gets (web_search, fetch_url, calculate, etc.)
- AGENT_EXTRA_TOOLS map gives each agent only their specialty tools
- comedy-king: 14 tools, tech-wizard: ~53 tools, chef-biew: ~19 tools
- Slimmed TOOL_CAPABILITIES_BLOCK in system prompt (~2000 tokens saved per request)

**Impact:** ~80% token reduction per AI call → faster responses, lower API costs.

### 5.2 Add Response Caching for Static Data ✅

Applied `cache.middleware()` to frequently-hit endpoints:
- `GET /api/agents` — 5 min cache (agent list)
- `GET /api/agents/:agentId` — 2 min cache (agent detail)
- `GET /api/agents/category/:category` — 5 min cache
- `GET /api/agents/search/:query` — 2 min cache
- `GET /api/status` — 30s cache (heavy: 7+ DB queries)
- `GET /api/status/analytics` — 60s cache
- `GET /api/status/api-status` — 30s cache

### 5.3 Fix Memory Leaks in Streaming ✅

Added proper cleanup to `agent-chat-stream.js`:
- `AbortController` + `signal` passed to `fetch()` — aborts AI provider stream on client disconnect
- `req.on('close')` listener sets `clientDisconnected` flag, aborts controller, clears heartbeat
- Tool calling loop checks `clientDisconnected` before each round
- Provider cascade loop checks `clientDisconnected` before trying next provider
- `res.write()`/`res.end()` guarded by `!clientDisconnected` to prevent writing to closed connection
- AbortError caught and handled gracefully (no error logged)

### 5.4 Optimize Prisma Queries ✅ (Already Optimized)

Research showed existing queries already use pagination (take/skip) and selective includes. No changes needed.

---

## PHASE 6 — Production Hardening ✅ COMPLETED

**Goal:** Make the existing infrastructure reliable and self-healing before considering architectural splits.
**Cost:** $0 (existing infrastructure)
**Completed:** April 19, 2026

### 6.1 Disk Cleanup ✅
- Removed unused Docker images/containers: **549MB recovered**
- Cleaned npm cache, webpack build caches, .next/cache: **~500MB recovered**
- Removed unused platform binaries (Win32/macOS ffmpeg on Linux server)
- **Disk reduced from 81% → 74%** (5.5GB → 7.5GB free)
- **Manual step pending:** Expand EBS volume 30GB → 50GB via AWS Console ($2/mo)

### 6.2 Graceful Shutdown ✅
- `server-simple.js` and `universal-chat-backend/server.js`:
  - Added `server.close()` to stop accepting new HTTP connections
  - Added `io.close()` to terminate Socket.IO connections
  - Added 15-second timeout with forced exit if shutdown hangs
  - Added `isShuttingDown` guard to prevent double-shutdown
  - Added `unhandledRejection`/`uncaughtException` handlers to shiny-backend

### 6.3 PM2 Ecosystem Hardening ✅
- Added `kill_timeout: 15000` on main backends (gives graceful shutdown time to work)
- Added `listen_timeout: 30000` for slow-starting backends (DB connect, job queue)
- Added `min_uptime: 5000-10000` so crash loops are detected correctly
- Added `exp_backoff_restart_delay: 1000` on critical backends (prevents restart storms)
- Reset all restart counters (shiny-backend was stuck at 146 restarts)
- Saved PM2 config for auto-start on reboot

### 6.4 Health Monitoring ✅
- Created `scripts/health-monitor.sh` — runs every 5 minutes via cron
- Auto-restarts stopped/errored PM2 processes
- Emergency disk cleanup if usage exceeds 95%
- Warns on high memory usage and swap pressure
- HTTP health checks on shiny-backend (:3005) and universal-chat-backend (:3008)
- Logs to `/var/log/onelastai-health.log`

---

## PHASE 7 — Architecture Split (Only if needed for 200+ users)

| Component | Where | Cost |
|-----------|-------|------|
| Static assets / frontends | Cloudflare Pages (free) or S3+CloudFront | $0-20/mo |
| Backend APIs | t3.2xlarge (8 vCPU, 32GB) | $240/mo |
| Redis | ElastiCache t3.micro | $15/mo |
| Database | RDS db.t3.small (current) | Current cost |
| **Total** | | **~$275/mo** |

---

## CAPACITY PROJECTION TABLE

| Phase | Timeline | Server | Monthly Cost | Concurrent Users |
|-------|----------|--------|-------------|------------------|
| **Current** | Now | t3.large (2 CPU, 8GB) | ~$60 | 10-15 |
| **Phase 1-2** | Day 1-2 | Same + Redis + swap + tuning | ~$60 | 20-35 |
| ~~Phase 3~~ | Skipped | Backend consolidation | — | — |
| **Phase 4** | Day 6-7 | t3.xlarge (4 CPU, 16GB) | ~$120 | 50-80 |
| **Phase 5** | Week 2 | Same + code optimizations | ~$120 | 80-120 |
| **Phase 6** | Week 2 | Same + production hardening | ~$120 | 80-120 (more reliable) |
| **Phase 7** | If needed | Split / t3.2xlarge / containers | ~$275 | 200-500 |

---

## EXECUTION CHECKLIST

### Phase 1 (Day 1)
- [ ] Install and start Redis
- [ ] Create 4GB swap file
- [ ] Raise ulimit to 65535
- [ ] Add `connection_limit=3` to all DATABASE_URL
- [ ] Add `max_memory_restart` and `node_args` to ecosystem.config.cjs
- [ ] Clean disk (pm2 flush, npm cache, old logs)
- [ ] `pm2 restart ecosystem.config.cjs`
- [ ] Verify: `redis-cli ping`, `free -h`, `ulimit -n`, `pm2 list`

### Phase 2 (Day 2)
- [ ] Update `/etc/nginx/nginx.conf` (worker_connections 4096, keepalive, gzip)
- [ ] Add static asset caching headers
- [ ] Install pm2-logrotate
- [ ] `sudo nginx -t && sudo systemctl reload nginx`

### Phase 3 (Day 3-5)
- [ ] Merge community routes into shiny-backend
- [ ] Merge lab routes into shiny-backend
- [ ] Merge tools routes into universal-chat-backend
- [ ] Update Nginx proxy_pass for merged routes
- [ ] Remove old processes from ecosystem.config.cjs
- [ ] Test all endpoints
- [ ] Deploy: git push → git pull on server → pm2 restart

### Phase 4 (Day 6-7)
- [ ] Stop EC2 instance
- [ ] Change type to t3.xlarge
- [ ] Start instance
- [ ] Enable cluster mode for shiny-backend and universal-chat-backend
- [ ] Configure Redis maxmemory 512mb
- [ ] `pm2 restart ecosystem.config.cjs`
- [ ] Verify: `nproc` = 4, `free -h` = 16GB

### Phase 5 (Week 2)
- [ ] Implement agent-specific tool mapping (reduce 292 → 15-30 per agent)
- [ ] Add Redis caching middleware to static API endpoints
- [ ] Fix SSE stream cleanup on client disconnect
- [ ] Add Prisma query pagination (limit 50 messages per load)
- [ ] Deploy and monitor memory usage

### Phase 6 (Week 3-4, if needed)
- [ ] Choose architecture option (A, B, or C)
- [ ] Provision new infrastructure
- [ ] Migrate and test
- [ ] Update DNS / Nginx / Cloudflare

---

## MONITORING COMMANDS

```bash
# Real-time process monitoring
pm2 monit

# Memory usage
watch -n 5 'free -h'

# Per-process memory
pm2 jlist | python3 -c 'import json,sys; [print(f"{p[\"name\"]:30s} {p[\"monit\"][\"memory\"]//1024//1024}MB {p[\"monit\"][\"cpu\"]}%") for p in sorted(json.load(sys.stdin), key=lambda x: x["monit"]["memory"], reverse=True)]'

# DB connections
PGPASSWORD='...' psql -h maula-ai-db... -U onelastai_app -d onelastai_platform -c "SELECT count(*) FROM pg_stat_activity;"

# Nginx active connections
curl -s http://localhost/nginx_status 2>/dev/null || ss -s

# Redis stats
redis-cli info memory | head -5
redis-cli info clients | head -5
redis-cli dbsize
```
