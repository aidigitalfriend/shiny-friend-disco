# Canvas App — Architecture & Implementation

> Standalone AI-Powered App Builder IDE
> Stack: React 19 + Vite 6 + Tailwind 4 + Monaco Editor + Sandpack
> Port: 3001 | Route: `/canvas-app/`
> Last updated: February 14, 2026

---

## What It Is

Canvas Studio (formerly "GenCraft Pro") is a **standalone browser-based IDE** (separate from the in-chat canvas-build). Users describe an app in natural language and the AI generates full working code with live preview. Supports 40+ programming languages, multi-file projects, deployment to 5 platforms, and an integrated AI video editor.

### Two Modes

| Mode | Frontend Entry | Backend Endpoint | Storage | AI Approach |
|------|---------------|-----------------|---------|-------------|
| **Quick Mode** (canvas-app) | `App.tsx` → `handleGenerate()` / `handleChatMessage()` | `POST /api/canvas/agent-stream` | File-based (CanvasFileManager) + S3 | LLM tool calling (35 tools, up to 10 rounds) |
| **Builder Mode** | canvas-builder frontend (planned) | `POST /api/canvas-builder/generate` | Prisma (CanvasProject model) | Single-shot generation with JSON action blocks |

---

## Tool Calling Architecture (Quick Mode)

```
Backend defines tools  →  LLM decides which to use  →  Backend executes  →  Results sent to frontend
```

- Both `handleGenerate()` and `handleChatMessage()` POST to `/api/canvas/agent-stream`
- Backend sends **35 tool definitions** to LLM via API `tools` parameter
- LLM returns structured `tool_use` blocks (Anthropic) or `tool_calls` (OpenAI)
- Backend executes tools: real file CRUD, real terminal (sandboxed), real npm build
- Results streamed to frontend via SSE — frontend applies file updates via `editorBridge`
- Zero regex parsing of AI responses

### Builder Mode AI Generation

- `POST /api/canvas-builder/generate` uses `ai-canvas-provider.js` (shared service)
- Single-shot generation: system prompt → LLM → JSON action blocks (`file.create`, `file.edit`, `file.delete`)
- Parsed by `parseFileActions()` — supports JSON blocks and legacy `agent:` command blocks
- Files merged into existing project and saved to Prisma `CanvasProject.files` JSON column
- Provider priority: Mistral (codestral) → Groq → Cerebras → xAI → OpenAI → Anthropic → Gemini

---

## Data Flow (Quick Mode)

```
User types message in App.tsx
    ↓
handleChatMessage() or handleGenerate()
    → POST /api/canvas/agent-stream
    ├── prompt: user message
    ├── files: project files from editorBridge
    ├── provider / modelId
    └── history (recent conversation)
    ↓
canvas-routes.js /agent-stream endpoint:
    ├── Builds system prompt (CANVAS_SYSTEM_PROMPT + project context)
    ├── Passes 35 CANVAS_TOOLS to LLM via tools parameter
    ├── Streams text tokens → SSE { token: "..." }
    ↓
LLM decides to call tools
    ├── canvas_file_create → executeCanvasTool()
    ├── canvas_file_edit   → executeCanvasTool()
    ├── canvas_terminal_run → sandbox execution
    ├── canvas_build_validate → real npm build
    └── ... (35 tools total, up to 10 rounds)
    ↓
SSE events sent to frontend:
    ├── { token }         ← text chunk
    ├── { tool_start }    ← tool starting
    ├── { tool_result }   ← tool execution result
    ├── { files }         ← updated project files
    ├── { framework }     ← framework changed
    └── { done }          ← stream complete
    ↓
App.tsx SSE handler:
    ├── Applies files to editorBridge (createFile / updateFile)
    ├── Updates projectFiles tree
    ├── Reconstructs code via editorBridge.toCode()
    └── Updates currentApp state
```

---

## Directory Layout

