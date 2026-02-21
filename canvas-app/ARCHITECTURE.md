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
| **Quick Mode** (canvas-app) | `App.tsx` → `handleGenerate()` / `handleChatMessage()` | `POST /api/canvas/agent-stream` | File-based (CanvasFileManager) + S3 | LLM tool calling (201 tools, up to 10 rounds) |
| **Builder Mode** | canvas-builder frontend (planned) | `POST /api/canvas-builder/generate` | Prisma (CanvasProject model) | Single-shot generation with JSON action blocks |

---

## Tool Calling Architecture (Quick Mode)

```
Backend defines tools  →  LLM decides which to use  →  Backend executes  →  Results sent to frontend
```

- Both `handleGenerate()` and `handleChatMessage()` POST to `/api/canvas/agent-stream`
- Backend sends **201 tool definitions** to LLM via API `tools` parameter (35 native canvas + 153 direct-import + 13 delegated image)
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
    ├── Passes 201 CANVAS_TOOLS to LLM via tools parameter
    ├── Streams text tokens → SSE { token: "..." }
    ↓
LLM decides to call tools
    ├── canvas_file_create → executeCanvasTool()
    ├── canvas_file_edit   → executeCanvasTool()
    ├── canvas_terminal_run → sandbox execution
    ├── canvas_build_validate → real npm build
    └── ... (201 tools total, up to 10 rounds)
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
│   ├── CodeView.tsx                 # Code viewer, read-only (190)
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
│   ├── projectStore.ts              # Project state (190)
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
│   ├── canvas-tool-definitions.js   # 201 canvas tools with input_schema (~3,770 lines)
│   │   ├── CANVAS_SYSTEM_PROMPT     # Nova agent personality + multi-language prompt
│   │   ├── CANVAS_TOOLS[]           # Full tool definitions array
│   │   ├── getCanvasToolsForOpenAI()      # Convert to OpenAI function calling format
│   │   └── getCanvasToolsForAnthropic()   # Convert to Anthropic tool_use format
│   │
└── canvas-tool-executor.js      # Tool execution engine (~2,260 lines)
       ├── executeCanvasTool()      # Main dispatcher (switch/case for 188 native/import + delegation for 13 image tools)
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

> **Database Isolation**: Canvas-app and canvas-build use completely separate database tables.

| System | Route Prefix | Storage | Used By |
|--------|-------------|---------|--------|
| **Canvas-App (My Apps)** | `/api/canvas-builder/my-apps` | PostgreSQL (`canvas_projects` table / `CanvasProject` model) | canvas-app frontend (`canvasAppsService.ts`) |
| **Canvas-App (Builder)** | `/api/canvas-builder` | PostgreSQL (`canvas_projects` table / `CanvasProject` model) | canvas-builder-routes (`/generate`, `/build`, `/deploy`) |
| **Canvas-Build** | `/api/canvas-projects` | PostgreSQL (`canvas_build_projects` table / `CanvasBuildProject` model) | canvas-build (universal-chat overlay) |

Canvas-build uses a dedicated `canvas_build_projects` table with native `chatHistory` and `metadata` JSON columns. Canvas-app uses the `canvas_projects` table with full project infrastructure (builds, deployments, templates, assets).

---

## Canvas Tool Reference (201 tools)

### Category 1: File System (17 tools)

| Tool | Purpose | Key Params |
|------|---------|------------|
| `canvas_file_create` | Create new project file | filename, content, language |
| `canvas_file_edit` | Edit/overwrite existing file | filename, content |
| `canvas_file_delete` | Delete file from project | filename |
| `canvas_file_rename` | Rename/move file | from, to |
| `canvas_file_read` | Read file contents | filename |
| `canvas_file_copy` | Copy file to new path | source, destination |
| `canvas_list_directory` | List files/folders | path, recursive |
| `canvas_write_file` | Write/overwrite file (upsert) | filename, content, folder |
| `canvas_create_folder` | Create directory | path |
| `canvas_list_folders` | List only folders | folder |
| `canvas_file_exists` | Check if path exists | path |
| `canvas_get_project_tree` | Full directory tree | folder, max_depth |
| `canvas_move_file` | Move file to new path | source, destination |
| `canvas_zip_files` | Compress files to ZIP | files, output |
| `canvas_unzip_files` | Extract ZIP archive | file, destination |
| `canvas_file_watch` | Watch files for changes | action, path, events |
| `canvas_sync_files` | Bidirectional file sync | action, source, destination |

