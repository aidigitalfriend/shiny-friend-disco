# Agent Isolation Plan — 18 Independent Agent Backends

## Goal
Split the single `universal-chat-backend` (port 3008) into **18 isolated agent backends**, each with its own process, .env, API keys, tools, rate limits, and nginx routing. One agent crashing or hitting API limits does NOT affect the other 17.

---

## Architecture

```
backend/
  agent-backends/
    _template/                    ← Shared source code (ONE copy, all 18 run this)
      server.js                   ← Reads AGENT_ID from env, loads agent-specific config
      routes/
        agent-chat-stream.js      ← Streaming chat (from current universal-chat-backend)
        chat.js                   ← Message save/load
      lib/
        prisma.js
        agent-config-loader.js    ← Loads config from envs/{AGENT_ID}.env
        provider-manager.js       ← Provider cascade per agent
        tool-registry.js          ← Per-agent tool whitelist
        rate-limiter.js           ← Per-agent rate limits
      package.json
    envs/                         ← 18 separate .env files
      comedy-king.env
      drama-queen.env
      lazy-pawn.env
      rook-jokey.env
      emma-emotional.env
      julie-girlfriend.env
      mrs-boss.env
      knight-logic.env
      tech-wizard.env
      chef-biew.env
      bishop-burger.env
      professor-astrology.env
      fitness-guru.env
      travel-buddy.env
      einstein.env
      chess-player.env
      ben-sega.env
      nid-gaming.env
      random.env                  ← (random agent)
```

---

## Port Allocation

Current ports in use: 3000-3013, 3104, 3204, 8080

| Agent ID | Port | PM2 Process Name |
|----------|------|------------------|
| `comedy-king` | 4001 | `agent-comedy-king` |
| `drama-queen` | 4002 | `agent-drama-queen` |
| `lazy-pawn` | 4003 | `agent-lazy-pawn` |
| `rook-jokey` | 4004 | `agent-rook-jokey` |
| `emma-emotional` | 4005 | `agent-emma-emotional` |
| `julie-girlfriend` | 4006 | `agent-julie-girlfriend` |
| `mrs-boss` | 4007 | `agent-mrs-boss` |
| `knight-logic` | 4008 | `agent-knight-logic` |
| `tech-wizard` | 4009 | `agent-tech-wizard` |
| `chef-biew` | 4010 | `agent-chef-biew` |
| `bishop-burger` | 4011 | `agent-bishop-burger` |
| `professor-astrology` | 4012 | `agent-professor-astrology` |
| `fitness-guru` | 4013 | `agent-fitness-guru` |
| `travel-buddy` | 4014 | `agent-travel-buddy` |
| `einstein` | 4015 | `agent-einstein` |
| `chess-player` | 4016 | `agent-chess-player` |
| `ben-sega` | 4017 | `agent-ben-sega` |
| `nid-gaming` | 4018 | `agent-nid-gaming` |
| `random` | 4019 | `agent-random` |

> Note: 19 agents total (18 + random). Ports 4001-4019.

---

## Per-Agent .env Structure

Each `envs/{agent-id}.env` contains:

```env
# Identity
AGENT_ID=comedy-king
PORT=4001

# Database (shared PostgreSQL, agent filters by agentId)
DATABASE_URL=postgresql://...same RDS...

# API Keys — DEDICATED per agent
MISTRAL_API_KEY=sk-mistral-comedy-king-xxx
XAI_API_KEY=xai-comedy-king-xxx
OPENAI_API_KEY=sk-comedy-king-xxx
OPENAI_API_KEY_BACKUP=sk-comedy-king-backup-xxx

# Model Config
PRIMARY_PROVIDER=mistral
PRIMARY_MODEL=mistral-small-latest
FALLBACK_PROVIDER=xai
FALLBACK_MODEL=grok-3-mini-fast
LAST_RESORT_PROVIDER=openai
LAST_RESORT_MODEL=gpt-4o-mini

# Agent Personality
TEMPERATURE=0.9
SYSTEM_PROMPT_FILE=prompts/comedy-king.txt

# Rate Limits
RATE_LIMIT_PER_IP=30
RATE_LIMIT_WINDOW_MS=3600000

# Budget Caps
DAILY_TOKEN_LIMIT=1000000
MONTHLY_BUDGET_USD=50

# Tools Whitelist (comma-separated)
ENABLED_TOOLS=web-search,image-generation,calculator,weather

# Redis (shared)
REDIS_URL=redis://...same redis...
```

---

## Nginx Routing

Frontend sends `agentId` in the chat request. Nginx routes based on path:

```nginx
# Agent backends — each agent gets its own upstream
upstream agent-comedy-king    { server 127.0.0.1:4001; }
upstream agent-drama-queen    { server 127.0.0.1:4002; }
upstream agent-lazy-pawn      { server 127.0.0.1:4003; }
upstream agent-rook-jokey     { server 127.0.0.1:4004; }
upstream agent-emma-emotional { server 127.0.0.1:4005; }
upstream agent-julie-girlfriend { server 127.0.0.1:4006; }
upstream agent-mrs-boss       { server 127.0.0.1:4007; }
upstream agent-knight-logic   { server 127.0.0.1:4008; }
upstream agent-tech-wizard    { server 127.0.0.1:4009; }
upstream agent-chef-biew      { server 127.0.0.1:4010; }
upstream agent-bishop-burger  { server 127.0.0.1:4011; }
upstream agent-professor-astrology { server 127.0.0.1:4012; }
upstream agent-fitness-guru   { server 127.0.0.1:4013; }
upstream agent-travel-buddy   { server 127.0.0.1:4014; }
upstream agent-einstein       { server 127.0.0.1:4015; }
upstream agent-chess-player   { server 127.0.0.1:4016; }
upstream agent-ben-sega       { server 127.0.0.1:4017; }
upstream agent-nid-gaming     { server 127.0.0.1:4018; }
upstream agent-random         { server 127.0.0.1:4019; }

# Route: /api/agent/{agent-id}/chat-stream → dedicated backend
location ~ ^/api/agent/([^/]+)/chat-stream$ {
    set $agent_id $1;
    proxy_pass http://agent-$agent_id;
    proxy_http_version 1.1;
    proxy_set_header Connection '';
    proxy_buffering off;
    proxy_cache off;
    chunked_transfer_encoding off;
}

# Route: /api/agent/{agent-id}/* → dedicated backend
location ~ ^/api/agent/([^/]+)/ {
    set $agent_id $1;
    proxy_pass http://agent-$agent_id;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

---

## PM2 Ecosystem Config

```javascript
// All 19 agents — same script, different env file
const AGENTS = [
  'comedy-king', 'drama-queen', 'lazy-pawn', 'rook-jokey',
  'emma-emotional', 'julie-girlfriend', 'mrs-boss', 'knight-logic',
  'tech-wizard', 'chef-biew', 'bishop-burger', 'professor-astrology',
  'fitness-guru', 'travel-buddy', 'einstein', 'chess-player',
  'ben-sega', 'nid-gaming', 'random',
];

const agentApps = AGENTS.map((id, i) => ({
  name: `agent-${id}`,
  script: 'backend/agent-backends/_template/server.js',
  cwd: '/home/ubuntu/shiny-friend-disco',
  env: {
    NODE_ENV: 'production',
    AGENT_ID: id,
    PORT: 4001 + i,
  },
  env_file: `backend/agent-backends/envs/${id}.env`,
  max_memory_restart: '300M',
  autorestart: true,
  watch: false,
}));
```

---

## Frontend Changes

Current: `POST /api/agent/chat-stream` with `{ agentId }` in body
New: `POST /api/agent/{agentId}/chat-stream` — agentId moves to URL path

Change in `UniversalAgentChat.tsx`:
```diff
- const response = await fetch('/api/agent/chat-stream', {
+ const response = await fetch(`/api/agent/${agent.id}/chat-stream`, {
```

---

## AWS Infrastructure Upgrade

| Resource | Current | Required | Action |
|----------|---------|----------|--------|
| EC2 Instance | t3.xlarge (4 vCPU, 16GB) | t3.2xlarge (8 vCPU, 32GB) | Resize via console |
| EBS Volume | 50GB gp3 | 80GB gp3 | Expand live |
| RDS max_connections | ~100 | 200+ | Parameter group change |
| Redis | Shared (us-east-1) | Same | No change needed |

---

## Migration Steps

### Phase 1: Build Template
- [ ] Create `backend/agent-backends/_template/` from universal-chat-backend code
- [ ] Make server.js read `AGENT_ID` from env and load agent-specific config
- [ ] Extract system prompts to `prompts/{agent-id}.txt` files
- [ ] Build `agent-config-loader.js` that reads from per-agent .env
- [ ] Build `provider-manager.js` with per-agent key + model + cascade
- [ ] Build `tool-registry.js` with per-agent tool whitelist
- [ ] Test: one agent runs standalone on port 4001

### Phase 2: Create 19 .env Files
- [ ] Create `envs/{agent-id}.env` for each of the 19 agents
- [ ] Assign unique API keys per agent (or share initially, isolate later)
- [ ] Set per-agent model tiers, temperatures, rate limits, budget caps

### Phase 3: PM2 + Nginx
- [ ] Add 19 agent entries to `ecosystem.config.cjs`
- [ ] Create nginx upstream config for all 19 agents
- [ ] Test nginx routing: `/api/agent/{id}/chat-stream`

### Phase 4: Frontend Update
- [ ] Update `UniversalAgentChat.tsx` to route by agent ID in URL path
- [ ] Update message save endpoint to match new routing
- [ ] Test all 19 agents in UI

### Phase 5: AWS Upgrade
- [ ] Resize EC2 to t3.2xlarge (32GB RAM)
- [ ] Expand EBS to 80GB
- [ ] Increase RDS max_connections
- [ ] Deploy and restart all PM2 processes

### Phase 6: Decommission
- [ ] Remove old `universal-chat-backend` from PM2
- [ ] Remove port 3008 from nginx config
- [ ] Update status page endpoints to monitor 19 agent processes

---

## Rollback Plan
Keep `universal-chat-backend` running on port 3008 during migration. Nginx can route to old backend if new agent backend is down. Remove old backend only after all 19 agents are confirmed stable for 48 hours.
