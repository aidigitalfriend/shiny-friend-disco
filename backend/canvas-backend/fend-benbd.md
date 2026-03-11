# Canvas Backend — Frontend & Backend Documentation

> **App Name**: Canvas Backend (Original Canvas Build)  
> **Backend Port**: 3202  
> **Frontend**: `frontend/canvas/` (Vite + React, PM2: `canvas-build`, port 3101)  
> **Domain**: canvas.onelastai.co / build.onelastai.co  
> **PM2 Process**: canvas-backend  
> **Database**: PostgreSQL via Prisma ORM  
> **Runtime**: Node.js (ESM) + Express  
> **Billing**: Credit-based system

---

## Table of Contents

1. [Overview](#1-overview)
2. [Complete File Tree](#2-complete-file-tree)
3. [Backend Details](#3-backend-details)
4. [Frontend Details](#4-frontend-details)
5. [Database Models](#5-database-models)
6. [API Endpoints](#6-api-endpoints)
7. [Services & Tools](#7-services--tools)
8. [Environment Variables](#8-environment-variables)
9. [Configuration](#9-configuration)

---

## 1. Overview

Canvas Backend is the original standalone canvas application server for One Last AI. Unlike the other backends that share a common schema, this one has its own comprehensive Prisma schema with 90+ models, a credit-based billing system, a master agent with an 8000-line system prompt, full auth with progressive lockout, and 27 specialized tool service files.

**Key Features:**
- **Credit-based billing**: `CREDIT_MULTIPLIER=12.5`, `MIN_COST=0.01`, per-model pricing
- **Master Agent System**: 8000-line prompt covering 18+ languages
- **Full standalone auth**: Signup, login, OTP email verification, progressive lockout
- **7 AI providers** with detailed per-model cost tracking
- **27 tool service files** (image, video, code, database, security, deployment, etc.)
- **Agent Orchestrator**: Manager + 6 specialist workers
- **Workspace**: Multi-file projects with collaboration (share links)
- **Hosting**: Deploy to subdomain with app serving
- **Encrypted credentials**: AES-256-GCM for Vercel/Netlify/Railway/Render/Cloudflare/GitHub
- **Content Safety**: Azure Content Safety middleware
- **TTS**: OpenAI speech synthesis
- **Stripe billing**: Credit packages (Starter $5 → Enterprise $500)

---

## 2. Complete File Tree

```
backend/canvas-backend/
├── server.js                          # Main Express server (port 3202, 520 lines)
├── package.json                       # Dependencies & scripts
├── package-lock.json                  # Lockfile
├── .env                               # Environment variables
├── .env.example                       # Environment template
│
├── database/
│   └── prisma/
│       └── schema.prisma              # Database schema (90+ models)
│
├── lib/
│   ├── prisma.js                      # Prisma client singleton
│   └── contentSafety.js               # Azure Content Safety middleware
│
├── routes/
│   ├── canvas.js                      # AI routes (3815 lines) — agent, stream, generate, chat, execute
│   └── canvasApp.js                   # App routes (1118 lines) — workspace, billing, video, hosting
│
└── services/
    ├── aiService.js                   # AI provider abstraction (7 providers, 500+ lines)
    ├── agentOrchestrator.js           # Multi-agent orchestrator (300+ lines)
    ├── emailService.js                # SMTP email service (300+ lines)
    ├── imageStorage.js                # S3 image storage (200+ lines)
    ├── toolsHeadquarters.js           # Unified tool router (300+ lines)
    │
    ├── imageTools.js                  # Image generation/editing tools
    ├── videoTools.js                  # Video generation tools
    ├── codeTools.js                   # Code execution/analysis
    ├── archiveTools.js                # Archive/export tools
    ├── backendTools.js                # API/backend generation
    ├── databaseTools.js               # Database management tools
    ├── canvasTools.js                 # Canvas workspace tools
    ├── editorTools.js                 # Editor control tools
    ├── fileSystemTools.js             # File system operations
    ├── webFrontendTools.js            # Frontend generation tools
    ├── devTools.js                    # Dev tools (lint, format, bundle)
    ├── apiTools.js                    # API request/mock/test tools
    ├── securityTools.js               # Security tools (hash, encrypt, scan)
    ├── analyticsTools.js              # Analytics tools
    ├── aiMlTools.js                   # AI/ML tools (LLM, embed, train)
    ├── deploymentDockerTools.js       # Deployment & Docker tools
    ├── communicationTools.js          # Email, SMS, webhook tools
    ├── contentMarkdownTools.js        # Content & markdown tools
    ├── documentParsingTools.js        # PDF, CSV, XML, DOCX parsing
    ├── agentControlTools.js           # Agent mode switching
    ├── coreUtilityTools.js            # Core utility functions
    └── tools.js                       # Tool registry/barrel
```

---

## 3. Backend Details

### 3.1 Server Architecture

- **Framework**: Express.js with ESM modules
- **No Socket.IO**: Standalone HTTP server (no real-time WebSocket)
- **Auth**: Built-in JWT auth with jose library
- **Password hashing**: bcryptjs

### 3.2 Middleware Stack

1. **helmet()** — Security headers (crossOriginResourcePolicy: cross-origin)
2. **cors()** — Dynamic origin validation with callback
3. **Rate limiters** (3 tiers):
   - `authLimiter`: 15 req/15min for auth routes
   - `aiLimiter`: 30 req/min for AI routes
   - `generalLimiter`: 120 req/min for general routes
4. **Stripe webhook** — `express.raw()` for `/api/billing/webhook` (before JSON parser)
5. **express.json({ limit: '50mb' })** — JSON body parser
6. **express.urlencoded({ limit: '50mb' })** — URL-encoded parser
7. **cookieParser()** — Cookie parsing
8. **contentSafetyMiddleware** — Azure Content Safety on canvas/app routes

### 3.3 Authentication System

Full standalone auth (not shared with platform):

- **JWT**: jose library, HS256, 7-day expiry
- **Password**: bcryptjs with 12 salt rounds
- **OTP**: 6-digit email verification codes (10-min expiry)
- **Progressive Lockout**:
  - Level 0: No lockout
  - Level 1 (5 fails): 15-minute lockout
  - Level 2 (7 fails): 24-hour lockout
  - Level 3 (10+ fails): Permanent lockout
- **Login Attempt Tracking**: IP address, user agent, success/failure reason
- **Password Reset**: Crypto random token, 1-hour expiry

### 3.4 Credit System

| Constant | Value | Description |
|----------|-------|-------------|
| `CREDIT_MULTIPLIER` | 12.5 | Credits per $ (e.g., $5 = 62.5 credits) |
| `MIN_COST` | 0.01 | Minimum credit cost per request |
| `FREE_CREDITS_MAX` | 5.0 | Free credits per user per app |

**Per-Model Pricing** (credits per 1K tokens):

| Provider | Model | Input | Output |
|----------|-------|-------|--------|
| Anthropic | Claude Sonnet | 0.0375 | 0.1875 |
| OpenAI | GPT-4.1 | 0.025 | 0.125 |
| OpenAI | GPT-4o | 0.03125 | 0.125 |
| Gemini | Gemini 2.5 Pro | 0.01563 | 0.125 |
| Mistral | Mistral Large | 0.025 | 0.1 |
| xAI | Grok-3 | 0.0375 | 0.1875 |
| Groq | Llama 3.3 70b | 0.007375 | 0.01 |
| Cerebras | Llama 3.3 70b | 0.01125 | 0.015 |

### 3.5 Content Safety (lib/contentSafety.js)

Azure Content Safety middleware:
- Checks POST/PUT/PATCH request bodies
- Extracts text from: message, messages[].content, prompt, text, code
- Truncates to 10,000 chars (API limit)
- Blocks if severity >= 4/6 for: Hate, SelfHarm, Sexual, Violence
- Fail-open: If Azure is unavailable, requests pass through

---

## 4. Frontend Details

The canvas-backend serves the `frontend/canvas/` Vite+React frontend (PM2: `canvas-build`, port 3101). The frontend dev proxy points to `http://localhost:3202`. The frontend connects to this backend at port 3202 for:
- AI chat and code generation
- Workspace/project management
- Billing and credits
- Video generation
- Hosting and deployment

---

## 5. Database Models

**ORM**: Prisma  
**Database**: PostgreSQL (shared RDS)  
**Schema**: `backend/canvas-backend/database/prisma/schema.prisma`  
**Total Models**: 90+ (unique schema, not shared)

### User & Auth

| Model | Purpose |
|-------|---------|
| `User` | User accounts (email, OAuth, lockout, avatar) |
| `UserProfile` | Extended profile data |
| `UserCredits` | Credit balance per app (balance, lifetime earned/spent, free credits) |
| `CreditTransaction` | Credit transaction log (PURCHASE, USAGE, BONUS, REFUND) |
| `LoginAttempt` | Login audit trail (IP, user agent, success, reason) |
| `ApiKey` | User API keys for external access |
| `UserSecret` | Encrypted user secrets |

### Projects & Workspace

| Model | Purpose |
|-------|---------|
| `Project` | Multi-file project metadata |
| `ProjectFile` | Individual files within projects |
| `ProjectVersion` | Project version snapshots |
| `ProjectCollaborator` | Collaboration links |
| `ProjectDatabase` | Per-project database instances |
| `SharedSnapshot` | Shared project snapshots |

### Chat & AI

| Model | Purpose |
|-------|---------|
| `ChatSession` | Chat conversation sessions |
| `ChatMessage` | Messages with token/cost tracking |
| `AgentInstance` | Active agent instances |
| `AgentState` | Agent execution state |
| `AgentTask` | Delegated sub-tasks |
| `AgentMemory` | Long-term agent memory |
| `ApprovalRequest` | Code change approval queue |

### Deployment & Hosting

| Model | Purpose |
|-------|---------|
| `DeployCredential` | AES-256-GCM encrypted provider tokens |
| `Deployment` | Deployment records |
| `HostedApp` | Hosted application metadata |
| `HostedAppVersion` | App version history |
| `StaticDeploy` | Static site deployments |
| `DockerBuild` | Docker build records |
| `DockerContainer` | Container instances |

### Billing

| Model | Purpose |
|-------|---------|
| `BillingHistory` | Payment receipt records |
| `CreditPackage` | Available credit packages |
| `CreditPricing` | Per-model pricing tiers |
| `UsageLog` | API usage with cost tracking |

### CI/CD & Testing

| Model | Purpose |
|-------|---------|
| `CiPipeline` | CI pipeline definitions |
| `CiPipelineRun` | Pipeline execution records |
| `TestSuite` | Test suite definitions |
| `TestRun` | Test execution results |
| `TestSnapshot` | Test snapshots |

### Cloud & Infrastructure

| Model | Purpose |
|-------|---------|
| `CloudDeployment` | Cloud deployment metadata |
| `CloudDnsRecord` | DNS record management |
| `CloudLog` | Cloud service logs |
| `CloudSslCert` | SSL certificate tracking |
| `CloudScalingConfig` | Auto-scaling configurations |
| `CloudStorageBucket` | Storage bucket management |
| `CloudStorageObject` | Storage object tracking |

### Data & Analytics

| Model | Purpose |
|-------|---------|
| `DataPipeline` | Data pipeline definitions |
| `DataPipelineRun` | Pipeline run records |
| `DataProfile` | Data profiling results |
| `DataTransformJob` | Data transformation jobs |
| `DataValidationRule` | Validation rules |
| `DataVisualization` | Visualization configs |
| `DataCleanJob` | Data cleaning jobs |

### Security

| Model | Purpose |
|-------|---------|
| `SecurityScan` | Security scan results |
| `SecurityPolicy` | Security policy definitions |
| `ThreatModel` | Threat modeling records |
| `IncidentRecord` | Security incident tracking |

### Workflow & Jobs

| Model | Purpose |
|-------|---------|
| `Workflow` | Workflow definitions |
| `WorkflowRun` | Workflow execution |
| `WorkflowPipeline` | Workflow pipeline configs |
| `ScheduledJob` | Cron/scheduled jobs |
| `JobExecution` | Job execution records |
| `TaskQueue` | Task queue entries |
| `QueueTask` | Individual queue tasks |
| `RetryPolicy` | Retry configuration |
| `EventTrigger` | Event-based triggers |

### AI/ML

| Model | Purpose |
|-------|---------|
| `MlModelRecord` | ML model registry |
| `LlmEvaluation` | LLM evaluation results |
| `LlmGuardrailLog` | Guardrail enforcement logs |
| `LlmRouteLog` | LLM routing decisions |
| `KgEntity` | Knowledge graph entities |
| `KgRelation` | Knowledge graph relations |

### Communication & Marketing

| Model | Purpose |
|-------|---------|
| `EmailMessage` | Email message records |
| `SmsMessage` | SMS message records |
| `WebhookDispatch` | Webhook delivery records |
| `Notification` | User notifications |
| `Campaign` | Marketing campaigns |
| `Lead` | Lead tracking |
| `GrowthFunnel` | Growth funnel analytics |
| `PricingSimulation` | Pricing A/B tests |
| `AbTest` | A/B test configurations |

### Other

| Model | Purpose |
|-------|---------|
| `VideoGeneration` | Video generation records |
| `Asset` | Uploaded assets |
| `CommentThread` | Code comment threads |
| `ReviewComment` | Code review comments |
| `DiffMerge` | Diff/merge records |
| `LoadTest` | Load test results |
| `LiveSession` | Live collaboration sessions |
| `GeoRecord` | Geolocation data |
| `TaskItem` | Task management items |
| `TeamMember` | Team member records |
| `AdminActivity` | Admin action audit log |
| `VisitorSession` | Visitor session tracking |
| `PageView` | Page view analytics |

---

## 6. API Endpoints

**Base URL**: `http://localhost:3202/api`

### Authentication (`/api/auth/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Register new user |
| POST | `/auth/verify-email` | Verify email with OTP code |
| POST | `/auth/resend-code` | Resend verification code |
| POST | `/auth/login` | Login (returns JWT + triggers OTP) |
| POST | `/auth/verify-login-otp` | Verify 2FA login OTP |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/verify-reset-token` | Verify reset token validity |
| POST | `/auth/reset-password` | Set new password |
| POST | `/auth/logout` | Logout (clear cookie) |
| GET | `/auth/me` | Get current user profile |

### AI Canvas (`/api/canvas/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/canvas/agent` | Master agent conversation (credit-billed) |
| POST | `/canvas/stream` | SSE streaming code generation |
| POST | `/canvas/agent-stream` | SSE agent stream with tool execution |
| POST | `/canvas/generate` | One-shot code generation |
| POST | `/canvas/detect-intent` | Detect user intent from prompt |
| POST | `/canvas/chat` | Standard chat (credit-billed) |
| POST | `/canvas/execute` | Execute tool by name |
| POST | `/canvas/exec` | Execute raw code |
| GET | `/canvas/health` | Canvas routes health check |

### Workspace (`/api/workspace/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/workspace/projects` | List user's projects |
| POST | `/workspace/projects` | Create project |
| GET | `/workspace/projects/:slug` | Get project by slug |
| PUT | `/workspace/projects/:slug` | Update project |
| POST | `/workspace/projects/:slug/save` | Save project files |
| POST | `/workspace/quick-save` | Quick-save current project |
| DELETE | `/workspace/projects/:slug` | Delete project |
| GET | `/workspace/projects/:slug/collaborators` | List collaborators |
| POST | `/workspace/projects/:slug/collaborators` | Add collaborator |
| DELETE | `/workspace/projects/:slug/collaborators/:id` | Remove collaborator |
| POST | `/workspace/projects/:slug/share-link` | Generate share link |
| GET | `/workspace/databases` | List project databases |
| POST | `/workspace/databases` | Create project database |
| DELETE | `/workspace/databases/:id` | Delete project database |

### Hosting (`/api/hosting/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/hosting/my-apps` | List user's hosted apps |
| POST | `/hosting/deploy` | Deploy app to hosting |

### Deploy Credentials (`/api/credentials/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/credentials` | List deploy credentials |
| POST | `/credentials` | Save credential (AES-256-GCM) |
| DELETE | `/credentials/:providerId` | Remove credential |
| POST | `/credentials/:providerId/validate` | Validate credential |
| POST | `/credentials/deploy` | Deploy with stored credentials |

### Billing (`/api/billing/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/billing/webhook` | Stripe webhook handler |
| GET | `/billing/packages/:appId` | List credit packages |
| GET | `/billing/credits` | Get user credit balance |
| POST | `/billing/verify` | Verify payment |
| POST | `/billing/checkout/:appId` | Create Stripe checkout session |

**Credit Packages:**

| Package | Price | Credits |
|---------|-------|---------|
| Starter | $5 | 62.5 |
| Basic | $10 | 125 |
| Pro | $25 | 312.5 |
| Premium | $50 | 625 |
| Business | $100 | 1,250 |
| Enterprise | $500 | 6,250 |

### Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | User dashboard data (credits, projects, usage, activity) |

### Video (`/api/video/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/video/providers` | List video providers |
| GET | `/video/history` | Get video history |
| POST | `/video/history` | Create video entry |
| PATCH | `/video/history/:id` | Update video status |
| DELETE | `/video/history/:id` | Delete video entry |
| POST | `/video/runway` | Generate video (RunwayML) |
| GET | `/video/runway/status/:taskId` | RunwayML generation status |
| DELETE | `/video/runway/cancel/:taskId` | Cancel RunwayML generation |
| POST | `/video/generate` | Generate video (fal.ai) |
| GET | `/video/status/:requestId` | fal.ai generation status |

### Assets (`/api/assets/*`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/assets` | List user assets |
| POST | `/assets/upload` | Upload asset |
| DELETE | `/assets/:id` | Delete asset |

### Speech

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/speech/synthesize` | OpenAI TTS synthesis |

### AI Helpers

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai/analyze-errors` | Debug code + error analysis |
| POST | `/ai/generate-tests` | Generate unit tests |
| POST | `/ai/analyze-refactoring` | Suggest refactoring improvements |

### Agent Tools

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/agent/tools` | List available tools |
| POST | `/agent/run-tool` | Execute tool by name |

### Project Info

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/project/list` | List projects by sourceApp |
| GET | `/project` | Get latest project |
| GET | `/project/env` | Get project env vars |

### Deploy & Sandbox

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/deploy` | Deploy project |
| POST | `/sandbox/start` | Start sandbox session |
| POST | `/sandbox/:sessionId/stop` | Stop sandbox |
| GET | `/sandbox/:sessionId/status` | Sandbox status |
| GET | `/sandbox/sessions` | List sandbox sessions |
| POST | `/sandbox/:sessionId/deploy` | Deploy from sandbox |

### Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/status` | Server status + uptime + memory |

---

## 7. Services & Tools

### 7.1 AI Service (services/aiService.js)

**Class**: `AIService` (500+ lines)

| Provider | Models | Cost Tracking |
|----------|--------|---------------|
| Anthropic | claude-sonnet-4-20250514 | Per-token credits |
| OpenAI | gpt-4.1, gpt-4o, o3-mini | Per-token credits |
| Gemini | gemini-2.5-pro, gemini-2.0-flash | Per-token credits |
| Mistral | mistral-large-2501, codestral | Per-token credits |
| xAI | grok-3, grok-3-fast | Per-token credits |
| Groq | llama-3.3-70b-versatile, llama-3.1-8b | Per-token credits |
| Cerebras | llama-3.3-70b, llama3.1-8b | Per-token credits |

**Key Methods:**
- `getAvailableProviders()` — List enabled providers
- `calculateCost(provider, model, inputTokens, outputTokens)` — Compute credits
- `checkCredits(estimatedCost, endpoint, creditAppId)` — Verify balance
- `deductCredits(cost, provider, model, tokens, sessionId, endpoint, appId)` — Atomic deduction
- `chatAnthropic/OpenAI/Gemini/Mistral/XAI/Groq/Cerebras(messages, model, options)` — Provider-specific chat

### 7.2 Agent Orchestrator (services/agentOrchestrator.js)

**Manager + 6 Worker System:**

| Role | Provider | Model | Specialty |
|------|----------|-------|-----------|
| Manager | Anthropic | Claude Sonnet | Coordinates, final decisions |
| Code Architect | Mistral | Codestral | Backend logic, algorithms |
| Deep Thinker | xAI | Grok-3 | Creative designs, animations |
| Visual Designer | OpenAI | GPT-4 | Image gen (DALL-E 3), UI |
| Research Analyst | Gemini | Gemini 2.5 Flash | Research, documentation |
| Quick Builder | Groq | Llama 3.3 70b | Rapid prototyping, quick fixes |
| Code Reviewer | Cerebras | Llama 3.3 70b | Code review, optimization |

**Task Routing** (regex patterns):
- imageGen → Visual Designer
- fastCode → Quick Builder
- deepThink → Deep Thinker
- research → Research Analyst
- analysis → Code Reviewer
- codeBuild → Code Architect

### 7.3 Tools Headquarters (services/toolsHeadquarters.js)

**Unified tool router** — single `executeTool(toolName, input, ctx)` entry point

**27 Tool Service Files (50+ tools total):**

| File | Tools |
|------|-------|
| `imageTools.js` | generateImage, editImage, upscaleImage, convertFormat |
| `videoTools.js` | generateVideo, editVideo, extractFrames |
| `codeTools.js` | executeCode, analyzeCode, formatCode |
| `archiveTools.js` | exportProject, importProject, backup, restore |
| `backendTools.js` | generateAPI, createEndpoint, addMiddleware |
| `databaseTools.js` | createSchema, runQuery, migrate, seed |
| `canvasTools.js` | createProject, addFile, setConfig, addDependency |
| `editorTools.js` | setCursor, setSelection, formatDocument |
| `fileSystemTools.js` | readFile, writeFile, deleteFile, moveFile |
| `webFrontendTools.js` | generateComponent, generatePage, addCSS |
| `devTools.js` | lint, format, compile, bundle, minify |
| `apiTools.js` | httpRequest, mockAPI, generateDocs, testEndpoint |
| `securityTools.js` | hash, encrypt, sign, scanSecrets |
| `analyticsTools.js` | trackEvent, generateReport, queryMetrics |
| `aiMlTools.js` | callLLM, embed, train, evaluate |
| `deploymentDockerTools.js` | buildDocker, pushImage, deploy |
| `communicationTools.js` | sendEmail, sendSMS, dispatchWebhook |
| `contentMarkdownTools.js` | generateMarkdown, convertFormat |
| `documentParsingTools.js` | parsePDF, parseCSV, parseXML, parseYAML |
| `agentControlTools.js` | switchAgent, delegateTask, setMode |
| `coreUtilityTools.js` | uuid, timestamp, encode, decode |

### 7.4 Email Service (services/emailService.js)

**SMTP**: mail.privateemail.com:587

Templates: Verification, Login OTP, Welcome, Login Alert, Password Reset, Password Changed, Purchase Confirmation, Plan Upgrade

### 7.5 Image Storage (services/imageStorage.js)

**S3 Integration:**
- Bucket: `AWS_S3_BUCKET` (default: 'ai-friend-zone-storage')
- Signed URL TTL: 15 minutes
- Supported: PNG, JPEG, WebP, AVIF, GIF, TIFF, ICO, SVG

---

## 8. Environment Variables

| Variable | Purpose |
|----------|---------|
| `CANVAS_STUDIO_PORT` | Server port (default: 3202) |
| `NODE_ENV` | Environment |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` / `CANVAS_STUDIO_JWT_SECRET` | JWT signing secret |
| `ALLOWED_ORIGINS` | CORS origins |
| `CANVAS_STUDIO_FRONTEND_URL` | Frontend URL |
| `OPENAI_API_KEY` | OpenAI API key |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `MISTRAL_API_KEY` | Mistral API key |
| `XAI_API_KEY` | xAI (Grok) API key |
| `GROQ_API_KEY` | Groq API key |
| `CEREBRAS_API_KEY` | Cerebras API key |
| `AWS_ACCESS_KEY_ID` | AWS S3 access key |
| `AWS_SECRET_ACCESS_KEY` | AWS S3 secret key |
| `AWS_REGION` | AWS region |
| `AWS_S3_BUCKET` | S3 bucket name |
| `SMTP_HOST` | SMTP server |
| `SMTP_PORT` | SMTP port (587) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | Sender email |
| `SMTP_SECURE` | SMTP TLS flag |
| `SUPPORT_EMAIL` | Support email |
| `RUNWAYML_API_KEY` | RunwayML key |
| `FAL_API_KEY` | fal.ai key |
| `STRIPE_SECRET_KEY` | Stripe payments |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhooks |

---

## 9. Configuration

### 9.1 Rate Limiting

| Limiter | Window | Max | Applied To |
|---------|--------|-----|------------|
| authLimiter | 15 min | 15 | `/api/auth/login`, `/api/auth/signup` |
| aiLimiter | 1 min | 30 | `/api/canvas/*` |
| generalLimiter | 1 min | 120 | All other routes |

### 9.2 NGINX (canvas.onelastai.co)

```nginx
server {
    server_name canvas.onelastai.co build.onelastai.co;

    location /api/ {
        proxy_pass http://localhost:3202;
    }

    location / {
        proxy_pass http://localhost:3101; # frontend/canvas/ Vite frontend (canvas-build)
    }
}
```

### 9.3 Prisma Config

- **Generator**: `prisma-client-js` (output: `./node_modules/.prisma/canvas-client`)
- **Provider**: `postgresql`
- **Connection**: `DATABASE_URL`

### 9.4 Credential Encryption

Deploy credentials use AES-256-GCM:
- Key: derived from `JWT_SECRET`
- IV: random 16 bytes per credential
- Auth tag: 16 bytes for integrity verification
- Stored: `DeployCredential` model (encryptedToken, iv, authTag)

Supported providers: Vercel, Netlify, Railway, Render, Cloudflare, GitHub

---

*Last updated: 2025*