### Category 2: Content & Markdown (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_markdown_convert` | Convert Markdown to HTML/LaTeX/text | agent-tools-service.js |
| `canvas_markdown_validate` | Check heading hierarchy, links, code blocks, frontmatter | agent-tools-service.js |
| `canvas_markdown_generate` | Generate README/changelog/API docs/contributing from templates | agent-tools-service.js |
| `canvas_markdown_toc` | Auto-generate table of contents from headings | agent-tools-service.js |
| `canvas_markdown_format` | Normalize whitespace, fix spacing, lint and auto-fix | agent-tools-service.js |
| `canvas_markdown_merge` | Merge multiple documents with separators and titles | agent-tools-service.js |
| `canvas_markdown_extract` | Extract headings/links/images/code/frontmatter/tables/todos | agent-tools-service.js |
| `canvas_markdown_slides` | Convert to Reveal.js presentation slides | agent-tools-service.js |

### Category 3: Project & Build (7 tools)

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

### Category 4: Dev Tools (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_dev_filesystem` | Filesystem operations (find, diff, sync) | web-dev-tools-service.js |
| `canvas_dev_search` | Code search (AST, regex, semantic) | web-dev-tools-service.js |
| `canvas_dev_intelligence` | Code analysis (complexity, deps, audit) | web-dev-tools-service.js |
| `canvas_dev_debug` | Debugging (breakpoints, profiling, logs) | web-dev-tools-service.js |
| `canvas_dev_test` | Run tests, mock, coverage, reports (Jest/Vitest/Pytest) | agent-tools-service.js |
| `canvas_dev_git` | Clone, commit, push, pull, branch, merge, log, blame | agent-tools-service.js |
| `canvas_dev_npm` | Install, update, audit, publish, version, run scripts | agent-tools-service.js |
| `canvas_dev_docker` | Build, run, compose, push, logs, inspect, health check | agent-tools-service.js |

### Category 5: Web/Frontend (7 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_web_analyze` | Performance/accessibility/SEO analysis | web-frontend-service.js |
| `canvas_web_scaffold` | Generate components/pages/layouts | web-frontend-service.js |
| `canvas_web_optimize` | Bundle/image/CSS optimization | web-frontend-service.js |
| `canvas_web_transform` | Code transform (TS\u2192JS, CSS-in-JS, etc.) | web-frontend-service.js |
| `canvas_web_screenshot` | Capture webpage (full page/element/responsive/PDF) | agent-tools-service.js |
| `canvas_web_lighthouse` | Lighthouse audit (performance/accessibility/SEO) | agent-tools-service.js |
| `canvas_web_scrape` | Extract structured data (tables/links/JSON-LD) | agent-tools-service.js |

### Category 6: Database (6 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_db_query` | Execute SQL (SELECT/INSERT/UPDATE/DELETE) | agent-tools-service.js |
| `canvas_db_schema` | Inspect/create/alter tables/indexes/constraints | agent-tools-service.js |
| `canvas_db_backup` | Export/import/snapshot/restore in JSON/SQL/CSV | agent-tools-service.js |
| `canvas_db_migrate` | Run migrations, rollback, seed via Prisma | agent-tools-service.js |
| `canvas_db_analyze` | EXPLAIN plans, table stats, index recommendations | agent-tools-service.js |
| `canvas_db_connect` | Test connection, pool stats, version info | agent-tools-service.js |

### Category 7: API & Integrations (10 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_api_request` | HTTP requests (GET/POST/PUT/DELETE/PATCH) with auth | agent-tools-service.js |
| `canvas_api_mock` | Create mock API endpoints for testing | agent-tools-service.js |
| `canvas_api_document` | Generate OpenAPI/Swagger docs from code | agent-tools-service.js |
| `canvas_api_test` | Automated API testing with assertions | agent-tools-service.js |
| `canvas_api_transform` | GraphQL/REST conversion, schema validation | agent-tools-service.js |
| `canvas_webhook_listen` | Webhook registration, event logging, replay | agent-tools-service.js |
| `canvas_sdk_generate` | Auto-generate SDK from API spec (TS/Python/Go/etc.) | agent-tools-service.js |
| `canvas_api_validate` | Validate OpenAPI specs, JSON schemas, contracts | agent-tools-service.js |
| `canvas_api_proxy` | Proxy with header rewrite, rate-limit sim, latency inject | agent-tools-service.js |
| `canvas_api_diff` | Compare specs/responses for breaking changes | agent-tools-service.js |

