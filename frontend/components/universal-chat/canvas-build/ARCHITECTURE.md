# Canvas Build — Architecture & Structure

> Full reference for the canvas-build module and its integration with the platform.
> Last updated: February 11, 2026

---

## Canvas Build Overview

The **canvas-build** directory is the in-chat code editor overlay system. When a user requests code generation or opens the canvas from `ChatRightPanel.tsx` / `EnhancedChatLayout.tsx`, the canvas-build module renders a full IDE experience inside the chat interface — file tree, Monaco editor, diff viewer, terminal, deployment controls.

### Tool Calling Architecture

Canvas uses **real LLM tool calling** — the same pattern as the main agent chat:

```
Backend defines tools  →  LLM decides which to use  →  Backend executes  →  Results sent to frontend
```

**Before (OLD — removed):**

- Backend sent raw text with embedded `agent:xxx` blocks or JSON action blocks
- Frontend parsed text with regex to extract commands
- Frontend applied file operations client-side
- Terminal was UI-only (fake)
- Build validation checked HTML tags only

**After (current):**

- Backend sends tool definitions to LLM via API `tools` parameter
- LLM returns structured `tool_use` blocks (Anthropic) or `tool_calls` (OpenAI)
- Backend executes tools: real file CRUD, real terminal (sandboxed), real npm build
- Results streamed to frontend via SSE — frontend just renders
- Zero regex parsing on the frontend

---

## Data Flow

```
User types message in CanvasPage.tsx
    ↓
handleSendMessage() → POST /api/canvas/agent-stream
    ├── prompt: user message
    ├── files: current project files array
    ├── provider / modelId
    ├── editorContext (active file, cursor, build errors)
    └── history (recent conversation)
    ↓
canvas-routes.js /agent-stream endpoint:
    ├── Builds system prompt (CANVAS_SYSTEM_PROMPT + project context)
    ├── Passes CANVAS_TOOLS to LLM via tools parameter
    ├── Streams text tokens → SSE { token: "..." }
    ↓
LLM decides to call tools (or just responds with text)
    ↓ tool_use / tool_calls stop reason
    │
    ├── canvas_file_create → executeCanvasTool() → mutates files array
    ├── canvas_file_edit   → executeCanvasTool() → diff or replace
    ├── canvas_terminal_run → writes files to sandbox, runs command
    ├── canvas_build_validate → static analysis + real npm build
    ├── canvas_search_files → full-text search across files
    └── ... (35 tools total)
    ↓
Tool results fed back to LLM → may call more tools
    ↓ (loop up to 10 rounds)
    ↓
SSE events sent to frontend:
    ├── { token: "..." }                    ← text chunk
    ├── { tool_start: { name, input } }     ← tool starting
    ├── { tool_result: { name, result } }   ← tool completed
    ├── { files: [...] }                    ← updated project files
    ├── { framework: "..." }               ← framework changed
    └── { done: true, files: [...] }       ← stream complete
    ↓
CanvasPage.tsx SSE handler:
    ├── Renders text tokens in chat
    ├── Updates generatedFiles state from { files } events
    ├── Updates preview iframe with entry file content
    └── NO regex parsing, NO processAgentResponse()
```

---

## Directory Layout

