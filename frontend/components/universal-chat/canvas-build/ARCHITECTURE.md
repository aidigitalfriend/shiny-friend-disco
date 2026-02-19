# Canvas Build — In-Chat IDE Overlay Architecture

> In-chat canvas IDE that opens as an overlay from the Universal Chat
> Accessed via: ChatRightPanel.tsx → CanvasPage.tsx
> Backend: /api/canvas/agent-stream (SSE, 35 tools, tool-calling loop)
> Last updated: June 2025

---

## What It Is

Canvas Build is the **in-chat IDE overlay** — when a user clicks the canvas icon in `ChatRightPanel.tsx`, it opens `CanvasPage.tsx` as a side panel within the chat interface. It shares the same backend endpoints and tool-calling architecture as the standalone Canvas Studio (`canvas-app/`), but is embedded within the Universal Chat layout.

### Key Difference from Canvas Studio

| Aspect | Canvas Studio (canvas-app/) | Canvas Build (canvas-build/) |
|--------|---------------------------|------------------------------|
| Entry point | `App.tsx` (standalone Vite app) | `CanvasPage.tsx` (overlay in chat) |
| Port | 3001 | Same as frontend (3100 dev / 3000 prod) |
| Navigation | Direct URL `/canvas-app/` | Chat right panel toggle |
| State | Zustand stores | React hooks (useCanvasAgent, useEditorBridge) |
| Deployment | `npx vite preview` via PM2 | Part of Next.js build |

Both share the **same backend**: `/api/canvas/agent-stream` → 35 canvas tools → SSE streaming.

---

## Directory Layout

```
frontend/components/universal-chat/canvas-build/   # 9,582 total lines
├── CanvasMode.tsx                   # Mode selector (2 lines — re-export)
├── README.md                        # Component readme (29)
│
├── components/                      # 9 component files
│   ├── CanvasPage.tsx               # ★ Main canvas IDE (3,703 lines)
│   ├── ApprovalModal.tsx            # User approval dialog (134)
│   ├── DeployCredentialsPanel.tsx   # Deploy credential manager (360)
│   ├── DeploymentPanel.tsx          # Deployment UI (610)
│   ├── DiffViewer.tsx               # Code diff viewer (151)
│   ├── ProjectFileTree.tsx          # File tree browser (483)
│   ├── SearchPanel.tsx              # Code search panel (186)
│   ├── TerminalPanel.tsx            # Terminal output (176)
│   ├── ToastContainer.tsx           # Toast notifications (92)
│   └── deploy/                      # (empty directory — reserved)
│
├── hooks/                           # 5 hook files
│   ├── useCanvasAgent.ts            # AI agent communication hook (754)
│   ├── useCanvasProjects.ts         # Project CRUD — DB-only, no localStorage (355)
│   ├── useDeployment.ts             # Deployment management hook (357)
│   ├── useEditorBridge.ts           # Code ↔ file tree sync (825)
│   ├── useEditorStateSync.ts        # Editor state synchronization (122)
│   └── README.md                    # Hooks documentation (3)
│
└── types/                           # 2 type definition files
    ├── canvas-agent-protocol.ts     # Agent communication protocol types (616)
    └── canvas-types.ts              # Canvas data types (627)
```

---

## Component Details

### CanvasPage.tsx (3,703 lines) — Main Component

The monolith component that powers the entire in-chat IDE. Key sections:

| Section | Purpose |
|---------|---------|
| State management | ~50 useState hooks + refs for editor, files, terminal, AI |
| `handleSendMessage()` | Sends user prompt to `/api/canvas/agent-stream` via `useCanvasAgent` |
| SSE event handler | Processes streaming events (tokens, tool calls, file updates, done) |
| Editor panel | Monaco editor with file tabs, split view |
| Preview panel | Live preview via iframe/Sandpack |
| Terminal panel | Shows tool execution output |
| File tree | Project file browser with context menu |
| Deploy panel | Deployment to 5 platforms |
| Search panel | Code search across project files |
| Diff viewer | Before/after code comparison |
| Settings | Editor theme, font size, keybindings |

### Other Components

| Component | Lines | Purpose |
|-----------|------:|---------|
| DeploymentPanel.tsx | 610 | Full deployment UI — platform selection, credentials, status, logs |
| ProjectFileTree.tsx | 483 | File/folder tree with icons, context menu, drag-drop |
| DeployCredentialsPanel.tsx | 360 | Manage encrypted deploy tokens (Vercel, Railway, Netlify, Cloudflare) |
| SearchPanel.tsx | 186 | Search across all project files with regex support |
| TerminalPanel.tsx | 176 | Terminal output display with ANSI color support |
| DiffViewer.tsx | 151 | Side-by-side code diff comparison |
| ApprovalModal.tsx | 134 | User approval dialog for destructive operations |
| ToastContainer.tsx | 92 | Stacked toast notifications |

---

## Hooks

### useCanvasAgent.ts (754 lines)

AI agent communication — manages the SSE connection to `/api/canvas/agent-stream`:

```typescript
// Key exports
const {
  sendMessage,        // Send prompt to AI, returns SSE stream
  isGenerating,       // Currently streaming response
  stopGeneration,     // Abort current stream
  messages,           // Conversation history
  toolCalls,          // Active/completed tool calls
  currentFiles,       // Files from last AI response
} = useCanvasAgent(options);
```

Handles:
- SSE event parsing (token, tool_start, tool_result, files, framework, done, error)
- Tool call tracking with status (pending → running → success/error)
- Conversation history management
- Provider/model selection passthrough
- Abort controller for stream cancellation

### useCanvasProjects.ts (355 lines)

Project CRUD — **100% database-backed** (ZERO localStorage):

```typescript
// Key exports
const {
  projects,           // User's project list
  currentProject,     // Active project
  loading,
  createProject,      // POST /api/canvas-projects
  loadProject,        // GET /api/canvas-projects/:id
  saveProject,        // PUT /api/canvas-projects/:id
  deleteProject,      // DELETE /api/canvas-projects/:id
  exportProject,      // POST /api/canvas-projects/:id/export
} = useCanvasProjects(userId);
```

### useEditorBridge.ts (825 lines)

Code ↔ file tree synchronization — the core state bridge:

```typescript
// Key exports
const {
  files,              // ProjectFile[] — current file tree
  activeFile,         // Currently edited file
  code,               // Active file content string
  createFile,         // Add file to tree
  updateFile,         // Update file content
  deleteFile,         // Remove file from tree
  renameFile,         // Rename/move file
  setActiveFile,      // Switch active file
  toCode,             // Reconstruct full code from files
  fromCode,           // Parse code into file tree
  getLanguage,        // Detect Monaco language from extension
} = useEditorBridge(initialFiles);
```

### useDeployment.ts (357 lines)

Deployment management:

```typescript
// Key exports
const {
  deployments,        // Deployment history
  credentials,        // Saved deploy credentials
  deploy,             // POST /api/canvas/deploy
  getStatus,          // GET /api/canvas/deploy/:id/status
  saveCredentials,    // POST /api/canvas/credentials
  deleteCredentials,  // DELETE /api/canvas/credentials/:platform
} = useDeployment(projectId);
```

### useEditorStateSync.ts (122 lines)

Synchronizes editor state between the canvas overlay and the chat:

```typescript
// Key exports
const {
  syncState,          // Push state to parent (chat)
  onStateChange,      // Listen for state changes from parent
  getSharedState,     // Get current shared state
} = useEditorStateSync(editorBridge);
```

---

## Type System

### canvas-agent-protocol.ts (616 lines)

Defines the SSE event protocol between frontend and backend:

| Type | Purpose |
|------|---------|
| `CanvasSSEEvent` | Union type for all SSE events |
| `TokenEvent` | `{ token: string }` — streamed text chunk |
| `ToolStartEvent` | `{ tool_start: { name, input } }` — tool beginning |
| `ToolResultEvent` | `{ tool_result: { name, result, success } }` — tool completed |
| `FilesEvent` | `{ files: ProjectFile[] }` — updated file tree |
| `FrameworkEvent` | `{ framework: string }` — framework changed |
| `DoneEvent` | `{ done: true, files, framework, totalToolCalls }` — complete |
| `ErrorEvent` | `{ error: string }` — error occurred |
| `ToolCallStatus` | pending → running → success → error |
| `CanvasMessage` | Chat message with role, content, tool calls |
| `AgentStreamRequest` | Request body for `/api/canvas/agent-stream` |

### canvas-types.ts (627 lines)

Core canvas data types:

| Type | Purpose |
|------|---------|
| `ProjectFile` | `{ name, path, content, language, isDirectory }` |
| `CanvasProject` | Full project: files, settings, framework, metadata |
| `DeployCredential` | Platform credential (encrypted) |
| `Deployment` | Deployment record: URL, status, platform, logs |
| `EditorState` | Monaco editor state: theme, fontSize, keybindings |
| `CanvasFramework` | vite_react, nextjs, html, express, fastapi |
| `CanvasProjectStatus` | draft, building, deployed, error |
| `BuildResult` | Build output: success, errors, warnings, artifacts |
| `SearchResult` | Code search result: file, line, match, context |

---

## Data Flow

### User Sends a Message

```
User types in CanvasPage.tsx chat input
    ↓
handleSendMessage() calls useCanvasAgent.sendMessage()
    ↓
POST /api/canvas/agent-stream
    ├── prompt: user message
    ├── files: current ProjectFile[] from useEditorBridge
    ├── provider: selected AI provider
    ├── modelId: selected model
    ├── history: recent conversation messages
    └── sessionId: canvas session
    ↓
Backend canvas-routes.js:
    ├── Builds system prompt (CANVAS_SYSTEM_PROMPT + project context)
    ├── Passes 35 CANVAS_TOOLS definitions to LLM
    ├── Enters tool-calling loop (MAX_TOOL_ROUNDS = 10)
    ↓
LLM responds with tool_use blocks:
    ├── canvas_file_create → executeCanvasTool() → file created
    ├── canvas_file_edit → executeCanvasTool() → file updated
    ├── canvas_terminal_run → sandbox execution → output
    ├── canvas_build_validate → build check → errors/success
    └── ... (up to 10 rounds of tool calls)
    ↓
SSE events streamed to frontend:
    ├── { token: "..." }           → append to AI message
    ├── { tool_start: {...} }      → show tool running indicator
    ├── { tool_result: {...} }     → show tool result
    ├── { files: [...] }           → useEditorBridge.updateFiles()
    ├── { framework: "..." }       → update framework state
    └── { done: true, ... }        → generation complete
    ↓
CanvasPage.tsx updates:
    ├── Editor shows new/updated files
    ├── Preview reloads with new code
    ├── Terminal shows tool execution logs
    └── Chat shows AI conversation + tool call cards
```