### Category 8: AI & ML (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_llm_chat` | Multi-turn LLM conversations (GPT-4/Claude/Mistral) | agent-tools-service.js |
| `canvas_llm_embed` | Text embeddings for semantic search/clustering | agent-tools-service.js |
| `canvas_llm_finetune` | Fine-tune models on custom data | agent-tools-service.js |
| `canvas_ml_train` | Train/evaluate ML models (sklearn-style) | agent-tools-service.js |
| `canvas_ml_predict` | Run inference with pre-trained models | agent-tools-service.js |
| `canvas_llm_analyze` | Text analysis (summarize/entities/sentiment/keywords) | agent-tools-service.js |
| `canvas_llm_moderate` | Content moderation (toxicity/PII/safety scoring) | agent-tools-service.js |
| `canvas_ml_pipeline` | ML pipeline management (preprocessing/ensembles) | agent-tools-service.js |

### Category 9: Security (9 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_crypto_hash` | SHA-256/512/MD5/bcrypt hashing with verify | agent-tools-service.js |
| `canvas_crypto_encrypt` | AES-256-GCM/CBC encrypt/decrypt with key gen | agent-tools-service.js |
| `canvas_crypto_sign` | HMAC/RSA/ECDSA signing, verification, keygen | agent-tools-service.js |
| `canvas_scan_secrets` | Detect exposed API keys, tokens, passwords (14+ patterns) | agent-tools-service.js |
| `canvas_scan_malware` | Code malware pattern detection with severity scoring | agent-tools-service.js |
| `canvas_auth_generate` | Generate JWT, API keys, OAuth tokens, UUIDs | agent-tools-service.js |
| `canvas_scan_dependency` | CVE vulnerability auditing for npm/pip/gem packages | agent-tools-service.js |
| `canvas_password_audit` | Password strength, entropy, crack time, secure gen | agent-tools-service.js |
| `canvas_ssl_inspect` | SSL/TLS cert inspection, expiry check, self-signed gen | agent-tools-service.js |

### Category 10: Agent Intelligence (10 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_agent_memory` | Store/recall learnings from conversation | agent-intelligence-service.js |
| `canvas_agent_safety` | Content safety checks | agent-intelligence-service.js |
| `canvas_agent_ui` | Show notifications/approvals to user | agent-intelligence-service.js |
| `canvas_agent_control` | Switch mode (plan/code/review/debug) | agent-intelligence-service.js |
| `canvas_editor_select` | Navigate to file/line in editor | Built-in |
| `canvas_save_context` | Persist key-value context across sessions | agent-tools-service.js |
| `canvas_recall_context` | Recall previously saved context | agent-tools-service.js |
| `canvas_agent_workflow` | Multi-step workflow management (create/run/pause/resume) | agent-intelligence-service.js |
| `canvas_agent_delegate` | Mode-scoped task delegation with permissions | agent-intelligence-service.js |
| `canvas_agent_metrics` | Agent performance metrics & tool usage analytics | agent-intelligence-service.js |

### Category 12: Analytics & Monitoring (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_analytics_track` | Track custom analytics events to PostgreSQL | agent-tools-service.js |
| `canvas_analytics_dashboard` | View analytics summary, top events, user activity | agent-tools-service.js |
| `canvas_log_parse` | Parse raw logs for errors, warnings, patterns | agent-tools-service.js |
| `canvas_monitor_health` | Check system health or probe external URLs | agent-tools-service.js |
| `canvas_telemetry_send` | Send telemetry to database or external endpoint | agent-tools-service.js |
| `canvas_analytics_export` | Export analytics data as CSV or JSON | agent-tools-service.js |
| `canvas_log_aggregate` | Aggregate logs by severity, hour, pattern, source | agent-tools-service.js |
| `canvas_metrics_collect` | Collect system metrics or store custom counters | agent-tools-service.js |

