# Canvas Build — In-Chat IDE Overlay Architecture

> In-chat canvas IDE that opens as an overlay from the Universal Chat
> Accessed via: ChatRightPanel.tsx → CanvasPage.tsx
> Backend: /api/canvas/agent-stream (SSE, 201 tools, tool-calling loop)
> Last updated: February 2026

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

Both share the **same backend**: `/api/canvas/agent-stream` → 201 canvas tools (35 native + 153 direct-import + 13 delegated image) → SSE streaming.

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
| `CanvasBuildProject` | Dedicated table: files, chatHistory, metadata (native columns) |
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

## 201 Canvas Tools (same as Canvas Studio)

Defined in `backend/lib/canvas-tool-definitions.js` (~3,770 lines), executed by `backend/lib/canvas-tool-executor.js` (~2,260 lines).

35 **native canvas tools** execute directly in the canvas-tool-executor. 153 **direct-import tools** (10 file + 4 dev + 3 web + 6 database + 10 API + 8 AI/ML + 9 security + 5 agent + 8 markdown + 8 analytics + 8 workflow + 8 knowledge-graph + 9 growth-&-marketing + 8 collaboration-&-team + 9 AI-orchestration + 8 data-science-&-ML + 10 geospatial + 11 cloud + 11 advanced-security) call implementations from `agent-tools-service.js` and `agent-intelligence-service.js` with positional args. 13 **delegated image tools** are forwarded to `agent-tools-service.js` via `executeToolCall()`.

| Category | Count | Tools |
|----------|------:|-------|
| **File System** | 17 | canvas_file_create, canvas_file_edit, canvas_file_delete, canvas_file_rename, canvas_file_read, canvas_file_copy, canvas_list_directory, canvas_write_file, canvas_create_folder, canvas_list_folders, canvas_file_exists, canvas_get_project_tree, canvas_move_file, canvas_zip_files, canvas_unzip_files, canvas_file_watch, canvas_sync_files |
| **Content & Markdown** | 8 | canvas_markdown_convert, canvas_markdown_validate, canvas_markdown_generate, canvas_markdown_toc, canvas_markdown_format, canvas_markdown_merge, canvas_markdown_extract, canvas_markdown_slides |
| **Project & Build** | 7 | canvas_terminal_run, canvas_build_validate, canvas_project_set_framework, canvas_project_add_dependency, canvas_project_set_env, canvas_search_files, canvas_deploy |
| **Archive/ZIP** | 8 | canvas_archive_core, canvas_archive_edit, canvas_archive_structure, canvas_archive_security, canvas_archive_bulk, canvas_archive_convert, canvas_archive_intelligence, canvas_archive_deploy |
| **Dev Tools** | 8 | canvas_dev_filesystem, canvas_dev_search, canvas_dev_intelligence, canvas_dev_debug, canvas_dev_test, canvas_dev_git, canvas_dev_npm, canvas_dev_docker |
| **Web/Frontend** | 7 | canvas_web_analyze, canvas_web_scaffold, canvas_web_optimize, canvas_web_transform, canvas_web_screenshot, canvas_web_lighthouse, canvas_web_scrape |
| **Database** | 6 | canvas_db_query, canvas_db_schema, canvas_db_backup, canvas_db_migrate, canvas_db_analyze, canvas_db_connect |
| **API & Integrations** | 10 | canvas_api_request, canvas_api_mock, canvas_api_document, canvas_api_test, canvas_api_transform, canvas_webhook_listen, canvas_sdk_generate, canvas_api_validate, canvas_api_proxy, canvas_api_diff |
| **AI & ML** | 8 | canvas_llm_chat, canvas_llm_embed, canvas_llm_finetune, canvas_ml_train, canvas_ml_predict, canvas_llm_analyze, canvas_llm_moderate, canvas_ml_pipeline |
| **Security** | 9 | canvas_crypto_hash, canvas_crypto_encrypt, canvas_crypto_sign, canvas_scan_secrets, canvas_scan_malware, canvas_auth_generate, canvas_scan_dependency, canvas_password_audit, canvas_ssl_inspect |
| **Agent Intelligence** | 10 | canvas_agent_memory, canvas_agent_safety, canvas_agent_ui, canvas_agent_control, canvas_editor_select, canvas_save_context, canvas_recall_context, canvas_agent_workflow, canvas_agent_delegate, canvas_agent_metrics |
| **Analytics & Monitoring** | 8 | canvas_analytics_track, canvas_analytics_dashboard, canvas_log_parse, canvas_monitor_health, canvas_telemetry_send, canvas_analytics_export, canvas_log_aggregate, canvas_metrics_collect |
| **Workflow & Automation** | 8 | canvas_workflow_create, canvas_workflow_execute, canvas_workflow_schedule, canvas_workflow_visualize, canvas_workflow_optimize, canvas_workflow_template, canvas_workflow_history, canvas_workflow_validate |
| **Knowledge Graph** | 8 | canvas_kg_create, canvas_kg_query, canvas_kg_visualize, canvas_kg_merge, canvas_kg_reason, canvas_kg_import, canvas_kg_export, canvas_kg_stats |
| **Growth & Marketing** | 9 | canvas_growth_analyze, canvas_pricing_simulate, canvas_ab_test_run, canvas_ab_test_analyze, canvas_lead_enrich, canvas_campaign_generate, canvas_cohort_analyze, canvas_funnel_optimize, canvas_attribution_model |
| **Collaboration & Team** | 8 | canvas_team_invite, canvas_role_assign, canvas_comment_thread, canvas_task_assign, canvas_approval_flow, canvas_activity_log, canvas_access_audit, canvas_notify_team |
| **AI Orchestration** | 9 | canvas_llm_router, canvas_llm_cost_optimize, canvas_llm_guardrail, canvas_llm_evaluate, canvas_agent_spawn, canvas_agent_reflect, canvas_llm_fallback, canvas_llm_cache, canvas_agent_handoff |
| **Data Science & ML** | 8 | canvas_data_profile, canvas_data_clean, canvas_data_visualize, canvas_feature_engineer, canvas_model_compare, canvas_data_transform, canvas_data_pipeline, canvas_model_explain |
| **Geospatial** | 10 | canvas_geo_geocode, canvas_geo_route, canvas_geo_distance, canvas_geo_fence, canvas_geo_search, canvas_geo_timezone, canvas_geo_elevation, canvas_geo_ip, canvas_geo_cluster, canvas_geo_transform |
| **Cloud & Infrastructure** | 11 | canvas_cloud_deploy, canvas_cloud_scale, canvas_cloud_logs, canvas_cloud_secrets, canvas_cloud_cost, canvas_cloud_storage, canvas_cloud_dns, canvas_cloud_monitor, canvas_cloud_network, canvas_cloud_container, canvas_cloud_iam |
| **Advanced Security** | 11 | canvas_scan_vulnerabilities, canvas_policy_enforce, canvas_threat_model, canvas_incident_response, canvas_pentest_recon, canvas_waf_manage, canvas_siem_query, canvas_zero_trust, canvas_container_security, canvas_api_security, canvas_supply_chain |
| **Image Processing** *(delegated)* | 13 | image_create, image_transform, image_convert, image_compose, image_filter, image_analyze, image_batch, image_background, image_face, image_ai, image_export, image_ocr, generate_image |