```
canvas-app/
├── App.tsx                          # Main app component (~1,697 lines)
├── index.tsx                        # React entry point (createRoot)
├── types.ts                         # TypeScript types (690 lines)
│                                    #   ProgrammingLanguage (40+ values)
│                                    #   GeneratedApp, ProjectFile, ChatMessage, etc.
├── vite.config.ts                   # Vite config (base: /canvas-app/)
├── styles.css                       # Global styles
├── metadata.json                    # App metadata
├── ARCHITECTURE.md                  # This file
├── ROADMAP.md                       # Full platform roadmap (phases 1-7)
│
├── components/
│   ├── ChatBox.tsx                  # AI conversation panel
│   ├── CodeEditor.tsx               # Monaco editor wrapper
│   ├── CodeView.tsx                 # Code viewer (read-only)
│   ├── DeployPanel.tsx              # Deploy to 5 platforms
│   ├── FileTree.tsx                 # Project file browser
│   ├── ImageToCode.tsx              # Image → code conversion
│   ├── Overlay.tsx                  # Loading overlay
│   ├── PlanStatusBar.tsx            # Subscription status
│   ├── PricingPaywall.tsx           # Pricing gate
│   ├── Preview.tsx                  # HTML preview
│   ├── SandpackPreview.tsx          # Live Sandpack preview (~366 lines)
│   ├── TemplatesPanel.tsx           # Starter templates (10 languages)
│   ├── VoiceInput.tsx               # Voice → text input
│   ├── AnalyticsDrawer.tsx          # Usage analytics
│   ├── ai/                          # AI-specific components
│   ├── billing/                     # Billing components
│   ├── deploy/                      # Deploy UI (monitoring)
│   ├── editor/                      # Editor panels
│   ├── preview/                     # Preview-related
│   ├── shared/                      # Shared UI components
│   ├── sidebar/                     # Sidebar panels (assets, DB, agent)
│   └── video/                       # AI Video Editor
│       └── VideoEditorPanel.tsx      # Main video editor UI (~758 lines)
│
├── hooks/
│   ├── useAuth.ts                   # Authentication hook
│   ├── useBuild.ts                  # Build pipeline hook
│   ├── useEditor.ts                 # Editor state hook
│   ├── useProject.ts                # Project management hook
│   ├── useSandbox.ts                # Sandbox execution hook
│   ├── useTerminal.ts               # Terminal hook
│   └── useVideoEditor.ts            # Video editor hook (~285 lines)
│
├── services/
│   ├── agentService.ts              # Agent operations API client
│   ├── assetService.ts              # Media/asset management
│   ├── buildService.ts              # Build pipeline + logs
│   ├── canvasAppsService.ts         # App CRUD via /api/canvas-projects (~202 lines)
│   ├── canvasS3FilesService.ts      # S3 file storage (~256 lines)
│   ├── databaseService.ts           # DB schema, queries, migrations
│   ├── deploymentService.ts         # 5-platform deployment (~603 lines)
│   ├── editorBridge.ts              # Code ↔ file tree sync, Zustand store (~903 lines)
│   ├── gitService.ts                # In-memory virtual git
│   ├── monitoringService.ts         # Error tracking, perf
│   ├── projectBundler.ts            # Project bundler
│   ├── sandboxService.ts            # Sandbox API client (~84 lines)
│   ├── speechService.ts             # Speech recognition
│   ├── terminalService.ts           # Terminal service
│   └── videoEditorService.ts        # Video editor API client + presets (~839 lines)
│
├── stores/                          # Zustand state stores
│   ├── buildStore.ts
│   ├── deployStore.ts
│   ├── editorStore.ts
│   ├── projectStore.ts
│   ├── terminalStore.ts
│   └── videoEditorStore.ts          # Video editor Zustand store (~170 lines)
│
└── public/                          # Static assets
```

---

## Backend Architecture

Canvas has **4 route files** and **3 shared service libraries**, all mounted via `api-router.js`:

```
backend/
├── lib/
│   ├── ai-canvas-provider.js        # Shared AI client init + generation (483 lines)
│   │   ├── get*Client()             # Lazy-init for 7 providers
│   │   ├── generateWithProvider()   # Single-shot text generation (all 7 providers)
│   │   ├── getDefaultProvider()     # Priority: Mistral > Groq > Cerebras > xAI > OpenAI > Anthropic > Gemini
│   │   ├── getMultiFileSystemPrompt()  # Framework-aware generation prompt
│   │   └── parseFileActions()       # JSON + legacy action block parser
│   │
│   ├── canvas-tool-definitions.js   # 35 canvas tools with input_schema (1,003 lines)
│   │   ├── CANVAS_SYSTEM_PROMPT     # Nova agent personality + multi-language prompt
│   │   ├── CANVAS_TOOLS[]           # Full tool definitions array
│   │   ├── getCanvasToolsForOpenAI()      # Convert to OpenAI function calling format
│   │   └── getCanvasToolsForAnthropic()   # Convert to Anthropic tool_use format
│   │
│   └── canvas-tool-executor.js      # Tool execution engine (1,412 lines)
│       ├── executeCanvasTool()      # Main dispatcher (switch/case for 35 tools)
│       ├── File ops                 # In-memory file array mutation
│       ├── Terminal sandbox         # child_process.exec in /tmp/canvas-sandbox-*
│       └── Build validation         # Static analysis + framework checks
│
├── routes/
│   ├── canvas-routes.js             # /api/canvas/* — SSE streaming + legacy endpoints (1,279 lines)
│   │   ├── POST /agent-stream       # ★ Primary: LLM tool calling loop (MAX_TOOL_ROUNDS=10)
│   │   ├── POST /generate           # ⚠️ LEGACY: Single-shot generation (uses local generateWithProvider)
│   │   ├── POST /stream             # ⚠️ LEGACY: Streaming generation (uses local generateWithProvider)
│   │   └── GET /status              # Health check
│   │
│   ├── canvas-deploy-routes.js      # /api/canvas/* — Deployment + credentials (1,016 lines)
│   │   ├── CRUD /credentials        # AES-256-CBC encrypted token storage
│   │   ├── POST /deploy             # Route to 5 platform deployers
│   │   ├── POST /build-validate     # Server-side file validation
│   │   └── deployTo*()              # Vercel, Railway, Netlify, Cloudflare, OneLast AI
│   │
│   ├── canvas-project-routes.js     # /api/canvas-projects/* — File-based CRUD (573 lines)
│   │   ├── Uses CanvasFileManager   # Saves projects as JSON files on disk
│   │   ├── CRUD /:projectId         # Root-level project routes
│   │   ├── CRUD /projects/*         # Nested project routes
│   │   └── POST /projects/:id/export  # Export project
│   │
│   └── canvas-builder-routes.js     # /api/canvas-builder/* — Prisma-based CRUD (1,176 lines)
│       ├── Uses Prisma ORM          # Saves projects to PostgreSQL
│       ├── CRUD /projects/*         # Full project management
│       ├── POST /generate           # ★ AI generation (uses ai-canvas-provider.js)
│       ├── POST /projects/:id/build   # ⚠️ SIMULATED (setTimeout, not real)
│       ├── POST /projects/:id/deploy  # ⚠️ SIMULATED (setTimeout, not real)
│       ├── POST /projects/from-template # Create from template
│       ├── POST /projects/:id/fork  # Fork public project
│       ├── GET /gallery             # Public project gallery
│       └── GET /projects/:id/export # JSON/ZIP export
│
├── services/canvas/
│   └── canvas-file-manager.js       # File-system project storage (280 lines)
│       └── Saves to canvas-projects/{userId}/{projectId}.json
```