### Category 13: Workflow & Automation (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_workflow_create` | Create multi-step pipelines with conditional/parallel branches | agent-tools-service.js |
| `canvas_workflow_execute` | Execute workflows with state tracking and dry-run | agent-tools-service.js |
| `canvas_workflow_schedule` | Cron-based or event-triggered scheduling | agent-tools-service.js |
| `canvas_workflow_visualize` | DAG visualization (Mermaid/ASCII/JSON) | agent-tools-service.js |
| `canvas_workflow_optimize` | Optimization suggestions (speed/cost/reliability) | agent-tools-service.js |
| `canvas_workflow_template` | Pre-built templates (CI/CD, ETL, security, monitoring) | agent-tools-service.js |
| `canvas_workflow_history` | Execution history with replay capability | agent-tools-service.js |
| `canvas_workflow_validate` | Dependency/config validation with strict mode | agent-tools-service.js |

### Category 14: Knowledge Graph (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_kg_create` | Create entities and relationships in a knowledge graph | agent-tools-service.js |
| `canvas_kg_query` | Query graph — traverse, path-find, search, pattern match | agent-tools-service.js |
| `canvas_kg_visualize` | Render graph as Mermaid, ASCII, DOT, or JSON | agent-tools-service.js |
| `canvas_kg_merge` | Deduplicate entities via fuzzy matching and merge | agent-tools-service.js |
| `canvas_kg_reason` | Inference — transitive closure, contradiction detection, completion | agent-tools-service.js |
| `canvas_kg_import` | Bulk import from JSON, CSV, or RDF/Turtle triples | agent-tools-service.js |
| `canvas_kg_export` | Export as JSON-LD, RDF/Turtle, CSV, or raw JSON | agent-tools-service.js |
| `canvas_kg_stats` | Graph statistics — density, components, degree analysis | agent-tools-service.js |

### Category 15: Growth & Marketing (9 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_growth_analyze` | Funnel conversion, churn detection, retention curves, engagement scoring | agent-tools-service.js |
| `canvas_pricing_simulate` | Model tiers, forecast revenue, compare plans, price elasticity | agent-tools-service.js |
| `canvas_ab_test_run` | Create/start/pause/stop A/B experiments, traffic splitting | agent-tools-service.js |
| `canvas_ab_test_analyze` | Frequentist z-test, Bayesian analysis, timeline, segment breakdown | agent-tools-service.js |
| `canvas_lead_enrich` | Enrich leads with company/social/firmographic data, scoring, dedup | agent-tools-service.js |
| `canvas_campaign_generate` | Generate email copy, ads, social posts, landing pages, drip sequences | agent-tools-service.js |
| `canvas_cohort_analyze` | Retention tables, LTV calculation, behavior segmentation, source comparison | agent-tools-service.js |
| `canvas_funnel_optimize` | Drop-off analysis, recommendations, improvement simulation, benchmarks | agent-tools-service.js |
| `canvas_attribution_model` | First/last touch, linear, time-decay, U-shaped attribution, ROI/ROAS | agent-tools-service.js |

### Category 16: Collaboration & Team (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_team_invite` | Send/accept/reject/revoke team invitations, role-on-invite | agent-tools-service.js |
| `canvas_role_assign` | RBAC — assign/revoke roles, check permissions, create custom roles | agent-tools-service.js |
| `canvas_comment_thread` | File/line-level discussions, reply, resolve, @mentions | agent-tools-service.js |
| `canvas_task_assign` | Create/assign/update tasks, priorities, deadlines, workload tracking | agent-tools-service.js |
| `canvas_approval_flow` | Multi-step approval chains, submit/approve/reject/escalate | agent-tools-service.js |
| `canvas_activity_log` | Team activity feed, query history, generate reports, export | agent-tools-service.js |
| `canvas_access_audit` | Access reviews, anomaly detection, compliance checks, policy enforcement | agent-tools-service.js |
| `canvas_notify_team` | Send/broadcast/schedule team notifications, multi-channel delivery | agent-tools-service.js |

