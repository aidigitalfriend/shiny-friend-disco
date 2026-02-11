# Canvas App — Architecture & Implementation

> Standalone AI-Powered App Builder IDE
> Stack: React 19 + Vite 6 + Tailwind 4 + Monaco Editor + Sandpack
> Port: 3001 | Route: `/canvas-app/`
> Last updated: February 11, 2026

---

## What It Is

Canvas App is a **standalone browser-based IDE** (separate from the in-chat canvas-build). Users describe an app in natural language and the AI generates full working code with live preview. Supports 9+ programming languages, multi-file projects, deployment to 5 platforms, and an integrated AI video editor.

---

## Tool Calling Architecture

```
Backend defines tools  →  LLM decides which to use  →  Backend executes  →  Results sent to frontend
```

- Both `handleGenerate()` and `handleChatMessage()` POST to `/api/canvas/agent-stream`
- Backend sends 15 tool definitions to LLM via API `tools` parameter
- LLM returns structured `tool_use` blocks (Anthropic) or `tool_calls` (OpenAI)
- Backend executes tools: real file CRUD, real terminal (sandboxed), real npm build
- Results streamed to frontend via SSE — frontend applies file updates via `editorBridge`
- Zero regex parsing of AI responses

---

## Data Flow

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
    ├── Passes 15 CANVAS_TOOLS to LLM via tools parameter
    ├── Streams text tokens → SSE { token: "..." }
    ↓
LLM decides to call tools
    ├── canvas_file_create → executeCanvasTool()
    ├── canvas_file_edit   → executeCanvasTool()
    ├── canvas_terminal_run → sandbox execution
    ├── canvas_build_validate → real npm build
    └── ... (15 tools total, up to 10 rounds)
    ↓
SSE events sent to frontend:
    ├── { token }         ← text chunk
    ├── { tool_start }    ← tool starting
    ├── { files }         ← updated project files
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
├── App.tsx                          # Main app component (~1,770 lines)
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
│   ├── SandpackPreview.tsx          # Live Sandpack preview
│   ├── TemplatesPanel.tsx           # Starter templates (9 languages)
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
│   ├── canvasAppsService.ts         # App CRUD (database)
│   ├── canvasS3FilesService.ts      # S3 file storage
│   ├── databaseService.ts           # DB schema, queries, migrations
│   ├── deploymentService.ts         # 5-platform deployment
│   ├── editorBridge.ts              # Code ↔ file tree sync (lang detection)
│   ├── gitService.ts                # In-memory virtual git
│   ├── monitoringService.ts         # Error tracking, perf
│   ├── projectBundler.ts            # Project bundler
│   ├── sandboxService.ts            # Sandbox management
│   ├── speechService.ts             # Speech recognition
│   ├── terminalService.ts           # Terminal service
│   └── videoEditorService.ts        # Video editor API client + presets (~580 lines)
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

## Backend (Shared with Canvas Build)

Both canvas-app and canvas-build share the same backend:

```
backend/
├── lib/
│   ├── canvas-tool-definitions.js   # 15 canvas tools with input_schema
│   │   └── CANVAS_SYSTEM_PROMPT     # Multi-language system prompt
│   └── canvas-tool-executor.js      # Tool execution engine (sandbox, build)
│
├── routes/
│   ├── canvas-routes.js             # POST /api/canvas/agent-stream (SSE)
│   ├── canvas-deploy-routes.js      # Deploy to 5 platforms
│   ├── canvas-project-routes.js     # Project CRUD
│   └── canvas-builder-routes.js     # Build operations
```

### Canvas Tool Reference (15 tools)

| Tool                     | Purpose                                   | Key Params                     |
| ------------------------ | ----------------------------------------- | ------------------------------ |
| `canvas_file_create`     | Create new project file                   | filename, content, language    |
| `canvas_file_edit`       | Edit/overwrite existing file              | filename, content              |
| `canvas_file_delete`     | Delete file from project                  | filename                       |
| `canvas_file_rename`     | Rename/move file (also changes extension) | from, to                       |
| `canvas_file_read`       | Read file contents                        | filename                       |
| `canvas_file_copy`       | Copy file to new path                     | source, destination            |
| `canvas_list_directory`  | List files/folders in project directory   | path, recursive                |
| `canvas_terminal_run`    | Execute shell command in sandbox          | command                        |
| `canvas_install_package` | Install npm/pip/cargo package             | package_name, package_manager  |
| `canvas_build_validate`  | Run build and return errors               | —                              |
| `canvas_search_files`    | Search across project files               | query, file_pattern            |
| `canvas_preview_url`     | Get preview URL                           | —                              |
| `canvas_git_commit`      | Commit current state to virtual git       | message                        |
| `canvas_deploy`          | Deploy to platform                        | platform                       |
| `canvas_explain_code`    | Explain code in a file                    | filename, start_line, end_line |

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
| Tool count 13 → 15                            | ✅ Done | canvas-build inherits automatically (shared backend)       |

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

### ⬜ What's Next

- [ ] Add Ruby/Rust to language picker and templates
- [ ] Add live preview for non-web languages (terminal output display)
- [ ] Add project export (zip download) for non-web projects
- [ ] Extract CanvasPage monolith into smaller components (see ROADMAP.md)
- [ ] Add language-specific linting in Monaco editor
- [ ] Add multi-file project scaffolding per language (Go modules, Java packages, etc.)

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
├── archive-processing-service.js   # 8 exported tool handlers, S3 integration, ~1600 lines
├── agent-tools.js                  # +8 archive tool definitions in AVAILABLE_TOOLS array
├── agent-tools-service.js          # +8 dispatch cases + import
frontend/app/api/agent/chat-stream/
└── tool-definitions.ts             # +8 Anthropic-format archive tool definitions
```