### Route Mounting (api-router.js)

| Mount Path | Route File | Rate Limiter |
|-----------|-----------|-------------|
| `/api/canvas` | canvas-routes.js | apiLimiter |
| `/api/canvas` | canvas-deploy-routes.js | apiLimiter |
| `/api/canvas-projects` | canvas-project-routes.js | apiLimiter |
| `/api/canvas-builder` | canvas-builder-routes.js | apiLimiter |

### Two Parallel Project Storage Systems

> **⚠️ Known Issue**: There are two independent project storage backends that do NOT share data.

| System | Route Prefix | Storage | Used By |
|--------|-------------|---------|---------|
| **File-based** | `/api/canvas-projects` | JSON files on disk (`canvas-projects/` dir) | canvas-app frontend (`canvasAppsService.ts`) |
| **Prisma-based** | `/api/canvas-builder` | PostgreSQL (`canvas_projects` table) | canvas-builder-routes (`/generate`, `/build`, `/deploy`) |

The deploy endpoint in `canvas-deploy-routes.js` bridges this gap: after deploying, it creates/updates a `CanvasProject` record in Prisma. But projects created via `canvas-project-routes.js` (file-based) are invisible to the builder system.

---

### Canvas Tool Reference (35 tools)

#### Category 1: File System (7 tools)

| Tool | Purpose | Key Params |
|------|---------|-----------|
| `canvas_file_create` | Create new project file | filename, content, language |
| `canvas_file_edit` | Edit/overwrite existing file | filename, content |
| `canvas_file_delete` | Delete file from project | filename |
| `canvas_file_rename` | Rename/move file | from, to |
| `canvas_file_read` | Read file contents | filename |
| `canvas_file_copy` | Copy file to new path | source, destination |
| `canvas_list_directory` | List files/folders | path, recursive |

#### Category 2: Project & Build (7 tools)

| Tool | Purpose | Key Params |
|------|---------|-----------|
| `canvas_terminal_run` | Execute shell command in sandbox | command |
| `canvas_build_validate` | Run build and return errors | — |
| `canvas_project_set_framework` | Set project framework | framework |
| `canvas_project_add_dependency` | Add npm/pip package | packages |
| `canvas_project_set_env` | Set environment variable | vars |
| `canvas_search_files` | Search across project files | query, file_pattern |
| `canvas_deploy` | Deploy to platform | platform |

#### Category 3: Archive/ZIP (8 tools)

| Tool | Purpose | Key Params |
|------|---------|-----------|
| `archive_core` | Create/extract/repack/split/merge | action, options |
| `archive_edit` | Smart ZIP editing (no full extract) | action, options |
| `archive_structure` | Structure analysis & transform | action, options |
| `archive_security` | Zip bomb/symlink/password/encrypt | action, options |
| `archive_bulk` | Bulk extract/rezip/rename/dedup | action, options |
| `archive_convert` | ZIP↔TAR↔7Z↔RAR format conversion | action, options |
| `archive_intelligence` | AI content intelligence | action, options |
| `archive_deploy` | Dev/deployment packaging | action, options |

#### Category 4: Dev Tools (4 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `dev_filesystem` | Filesystem operations (find, diff, sync) | web-dev-tools-service.js |
| `dev_search` | Code search (AST, regex, semantic) | web-dev-tools-service.js |
| `dev_intelligence` | Code analysis (complexity, deps, audit) | web-dev-tools-service.js |
| `dev_debug` | Debugging (breakpoints, profiling, logs) | web-dev-tools-service.js |

#### Category 5: Web/Frontend (4 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `web_analyze` | Performance/accessibility/SEO analysis | web-frontend-service.js |
| `web_scaffold` | Generate components/pages/layouts | web-frontend-service.js |
| `web_optimize` | Bundle/image/CSS optimization | web-frontend-service.js |
| `web_transform` | Code transform (TS→JS, CSS-in-JS, etc.) | web-frontend-service.js |

#### Category 6: Agent Intelligence (5 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `agent_memory` | Store/recall learnings from conversation | agent-intelligence-service.js |
| `agent_safety` | Content safety checks | agent-intelligence-service.js |
| `agent_ui` | Show notifications/approvals to user | agent-intelligence-service.js |
| `agent_control` | Switch mode (plan/code/review/debug) | agent-intelligence-service.js |
| `editor_select` | Navigate to file/line in editor | Built-in |

---

## Database Schema (PostgreSQL via Prisma)

### Canvas Builder Tables (Prisma-managed)

| Model | Table Name | Purpose |
|-------|-----------|---------|
| `CanvasProject` | `canvas_projects` | Full project storage (files as JSON, settings, deployment info) |
| `CanvasBuild` | `canvas_builds` | Build records with logs, artifacts, timing |
| `CanvasDeployment` | `canvas_deployments` | Deployment records (subdomain, URL, status, traffic) |
| `CanvasTemplate` | `canvas_templates` | Starter templates (by category/framework) |

### Chat Canvas Tables (Prisma-managed)

| Model | Table Name | Purpose |
|-------|-----------|---------|
| `ChatCanvasFile` | `chat_canvas_files` | Files created in-chat canvas-build |
| `ChatCanvasHistory` | `chat_canvas_history` | Action history for in-chat canvas |
| `ChatCanvasProject` | `chat_canvas_projects` | Project metadata for in-chat canvas |

### Enums