```
frontend/components/universal-chat/canvas-build/
├── CanvasMode.tsx                          # ENTRY POINT — Canvas overlay component
│
├── components/
│   ├── CanvasPage.tsx                      # Full canvas IDE (3,494 lines — monolith)
│   ├── ApprovalModal.tsx                   # User approval dialog for AI-proposed changes
│   ├── DeployCredentialsPanel.tsx          # Deploy credential management
│   ├── DeploymentPanel.tsx                 # Deployment status, URL, build logs
│   ├── DiffViewer.tsx                      # Side-by-side diff view
│   ├── ProjectFileTree.tsx                 # File tree navigator
│   ├── SearchPanel.tsx                     # Full-text search across project files
│   ├── TerminalPanel.tsx                   # Terminal output display
│   └── ToastContainer.tsx                  # Toast notification system
│
├── data/
│   ├── canvas-templates.ts                 # AI_TEMPLATES (24), BUILTIN_TEMPLATES (4), categories
│   └── canvas-theme.ts                     # brandColors, deviceStyles, renderMarkdown, global CSS
│
├── hooks/
│   ├── useCanvasAgent.ts                   # Agent hook — file ops, build validation, deploy, auto-fix
│   │                                       # NOTE: processAgentResponse() is LEGACY — no longer called
│   ├── useCanvasProjects.ts                # Project persistence (localStorage + backend sync)
│   ├── useDeployment.ts                    # Deployment workflow (credentials, deploy, undeploy)
│   └── useEditorBridge.ts                  # Monaco editor bridge (43 tools, EditorBridgeAPI)
│
├── types/
│   ├── canvas-agent-protocol.ts            # 27 AgentBridgeAction types (legacy, used by bridge)
│   └── canvas-types.ts                     # ProjectFile, BuildInfo, DeploymentInfo, file helpers
│
├── ARCHITECTURE.md                         # This file
└── README.md                               # Canvas build README
```

---

## Backend Files

```
backend/
├── lib/
│   ├── canvas-tool-definitions.js          # 30 canvas tools with input_schema
│   │   - File: canvas_file_create/edit/delete/rename/read/copy
│   │   - Directory: canvas_list_directory
│   │   - Terminal: canvas_terminal_run (real sandbox exec)
│   │   - Build: canvas_build_validate (static + npm build)
│   │   - Project: set_framework, add_dependency, set_env
│   │   - Search: canvas_search_files
│   │   - Deploy: canvas_deploy
│   │   - Archive (8): canvas_archive_core/edit/structure/security/bulk/convert/intelligence/deploy
│   │   - Dev Tools (4): canvas_dev_filesystem/search/intelligence/debug
│   │   - Web Tools (4): canvas_web_analyze/scaffold/optimize/transform
│   │   - CANVAS_SYSTEM_PROMPT (Nova agent prompt)
│   │   - getCanvasToolsForOpenAI() / getCanvasToolsForAnthropic()
│   │
│   ├── canvas-tool-executor.js             # Tool execution engine (1,392 lines)
│   │   - executeCanvasTool(name, input, context) — 30 dispatch cases
│   │   - File ops mutate in-memory files array
│   │   - Terminal: writes to temp sandbox, exec with timeout
│   │   - Build: static analysis + real npm install/build
│   │   - archiveToolProxy() wraps archive/dev/web tools
│   │   - Security: command blocklist, file size limits
│   │   - cleanupSandbox() for temp dir cleanup
│   │
│   ├── agent-tools.js                      # 71 universal-chat tool definitions (1,896 lines)
│   │   - AVAILABLE_TOOLS array with input_schema (Anthropic format)
│   │   - getToolsForAgent(agentId) — agent-specific tool filtering
│   │   - mediaTools, coreTools, canvasTools arrays
│   │
│   ├── agent-tools-service.js              # Tool execution dispatcher (5,665 lines)
│   │   - executeToolCall(toolName, params) — routes to service handlers
│   │   - Handles all 71 tools via switch/case dispatch
│   │
│   ├── archive-processing-service.js       # ZIP/TAR/archive tools (3,497 lines)
│   │   - 8 tools: archiveCore/Edit/Structure/Security/Bulk/Convert/Intelligence/Deploy
│   │   - 47 actions total
│   │
│   ├── video-processing-service.js         # Video processing tools (2,496 lines)
│   │   - 8 tools: videoTransform/Convert/Analyze/Overlay/Filter/Audio/AI/Batch
│   │   - 42 actions total
│   │
│   ├── web-dev-tools-service.js            # Developer tools service (2,650 lines)
│   │   - 4 tools: devFilesystem/Search/Intelligence/Debug
│   │   - 26 actions total
│   │
│   ├── web-frontend-service.js             # Web & frontend tools service (2,584 lines)
│   │   - 4 tools: webAnalyze/Scaffold/Optimize/Transform
│   │   - 35 actions total
│   │
│   ├── agent-intelligence-service.js       # Agent intelligence layer (1,208 lines)
│   │   - 5 tools: agentMemory/Safety/UI/Control/EditorSelect
│   │   - ~25 actions total
│   │
│   ├── multimodal-ai-service.js            # AI image/vision services
│   ├── azure-vision-service.js             # Azure Vision OCR/analysis
│   └── agent-strict-prompts.js             # Agent personality prompts
│
├── routes/
│   ├── canvas-routes.js                    # Canvas AI endpoints
│   │   ├── POST /api/canvas/agent-stream   # Tool calling stream (SSE)
│   │   ├── POST /api/canvas/generate       # Legacy: non-streaming
│   │   ├── POST /api/canvas/stream         # Legacy: text streaming (no tools)
│   │   └── GET  /api/canvas/status         # Provider availability check
│   │
│   ├── canvas-deploy-routes.js             # Deploy to Vercel/Railway/Netlify/Cloudflare
│   ├── canvas-project-routes.js            # Project CRUD (Prisma)
│   └── canvas-builder-routes.js            # Build operations
│
├── frontend/app/api/agent/chat-stream/
│   └── tool-definitions.ts                 # 53 universal-chat tool definitions (1,492 lines)
│       - Anthropic input_schema format for streaming chat
```

