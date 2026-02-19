# Canvas App — Architecture & Implementation

> Standalone AI-Powered App Builder IDE
> Stack: React 19 + Vite 6 + Tailwind 4 + Monaco Editor + Sandpack
> Port: 3001 | Route: `/canvas-app/`
> Last updated: June 2025

---

## What It Is

Canvas Studio is a **standalone browser-based IDE** (separate from the in-chat canvas-build). Users describe an app in natural language and the AI generates full working code with live preview. Supports 40+ programming languages, multi-file projects, deployment to 5 platforms, and an integrated AI video editor.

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
canvas-app/                                       # 21,484 total lines
├── App.tsx                          # Main app component (1,707 lines)
├── index.tsx                        # React entry point (19)
├── index.html                       # HTML entry (85)
├── types.ts                         # TypeScript types (757)
│                                    #   ProgrammingLanguage (40+ values)
│                                    #   GeneratedApp, ProjectFile, ChatMessage, etc.
├── vite.config.ts                   # Vite config — base: /canvas-app/ (32)
├── styles.css                       # Global styles (276)
├── tsconfig.json                    # TypeScript config
├── metadata.json                    # App metadata (8)
├── package.json                     # name: canvas-studio, v2.1.0
├── ARCHITECTURE.md                  # This file
├── ROADMAP.md                       # Full platform roadmap, phases 1-7 (1,257)
│
├── components/                      # 52 files, 13,800 lines total
│   ├── AnalyticsDrawer.tsx          # Usage analytics drawer (464)
│   ├── ChatBox.tsx                  # AI conversation panel (106)
│   ├── CodeEditor.tsx               # Monaco editor wrapper (271)
│   ├── CodeView.tsx                 # Code viewer, read-only (179)
│   ├── DeployPanel.tsx              # Deploy to 5 platforms (357)
│   ├── FileTree.tsx                 # Project file browser (303)
│   ├── ImageToCode.tsx              # Image → code conversion (201)
│   ├── Overlay.tsx                  # Loading overlay (103)
│   ├── PlanStatusBar.tsx            # Subscription status bar (65)
│   ├── Preview.tsx                  # HTML preview (66)
│   ├── PricingPaywall.tsx           # Pricing gate (295)
│   ├── SandpackPreview.tsx          # Live Sandpack preview (365)
│   ├── TemplatesPanel.tsx           # Starter templates, 10 languages (846)
│   ├── VoiceInput.tsx               # Voice → text input (253)
│   │
│   ├── ai/                          # AI-specific components (4 files)
│   │   ├── AIAutofix.tsx            # Auto-fix errors (232)
│   │   ├── AIExplain.tsx            # Explain code (272)
│   │   ├── AIRefactor.tsx           # Refactor code (249)
│   │   └── AITestWriter.tsx         # Generate tests (315)
│   │
│   ├── billing/                     # Billing components (2 files)
│   │   ├── InvoiceHistory.tsx       # Invoice list (216)
│   │   └── UsageDashboard.tsx       # Usage metrics (170)
│   │
│   ├── deploy/                      # Deploy monitoring UI (5 files)
│   │   ├── DeployStatus.tsx         # Deploy status (309)
│   │   ├── DomainManager.tsx        # Domain management (288)
│   │   ├── HostingDashboard.tsx     # Hosting overview (191)
│   │   ├── MonitoringDashboard.tsx  # Monitoring panel (360)
│   │   └── RollbackPanel.tsx        # Rollback deploys (252)
│   │
│   ├── editor/                      # Editor panels (9 files)
│   │   ├── BuildPanel.tsx           # Build output (340)
│   │   ├── EditorSettings.tsx       # Editor settings (174)
│   │   ├── EditorStatusBar.tsx      # Status bar (111)
│   │   ├── EditorTabs.tsx           # File tabs (129)
│   │   ├── MonacoEditor.tsx         # Monaco wrapper (228)
│   │   ├── ProblemPanel.tsx         # Problems/errors (122)
│   │   ├── SearchReplace.tsx        # Search & replace (192)
│   │   ├── Terminal.tsx             # Terminal UI (171)
│   │   └── TerminalManager.tsx      # Terminal manager (108)
│   │
│   ├── preview/                     # Preview components (4 files)
│   │   ├── ConsolePanel.tsx         # Console output (261)
│   │   ├── DeviceFrames.tsx         # Device frames (104)
│   │   ├── NetworkPanel.tsx         # Network inspector (349)
│   │   └── PreviewToolbar.tsx       # Preview toolbar (207)
│   │
│   ├── shared/                      # Shared UI (7 files)
│   │   ├── Dropdown.tsx             # Dropdown component (164)
│   │   ├── ErrorBoundary.tsx        # Error boundary + reporting (177)
│   │   ├── LoadingSpinner.tsx       # Loading states (150)
│   │   ├── Modal.tsx                # Modal dialog (151)
│   │   ├── PanelSkeleton.tsx        # Skeleton loaders (104)
│   │   ├── Toast.tsx                # Toast notifications (151)
│   │   └── Tooltip.tsx              # Tooltip component (94)
│   │
│   ├── sidebar/                     # Sidebar panels (7 files)
│   │   ├── AgentPanel.tsx           # AI agent panel (309)
│   │   ├── AssetBrowser.tsx         # Asset browser (373)
│   │   ├── DatabasePanel.tsx        # Database panel (443)
│   │   ├── DependenciesPanel.tsx    # Package dependencies (274)
│   │   ├── EnvironmentVars.tsx      # Env vars manager (291)
│   │   ├── GitPanel.tsx             # Git panel (365)
│   │   └── HistoryPanel.tsx         # Edit history (335)
│   │
│   └── video/                       # AI Video Editor (1 file)
│       └── VideoEditorPanel.tsx     # Full video editor UI (1,172)
│
├── hooks/                           # 7 files, 1,163 lines total
│   ├── useAuth.ts                   # Authentication hook (210)
│   ├── useBuild.ts                  # Build pipeline hook (119)
│   ├── useEditor.ts                 # Editor state hook (149)
│   ├── useProject.ts               # Project management hook (122)
│   ├── useSandbox.ts               # Sandbox execution hook (98)
│   ├── useTerminal.ts              # Terminal hook (117)
│   └── useVideoEditor.ts           # Video editor hook (348)
│
├── services/                        # 4 files, 1,112 lines total
│   ├── canvasAppsService.ts         # App CRUD via /api/canvas-projects (211)
│   ├── deploymentService.ts         # 5-platform deployment (371)
│   ├── editorBridge.ts              # Code ↔ file tree sync + Zustand store (447)
│   └── videoEditorService.ts        # Video presets + types (83)
│
├── stores/                          # 6 Zustand state stores, 1,109 lines total
│   ├── buildStore.ts                # Build state (177)
│   ├── deployStore.ts               # Deploy state (171)
│   ├── editorStore.ts               # Editor state (265)
│   ├── projectStore.ts              # Project state (179)
│   ├── terminalStore.ts             # Terminal state (139)
│   └── videoEditorStore.ts          # Video editor state (178)
│
└── public/
    └── favicon.svg