### Project Save/Load

```
Save:
    CanvasPage.tsx → useCanvasProjects.saveProject()
    → PUT /api/canvas-projects/:id
    → backend/routes/canvas-project-routes.js
    → CanvasFileManager writes JSON to disk

Load:
    CanvasPage.tsx → useCanvasProjects.loadProject()
    → GET /api/canvas-projects/:id
    → CanvasFileManager reads JSON from disk
    → useEditorBridge receives files
    → Monaco editor renders files
```

---

## 35 Canvas Tools (same as Canvas Studio)

Defined in `backend/lib/canvas-tool-definitions.js` (997 lines), executed by `backend/lib/canvas-tool-executor.js` (1,430 lines).

| Category | Count | Tools |
|----------|------:|-------|
| **File System** | 7 | canvas_file_create, canvas_file_edit, canvas_file_delete, canvas_file_rename, canvas_file_read, canvas_file_copy, canvas_list_directory |
| **Project & Build** | 7 | canvas_terminal_run, canvas_build_validate, canvas_project_set_framework, canvas_project_add_dependency, canvas_project_set_env, canvas_search_files, canvas_deploy |
| **Archive/ZIP** | 8 | canvas_archive_core, canvas_archive_edit, canvas_archive_structure, canvas_archive_security, canvas_archive_bulk, canvas_archive_convert, canvas_archive_intelligence, canvas_archive_deploy |
| **Dev Tools** | 4 | canvas_dev_filesystem, canvas_dev_search, canvas_dev_intelligence, canvas_dev_debug |
| **Web/Frontend** | 4 | canvas_web_analyze, canvas_web_scaffold, canvas_web_optimize, canvas_web_transform |
| **Agent Intelligence** | 5 | canvas_agent_memory, canvas_agent_safety, canvas_agent_ui, canvas_agent_control, canvas_editor_select |

---

## Integration with Universal Chat

### How Canvas Build Opens

```
EnhancedChatLayout.tsx
    └── ChatRightPanel.tsx (144 lines)
        ├── Canvas toggle button (code icon)
        ├── Settings toggle button
        └── File preview toggle button
            ↓ (when canvas toggled ON)
        <CanvasPage
            agentId={selectedAgent}
            sessionId={chatSessionId}
            provider={selectedProvider}
            modelId={selectedModel}
        />
```

Canvas Build receives the agent context from the chat — same agent personality, same provider, same session. The AI continues the conversation seamlessly whether in chat mode or canvas mode.

### Shared Backend Context

Both Universal Chat and Canvas Build use the same backend infrastructure:
- Same auth middleware (`auth-middleware.js`)
- Same rate limiter (`apiLimiter` — 500 req/15min)
- Same AI providers (11 providers via `ai-canvas-provider.js`)
- Same caching layer (`cache.js`)
- Same Prisma schema (ChatCanvasFile, ChatCanvasHistory, ChatCanvasProject)

---

## Storage Policy

**ZERO localStorage** — everything is database-backed:

| Data | Hook | API Endpoint | Storage |
|------|------|-------------|---------|
| Projects | useCanvasProjects | `/api/canvas-projects` | JSON files on disk |
| Editor state | useEditorBridge | In-memory (React state) | Session only |
| Deploy credentials | useDeployment | `/api/canvas/credentials` | Prisma (AES-256-CBC encrypted) |
| Chat history | useCanvasAgent | `/api/chat/sessions` | Prisma (ChatSession + ChatMessage) |
| Canvas files | via CanvasPage | `/api/canvas-projects/:id` | JSON files on disk |

---

## Known Issues & Technical Debt

### High

1. **CanvasPage.tsx monolith** — 3,703 lines with ~50 useState hooks. Should be split into smaller components using the existing hooks.

2. **Two project storage systems** — Canvas Build uses file-based storage (`canvas-project-routes.js` → CanvasFileManager), while the Builder system uses Prisma. Projects don't share between systems.

### Medium

3. **components/deploy/ is empty** — DeploymentPanel.tsx and DeployCredentialsPanel.tsx handle everything inline. The empty `deploy/` subdirectory suggests planned but unimplemented modularization.

4. **useEditorBridge.ts is large** — 825 lines handling all file tree operations. Could be split into useFileTree (CRUD) and useCodeSync (code ↔ file conversion).

### Low

5. **CanvasMode.tsx is a stub** — 2 lines, just a re-export. The mode selection logic lives inside CanvasPage.tsx.