---

## Tool Definitions Reference

30 canvas tools defined in `canvas-tool-definitions.js`:

### File & Project Tools (15)

| Tool                            | Description                            | Key Parameters                     |
| ------------------------------- | -------------------------------------- | ---------------------------------- |
| `canvas_file_create`            | Create or overwrite a file             | `path`, `content`, `language`      |
| `canvas_file_edit`              | Edit file (full replace or diff hunks) | `path`, `content` or `diff[]`      |
| `canvas_file_delete`            | Delete a file                          | `path`                             |
| `canvas_file_rename`            | Rename or move a file                  | `from`, `to`                       |
| `canvas_file_read`              | Read file content                      | `path`                             |
| `canvas_file_copy`              | Copy/duplicate a file                  | `source`, `destination`            |
| `canvas_list_directory`         | List files & folders                   | `path`, `recursive`                |
| `canvas_terminal_run`           | Execute shell command in sandbox       | `command`, `cwd`, `timeout`        |
| `canvas_build_validate`         | Validate build (static + real npm)     | `framework`                        |
| `canvas_project_set_framework`  | Set project framework                  | `framework` (8 options)            |
| `canvas_project_add_dependency` | Add npm packages                       | `packages[]`, `dev`                |
| `canvas_project_set_env`        | Set environment variables              | `vars: {}`                         |
| `canvas_search_files`           | Full-text search in files              | `query`, `regex`, `includePattern` |
| `canvas_deploy`                 | Deploy to hosting provider             | `provider`, `projectName`          |

### Archive / ZIP Tools (8)

| Tool                          | Description                          | Key Actions                                                       |
| ----------------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| `canvas_archive_core`         | Create, extract, list, info archives | `create`, `extract`, `list`, `info`, `download`, `preview`        |
| `canvas_archive_edit`         | Smart-edit archives in place         | `add_files`, `remove_files`, `replace_file`, `rename`, `patch`    |
| `canvas_archive_structure`    | Analyze, validate, compare structure | `tree`, `validate`, `compare`, `find`, `stats`                    |
| `canvas_archive_security`     | Security scanning & sanitization     | `scan`, `sanitize`, `check_signatures`, `quarantine`              |
| `canvas_archive_bulk`         | Batch operations on archives         | `batch_create`, `batch_extract`, `merge`, `split`, `batch_rename` |
| `canvas_archive_convert`      | Convert between archive formats      | `convert`, `recompress`, `stream_convert`                         |
| `canvas_archive_intelligence` | AI-powered archive analysis          | `summarize`, `search_content`, `detect_project`, `flag_secrets`   |
| `canvas_archive_deploy`       | Package builds for deployment        | `package_build`, `prepare_deploy`, `inject_env`, `version_tag`    |

### Developer Tools (4)