- `CanvasFramework`: vite_react, nextjs, html, express, fastapi
- `CanvasProjectStatus`: draft, building, deployed, error
- `CanvasBuildStatus`: pending, building, success, failed
- `CanvasDeploymentStatus`: pending, deploying, live, failed, stopped

### Raw SQL Table (NOT in Prisma schema)

> **⚠️ Known Issue**: This table is created via `CREATE TABLE IF NOT EXISTS` in canvas-deploy-routes.js

| Table | Purpose |
|-------|---------|
| `canvas_deploy_credentials` | AES-256-CBC encrypted deployment tokens (Vercel, Railway, Netlify, Cloudflare) |

Columns: id, user_id, provider, name, token (encrypted), team_id, is_valid, last_validated_at, created_at, updated_at. Unique constraint on (user_id, provider).

---

## Multi-Language Support

### ProgrammingLanguage Type (`types.ts`)

40+ language values covering frontend, backend, database, mobile, systems, DevOps, and data science.

### Language Picker (`TemplatesPanel.tsx`)

| Language   | Icon | Templates Available                |
| ---------- | ---- | ---------------------------------- |
| HTML       | 🌐   | Landing Page, Dashboard, etc       |
| JavaScript | 📜   | Node.js Server, Express API        |
| TypeScript | 🔷   | React App, Next.js Starter         |
| Python     | 🐍   | CLI Tool, Flask API                |
| PHP        | 🐘   | Laravel App, PHP API               |
| Go         | 🐹   | HTTP Server, CLI App, Microservice |
| Java       | ☕   | Spring Boot, Console App           |
| C          | ⚙️   | System Program, Data Structures    |
| C++        | ⚙️   | OOP Project, Game Engine           |
| Bash       | 🖥️   | Deploy Script, Automation          |

### Language Prompt Additions (`App.tsx getLanguagePromptAddition()`)

When a language is selected, the system prompt is enhanced with language-specific instructions (file extensions, idioms, build tools, package managers).

### Monaco Detection (`services/editorBridge.ts`)

Detects language from file extension for syntax highlighting:

- `.js/.mjs/.cjs` → javascript
- `.ts` → typescript, `.tsx` → typescriptreact
- `.py` → python
- `.go` → go, `.java` → java, `.php` → php
- `.sh/.bash` → shell
- `.c/.h` → c, `.cpp/.cc/.cxx/.hpp/.hxx` → cpp
- `.rb` → ruby, `.rs` → rust
- `.sql` → sql, `.json` → json, `.md` → markdown
- - many more

---

## Deploy Platforms

| Platform         | Config             | Token Required |
| ---------------- | ------------------ | -------------- |
| Maula (OneLast)  | Built-in           | No             |
| Vercel           | `VERCEL_TOKEN`     | Yes            |
| Netlify          | `NETLIFY_TOKEN`    | Yes            |
| Railway          | `RAILWAY_TOKEN`    | Yes            |
| Cloudflare Pages | `CLOUDFLARE_TOKEN` | Yes            |

---

## Implementation Progress

### ✅ Phase 1 — Tool Calling Refactor (Complete)

| What                                               | Status  | Details                                                |
| -------------------------------------------------- | ------- | ------------------------------------------------------ |
| `handleGenerate()` → `/api/canvas/agent-stream`    | ✅ Done | Was: POST to `/api/canvas/generate` with regex parsing |
| `handleChatMessage()` → `/api/canvas/agent-stream` | ✅ Done | Was: POST to `/api/canvas/stream`                      |
| SSE handler applies `{ files }` via editorBridge   | ✅ Done | Was: regex parsing of `command:` blocks                |
| `agentProcessor.ts` deleted                        | ✅ Done | Regex command parser — dead code                       |
| `anthropicService.ts` deleted                      | ✅ Done | Direct Claude API client — dead code                   |
| Dead types removed from `types.ts`                 | ✅ Done | `AgentCommand`, `AgentResponse` removed                |
| Dead types removed from `editorBridge.ts`          | ✅ Done | `AgentCommand`, `AgentResponse` imports removed        |

### ✅ Phase 2 — Multi-Language Support (Complete)

| What                                                 | Status  | Details                                                    |
| ---------------------------------------------------- | ------- | ---------------------------------------------------------- |
| `ProgrammingLanguage` type — added C/C++             | ✅ Done | Was missing `c` and `cpp`                                  |
| `TemplatesPanel.tsx` — added 5 languages to picker   | ✅ Done | Added PHP, Go, Java, C, C++                                |
| 13 new templates added                               | ✅ Done | Bash ×2, PHP ×2, Go ×3, Java ×2, C ×2, C++ ×2              |
| `App.tsx getLanguagePromptAddition()` — C/C++        | ✅ Done | Added prompt additions for c, cpp                          |
| `components/editor/MonacoEditor.tsx` — C/C++         | ✅ Done | Added `.c/.cpp/.h/.hpp` detection                          |
| `services/editorBridge.ts detectLanguage()`          | ✅ Done | Added c, cpp, h, hpp extensions                            |
| `services/editorBridge.ts getExtensionForLanguage()` | ✅ Done | Added c → `.c`, cpp → `.cpp`                               |
| Backend `canvas-tool-definitions.js`                 | ✅ Done | `canvas_file_create` language enum expanded                |
| Backend `CANVAS_SYSTEM_PROMPT`                       | ✅ Done | Rewritten to be multi-language aware                       |
| Backend `canvas-tool-executor.js`                    | ✅ Done | `detectLanguage()` handles `.c/.cpp/.cc/.cxx/.h/.hpp/.hxx` |

### ✅ Phase 3 — File/Folder Tools (Complete)