### Category 17: AI Orchestration (9 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_llm_router` | Intelligent model selection by task type, priority routing, model comparison, benchmarks | agent-tools-service.js |
| `canvas_llm_cost_optimize` | Token cost estimation, cheapest model finder, spend tracking, budgets, cost suggestions | agent-tools-service.js |
| `canvas_llm_guardrail` | Prompt injection detection, input validation, policy enforcement, output sanitization | agent-tools-service.js |
| `canvas_llm_evaluate` | Response grading, multi-model comparison, test suites, benchmarks, feedback | agent-tools-service.js |
| `canvas_agent_spawn` | Goal-based sub-agents, status monitoring, result collection, termination | agent-tools-service.js |
| `canvas_agent_reflect` | Self-reflection, critique, improvement suggestions, scoring, reflection history | agent-tools-service.js |
| `canvas_llm_fallback` | Ordered fallback model chains, automatic failover, retry logic, chain statistics | agent-tools-service.js |
| `canvas_llm_cache` | Prompt/response caching with TTL, hit/miss tracking, invalidation, savings estimation | agent-tools-service.js |
| `canvas_agent_handoff` | Agent-to-agent context transfer, accept/reject workflow, history, rollback | agent-tools-service.js |

### Category 18: Data Science & ML (8 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_data_profile` | Data quality profiling, schema analysis, statistics, null/outlier detection, correlations | agent-tools-service.js |
| `canvas_data_clean` | Null handling, duplicate removal, outlier fixing, normalization, auto-clean | agent-tools-service.js |
| `canvas_data_visualize` | Bar/line/pie/scatter/heatmap/treemap/funnel/gauge charts with auto insights | agent-tools-service.js |
| `canvas_feature_engineer` | Derived features, binning, encoding, date features, polynomials, importance ranking | agent-tools-service.js |
| `canvas_model_compare` | Train multiple ML models, cross-validate, compare metrics, rank, generate reports | agent-tools-service.js |
| `canvas_data_transform` | Pivot/unpivot, group-by, join/merge, sort, filter, sample, reshape | agent-tools-service.js |
| `canvas_data_pipeline` | Multi-step ETL pipelines, execution, validation, scheduling, data lineage | agent-tools-service.js |
| `canvas_model_explain` | SHAP-style feature importance, partial dependence, what-if, bias detection, fairness | agent-tools-service.js |

### Category 20: Geospatial (10 tools)

| Tool | Purpose | Key Params |
|------|---------|------------|
| `canvas_geo_geocode` | Forward/reverse geocode, batch, validate, autocomplete | action, address, lat, lng, addresses, country |
| `canvas_geo_route` | Route directions, optimize, alternatives, ETA, isochrone | action, origin, destination, waypoints, mode |
| `canvas_geo_distance` | Haversine/vincenty distance, matrix, area, contains, bearing | action, point1, point2, points, polygon, unit |
| `canvas_geo_fence` | Geofence create/check/nearby/trigger/batch | action, fenceId, type, center, radius, vertices, point |
| `canvas_geo_search` | Place/POI search, nearby, details, categories, trending | action, query, location, radius, category, placeId |
| `canvas_geo_timezone` | Timezone lookup, convert, offset, DST, list | action, lat, lng, timezone, fromTimezone, toTimezone |
| `canvas_geo_elevation` | Elevation point, path profile, area, slope, terrain | action, lat, lng, points, bounds, unit |
| `canvas_geo_ip` | IP geolocation, batch, validate, VPN detection | action, ip, ips, fields |
| `canvas_geo_cluster` | K-means, DBSCAN, hierarchical, heatmap, convex hull | action, points, k, epsilon, minPoints |
| `canvas_geo_transform` | CRS conversion, DMS↔decimal, GeoJSON, WKT, buffer | action, lat, lng, fromCrs, toCrs, dms, geometry |

### Category 21: Cloud & Infrastructure (11 tools)