| Tool                      | Description                     | Key Actions                                                                                                                   |
| ------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `canvas_dev_filesystem`   | Project filesystem intelligence | `project_tree`, `file_exists`, `file_stats`, `diff_files`, `find_duplicates`, `disk_usage`                                    |
| `canvas_dev_search`       | Advanced code search & replace  | `grep`, `find_by_name`, `find_by_content`, `regex_search`, `replace_in_files`                                                 |
| `canvas_dev_intelligence` | Code intelligence & analysis    | `get_symbols`, `find_references`, `go_to_definition`, `detect_language`, `analyze_imports`, `detect_framework`, `get_outline` |
| `canvas_dev_debug`        | Debugging & code quality tools  | `parse_error`, `analyze_stacktrace`, `lint_check`, `dependency_audit`, `dead_code`, `todos_scan`, `env_check`                 |

### Web & Frontend Tools (4)

| Tool                   | Description                    | Key Actions                                                                                                                   |
| ---------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `canvas_web_analyze`   | Web analysis & auditing        | `html_validate`, `css_analyze`, `accessibility_audit`, `responsive_audit`, `seo_audit`, `performance_audit`, `bundle_analyze` |
| `canvas_web_scaffold`  | Generate web scaffolding       | `component`, `route`, `form`, `auth_flow`, `state_store`, `api_client`, `hook`, `context`                                     |
| `canvas_web_optimize`  | SEO & performance optimization | `meta_tags`, `sitemap`, `robots_txt`, `manifest`, `service_worker`, `caching_strategy`                                        |
| `canvas_web_transform` | Frontend feature transforms    | `tailwind_config`, `dark_mode`, `pwa_setup`, `responsive_wrapper`, `animation`                                                |

#### Agent Intelligence (5 tools)

| Tool                   | Description                         | Key Actions                                                                             |
| ---------------------- | ----------------------------------- | --------------------------------------------------------------------------------------- |
| `canvas_agent_memory`  | Persistent agent memory             | `save`, `get`, `clear`, `stats`, `search`                                               |
| `canvas_agent_safety`  | Permission & safety checks          | `request_approval`, `check_permission`, `validate_action`, `audit_log`                  |
| `canvas_agent_ui`      | UI notifications & user interaction | `show_message`, `show_warning`, `show_error`, `ask_user`, `show_toast`, `show_progress` |
| `canvas_agent_control` | Agent mode & task control           | `set_mode`, `get_state`, `cancel_task`, `plan_task`, `delegate_task`, `set_context`     |
| `canvas_editor_select` | Editor selection & cursor           | `get_selection`, `insert_at_cursor`, `replace_selection`, `get_cursor_position`         |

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

## Terminal Sandbox

When `canvas_terminal_run` is called:

1. All project files written to temp directory (`/tmp/canvas-sandbox-*`)
2. Command executes via `/bin/bash` with timeout (30s default)
3. Dangerous commands blocked (`isBlockedCommand()`) — rm -rf, sudo, fork bombs, etc.
4. If command modifies files (npm install, etc.), files read back into project
5. Sandbox cleaned up after the conversation stream ends

---

## Build Validation

When `canvas_build_validate` is called:

1. **Static analysis** — JSON syntax, HTML structure, JS/TS brace matching, CSS validity
2. **Cross-reference checks** — import paths resolve, HTML src/href references valid
3. **Framework checks** — entry points and package.json validated per framework
4. **Real build** (Node projects) — writes to sandbox → `npm install` → `npm run build` → captures errors

---

## Provider Support

| Provider  | Tool Calling          | Streaming               |
| --------- | --------------------- | ----------------------- |
| Anthropic | ✅ `tool_use` blocks  | ✅ content_block events |
| OpenAI    | ✅ `function` calling | ✅ stream chunks        |
| Groq      | ✅ via OpenAI compat  | ✅                      |
| Cerebras  | ✅ via OpenAI compat  | ✅                      |
| Mistral   | ✅ via OpenAI compat  | ✅                      |
| xAI       | ✅ via OpenAI compat  | ✅                      |
| Gemini    | ❌ text fallback      | ✅                      |

---

## Database Model