| What                                          | Status  | Details                                                    |
| --------------------------------------------- | ------- | ---------------------------------------------------------- |
| `canvas_file_copy` tool definition added      | ✅ Done | source + destination params, in-memory file duplication    |
| `canvas_list_directory` tool definition added | ✅ Done | path + recursive params, lists files & inferred folders    |
| `fileCopy()` executor function added          | ✅ Done | Validates source exists, dest doesn't, uses detectLanguage |
| `listDirectory()` executor function added     | ✅ Done | Direct children or recursive, folders-first sorting        |
| `CANVAS_SYSTEM_PROMPT` updated                | ✅ Done | Mentions copy + directory listing capabilities             |
| Tool count 13 → 15                            | ✅ Done | Now 35 total with dev/web/agent tools added later          |

### ✅ Phase 4 — AI Video Editor (Complete)

| What                    | Status  | Details                                                                         |
| ----------------------- | ------- | ------------------------------------------------------------------------------- |
| `videoEditorService.ts` | ✅ Done | API client: 8 video tools, 14 preset pipelines, NL→plan via agent_orchestrator  |
| `videoEditorStore.ts`   | ✅ Done | Zustand store: project, plan, execution state, tabs, preview                    |
| `useVideoEditor.ts`     | ✅ Done | Hook: upload, loadVideo, planEdit, applyPreset, executePlan, cancelExecution    |
| `VideoEditorPanel.tsx`  | ✅ Done | Full UI: Upload dropzone, AI prompt (33 suggestions), presets, timeline, export |
| `App.tsx` wired         | ✅ Done | 'video' sidebar tab with Film icon, renders VideoEditorPanel                    |

#### AI Agent Architecture

```
Backend defines tools → tool definitions with input_schema (8 tools, 42 actions)
Model chooses        → LLM decides tool usage from conversation context
Backend executes     → runs the actual function (FFmpeg, Azure Vision, etc.)
```

```
User describes edit in natural language
    ↓
planFromPrompt() — comprehensive system prompt covers all 12 capability areas
    → POST /api/agents/tools/execute { tool: "agent_orchestrator" }
    → LLM receives: video metadata + 42 actions with full option docs
    → LLM returns JSON: { interpretation, steps[] }
    ↓
Timeline tab — user reviews AI plan before execution
    ├── Each step shows: tool → action + status indicator
    └── User clicks "Execute Plan"
    ↓
executePlan() — sequential execution with output chaining
    → For each step: POST /api/agents/tools/execute { tool, action, options }
    → Output URL from step N → input for step N+1
    → Failed non-analysis step → skip remaining
    ↓
Export tab — download / preview all output files
```

#### 12 Capability Areas (All Handled by AI Agent)

| #    | Capability                 | Backend Tools Used                                                     |
| ---- | -------------------------- | ---------------------------------------------------------------------- |
| 🧠   | Understanding & Planning   | `agent_orchestrator` — NL → tool plan with 42 actions                  |
| ✂️ 1 | Auto Trimming & Cutting    | `video_analyze:silence` → `video_transform:trim,split`                 |
| ✂️ 2 | AI Highlights & Shorts     | `video_ai:highlights,transcribe` → `video_transform:crop_platform`     |
| ✂️ 3 | Platform Resize            | `video_transform:crop_platform,resize` + `video_ai:smart_crop`         |
| ✂️ 4 | Subtitles & Captions       | `video_ai:transcribe,caption` → `video_overlay:subtitle_burn`          |
| ✂️ 5 | AI Style & Look            | `video_filter:cinematic,color_correct,brightness,contrast,blur_bg`     |
| ✂️ 6 | AI Overlays                | `video_overlay:hook,text,lower_third,watermark`                        |
| ✂️ 7 | AI Audio                   | `video_audio:remove_noise,normalize,volume,fade,replace,extract`       |
| ✂️ 8 | Face & Object Intelligence | `video_ai:smart_crop` + `video_filter:blur_bg`                         |
| ✂️ 9 | Content Moderation         | `video_ai:moderate` + `video_ai:transcribe` + `video_analyze:validate` |
| 🔁   | Batch Automation           | `video_batch:process,pipeline`                                         |
| 📦   | AI Output & Export         | `video_convert:format,compress,thumbnail,gif` + `video_ai:describe`    |

#### 8 Backend Video Tools (42 actions)

| Tool              | Actions                                                                        | Capabilities                        |
| ----------------- | ------------------------------------------------------------------------------ | ----------------------------------- |
| `video_transform` | trim, split, concat, speed, resize, crop_platform                              | Cutting, splitting, platform sizing |
| `video_convert`   | format, compress, gif, thumbnail, responsive                                   | Format conversion, export           |
| `video_analyze`   | metadata, scenes, silence, validate                                            | Scene detection, silence detect, QA |
| `video_overlay`   | text, subtitle_burn, watermark, lower_third, hook                              | Text, subtitles, watermarks, hooks  |
| `video_filter`    | color_correct, cinematic, brightness, contrast, blur_bg, speed_ramp, stabilize | Color grading, cinematic looks      |
| `video_audio`     | extract, replace, volume, normalize, fade, remove_noise, mute                  | Audio mixing, noise removal         |
| `video_ai`        | describe, transcribe, highlights, caption, moderate, smart_crop                | AI highlights, captions, moderation |
| `video_batch`     | process, pipeline                                                              | Batch automation, pipelines         |

#### 14 Preset Pipelines

