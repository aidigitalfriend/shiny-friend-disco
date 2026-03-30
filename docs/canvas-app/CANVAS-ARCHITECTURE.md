# Canvas App — Architecture

> Standalone AI-Powered App Builder IDE
> Stack: React 19 + Vite 6 + Tailwind 4 + Monaco Editor + Sandpack
> Port: 3001 | Route: `/canvas-app/`
> Last updated: June 2025

---

## Overview

Canvas App is a standalone browser-based IDE (separate from the in-chat universal-canvas). Users describe an app in natural language and the AI generates full working code with live preview. Users can deploy apps to custom subdomains.

### Tool Calling Architecture

Canvas App now uses **real LLM tool calling** via the shared `/api/canvas/agent-stream` endpoint:

```
Backend defines tools  →  LLM decides which to use  →  Backend executes  →  Results sent to frontend
```

**Before (OLD — removed):**

- Frontend sent prompts to `/api/canvas/generate` or `/api/canvas/stream`
- Backend returned raw text with embedded `command` blocks
- `agentProcessor.ts` parsed text with regex to extract commands
- Frontend executed commands client-side via `editorBridge`
- No real terminal, no real build validation

**After (current):**

- Both `handleGenerate` and `handleChatMessage` POST to `/api/canvas/agent-stream`
- Backend sends tool definitions to LLM, LLM decides tool usage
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
    ├── Builds system prompt + context
    ├── Passes 13 CANVAS_TOOLS to LLM
    ├── Streams text tokens → SSE { token: "..." }
    ↓
LLM decides to call tools
    ├── canvas_file_create → executeCanvasTool()
    ├── canvas_file_edit   → executeCanvasTool()
    ├── canvas_terminal_run → sandbox execution
    ├── canvas_build_validate → real npm build
    └── ... (13 tools total, up to 10 rounds)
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
├── App.tsx                                 # Main app component (1,740 lines)
├── index.tsx                               # Entry point
├── types.ts                                # TypeScript type definitions
├── vite.config.ts                          # Vite configuration
│
├── components/
│   ├── ChatBox.tsx                         # AI conversation panel
│   ├── CodeEditor.tsx                      # Monaco editor wrapper
│   ├── CodeView.tsx                        # Code viewer (read-only)
│   ├── DeployPanel.tsx                     # Deploy to 5 platforms
│   ├── FileTree.tsx                        # Project file browser
│   ├── ImageToCode.tsx                     # Image → code conversion
│   ├── Overlay.tsx                         # Loading overlay
│   ├── PlanStatusBar.tsx                   # Subscription status
│   ├── PricingPaywall.tsx                  # Pricing gate
│   ├── Preview.tsx                         # HTML preview
│   ├── SandpackPreview.tsx                 # Live Sandpack preview
│   ├── TemplatesPanel.tsx                  # Starter templates
│   ├── VoiceInput.tsx                      # Voice → text input
│   ├── AnalyticsDrawer.tsx                 # Usage analytics
│   ├── ai/                                # AI-specific components
│   ├── billing/                            # Billing components
│   ├── deploy/                             # Deploy UI (monitoring)
│   ├── editor/                             # Editor panels (build)
│   ├── preview/                            # Preview-related
│   ├── shared/                             # Shared UI components
│   └── sidebar/                            # Sidebar panels (assets, DB, agent)
│
├── hooks/
│   ├── useAuth.ts                          # Authentication hook
│   ├── useBuild.ts                         # Build pipeline hook
│   ├── useEditor.ts                        # Editor state hook
│   ├── useProject.ts                       # Project management hook
│   ├── useSandbox.ts                       # Sandbox execution hook
│   └── useTerminal.ts                      # Terminal hook
│
├── services/
│   ├── agentService.ts                     # Agent operations API client
│   ├── assetService.ts                     # Media/asset management
│   ├── buildService.ts                     # Build pipeline + logs
│   ├── canvasAppsService.ts                # App CRUD (database)
│   ├── canvasS3FilesService.ts             # S3 file storage
│   ├── databaseService.ts                  # DB schema, queries, migrations
│   ├── deploymentService.ts                # 5-platform deployment
│   ├── editorBridge.ts                     # Code ↔ file tree sync
│   ├── gitService.ts                       # In-memory virtual git
│   ├── monitoringService.ts                # Error tracking, perf
│   ├── projectBundler.ts                   # Project bundling
│   ├── sandboxService.ts                   # Sandbox management
│   ├── speechService.ts                    # Speech recognition
│   └── terminalService.ts                  # Terminal service
│
└── stores/                                 # Zustand state stores
    ├── buildStore.ts                       # Build status, logs, errors
    ├── deployStore.ts                      # Deployment state, creds, URLs
    ├── editorStore.ts                      # Active file, cursor, content
    ├── projectStore.ts                     # Files, pages, routes, settings
    └── terminalStore.ts                    # Terminal output, commands
```

---

## Backend (Shared with Canvas Build)

Both canvas-app and universal-canvas share the same backend endpoints and tool calling infrastructure:

```
backend/
├── lib/
│   ├── canvas-tool-definitions.js          # 13 canvas tools with input_schema
│   └── canvas-tool-executor.js             # Tool execution engine (sandbox, build, etc.)
│
├── routes/
│   ├── canvas-routes.js                    # POST /api/canvas/agent-stream (tool calling)
│   ├── canvas-deploy-routes.js             # Deploy to 5 platforms
│   ├── canvas-project-routes.js            # Project CRUD
│   └── canvas-builder-routes.js            # Build operations
```

See `universal-canvas/ARCHITECTURE.md` for full tool definitions, SSE protocol, and sandbox details.

---

## State Management (Zustand)

| Store         | Manages                             |
| ------------- | ----------------------------------- |
| buildStore    | Build status, logs, errors          |
| deployStore   | Deployment state, credentials, URLs |
| editorStore   | Active file, cursor, content        |
| projectStore  | Files, pages, routes, settings      |
| terminalStore | Terminal output, commands           |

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

## Key Design Decisions

1. **Shared backend** — Canvas-app and universal-canvas both POST to `/api/canvas/agent-stream`. One set of tool definitions, one executor, one streaming endpoint.

2. **EditorBridge as file system** — Canvas-app uses `editorBridge.ts` as its in-memory file system. Tool results from the backend are applied via `editorBridge.createFile()` / `editorBridge.updateFile()`. The `toCode()` method reconstructs the single-code representation.

3. **agentProcessor.ts and anthropicService.ts deleted** — The regex command parser and direct Claude API client have been removed. Backend tool calling via `/api/canvas/agent-stream` replaces all client-side command parsing and API calls.

4. **Two generation paths, one endpoint** — Both `handleGenerate` (initial creation from templates) and `handleChatMessage` (iterative chat) now use the same `/api/canvas/agent-stream` endpoint.