```
ChatCanvasProject (Prisma):
├── id          String @id @default(uuid())
├── sessionId   String
├── userId      String?
├── name        String
├── description String?
├── files       Json?   @default("[]")    ← project files as JSON array
├── settings    Json?   @default("{}")
├── createdAt   DateTime
└── updatedAt   DateTime
```

---

## CanvasPage Monolith — Extraction Plan

`CanvasPage.tsx` is 3,494 lines. Extraction status:

| Section              | Lines | Status                                    |
| -------------------- | ----- | ----------------------------------------- |
| Template data        | ~740  | ✅ Extracted → `data/canvas-templates.ts` |
| Theme constants      | ~100  | ✅ Extracted → `data/canvas-theme.ts`     |
| Left Toolbar         | ~310  | ⬜ Planned                                |
| Chat Panel           | ~400  | ⬜ Planned                                |
| Center Panel         | ~500  | ⬜ Planned                                |
| Editor/Preview Panel | ~270  | ⬜ Planned                                |
| Status Bar + Toasts  | ~60   | ⬜ Planned                                |

---

## Multi-Language Support

Canvas-build supports **25 file languages** across all layers — types, icons, Monaco editor mapping, diff viewer, and AI templates.

### Supported FileLanguage Values (`canvas-types.ts`)

| Language     | Extensions                            | Monaco ID    | Icon |
| ------------ | ------------------------------------- | ------------ | ---- |
| `html`       | `.html`, `.htm`                       | `html`       | 🌐   |
| `css`        | `.css`                                | `css`        | 🎨   |
| `javascript` | `.js`, `.mjs`                         | `javascript` | 📜   |
| `typescript` | `.ts`                                 | `typescript` | 🔷   |
| `tsx`        | `.tsx`                                | `typescript` | ⚛️   |
| `jsx`        | `.jsx`                                | `javascript` | ⚛️   |
| `json`       | `.json`                               | `json`       | 📋   |
| `markdown`   | `.md`, `.mdx`                         | `markdown`   | 📝   |
| `python`     | `.py`                                 | `python`     | 🐍   |
| `go`         | `.go`                                 | `go`         | 🐹   |
| `java`       | `.java`                               | `java`       | ☕   |
| `php`        | `.php`                                | `php`        | 🐘   |
| `shell`      | `.sh`, `.bash`, `.zsh`                | `shell`      | 🖥️   |
| `c`          | `.c`, `.h`                            | `c`          | ⚙️   |
| `cpp`        | `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hxx` | `cpp`        | ⚙️   |
| `ruby`       | `.rb`                                 | `ruby`       | 💎   |
| `rust`       | `.rs`                                 | `rust`       | 🦀   |
| `sql`        | `.sql`                                | `sql`        | 🗃️   |
| `yaml`       | `.yaml`, `.yml`                       | `yaml`       | ⚙️   |
| `toml`       | `.toml`                               | `toml`       | ⚙️   |
| `env`        | `.env`                                | `plaintext`  | 🔒   |
| `svg`        | `.svg`                                | `xml`        | 🖼️   |
| `xml`        | `.xml`                                | `xml`        | 📄   |
| `graphql`    | `.graphql`, `.gql`                    | `graphql`    | ◈    |
| `plaintext`  | `.txt`                                | `plaintext`  | 📄   |

### Language Support Stack

```
FileLanguage type (canvas-types.ts)
    ↓
FILE_LANGUAGE_MAP       → extension → FileLanguage mapping (37 extensions)
FILE_ICONS              → FileLanguage → emoji icon (25 entries)
getFileLanguage()       → filename → FileLanguage (via extension lookup)
getMonacoLanguage()     → FileLanguage → Monaco editor language ID
    ↓
DiffViewer.tsx          → getLanguageFromPath() for syntax highlighting
ProjectFileTree.tsx     → FILE_ICONS for file tree display
CanvasPage.tsx          → getMonacoLanguage() for editor highlighting
```

### AI Templates by Language (`canvas-templates.ts`)