| Preset                       | Steps                                                                              | Use Case                      |
| ---------------------------- | ---------------------------------------------------------------------------------- | ----------------------------- |
| Podcast → Shorts             | highlights → crop 9:16 → caption → subtitle burn → hook                            | Long podcast → vertical clips |
| Course → Lessons             | scenes → split → lower_third → thumbnail                                           | Full recording → chapters     |
| Interview → Highlights       | transcribe → highlights → silence → normalize → remove_noise                       | Interview → key moments       |
| Cinematic Look               | cinematic filter → stabilize → audio fade                                          | Raw footage → film look       |
| YouTube Ready                | hook → caption → subtitle burn → crop YT → thumbnail                               | Any video → YT optimized      |
| TikTok Viral                 | crop 9:16 → speed_ramp → hook → caption → subtitle burn                            | Any video → TikTok format     |
| Content Safety Check         | moderate → transcribe → validate                                                   | NSFW + profanity + compliance |
| Clean Audio                  | remove_noise → normalize → fade                                                    | Fix bad audio                 |
| Remove Silence & Dead Frames | silence detect → trim → normalize                                                  | Cut dead air automatically    |
| Vlog Look                    | color_correct → brightness → stabilize → remove_noise → norm                       | Raw vlog → polished           |
| Instagram Reels Ready        | crop 9:16 → caption → subtitle burn → hook                                         | Any video → Reels format      |
| Face Focus & Background Blur | smart_crop(face) → blur_bg → color_correct                                         | Speaker isolation             |
| Auto Subtitles               | transcribe → caption(highlight+emoji) → subtitle_burn                              | Speech → burned captions      |
| Full AI Polish               | silence → trim → color → stabilize → noise → norm → caption → subtitle → thumbnail | Complete end-to-end cleanup   |

#### Files

```
canvas-app/
├── services/videoEditorService.ts   # API client + types + 14 presets + AI system prompt
├── stores/videoEditorStore.ts       # Zustand state management
├── hooks/useVideoEditor.ts          # React hook bridge (upload, plan, execute)
└── components/video/
    └── VideoEditorPanel.tsx          # Main UI: 5 tabs, 33 quick suggestions
```

---

### ✅ Phase 7 — Production Audit & Hardening (Complete)

Full 40-item production audit executed. Commit `05ade1d4` — 27 files, 786 insertions, 164 deletions.

#### Security Fixes

| What | Status | Details |
|------|--------|--------|
| API key exposure in `vite.config.ts` | ✅ Fixed | Removed `GEMINI_API_KEY` from Vite `define` block — was being bundled into client JS |
| Localhost hardcode in `videoEditorService.ts` | ✅ Fixed | Changed `http://localhost:3005` fallback to `''` (relative URL) |
| Source code in `localStorage` | ✅ Fixed | `editorBridge.ts` switched to `sessionStorage`, removed `files` from `partialize` |
| Credential cache too long-lived | ✅ Fixed | `deploymentService.ts` TTL reduced 60s→30s, cache cleared on `visibilitychange` |
| Hardcoded TTS voice | ✅ Fixed | `speechService.ts` `speak(text, voice?)` now accepts configurable voice |

#### Fake Services → Real Backend Integration

| What | Status | Details |
|------|--------|--------|
| `gitService.ts` | ✅ Rewritten | Backend-persisted commits via `canvasS3FilesService.syncFiles()` + `canvasAppsService.updateApp()` |
| `terminalService.ts` | ✅ Rewritten | Sandbox-connected via `POST /api/sandbox/:id/exec`, local fallback with 10+ builtins |
| `useBuild.ts` | ✅ Rewritten | Real `buildService.startBuild()` with polling loop (30 attempts × 2s), client-side fallback |
| `useTerminal.ts` | ✅ Rewritten | Real `terminalService.execute()` with sandbox source indicator |

#### Architecture Improvements

| What | Status | Details |
|------|--------|--------|
| Error Boundary | ✅ Added | `components/shared/ErrorBoundary.tsx` — React class component with retry, reload, error reporting to `/api/analytics/error` |
| Cmd+S Save | ✅ Added | `useEditor.ts` — keyboard shortcut calls `editorStore.saveToBackend()` |
| Loading Skeletons | ✅ Added | `components/shared/PanelSkeleton.tsx` — `PanelSkeleton`, `CardSkeleton`, `ListSkeleton` |

#### Branding Sweep (GenCraft → Canvas Studio)

| File | What Changed |
|------|--------------|
| `App.tsx` | Welcome message, header logo, footer, localStorage key, agentId |
| `MonacoEditor.tsx` | Theme `GENCRAFT_THEME` → `CANVAS_STUDIO_THEME`, `gencraft-dark` → `canvas-studio-dark` |
| `Terminal.tsx` | Welcome banner |
| `SandpackPreview.tsx` | Welcome text |
| `editorStore.ts` | Default theme name |
| `useAuth.ts` | Subscription agentId (2 locations) |
| `PricingPaywall.tsx` | Header badge, footer, checkout agentId |
| `styles.css` | Design system comment |
| `package.json` | Name `canvas-studio`, version `2.1.0` |
| `ARCHITECTURE.md`, `ROADMAP.md` | Titles, dates, descriptions |
| `types.ts`, `index.html`, `metadata.json` | Headers, meta tags |

---

### ✅ Phase 8 — Infrastructure Hardening (Complete)