### Delegated Tools Pattern

The 13 image tools are defined in `CANVAS_TOOLS` alongside native canvas tools, but at execution time the `default:` case in `executeCanvasTool()` checks a `DELEGATED_AGENT_TOOLS` Set. If the tool name matches, it calls `executeToolCall()` from `agent-tools-service.js` instead of running canvas-specific logic. This lets the canvas agent generate, transform, and analyze images using the same implementations as the universal chat agent.

The 4 new dev tools (`canvas_dev_test`, `canvas_dev_git`, `canvas_dev_npm`, `canvas_dev_docker`), 3 new web tools (`canvas_web_screenshot`, `canvas_web_lighthouse`, `canvas_web_scrape`), 6 database tools (`canvas_db_query`, `canvas_db_schema`, `canvas_db_backup`, `canvas_db_migrate`, `canvas_db_analyze`, `canvas_db_connect`), 10 API tools (`canvas_api_request`, `canvas_api_mock`, `canvas_api_document`, `canvas_api_test`, `canvas_api_transform`, `canvas_webhook_listen`, `canvas_sdk_generate`, `canvas_api_validate`, `canvas_api_proxy`, `canvas_api_diff`), 8 AI/ML tools (`canvas_llm_chat`, `canvas_llm_embed`, `canvas_llm_finetune`, `canvas_ml_train`, `canvas_ml_predict`, `canvas_llm_analyze`, `canvas_llm_moderate`, `canvas_ml_pipeline`), 9 security tools (`canvas_crypto_hash`, `canvas_crypto_encrypt`, `canvas_crypto_sign`, `canvas_scan_secrets`, `canvas_scan_malware`, `canvas_auth_generate`, `canvas_scan_dependency`, `canvas_password_audit`, `canvas_ssl_inspect`), 5 agent intelligence tools (`canvas_save_context`, `canvas_recall_context`, `canvas_agent_workflow`, `canvas_agent_delegate`, `canvas_agent_metrics`), 10 extended file tools (`canvas_write_file`, `canvas_create_folder`, `canvas_list_folders`, `canvas_file_exists`, `canvas_get_project_tree`, `canvas_move_file`, `canvas_zip_files`, `canvas_unzip_files`, `canvas_file_watch`, `canvas_sync_files`), 8 markdown tools (`canvas_markdown_convert`, `canvas_markdown_validate`, `canvas_markdown_generate`, `canvas_markdown_toc`, `canvas_markdown_format`, `canvas_markdown_merge`, `canvas_markdown_extract`, `canvas_markdown_slides`), 8 analytics/monitoring tools (`canvas_analytics_track`, `canvas_analytics_dashboard`, `canvas_log_parse`, `canvas_monitor_health`, `canvas_telemetry_send`, `canvas_analytics_export`, `canvas_log_aggregate`, `canvas_metrics_collect`), 8 workflow/automation tools (`canvas_workflow_create`, `canvas_workflow_execute`, `canvas_workflow_schedule`, `canvas_workflow_visualize`, `canvas_workflow_optimize`, `canvas_workflow_template`, `canvas_workflow_history`, `canvas_workflow_validate`), 8 knowledge-graph tools (`canvas_kg_create`, `canvas_kg_query`, `canvas_kg_visualize`, `canvas_kg_merge`, `canvas_kg_reason`, `canvas_kg_import`, `canvas_kg_export`, `canvas_kg_stats`), and 9 growth-&-marketing tools (`canvas_growth_analyze`, `canvas_pricing_simulate`, `canvas_ab_test_run`, `canvas_ab_test_analyze`, `canvas_lead_enrich`, `canvas_campaign_generate`, `canvas_cohort_analyze`, `canvas_funnel_optimize`, `canvas_attribution_model`), and 8 collaboration-&-team tools (`canvas_team_invite`, `canvas_role_assign`, `canvas_comment_thread`, `canvas_task_assign`, `canvas_approval_flow`, `canvas_activity_log`, `canvas_access_audit`, `canvas_notify_team`), 9 AI-orchestration tools (`canvas_llm_router`, `canvas_llm_cost_optimize`, `canvas_llm_guardrail`, `canvas_llm_evaluate`, `canvas_agent_spawn`, `canvas_agent_reflect`, `canvas_llm_fallback`, `canvas_llm_cache`, `canvas_agent_handoff`), 8 data-science-&-ML tools (`canvas_data_profile`, `canvas_data_clean`, `canvas_data_visualize`, `canvas_feature_engineer`, `canvas_model_compare`, `canvas_data_transform`, `canvas_data_pipeline`, `canvas_model_explain`), 10 geospatial tools (`canvas_geo_geocode`, `canvas_geo_route`, `canvas_geo_distance`, `canvas_geo_fence`, `canvas_geo_search`, `canvas_geo_timezone`, `canvas_geo_elevation`, `canvas_geo_ip`, `canvas_geo_cluster`, `canvas_geo_transform`), 11 cloud-&-infrastructure tools (`canvas_cloud_deploy`, `canvas_cloud_scale`, `canvas_cloud_logs`, `canvas_cloud_secrets`, `canvas_cloud_cost`, `canvas_cloud_storage`, `canvas_cloud_dns`, `canvas_cloud_monitor`, `canvas_cloud_network`, `canvas_cloud_container`, `canvas_cloud_iam`), and 11 advanced-security tools (`canvas_scan_vulnerabilities`, `canvas_policy_enforce`, `canvas_threat_model`, `canvas_incident_response`, `canvas_pentest_recon`, `canvas_waf_manage`, `canvas_siem_query`, `canvas_zero_trust`, `canvas_container_security`, `canvas_api_security`, `canvas_supply_chain`) use a direct-import pattern — they import the functions from `agent-tools-service.js` and `agent-intelligence-service.js` and call them with positional arguments in dedicated switch cases, wrapping results in the standard `{ result, files }` shape.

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
- **Separate database tables**: canvas-build uses `canvas_build_projects` (CanvasBuildProject), canvas-app uses `canvas_projects` (CanvasProject)

---

## Storage Policy

**ZERO localStorage** — everything is database-backed:

| Data | Hook | API Endpoint | Storage |
|------|------|-------------|---------|
| Projects | useCanvasProjects | `/api/canvas-projects` | Prisma `CanvasBuildProject` (`canvas_build_projects` table) |
| Editor state | useEditorBridge | In-memory (React state) | Session only |
| Deploy credentials | useDeployment | `/api/canvas/credentials` | Prisma (AES-256-CBC encrypted) |
| Chat history | useCanvasAgent | `/api/chat/sessions` | Prisma (ChatSession + ChatMessage) |
| Canvas files | via CanvasPage | `/api/canvas-projects/:id` | Prisma `CanvasBuildProject` |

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