| Category   | Templates                               |
| ---------- | --------------------------------------- |
| Landing    | SaaS Landing, Portfolio                 |
| Dashboard  | Analytics Dashboard, Admin Panel        |
| E-commerce | E-commerce Store, Product Page          |
| Components | Login Form, Pricing Table, Contact Form |
| Creative   | Blog Layout, Event Page, Restaurant     |
| Python     | Python CLI Tool, Python REST API        |
| Go         | Go HTTP Server, Go CLI App              |
| Java       | Java Console App, Java Spring API       |
| PHP        | PHP Web App                             |
| Bash       | Bash Script Suite                       |
| C/C++      | C Data Structures, C++ OOP Project      |
| SQL        | SQL Database Schema                     |
| TypeScript | TypeScript Node API                     |

### Backend Language Support

The `CANVAS_SYSTEM_PROMPT` in `canvas-tool-definitions.js` is multi-language aware — it instructs the LLM to use the correct language, file extensions, build tools, and idioms based on the user's request. The `canvas_file_create` tool accepts all 25 language values. The `canvas_terminal_run` tool executes real commands in a sandbox, supporting:

- **Node.js** — `node file.js`, `npx tsx file.ts`, `npm install/build`
- **Python** — `python3 file.py`, `pip install`
- **Go** — `go run`, `go build`, `go test`
- **Java** — `javac`, `java`, `mvn`
- **PHP** — `php file.php`
- **Bash** — `bash script.sh`, `chmod +x`
- **C/C++** — `gcc`, `g++`, `make`
- **Rust** — `cargo build`, `cargo run`

---

## Key Design Decisions

1. **Backend tool execution** — The LLM runs real commands, validates builds, and searches files server-side. No more client-side regex parsing of AI text.

2. **Legacy endpoints preserved** — `/generate` and `/stream` still mounted for backward compatibility. Will be removed once all frontends are migrated.

3. **10-round tool loop** — Complex tasks (e.g., "create a React app with routing and tests") require chained tool calls. 10 rounds is generous but bounded.

4. **Sandbox temp dirs** — Canvas project files live in-memory as JSON. For terminal execution and build validation, they're written to a temp dir, executed, then read back.

5. **Same pattern as main chat** — Tool definitions follow the exact format from `agent/chat-stream/tool-definitions.ts`. The streaming loop mirrors `agent/chat-stream/route.ts`.

---

## Implementation Progress

### ✅ Phase 1 — Tool Calling Refactor (Complete)

| What                                                         | Status  | Details                                                        |
| ------------------------------------------------------------ | ------- | -------------------------------------------------------------- |
| Backend `canvas-tool-definitions.js`                         | ✅ Done | 15 tools with `input_schema` (Anthropic format)                |
| Backend `canvas-tool-executor.js`                            | ✅ Done | `executeCanvasTool()` — file CRUD, sandbox terminal, npm build |
| Backend `canvas-routes.js /agent-stream`                     | ✅ Done | SSE streaming with tool calling loop (10 rounds max)           |
| `CANVAS_SYSTEM_PROMPT`                                       | ✅ Done | Multi-language aware system prompt                             |
| `getCanvasToolsForOpenAI()` / `getCanvasToolsForAnthropic()` | ✅ Done | Provider-specific tool format adapters                         |
| Frontend `CanvasPage.tsx` → `/api/canvas/agent-stream`       | ✅ Done | Was: regex parsing of backend text                             |
| `processAgentResponse()` in `useCanvasAgent.ts`              | ✅ Dead | Legacy — no longer called                                      |

### ✅ Phase 2 — Multi-Language Support (Complete)