| What | Status | Details |
| --- | --- | --- |
| npm audit fix | ✅ Done | 35 → 0 vulnerabilities across all packages (root, backend, frontend, canvas-app) |
| jspdf upgrade | ✅ Done | v3 → v4 in backend + frontend; backwards-compatible API |
| Unused deps removed | ✅ Done | `next-auth` + `@auth/core` removed from backend (not imported anywhere) |
| Prisma credential migration | ✅ Done | 18 raw SQL calls → Prisma Client in canvas-deploy-routes.js; `ensureCredentialTable()` removed |
| Simulated build/deploy fixed | ✅ Done | `setTimeout` hacks → synchronous Prisma completion with error recovery |
| Shared auth middleware | ✅ Done | `backend/lib/auth-middleware.js` — `requireAuth`, `optionalAuth`, `requireAdmin` with DB validation |
| Route deduplication | ✅ Done | 5 duplicate `/projects/*` routes removed; frontend proxy updated; search + export moved to root |

**Commit**: Phase 8 infrastructure hardening — 10 files changed

---

### ⬜ What's Next

- [ ] Add Ruby/Rust to language picker and templates
- [ ] Add live preview for non-web languages (terminal output display)
- [ ] Add project export (zip download) for non-web projects
- [ ] Extract CanvasPage monolith into smaller components (see ROADMAP.md)
- [ ] Add language-specific linting in Monaco editor
- [ ] Add multi-file project scaffolding per language (Go modules, Java packages, etc.)
- [ ] Unify dual project storage systems (file-based ↔ Prisma-based)
- [ ] Refactor App.tsx to use Zustand stores (buildStore, deployStore, etc.) instead of ~40 local useState hooks
- [ ] Implement real CI/CD build pipeline (container sandbox, npm install, bundling)
- [ ] Implement real deployment infrastructure (integrate canvas-deploy providers into builder flow)

---

### ✅ Phase 5 — ZIP / Archive Handling (Complete)

| What                            | Status  | Details                                                              |
| ------------------------------- | ------- | -------------------------------------------------------------------- |
| `archive-processing-service.js` | ✅ Done | 8 tools, 47 actions — full ZIP/TAR/7Z/RAR processing engine          |
| `agent-tools.js` definitions    | ✅ Done | 8 tool definitions with full input_schema and action enums           |
| `agent-tools-service.js` wired  | ✅ Done | 8 dispatch cases: `archive_core` through `archive_deploy`            |
| `tool-definitions.ts` frontend  | ✅ Done | 8 Anthropic-format tool defs for frontend LLM calls                  |
| NPM deps verified               | ✅ Done | `adm-zip@^0.5.16`, `archiver@^7.0.1` already in backend/package.json |

#### 8 Backend Archive Tools (47 actions)

| Tool                   | Actions                                                                                      | Category                            |
| ---------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------- |
| `archive_core`         | create, extract, repack, rename, compress, split, merge                                      | Core archive operations             |
| `archive_edit`         | add_files, remove_files, replace_file, edit_text, patch_config, fix_paths                    | Smart ZIP editing (no full extract) |
| `archive_structure`    | inspect, detect_missing, validate_layout, normalize, flatten, nest, naming                   | Structure analysis & transform      |
| `archive_security`     | zip_bomb_check, size_limit, symlink_check, password_detect, encrypt, scan                    | Security & safety                   |
| `archive_bulk`         | bulk_extract, bulk_rezip, auto_rename, deduplicate, chunk                                    | Bulk automation                     |
| `archive_convert`      | zip_to_tar, tar_to_zip, zip_to_targz, targz_to_zip, zip_to_7z, rar_extract, fix_line_endings | Format conversion                   |
| `archive_intelligence` | summarize, find_files, search_text, auto_readme, detect_project, flag_secrets                | AI content intelligence             |
| `archive_deploy`       | package_build, prepare_deploy, inject_env, strip_dev, size_optimize, version_tag             | Dev/deployment packaging            |

#### 9 Capability Areas Covered

| #   | Capability             | Tools / Actions Used                                                       |
| --- | ---------------------- | -------------------------------------------------------------------------- |
| 🗜️  | Core Archive Ops       | `archive_core` — create/extract/repack/split/merge/rename/compress         |
| 🧠  | Smart ZIP Editing      | `archive_edit` — add/remove/replace/edit_text/patch_config/fix_paths       |
| 📁  | Structure & Validation | `archive_structure` — inspect/detect_missing/validate/normalize/flatten    |
| 🧪  | Security & Safety      | `archive_security` — zip bomb/size limit/symlink/password/encrypt/scan     |
| 🧩  | Bulk / Automation      | `archive_bulk` — bulk extract/rezip/rename/deduplicate/chunk               |
| 🔄  | Format Conversion      | `archive_convert` — ZIP↔TAR↔TAR.GZ, 7Z, RAR read, line endings             |
| 📄  | Content Intelligence   | `archive_intelligence` — summarize/find/search/readme/project type/secrets |
| 🧰  | Dev / Deployment       | `archive_deploy` — package build/deploy prep/env inject/strip/optimize/tag |
| 🧠  | Agent-level Magic      | Multi-tool chaining: extract → patch → rebuild → return ZIP                |

#### Key Features

- **Secret Detection**: 12 patterns (AWS keys, GitHub tokens, OpenAI keys, JWTs, DB strings, etc.)
- **Project Detection**: 12 project types (Node, Python, PHP, Ruby, Java, .NET, Rust, Go, React, Next.js, Docker, Terraform)
- **Dev File Stripping**: 25+ dev file/folder patterns automatically removed for production
- **Platform Deploy Prep**: Auto-generates config for Vercel, Docker, AWS Lambda
- **Zip Bomb Protection**: Compression ratio check (>100x), entry count limit (50k), nested ZIP detection
- **Format Agnostic**: Works with ZIP, TAR, TAR.GZ, 7Z (system), RAR (system unrar)

#### Files