| Tool | Purpose | Key Params |
|------|---------|------------|
| `canvas_cloud_deploy` | Deploy services, rollback, promote, canary/blue-green | action, provider, service, environment, image, strategy |
| `canvas_cloud_scale` | Auto-scaling policies, scheduled, scale-to-zero | action, service, minInstances, maxInstances, metric |
| `canvas_cloud_logs` | Fetch, search, tail, export, analyze cloud logs | action, service, logGroup, query, level, startTime |
| `canvas_cloud_secrets` | Secret vault: get/set/rotate/audit/version | action, name, value, environment, rotationDays |
| `canvas_cloud_cost` | Cost summary, breakdown, forecast, optimize, budget | action, provider, period, groupBy, budgetAmount |
| `canvas_cloud_storage` | S3/GCS/Blob upload, download, lifecycle, presign | action, bucket, key, content, expiration, acl |
| `canvas_cloud_dns` | DNS records, zones, health checks, propagation | action, zone, name, type, value, ttl |
| `canvas_cloud_monitor` | Health, alarms, dashboards, SLOs, incidents, uptime | action, service, metric, threshold, sloTarget |
| `canvas_cloud_network` | VPCs, subnets, firewalls, load balancers, peering | action, vpcId, cidr, port, subnetId, peerVpcId |
| `canvas_cloud_container` | ECS/GKE/AKS clusters, services, pods, rollouts | action, cluster, service, image, replicas, registry |
| `canvas_cloud_iam` | Users, roles, policies, service accounts, MFA, audit | action, username, role, policy, permissions |

### Category 22: Advanced Security (11 tools)

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `canvas_scan_vulnerabilities` | SAST, DAST, SCA, container, IaC vulnerability scanning with reports | agent-tools-service.js |
| `canvas_policy_enforce` | Compliance checks (SOC2/HIPAA/PCI/GDPR), policy creation, drift detection | agent-tools-service.js |
| `canvas_threat_model` | STRIDE, DREAD, attack trees, risk matrices, data flow analysis | agent-tools-service.js |
| `canvas_incident_response` | Incident lifecycle — create, triage, contain, forensics, playbooks, metrics | agent-tools-service.js |
| `canvas_pentest_recon` | Port scanning, fingerprinting, DNS recon, SSL audit, header audit | agent-tools-service.js |
| `canvas_waf_manage` | WAF rules, IP block/allow, rate limiting, geo-blocking, managed rulesets | agent-tools-service.js |
| `canvas_siem_query` | Log search, event correlation, alert triage, threat intel, dashboard | agent-tools-service.js |
| `canvas_zero_trust` | Identity verification, device posture, micro-segmentation, access policies | agent-tools-service.js |
| `canvas_container_security` | Image scanning, runtime protection, admission control, secrets scanning | agent-tools-service.js |
| `canvas_api_security` | Auth audit, OWASP scanning, schema fuzzing, JWT audit, endpoint discovery | agent-tools-service.js |
| `canvas_supply_chain` | SBOM generation/analysis, provenance verification, artifact signing, license audit | agent-tools-service.js |

### Category 23: Image Processing — *delegated* (13 tools)

These tools are defined in `CANVAS_TOOLS` but at execution time are delegated to `agent-tools-service.js` via `executeToolCall()`, reusing the same image implementations as the universal chat agent.

| Tool | Purpose | Backend Service |
|------|---------|----------------|
| `image_create` | Create/resize/thumbnail images | image-processing-service.js |
| `image_transform` | Rotate, flip, crop, adjust | image-processing-service.js |
| `image_convert` | Format conversion (PNG↔JPEG↔WebP etc.) | image-processing-service.js |
| `image_compose` | Composite, watermark, overlay | image-processing-service.js |
| `image_filter` | Blur, sharpen, grayscale, sepia | image-processing-service.js |
| `image_analyze` | Metadata, histogram, dominant colors | image-processing-service.js |
| `image_batch` | Batch process multiple images | image-processing-service.js |
| `image_background` | Remove/replace background | image-processing-service.js |
| `image_face` | Face detection and processing | image-processing-service.js |
| `image_ai` | AI-powered image enhancements | image-processing-service.js |
| `image_export` | Export with format/quality options | image-processing-service.js |
| `image_ocr` | Extract text from images (OCR) | agent-tools-service.js |
| `generate_image` | AI image generation (DALL-E etc.) | agent-tools-service.js |

---

## Database Schema (PostgreSQL via Prisma)

### Full Schema Stats

- **56 models** | **33 enums** | **1,810 lines** — `backend/prisma/schema.prisma`

### Canvas-Specific Models

| Model | Purpose |
|-------|---------|
| `CanvasProject` | Canvas-app project storage (files as JSON, settings, deployment info) |
| `CanvasBuildProject` | Canvas-build project storage (files, chatHistory, metadata — native JSON columns) |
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