| What                                               | Status  | Details                                                                   |
| -------------------------------------------------- | ------- | ------------------------------------------------------------------------- |
| `FileLanguage` type — 25 languages                 | ✅ Done | Added go, java, php, shell, c, cpp, ruby, rust                            |
| `FILE_LANGUAGE_MAP` — 37 extensions                | ✅ Done | Added .go/.java/.php/.sh/.bash/.zsh/.c/.h/.cpp/.cc/.cxx/.hpp/.hxx/.rb/.rs |
| `FILE_ICONS` — 25 entries                          | ✅ Done | Icons for all new languages                                               |
| `getMonacoLanguage()` — 25 mappings                | ✅ Done | Monaco editor language IDs for all                                        |
| `DiffViewer.tsx getLanguageFromPath()`             | ✅ Done | Added all missing extensions                                              |
| `canvas-templates.ts` — 24 AI templates            | ✅ Done | Added 12 non-web templates (Python, Go, Java, PHP, Bash, C, C++, SQL, TS) |
| Backend `canvas_file_create` language enum         | ✅ Done | Expanded to accept all 25 values                                          |
| Backend `canvas-tool-executor.js detectLanguage()` | ✅ Done | Handles .c/.cpp/.cc/.cxx/.h/.hpp/.hxx                                     |
| Backend `CANVAS_SYSTEM_PROMPT`                     | ✅ Done | Rewritten to be multi-language (not HTML-only)                            |

### ✅ Phase 3 — File/Folder Tools (Complete)

| What                                                     | Status  | Details                                            |
| -------------------------------------------------------- | ------- | -------------------------------------------------- |
| `canvas_file_copy` tool definition + executor added      | ✅ Done | source + destination, in-memory file duplication   |
| `canvas_list_directory` tool definition + executor added | ✅ Done | path + recursive, lists files & inferred folders   |
| `CANVAS_SYSTEM_PROMPT` updated                           | ✅ Done | Mentions copy + directory listing capabilities     |
| Tool count 13 → 15                                       | ✅ Done | Shared backend — canvas-app inherits automatically |

### ✅ Phase 4 — AI Video Editor (Complete)

| What                                           | Status  | Details                                                                                     |
| ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `video-processing-service.js` (2,496 lines)    | ✅ Done | 8 tools, 42 actions — transform/convert/analyze/overlay/filter/audio/ai/batch               |
| `agent-tools.js` — 8 video tool definitions    | ✅ Done | Full parameter schemas with enums for formats, codecs, presets                              |
| `agent-tools-service.js` — 8 dispatch cases    | ✅ Done | Routes to video-processing-service functions                                                |
| `tool-definitions.ts` — 8 frontend definitions | ✅ Done | Anthropic `input_schema` format, all enums/descriptions                                     |
| Canvas-app Video Editor UI                     | ✅ Done | `VideoEditorPanel.tsx`, `videoEditorService.ts`, `videoEditorStore.ts`, `useVideoEditor.ts` |
| 14 video presets + 33 AI suggestions           | ✅ Done | Social media, cinema, streaming presets; context-aware AI suggestions                       |

### ✅ Phase 5 — ZIP/Archive Handling (Complete)

| What                                            | Status  | Details                                                                             |
| ----------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `archive-processing-service.js` (3,497 lines)   | ✅ Done | 8 tools, 47 actions — core/edit/structure/security/bulk/convert/intelligence/deploy |
| `agent-tools.js` — 8 archive tool definitions   | ✅ Done | Full parameter schemas for all archive operations                                   |
| `agent-tools-service.js` — 8 dispatch cases     | ✅ Done | Routes to archive-processing-service functions                                      |
| `tool-definitions.ts` — 8 frontend definitions  | ✅ Done | Anthropic `input_schema` format                                                     |
| `canvas-tool-definitions.js` — 8 canvas defs    | ✅ Done | `canvas_archive_*` tools added to canvas pipeline                                   |
| `canvas-tool-executor.js` — 8 dispatch cases    | ✅ Done | Uses `archiveToolProxy()` for in-memory integration                                 |
| Tool count 15 → 23 (canvas), 37 → 45 (frontend) | ✅ Done | All 3 apps wired: universal-chat, canvas, frontend                                  |

### ✅ Phase 6 — Web Dev + Frontend Tools (Complete)