```

---

## Backend Architecture

Canvas has **4 route files** and **3 shared service libraries**, all mounted via `api-router.js` (608 lines, 48 router mounts across 44 unique path prefixes):

```
backend/
├── lib/
│   ├── ai-canvas-provider.js        # Shared AI client init + generation (482 lines)
│   │   ├── get*Client()             # Lazy-init for 7 providers
│   │   ├── generateWithProvider()   # Single-shot text generation (all 7 providers)
│   │   ├── getDefaultProvider()     # Priority: Mistral > Groq > Cerebras > xAI > OpenAI > Anthropic > Gemini
│   │   # Models: codestral-latest, llama-3.3-70b-versatile, llama-3.3-70b,
│   │   #         grok-3-mini-fast, gpt-4o-mini, claude-sonnet-4, gemini-2.0-flash
│   │   ├── getMultiFileSystemPrompt()  # Framework-aware generation prompt
│   │   └── parseFileActions()       # JSON + legacy action block parser
│   │
│   ├── canvas-tool-definitions.js   # 35 canvas tools with input_schema (997 lines)
│   │   ├── CANVAS_SYSTEM_PROMPT     # Nova agent personality + multi-language prompt
│   │   ├── CANVAS_TOOLS[]           # Full tool definitions array
│   │   ├── getCanvasToolsForOpenAI()      # Convert to OpenAI function calling format
│   │   └── getCanvasToolsForAnthropic()   # Convert to Anthropic tool_use format
│   │
│   └── canvas-tool-executor.js      # Tool execution engine (1,430 lines)
│       ├── executeCanvasTool()      # Main dispatcher (switch/case for 35 tools)
│       ├── File ops                 # In-memory file array mutation
│       ├── Terminal sandbox         # child_process.exec in /tmp/canvas-sandbox-*
│       └── Build validation         # Static analysis + framework checks
│
├── routes/
│   ├── canvas-routes.js             # /api/canvas/* — SSE streaming + legacy (1,153 lines)
│   │   ├── POST /agent-stream       # ★ Primary: LLM tool calling loop (MAX_TOOL_ROUNDS=10)
│   │   ├── POST /generate           # ⚠️ LEGACY: Single-shot generation
│   │   ├── POST /stream             # ⚠️ LEGACY: Streaming generation
│   │   └── GET /status              # Health check
│   │
│   ├── canvas-deploy-routes.js      # /api/canvas/* — Deployment + credentials (996 lines)
│   │   ├── CRUD /credentials        # AES-256-CBC encrypted token storage (Prisma)
│   │   ├── POST /deploy             # Route to 5 platform deployers
│   │   ├── POST /build-validate     # Server-side file validation
│   │   └── deployTo*()              # Vercel, Railway, Netlify, Cloudflare, OneLast AI
│   │
│   ├── canvas-project-routes.js     # /api/canvas-projects/* — File-based CRUD (303 lines)
│   │   ├── Uses CanvasFileManager   # Saves projects as JSON files on disk
│   │   ├── CRUD /:projectId         # Root-level project routes
│   │   └── POST /:id/export         # Export project
│   │
│   └── canvas-builder-routes.js     # /api/canvas-builder/* — Prisma-based CRUD (1,197 lines)
│       ├── Uses Prisma ORM          # Saves projects to PostgreSQL
│       ├── CRUD /projects/*         # Full project management
│       ├── POST /generate           # ★ AI generation (uses ai-canvas-provider.js)
│       ├── POST /projects/from-template  # Create from template
│       ├── POST /projects/:id/fork  # Fork public project
│       ├── GET /gallery             # Public project gallery
│       └── GET /projects/:id/export # JSON/ZIP export
│
└── services/
    └── canvas-file-manager.js       # File-system project storage (279 lines)
        └── Saves to canvas-projects/{userId}/{projectId}.json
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

## Canvas Tool Reference (35 tools)

### Category 1: File System (7 tools)

| Tool | Purpose | Key Params |
|------|---------|-----------|
| `canvas_file_create` | Create new project file | filename, content, language |
| `canvas_file_edit` | Edit/overwrite existing file | filename, content |
| `canvas_file_delete` | Delete file from project | filename |
| `canvas_file_rename` | Rename/move file | from, to |
| `canvas_file_read` | Read file contents | filename |
| `canvas_file_copy` | Copy file to new path | source, destination |
| `canvas_list_directory` | List files/folders | path, recursive |

### Category 2: Project & Build (7 tools)

| Tool | Purpose | Key Params |
|------|---------|-----------|
| `canvas_terminal_run` | Execute shell command in sandbox | command |
| `canvas_build_validate` | Run build and return errors | — |
| `canvas_project_set_framework` | Set project framework | framework |
| `canvas_project_add_dependency` | Add npm/pip package | packages |
| `canvas_project_set_env` | Set environment variable | vars |
| `canvas_search_files` | Search across project files | query, file_pattern |
| `canvas_deploy` | Deploy to platform | platform |

### Category 3: Archive/ZIP (8 tools)

| Tool | Purpose | Key Actions |
|------|---------|-----------|
| `canvas_archive_core` | Create/extract/repack/split/merge | create, extract, repack, rename, compress, split, merge |
| `canvas_archive_edit` | Smart ZIP editing (no full extract) | add_files, remove_files, replace_file, edit_text, patch_config, fix_paths |
| `canvas_archive_structure` | Structure analysis & transform | inspect, detect_missing, validate_layout, normalize, flatten, nest, naming |
| `canvas_archive_security` | Zip bomb/symlink/password/encrypt | zip_bomb_check, size_limit, symlink_check, password_detect, encrypt, scan |
| `canvas_archive_bulk` | Bulk extract/rezip/rename/dedup | bulk_extract, bulk_rezip, auto_rename, deduplicate, chunk |
| `canvas_archive_convert` | Format conversion | zip_to_tar, tar_to_zip, zip_to_targz, targz_to_zip, zip_to_7z, rar_extract, fix_line_endings |
| `canvas_archive_intelligence` | AI content intelligence | summarize, find_files, search_text, auto_readme, detect_project, flag_secrets |
| `canvas_archive_deploy` | Dev/deployment packaging | package_build, prepare_deploy, inject_env, strip_dev, size_optimize, version_tag |

### Category 4: Dev Tools (4 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_dev_filesystem` | Filesystem operations (find, diff, sync) | web-dev-tools-service.js |
| `canvas_dev_search` | Code search (AST, regex, semantic) | web-dev-tools-service.js |
| `canvas_dev_intelligence` | Code analysis (complexity, deps, audit) | web-dev-tools-service.js |
| `canvas_dev_debug` | Debugging (breakpoints, profiling, logs) | web-dev-tools-service.js |

### Category 5: Web/Frontend (4 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_web_analyze` | Performance/accessibility/SEO analysis | web-frontend-service.js |
| `canvas_web_scaffold` | Generate components/pages/layouts | web-frontend-service.js |
| `canvas_web_optimize` | Bundle/image/CSS optimization | web-frontend-service.js |
| `canvas_web_transform` | Code transform (TS→JS, CSS-in-JS, etc.) | web-frontend-service.js |

### Category 6: Agent Intelligence (5 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_agent_memory` | Store/recall learnings from conversation | agent-intelligence-service.js |
| `canvas_agent_safety` | Content safety checks | agent-intelligence-service.js |
| `canvas_agent_ui` | Show notifications/approvals to user | agent-intelligence-service.js |
| `canvas_agent_control` | Switch mode (plan/code/review/debug) | agent-intelligence-service.js |
| `canvas_editor_select` | Navigate to file/line in editor | Built-in |

---

## Database Schema (PostgreSQL via Prisma)

### Full Schema Stats

- **56 models** | **33 enums** | **1,810 lines** — `backend/prisma/schema.prisma`

### Canvas-Specific Models

| Model | Purpose |
|-------|---------|
| `CanvasProject` | Full project storage (files as JSON, settings, deployment info) |
| `CanvasBuild` | Build records with logs, artifacts, timing |
| `CanvasDeployment` | Deployment records (subdomain, URL, status, traffic) |
| `CanvasTemplate` | Starter templates (by category/framework) |
| `CanvasDeployCredential` | Encrypted deployment tokens (Vercel, Railway, Netlify, Cloudflare) |
| `CanvasAsset` | Project assets (images, fonts, etc.) |
| `CanvasMonitoringLog` | Monitoring logs |
| `CanvasErrorGroup` | Error grouping |
| `ChatCanvasFile` | Files created in in-chat canvas-build |
| `ChatCanvasHistory` | Action history for in-chat canvas |
| `ChatCanvasProject` | Project metadata for in-chat canvas |

### Canvas Enums

- `CanvasFramework`: vite_react, nextjs, html, express, fastapi
- `CanvasProjectStatus`: draft, building, deployed, error
- `CanvasBuildStatus`: pending, building, success, failed
- `CanvasDeploymentStatus`: pending, deploying, live, failed, stopped

---

## Multi-Language Support

### ProgrammingLanguage Type (types.ts — 757 lines)

40+ language values covering frontend, backend, database, mobile, systems, DevOps, and data science.

### Language Picker (TemplatesPanel.tsx — 846 lines)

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

### Monaco Language Detection (editorBridge.ts — 447 lines)

Detects language from file extension for syntax highlighting:

- `.js/.mjs/.cjs` → javascript
- `.ts` → typescript, `.tsx` → typescriptreact
- `.py` → python
- `.go` → go, `.java` → java, `.php` → php
- `.sh/.bash` → shell
- `.c/.h` → c, `.cpp/.cc/.cxx/.hpp/.hxx` → cpp
- `.rb` → ruby, `.rs` → rust
- `.sql` → sql, `.json` → json, `.md` → markdown
- + many more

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

## SSE Event Protocol

The `/api/canvas/agent-stream` endpoint streams events as `data: JSON\n\n`:

| Event        | Shape                                              | Description                 |
| ------------ | -------------------------------------------------- | --------------------------- |
| Text token   | `{ token: "..." }`                                 | Streamed LLM text response  |
| Tool start   | `{ tool_start: { name, input } }`                  | Tool execution beginning    |
| Tool result  | `{ tool_result: { name, result } }`                | Tool execution completed    |
| Files update | `{ files: [...] }`                                 | Updated project files array |
| Framework    | `{ framework: "..." }`                             | Framework changed by tool   |
| Done         | `{ done: true, files, framework, totalToolCalls }` | Stream complete             |
| Error        | `{ error: "..." }`                                 | Error occurred              |

---

## Provider Support (7 Canvas Providers)

| Provider  | Default Model              | Tool Calling          | Streaming               |
| --------- | ------------------------- | --------------------- | ----------------------- |
| Mistral   | codestral-latest          | ✅ via OpenAI compat  | ✅                      |
| Groq      | llama-3.3-70b-versatile   | ✅ via OpenAI compat  | ✅                      |
| Cerebras  | llama-3.3-70b             | ✅ via OpenAI compat  | ✅                      |
| xAI       | grok-3-mini-fast          | ✅ via OpenAI compat  | ✅                      |
| OpenAI    | gpt-4o-mini               | ✅ `function` calling | ✅ stream chunks        |
| Anthropic | claude-sonnet-4-20250514  | ✅ `tool_use` blocks  | ✅ content_block events |
| Gemini    | gemini-2.0-flash          | ❌ text fallback      | ✅                      |

---

## AI Video Editor

### Architecture

```
User describes edit in natural language
    ↓
planFromPrompt() — system prompt covers all 12 capability areas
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

### 8 Backend Video Tools (42 actions)

| Tool              | Actions                                                                        |
| ----------------- | ------------------------------------------------------------------------------ |
| `video_transform` | trim, split, concat, speed, resize, crop_platform                              |
| `video_convert`   | format, compress, gif, thumbnail, responsive                                   |
| `video_analyze`   | metadata, scenes, silence, validate                                            |
| `video_overlay`   | text, subtitle_burn, watermark, lower_third, hook                              |
| `video_filter`    | color_correct, cinematic, brightness, contrast, blur_bg, speed_ramp, stabilize |
| `video_audio`     | extract, replace, volume, normalize, fade, remove_noise, mute                  |
| `video_ai`        | describe, transcribe, highlights, caption, moderate, smart_crop                |
| `video_batch`     | process, pipeline                                                              |

### 14 Preset Pipelines

| Preset                       | Steps                                                                              |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| Podcast → Shorts             | highlights → crop 9:16 → caption → subtitle burn → hook                            |
| Course → Lessons             | scenes → split → lower_third → thumbnail                                           |
| Interview → Highlights       | transcribe → highlights → silence → normalize → remove_noise                       |
| Cinematic Look               | cinematic filter → stabilize → audio fade                                          |
| YouTube Ready                | hook → caption → subtitle burn → crop YT → thumbnail                               |
| TikTok Viral                 | crop 9:16 → speed_ramp → hook → caption → subtitle burn                            |
| Content Safety Check         | moderate → transcribe → validate                                                   |
| Clean Audio                  | remove_noise → normalize → fade                                                    |
| Remove Silence & Dead Frames | silence detect → trim → normalize                                                  |
| Vlog Look                    | color_correct → brightness → stabilize → remove_noise → norm                       |
| Instagram Reels Ready        | crop 9:16 → caption → subtitle burn → hook                                         |
| Face Focus & Background Blur | smart_crop(face) → blur_bg → color_correct                                         |
| Auto Subtitles               | transcribe → caption(highlight+emoji) → subtitle_burn                              |
| Full AI Polish               | silence → trim → color → stabilize → noise → norm → caption → subtitle → thumbnail |

### Video Editor Files

```
canvas-app/
├── services/videoEditorService.ts   # API client + types + 14 presets (83)
├── stores/videoEditorStore.ts       # Zustand state management (178)
├── hooks/useVideoEditor.ts          # React hook: upload, plan, execute (348)
└── components/video/
    └── VideoEditorPanel.tsx          # Full UI: 5 tabs, 33 quick suggestions (1,172)
                                         # Note: AI model selector removed — model auto-selected on backend
```

---

## Known Issues & Technical Debt

### High

1. **Two parallel project storage systems**: `canvas-project-routes.js` stores projects as JSON files on disk via `CanvasFileManager`. `canvas-builder-routes.js` stores projects in PostgreSQL via Prisma. They don't share data. The deploy route only writes to Prisma.

2. **Dead legacy code in canvas-routes.js**: Lines 102-409 contain `getSystemPrompt()` and a local `generateWithProvider()` that duplicate `ai-canvas-provider.js`. Legacy `/generate` and `/stream` endpoints use this dead code. The active `/agent-stream` endpoint does NOT use them.

### Medium

3. **App.tsx monolith**: 1,707 lines with ~40 local `useState` hooks — should be refactored to use existing Zustand stores (buildStore, deployStore, etc.).

4. **9 services removed**: `agentService.ts`, `assetService.ts`, `buildService.ts`, `gitService.ts`, `monitoringService.ts`, `projectBundler.ts`, `speechService.ts`, `terminalService.ts`, `sandboxService.ts` were removed — their functionality was consolidated into hooks and the 4 remaining services. Some backend API endpoints they called may still exist unused.

### Resolved

- ✅ API key exposure in `vite.config.ts` → Fixed
- ✅ Localhost hardcode in `videoEditorService.ts` → Fixed
- ✅ Source code in `localStorage` → Fixed: `editorBridge.ts` uses `sessionStorage`, `files` excluded from partialize
- ✅ Raw SQL in `canvas-deploy-routes.js` → Fixed: migrated to Prisma Client
- ✅ npm audit vulnerabilities → Fixed: 0 vulnerabilities
- ✅ Shared auth middleware → Fixed: `backend/lib/auth-middleware.js`
- ✅ Duplicate route patterns → Fixed: removed 5 duplicate `/projects/*` routes
- ✅ GenCraft branding → Fixed: renamed to Canvas Studio / Maula AI
- ✅ AI model selector in VideoEditorPanel → Fixed: removed user-facing model picker, backend auto-selects

---

## What's Next

- [ ] Add Ruby/Rust to language picker and templates
- [ ] Add live preview for non-web languages (terminal output display)
- [ ] Unify dual project storage systems (file-based ↔ Prisma-based)
- [ ] Refactor App.tsx to use Zustand stores instead of ~40 local useState hooks
- [ ] Extract CanvasPage monolith into smaller components (see ROADMAP.md)
