# 🔧 Backend Services — Complete Breakdown

> All service layers, libraries, and middleware  
> Source: `backend/lib/` (17 files) + `backend/services/` (20+ files)

---

## Core Libraries (`backend/lib/`)

### AI & Agent System

| File                           | Purpose                                           | Key Exports                                                                                    |
| ------------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `agent-strict-prompts.js`      | Single source of truth for 19 agent personalities | `getAgentPrompt(agentId)` → `{systemPrompt, temperature}`                                      |
| `agent-ai-provider-service.js` | Routes each agent to optimal AI provider          | `getProviderForAgent(agentId)` → primary + fallbacks                                           |
| `agent-memory-service.js`      | Long-term memory brain                            | `extractMemories()`, `getContext()`, `storeMemory()`                                           |
| `agent-tools-service.js`       | Tool execution engine                             | `executeTool(toolName, args)` — web search, code exec, file ops, 11 image tools, 8 video tools |
| `agent-tools.js`               | Tool schema definitions                           | Tool configs for function calling (19 core + 11 image + 8 video + legacy)                      |
| `personality-integration.js`   | CHARACTER INTRO enforcement                       | Prepends strict personality rules to system messages                                           |
| `multimodal-ai-service.js`     | Multi-provider AI service class                   | Chat, TTS, vision, image gen across 7 providers                                                |

### Media Processing

| File                          | Purpose                                   | Key Exports                                                                                                                                                            |
| ----------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `image-processing-service.js` | 11 consolidated image tools (~55 actions) | `imageCreate`, `imageTransform`, `imageConvert`, `imageCompose`, `imageFilter`, `imageAnalyze`, `imageBatch`, `imageBackground`, `imageFace`, `imageAI`, `imageExport` |
| `video-processing-service.js` | 8 consolidated video tools (~42 actions)  | `videoTransform`, `videoConvert`, `videoAnalyze`, `videoOverlay`, `videoFilter`, `videoAudio`, `videoAI`, `videoBatch`                                                 |
| `azure-vision-service.js`     | Azure Computer Vision 4.0 client          | `azureOCR`, `azureFaceDetect`, `azureObjectDetect`, `azureModerate`, `azureCaption`, `azureSmartCrop`, `azureFullAnalysis`, `isAzureVisionAvailable`                   |

### Infrastructure

| File                     | Purpose                  | Key Exports                                                       |
| ------------------------ | ------------------------ | ----------------------------------------------------------------- |
| `prisma.js`              | Prisma client singleton  | Shared `prisma` instance with query optimization                  |
| `db.js`                  | Database CRUD operations | Users, agents, sessions, subscriptions, transactions              |
| `cache.js`               | Rate limiting + caching  | `apiLimiter`, `authLimiter`, `rateLimiters.agent`, `cacheManager` |
| `stripe.js`              | Stripe integration       | Product/price mapping, checkout, subscription management          |
| `aws-secrets-manager.js` | AWS Secrets Manager      | Fetches/caches secrets with env var fallback                      |

### Middleware & Utilities

| File                     | Purpose                     | Key Exports                                              |
| ------------------------ | --------------------------- | -------------------------------------------------------- |
| `tracking-middleware.js` | Request tracking middleware | Visitor cookies, session tracking, page views, API usage |
| `analytics-tracker.js`   | Analytics tracking          | Event tracking, visitor management, session management   |
| `validation.js`          | Input validation rules      | Express-validator rule sets for common inputs            |
| `validation-utils.js`    | ID validators               | UUID, CUID, generic string ID validation                 |

---

## Service Layer (`backend/services/`)

### Top-Level Services

| File                          | Purpose                                                      | Dependencies                                  |
| ----------------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| `agentCollectionHub.js`       | Agent data hub — all conversation/interaction data per agent | Prisma                                        |
| `aiProviderService.js`        | Unified AI provider routing                                  | OpenAI, Anthropic, Gemini SDKs                |
| `aiServices.js`               | Real AI implementations                                      | OpenAI, Anthropic, Gemini, Cohere, ElevenLabs |
| `email.js`                    | Email via Nodemailer                                         | Namecheap Private Email SMTP                  |
| `media-service.js`            | Media processing pipeline                                    | Sharp, FFmpeg, AWS S3                         |
| `subscription-cron.js`        | Expire subscriptions hourly                                  | Prisma, node-cron                             |
| `video-generation-service.js` | Text-to-video generation                                     | RunwayML Gen-3 Alpha Turbo                    |

### Agent System (`backend/services/agent-system/`)

Autonomous AI agent orchestration for GenCraft Pro.

| File                        | Purpose                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `orchestrator.js`           | Master orchestrator — analyzes tasks, routes to specialized agents, combines results |
| `code-execution-service.js` | Safe code sandbox — isolated processes with memory/timeout limits                    |

#### Specialized Agents (`backend/services/agent-system/agents/`)

| Agent            | File                       | Capability                 |
| ---------------- | -------------------------- | -------------------------- |
| Build Agent      | `build-agent.js`           | Compile, bundle, optimizer |
| Code Gen Agent   | `code-generation-agent.js` | Generate code from specs   |
| Debug Agent      | `debug-agent.js`           | Find and fix bugs          |
| Deploy Agent     | `deploy-agent.js`          | Deploy to platforms        |
| Docs Agent       | `documentation-agent.js`   | Generate documentation     |
| Filesystem Agent | `filesystem-agent.js`      | File operations, structure |
| Refactor Agent   | `refactor-agent.js`        | Code refactoring           |
| Test Agent       | `test-agent.js`            | Generate test suites       |
| UI Agent         | `ui-agent.js`              | Frontend/UI generation     |