| What                                            | Status  | Details                                                                                                |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `web-dev-tools-service.js` (2,650 lines)        | ✅ Done | 4 tools, 26 actions — dev_filesystem/search/intelligence/debug                                         |
| `web-frontend-service.js` (2,584 lines)         | ✅ Done | 4 tools, ~35 actions — web_analyze/scaffold/optimize/transform                                         |
| 10 component templates                          | ✅ Done | react_functional, react_with_state, nextjs_page/layout/loading/error/api_route, hook, zustand, context |
| 10 A11Y (WCAG) + 10 SEO rules                   | ✅ Done | Automated accessibility and SEO analysis                                                               |
| `agent-tools.js` — 8 tool definitions           | ✅ Done | Full parameter schemas for all dev + web operations                                                    |
| `agent-tools-service.js` — 8 dispatch cases     | ✅ Done | Routes to both service files                                                                           |
| `tool-definitions.ts` — 8 frontend definitions  | ✅ Done | Anthropic `input_schema` format                                                                        |
| `canvas-tool-definitions.js` — 8 canvas defs    | ✅ Done | `canvas_dev_*` + `canvas_web_*` tools added                                                            |
| `canvas-tool-executor.js` — 8 dispatch cases    | ✅ Done | Uses `archiveToolProxy()` pattern for proxy execution                                                  |
| Tool count 23 → 30 (canvas), 45 → 53 (frontend) | ✅ Done | All 3 apps wired: universal-chat, canvas, frontend                                                     |

### ✅ Phase 7 — Agent Intelligence Layer (Complete)

| What                                                  | Status  | Details                                                                                   |
| ----------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| `agent-intelligence-service.js` (1,208 lines)         | ✅ Done | 5 tools, ~25 actions — memory/safety/UI/control/editor                                    |
| `agent_memory` tool                                   | ✅ Done | save, get, clear, stats, search — persistent DB-backed memory                             |
| `agent_safety` tool                                   | ✅ Done | request_approval, check_permission, validate_action, audit_log — destructive action guard |
| `agent_ui` tool                                       | ✅ Done | show_message/warning/error, ask_user, show_toast, show_progress — structured UI events    |
| `agent_control` tool                                  | ✅ Done | set_mode (chat/dev/review/plan/safe), get_state, cancel/plan/delegate_task, set_context   |
| `editor_select` tool                                  | ✅ Done | get_selection, insert_at_cursor, replace_selection, get_cursor_position                   |
| 5 agent modes defined                                 | ✅ Done | chat, dev, review, plan, safe — each with allowed tools + restrictions                    |
| Destructive action registry                           | ✅ Done | 12 actions (delete_file, drop_database, rm_rf, git_force_push, deploy_production, etc.)   |
| `agent-tools.js` — 5 tool definitions + mediaTools    | ✅ Done | Full parameter schemas with enums                                                         |
| `agent-tools-service.js` — 5 dispatch cases + import  | ✅ Done | Routes to agent-intelligence-service functions                                            |
| `tool-definitions.ts` — 5 frontend definitions        | ✅ Done | Anthropic `input_schema` format                                                           |
| `canvas-tool-definitions.js` — 5 canvas defs + prompt | ✅ Done | `canvas_agent_*` + `canvas_editor_select` tools added                                     |
| `canvas-tool-executor.js` — 5 dispatch cases + import | ✅ Done | Uses `archiveToolProxy()` pattern                                                         |
| Tool count 30 → 35 (canvas), 53 → 58 (frontend)       | ✅ Done | All 3 apps wired: universal-chat, canvas, frontend                                        |

### ⬜ What's Next

- [ ] Extract CanvasPage.tsx monolith (~3,494 lines) into sub-components:
  - [ ] Left Toolbar (~310 lines)
  - [ ] Chat Panel (~400 lines)
  - [ ] Center Panel (~500 lines)
  - [ ] Editor/Preview Panel (~270 lines)
  - [ ] Status Bar + Toasts (~60 lines)
- [ ] Remove `processAgentResponse()` dead code from `useCanvasAgent.ts`
- [ ] Remove legacy `canvas-agent-protocol.ts` (27 AgentBridgeAction types — dead)
- [ ] Remove legacy endpoints `/api/canvas/generate` and `/api/canvas/stream`
- [ ] Add terminal panel live output (currently shows after command completes)
- [ ] Phase 7 — Audio/Music processing tools (wiring exists, service TBD)
- [ ] Phase 8 — Image/Graphics processing tools (wiring exists, service TBD)