```
backend/lib/
├── archive-processing-service.js   # 8 exported tool handlers, S3 integration, ~3,497 lines
├── agent-tools.js                  # +8 archive tool definitions in AVAILABLE_TOOLS array
├── agent-tools-service.js          # +8 dispatch cases + import
frontend/app/api/agent/chat-stream/
└── tool-definitions.ts             # +8 Anthropic-format archive tool definitions
```

---

### ✅ Phase 6 — Dev / Web / Agent Tools (Complete)

Added 13 advanced tools (15 → 28, later combined with archive to reach 35 total):

| What | Status | Details |
|------|--------|---------|
| 4 Dev Tools added | ✅ Done | dev_filesystem, dev_search, dev_intelligence, dev_debug |
| 4 Web/Frontend Tools added | ✅ Done | web_analyze, web_scaffold, web_optimize, web_transform |
| 5 Agent Intelligence Tools added | ✅ Done | agent_memory, agent_safety, agent_ui, agent_control, editor_select |
| web-dev-tools-service.js | ✅ Done | 2,650 lines — filesystem, search, code analysis, debugging |
| web-frontend-service.js | ✅ Done | 2,584 lines — scaffolding, optimization, transforms |
| agent-intelligence-service.js | ✅ Done | 1,215 lines — memory, safety, UI, mode control |
| canvas-tool-executor.js updated | ✅ Done | Dispatch cases for all 13 tools → proxy to services |
| Tool count 15 → 35 (with archives) | ✅ Done | 7 file + 7 project + 8 archive + 4 dev + 4 web + 5 agent = 35 |

---

## Known Issues & Technical Debt

### Critical

1. **`canvas_deploy_credentials` raw SQL table**: Created via `CREATE TABLE IF NOT EXISTS` in canvas-deploy-routes.js. Not in Prisma schema — invisible to migrations, Prisma generate, and schema validation. **→ Needs migration to Prisma model.**

2. **Dead legacy code in canvas-routes.js**: Lines 102-409 contain `getSystemPrompt()` and a local `generateWithProvider()` that duplicate `ai-canvas-provider.js`. Legacy `/generate` and `/stream` endpoints (lines 989-1240) use this dead code. The active `/agent-stream` endpoint does NOT use them. **→ Needs removal.**

### High

3. **Two parallel project storage systems**: `canvas-project-routes.js` stores projects as JSON files on disk via `CanvasFileManager`. `canvas-builder-routes.js` stores projects in PostgreSQL via Prisma. They don't share data. The deploy route (`canvas-deploy-routes.js`) only writes to Prisma.

4. **Simulated build/deploy in canvas-builder-routes.js**: Both `POST /projects/:id/build` and `POST /projects/:id/deploy` use `setTimeout` to simulate completion. Neither actually builds or deploys code. Marked with `// TODO` comments. **→ Needs real implementation.**

5. **32 npm dependency vulnerabilities**: 3 critical, 16 high, 11 moderate, 2 low — flagged by GitHub Dependabot. **→ Needs `npm audit fix`.**

### Medium

6. **Inconsistent auth middleware**: ~~4 different inline auth implementations~~ → **RESOLVED (Phase 8)**: Shared `auth-middleware.js` now used by all canvas routes + admin dashboard.

7. **Duplicate route patterns in canvas-project-routes.js**: ~~Both `/:projectId` and `/projects/:projectId` handled the same operations~~ → **RESOLVED (Phase 8)**: Removed 5 duplicate `/projects/*` routes, frontend proxy updated to use root-level routes.

8. **Sandbox command blocking gaps**: ~~Allowed nc, python -c, curl|sh~~ → **RESOLVED (Phase 7)**: 38 blocked patterns including netcat, python -c, ruby -e, perl -e, ssh, scp, rsync, crontab, iptables, /etc/, /proc/, /sys/.

### Resolved (Phase 8 — Infrastructure Hardening)

- ~~Raw SQL in canvas-deploy-routes.js (18 $queryRawUnsafe/$executeRawUnsafe calls)~~ → Fixed: All credential CRUD migrated to Prisma Client (findMany, upsert, deleteMany, findFirst, update). Removed `ensureCredentialTable()` — schema managed by Prisma.
- ~~npm vulnerabilities (35 total: root 2, backend 41, frontend 28)~~ → Fixed: 0 vulnerabilities across all packages. Upgraded jspdf 3→4, removed unused next-auth + @auth/core from backend.
- ~~Simulated build/deploy in canvas-builder-routes.js (setTimeout hacks)~~ → Fixed: synchronous completion with proper error handling and honest status logs. No more orphaned "building" records on server restart.
- ~~7 inline auth middleware implementations~~ → Fixed: `backend/lib/auth-middleware.js` exports `requireAuth`, `optionalAuth`, `requireAdmin`. DB-validated session lookup, duplicate cookie handling, standardized `req.userId`/`req.user`/`req.isAuthenticated`.
- ~~Duplicate canvas-project routes (5 redundant /projects/* endpoints)~~ → Fixed: frontend proxy updated to root routes, duplicates removed, unique endpoints (export, search) moved to root level.

### Resolved (Phase 7)

- ~~API key exposure in vite.config.ts~~ → Fixed: only `NODE_ENV` in define block
- ~~Localhost hardcode in videoEditorService~~ → Fixed: relative URL fallback
- ~~Source code persisted in localStorage~~ → Fixed: sessionStorage + files excluded from partialize
- ~~Fake gitService / terminalService / useBuild / useTerminal~~ → Fixed: real backend integration
- ~~No Error Boundary~~ → Fixed: production ErrorBoundary with error reporting
- ~~No Cmd+S save shortcut~~ → Fixed: useEditor calls saveToBackend()
- ~~GenCraft branding references~~ → Fixed: complete sweep to Canvas Studio / Maula AI