### AI Core (`backend/services/ai-core/`)

Advanced AI pipeline services.

| File                   | Purpose                   | Tech                                                   |
| ---------------------- | ------------------------- | ------------------------------------------------------ |
| `langchain-service.js` | LangChain-style chains    | Prompts, memory, tools across providers                |
| `langgraph-service.js` | LangGraph-style workflows | Graph-based agent workflows with state machines        |
| `rag-engine.js`        | RAG pipeline              | Pinecone vectors, OpenAI embeddings, document chunking |

### Canvas Services (`backend/services/canvas/`)

| File                     | Purpose                                       |
| ------------------------ | --------------------------------------------- |
| `canvas-file-manager.js` | Save/load/manage canvas project files on disk |

### Marketplace (`backend/services/marketplace/`)

| File                   | Purpose                                                    |
| ---------------------- | ---------------------------------------------------------- |
| `permission-system.js` | Plugin access control — grants, checks, audit trails       |
| `plugin-sdk.js`        | Plugin SDK — manifest validation, lifecycle, SDK methods   |
| `sandbox-loader.js`    | Secure plugin sandbox — isolated-vm (V8) with vm2 fallback |

---

## AI Provider Configuration

### Supported Providers (7)

| Provider      | SDK                            | Models                           | Used For                              |
| ------------- | ------------------------------ | -------------------------------- | ------------------------------------- |
| OpenAI        | `openai`                       | GPT-4o, GPT-4o-mini, GPT-4-turbo | Primary chat, TTS, embeddings, vision |
| Anthropic     | `@anthropic-ai/sdk`            | Claude 3.5 Sonnet, Claude 3 Opus | Canvas code gen, fallback chat        |
| Google Gemini | `@google/generative-ai`        | Gemini 1.5 Pro, Gemini 1.5 Flash | Multimodal, long context              |
| Groq          | `groq-sdk`                     | Llama 3.3 70B, Mixtral 8x7B      | Fast inference, canvas gen            |
| Cerebras      | `@cerebras/cerebras_cloud_sdk` | Cerebras models                  | Ultra-fast inference                  |
| Mistral       | `@mistralai/mistralai`         | Codestral, Mistral Large         | Code generation                       |
| xAI           | HTTP API                       | Grok 3, Grok 3 Mini              | Alternative reasoning                 |

### Provider Routing Per Agent

```
Default: OpenAI (GPT-4o)
Fallback chain: OpenAI → Anthropic → Mistral → xAI
Canvas: Claude 3.5 Sonnet (primary) → GPT-4o → Groq
```

### AI Vision Strategy (Azure + GPT-4o Split)

| Task                       | Primary Provider              | Fallback                 | Reason                                                        |
| -------------------------- | ----------------------------- | ------------------------ | ------------------------------------------------------------- |
| OCR / Text Extraction      | Azure Read API                | GPT-4o Vision            | Azure returns structured lines, words, confidence scores      |
| Face Detection             | Azure Face API                | GPT-4o → Claude → Gemini | Azure returns pixel-accurate bounding boxes                   |
| Object Detection / Tagging | Azure Image Analysis          | GPT-4o Vision            | Structured tags with confidence                               |
| Content Moderation         | Azure Content Safety          | GPT-4o (tag inference)   | Severity-level categories (hate, violence, sexual, self-harm) |
| Image Describe / Analyze   | GPT-4o Vision                 | Claude → Gemini          | Requires reasoning and natural language                       |
| Image Compare / Q&A        | GPT-4o Vision                 | Claude → Gemini          | Requires multi-image reasoning                                |
| Video Description          | GPT-4o Vision (frames)        | Claude → Gemini          | Temporal reasoning from frame sequences                       |
| Video Transcription        | OpenAI Whisper                | —                        | Purpose-built ASR model                                       |
| Smart Crop                 | GPT-4o Vision (region detect) | Azure smart crop         | AI determines subject region                                  |

---

## Middleware Stack (Request Flow)

```
Incoming Request
    │
    1. helmet()              ← Security headers (CSP, X-Frame, etc.)
    │
    2. cors(ALLOWED_ORIGINS) ← Cross-origin access control
    │
    3. express.json({10mb})  ← Parse JSON body (10MB limit)
    │
    4. cookieParser()        ← Parse cookies
    │
    5. trackingMiddleware    ← Set visitor cookie, track session
    │
    6. Rate limiter          ← Per-route: apiLimiter / authLimiter / agent
    │
    7. Route handler         ← Business logic
    │
    8. Error handler         ← Catch-all error response
```

---

## External Service Dependencies

| Service               | Purpose                                           | Config                                       |
| --------------------- | ------------------------------------------------- | -------------------------------------------- |
| PostgreSQL            | Primary database                                  | `DATABASE_URL`                               |
| Redis                 | Rate limiting + caching                           | `REDIS_URL`                                  |
| Stripe                | Payments & subscriptions                          | `STRIPE_SECRET_KEY`                          |
| AWS S3                | File/media storage                                | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` |
| AWS Secrets Manager   | Secret rotation                                   | `AWS_REGION`                                 |
| ElevenLabs            | Advanced TTS                                      | `ELEVENLABS_API_KEY`                         |
| Pinecone              | Vector database (RAG)                             | `PINECONE_API_KEY`                           |
| RunwayML              | Video generation                                  | `RUNWAY_API_KEY`                             |
| Azure Computer Vision | OCR, face detection, object detection, moderation | `AZURE_VISION_KEY`, `AZURE_VISION_ENDPOINT`  |
| Azure Content Safety  | Content moderation for images & video frames      | Uses same `AZURE_VISION_KEY`                 |
| Nodemailer/SMTP       | Email sending                                     | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`        |
