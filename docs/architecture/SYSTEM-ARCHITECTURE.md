# 🏗️ System Architecture

> How the 4 applications connect and serve users

## High-Level Architecture

```
                    ┌──────────────────────────────────┐
                    │         INTERNET / DNS            │
                    │                                  │
                    │   onelastai.co                    │
                    │   *.apps.onelastai.co (wildcard)  │
                    │   maula.onelastai.co              │
                    └──────────────┬───────────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────────┐
                    │          NGINX (port 443)         │
                    │    SSL · Reverse Proxy · Static   │
                    │                                  │
                    │  /              → :3000 (Next.js) │
                    │  /api/*         → :3005 (Express) │
                    │  /socket.io     → :3005 (WS)      │
                    │  /canvas-app/   → :3001 (Vite)    │
                    │  *.apps.*       → /var/www/apps/   │
                    └──────┬────┬────┬────┬────────────┘
                           │    │    │    │
              ┌────────────┘    │    │    └──────────────┐
              ▼                 ▼    ▼                   ▼
    ┌──────────────┐  ┌─────────────────┐  ┌──────────────────┐
    │  FRONTEND    │  │    BACKEND      │  │   CANVAS APP     │
    │  Next.js     │  │    Express.js   │  │   React + Vite   │
    │  Port 3000   │  │    Port 3005    │  │   Port 3001      │
    │              │  │                 │  │                  │
    │  Pages       │  │  API Routes     │  │  App Builder     │
    │  Components  │  │  WebSocket      │  │  Live Preview    │
    │  API Routes  │  │  AI Providers   │  │  Deploy System   │
    │  Auth        │  │  Database       │  │  21 Templates    │
    └──────┬───────┘  └────────┬────────┘  └────────┬─────────┘
           │                   │                     │
           │                   ▼                     │
           │         ┌──────────────────┐            │
           │         │   PostgreSQL     │            │
           └────────▶│   (Prisma ORM)   │◀───────────┘
                     │   30+ models     │
                     └────────┬─────────┘
                              │
                     ┌────────┴─────────┐
                     │      Redis       │
                     │   Cache + Rate   │
                     │   Limiting       │
                     └──────────────────┘
```

## Request Flow

### 1. User visits onelastai.co
```
Browser → NGINX :443 → Next.js :3000 → Render page
```

### 2. User chats with agent
```
Browser → POST /api/agent/chat-stream
       → Next.js API route
       → Fetches strict prompts from backend :3005/api/agent/prompts
       → Streams response from AI provider (OpenAI/Anthropic/etc.)
       → SSE stream back to browser
```

### 3. User makes voice call
```
Browser → POST /api/realtime/token
       → Next.js creates ephemeral OpenAI Realtime token
       → Browser connects WebSocket directly to OpenAI
       → wss://api.openai.com/v1/realtime
       → Agent greeting triggers automatically
```

### 4. User builds app in canvas-app
```
Browser → onelastai.co/canvas-app/
       → NGINX proxies to Vite :3001
       → User types prompt
       → POST /api/canvas/generate → Express :3005
       → Express calls AI provider
       → Returns generated code
       → Sandpack renders live preview
```

### 5. User deploys app
```
Browser → POST /api/canvas/deploy
       → Express :3005 processes deployment

  STATIC (HTML/CSS/JS):
       → Files written to /var/www/apps/{subdomain}/
       → NGINX serves via wildcard *.apps.onelastai.co
       → ZERO ports, ZERO processes

  DYNAMIC (Express/FastAPI):
       → Docker container built
       → Container runs on auto-assigned port
       → NGINX reverse-proxies subdomain → container port
```

## Data Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
│   Browser   │────▶│   NGINX     │────▶│  App Server     │
│             │◀────│             │◀────│  (3000/3005/    │
└─────────────┘     └─────────────┘     │   3001)         │
                                        └────────┬────────┘
                                                 │
                         ┌───────────────────────┼───────────────┐
                         ▼                       ▼               ▼
                  ┌─────────────┐      ┌──────────────┐   ┌──────────┐
                  │ PostgreSQL  │      │    Redis     │   │   S3     │
                  │ Users       │      │ Sessions     │   │ Files    │
                  │ Agents      │      │ Cache        │   │ Assets   │
                  │ Projects    │      │ Rate Limits  │   │ Media    │
                  │ Deployments │      └──────────────┘   └──────────┘
                  │ Chats       │
                  │ Analytics   │
                  └─────────────┘
```

## Authentication Flow

```
1. User signs up    → POST /api/auth/signup → bcrypt hash → PostgreSQL
2. User logs in     → POST /api/auth/login  → JWT token → HTTP-only cookie
3. Every request    → Cookie sent automatically → Middleware validates
4. Session check    → GET /api/auth/session  → Returns user if valid
5. Subscription     → GET /api/agent/subscriptions/user/:id → Plan status
```

## AI Provider Routing

```
Frontend request → Backend /api/canvas/generate or /api/agent/chat-stream
                                    │
                    ┌───────────────┼───────────────────┐
                    ▼               ▼                   ▼
             ┌──────────┐   ┌──────────┐        ┌──────────┐
             │ OpenAI   │   │Anthropic │   ...  │  Gemini  │
             │ GPT-4o   │   │ Claude   │        │          │
             └──────────┘   └──────────┘        └──────────┘

Active providers: OpenAI, Anthropic, Groq, Cerebras, Mistral, xAI, Gemini (7 total)
```

## Port Allocation (Fixed — Never Changes)

| Port | Service | PM2 Name | Purpose |
|------|---------|----------|---------|
| 443 | NGINX | (system) | SSL termination + reverse proxy |
| 3000 | Next.js | shiny-frontend | Main website |
| 3001 | Vite | canvas-app | GenCraft Pro app builder |
| 3005 | Express | shiny-backend | API server + WebSocket |
| 3200 | Express | neural-link-backend | Maula Neural Link |

**User-deployed apps use ZERO ports** (static files served by NGINX).  
**User-deployed backends use Docker** (dynamic ports, auto-managed).
