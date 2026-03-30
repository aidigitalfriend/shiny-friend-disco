# Canvas App — Full Tools Audit

> **App pair:** `canvas/` (Vite/React/TS frontend) + `backend/canvas-backend/` (Express/Node.js backend)  
> **Audit date:** $(date)  
> **Scope:** Check status of all tools — what exists, what's missing, what's stub

---

## Architecture Overview

| Component | Files | Lines |
|-----------|-------|-------|
| `backend/canvas-backend/server.js` | 1 | 705 |
| `backend/canvas-backend/routes/` | 2 (canvas.js, canvasApp.js) | 5,748 |
| `backend/canvas-backend/services/` | 28 service files | 8,836 |
| `backend/canvas-backend/lib/` | 3 (contentSafety.js, plan-middleware.js, prisma.js) | 196 |
| `backend/canvas-backend/database/prisma/schema.prisma` | 1 | 93 models |
| `canvas/` frontend | 38 components, 5 hooks, 1 service, 1 context | — |
| **Total backend JS** | — | **15,485** |

### Tool Dispatcher

`toolsHeadquarters.js` (832 lines) — central hub that:
- Imports 23 tool modules
- Merges all definitions into `ALL_TOOLS` (deduped)
- Routes execution via `_routeToolExecution()` with priority order
- Applies per-tool timeouts (30s default, up to 300s for finetune)
- Hook system (beforeRun/afterRun/onError)
- Mode-aware tool subsets (`getToolsForMode()` — capped at 128 for provider limits)
- Panel-aware tool subsets (`getToolsForPanel()`)

### Route Endpoints

| File | Endpoints | Key Routes |
|------|-----------|------------|
| `routes/canvas.js` | 10 | `/agent`, `/stream`, `/agent-stream`, `/generate`, `/detect-intent`, `/chat`, `/execute`, `/exec`, `/agent-respond/:id`, `/health` |
| `routes/canvasApp.js` | 58 | Workspace CRUD, collaborators, databases, hosting/deploy, speech, credentials, dashboard, billing, video (Runway), assets, project, AI analysis, agent tools, sandbox |
| `server.js` | 11 | Auth (signup/login/verify/reset), billing webhook, `/api/status` |

**Total route endpoints: 79**

---

## Implemented Tools — Complete Inventory (145 unique tools + 6 provider entries)

### Core File System — `tools.js` (15 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `create_file` | ✅ Implemented | Create downloadable file |
| `read_file` | ✅ Implemented | Read file contents |
| `write_file` | ✅ Implemented | Write/overwrite file |
| `modify_file` | ✅ Implemented | Replace/append/find_replace/insert_at_line |
| `list_files` | ✅ Implemented | List files in directory |
| `delete_file` | ✅ Implemented | Delete a file |
| `move_file` | ✅ Implemented | Move file to new path |
| `copy_file` | ✅ Implemented | Copy file |
| `rename_file` | ✅ Implemented | Rename file |
| `create_folder` | ✅ Implemented | Create directory |
| `list_folders` | ✅ Implemented | List directories |
| `file_exists` | ✅ Implemented | Check if path exists |
| `get_project_tree` | ✅ Implemented | Full directory tree |
| `zip_files` | ✅ Implemented | Compress to ZIP |
| `unzip_files` | ✅ Implemented | Extract ZIP |

### Canvas/Workspace — `canvasTools.js` (8 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `canvas_read_file` | ✅ Implemented | Read canvas file |
| `canvas_write_file` | ✅ Implemented | Write canvas file |
| `canvas_list_files` | ✅ Implemented | List canvas files |
| `canvas_delete_file` | ✅ Implemented | Delete canvas file |
| `canvas_rename_file` | ✅ Implemented | Rename canvas file |
| `canvas_get_state` | ✅ Implemented | Get canvas state |
| `canvas_switch_file` | ✅ Implemented | Switch active file |
| `canvas_create_project` | ✅ Implemented | Create project |

### Core Utilities — `coreUtilityTools.js` (6 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `web_search` | ✅ Implemented | DuckDuckGo/SerpAPI |
| `fetch_url` | ✅ Implemented | Fetch & extract webpage |
| `execute_code` | ✅ Implemented | JS/TS/Python/Bash sandbox |
| `calculate` | ✅ Implemented | Math expressions |
| `get_current_time` | ✅ Implemented | Date/time with timezone |
| `get_weather` | ✅ Implemented | Weather by location |

### Image — `imageTools.js` (13 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `image_create` | ✅ Implemented | Blank/gradient/pattern/SVG/text/sprite |
| `image_transform` | ✅ Implemented | Resize/crop/rotate/flip/extend/trim |
| `image_convert` | ✅ Implemented | Format conversion/compress/responsive |
| `image_compose` | ✅ Implemented | Text overlay/watermark/composite/merge |
| `image_filter` | ✅ Implemented | Blur/sharpen/grayscale/sepia (24 filters) |
| `image_analyze` | ✅ Implemented | Metadata/stats/hash/colors/EXIF |
| `image_batch` | ✅ Implemented | Bulk processing pipeline |
| `image_background` | ✅ Implemented | Remove/replace/blur background |
| `image_export` | ✅ Implemented | ASCII/base64/data_url/raw_pixels |
| `image_ocr` | ✅ Implemented | Extract text from images |
| `image_ai` | ✅ Implemented | AI vision (describe/analyze/compare) |
| `image_face` | ✅ Implemented | Face detect/blur/crop/landmarks |
| `generate_image` | ✅ Implemented | DALL-E 3 generation |

### Video — `videoTools.js` (8 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `video_transform` | ✅ Implemented | Trim/split/concat/speed/resize |
| `video_convert` | ✅ Implemented | Format/compress/GIF/thumbnail |
| `video_analyze` | ✅ Implemented | Metadata/scenes/silence/validate |
| `video_overlay` | ✅ Implemented | Text/subtitle/watermark/lower_third |
| `video_filter` | ✅ Implemented | Color correct/cinematic/blur/stabilize |
| `video_audio` | ✅ Implemented | Extract/replace/volume/normalize/fade |
| `video_ai` | ✅ Implemented | Describe/transcribe/highlights/caption |
| `video_batch` | ✅ Implemented | Multi-step batch processing |

### Archive — `archiveTools.js` (8 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `archive_core` | ✅ Implemented | Create/extract/repack/rename/compress |
| `archive_edit` | ✅ Implemented | In-place ZIP editing |
| `archive_structure` | ✅ Implemented | Inspect/validate/normalize |
| `archive_security` | ✅ Implemented | Zip bomb check/encrypt/scan |
| `archive_bulk` | ✅ Implemented | Bulk extract/rezip/rename/dedup |
| `archive_convert` | ✅ Implemented | Format conversion (zip↔tar↔targz↔7z) |
| `archive_intelligence` | ✅ Implemented | AI analysis (summarize/find/search) |
| `archive_deploy` | ✅ Implemented | Dev packaging (build/deploy/env) |

### Developer — `devTools.js` (8 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `dev_filesystem` | ✅ Implemented | Project tree/file stats/diff/duplicates |
| `dev_search` | ✅ Implemented | Grep/find by name/content/regex |
| `dev_intelligence` | ✅ Implemented | Symbols/references/definitions/framework |
| `dev_debug` | ✅ Implemented | Error parse/stack trace/lint/dead code |
| `dev_test` | ✅ Implemented | Run/mock/coverage/report |
| `dev_git` | ✅ Implemented | Clone/commit/push/PR/branch/merge |
| `dev_npm` | ✅ Implemented | Install/update/audit/publish |
| `dev_docker` | ✅ Implemented | Build/run/compose/push/health check |

### Web & Frontend — `webFrontendTools.js` (7 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `web_analyze` | ✅ Implemented | HTML validate/CSS analyze/a11y/SEO |
| `web_scaffold` | ✅ Implemented | React/Next.js components/routes/forms |
| `web_optimize` | ✅ Implemented | Meta tags/sitemap/robots.txt/PWA |
| `web_transform` | ✅ Implemented | Tailwind/dark mode/PWA setup/responsive |
| `web_screenshot` | ✅ Implemented | Capture webpage (full page/responsive) |
| `web_lighthouse` | ✅ Implemented | Performance audit |
| `web_scrape` | ✅ Implemented | Extract structured data |

### Database — `databaseTools.js` (6 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `db_query` | ✅ Implemented | SQL (SELECT/INSERT/UPDATE/DELETE/JOIN) |
| `db_schema` | ✅ Implemented | Inspect/create/alter tables/indexes |
| `db_backup` | ✅ Implemented | Export/import/snapshot/restore |
| `db_migrate` | ✅ Implemented | Run migrations/version control |
| `db_analyze` | ✅ Implemented | Query optimization/explain plan |
| `db_connect` | ✅ Implemented | PostgreSQL/MySQL/SQLite/MongoDB |

### API & Integrations — `apiTools.js` (7 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `api_request` | ✅ Implemented | HTTP (GET/POST/PUT/DELETE/PATCH) |
| `api_mock` | ✅ Implemented | Mock endpoints/responses/delays |
| `api_document` | ✅ Implemented | OpenAPI/Swagger docs from code |
| `api_test` | ✅ Implemented | Automated API testing |
| `api_transform` | ✅ Implemented | GraphQL/REST conversion/schema |
| `webhook_listen` | ✅ Implemented | Listen for webhooks/events |
| `sdk_generate` | ✅ Implemented | Auto-generate SDK from API spec |

### AI & ML — `aiMlTools.js` (5 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `llm_chat` | ✅ Implemented | Multi-turn (GPT/Claude/Mistral) |
| `llm_embed` | ✅ Implemented | Text embeddings |
| `llm_finetune` | ✅ Implemented | Fine-tune on custom data |
| `ml_train` | ✅ Implemented | Train/evaluate models |
| `ml_predict` | ✅ Implemented | Load/run pre-trained models |

### Security — `securityTools.js` (6 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `crypto_hash` | ✅ Implemented | SHA/MD5/bcrypt |
| `crypto_encrypt` | ✅ Implemented | Encrypt/decrypt (AES/RSA) |
| `crypto_sign` | ✅ Implemented | Sign/verify signatures |
| `scan_secrets` | ✅ Implemented | Detect exposed API keys |
| `scan_malware` | ✅ Implemented | VirusTotal integration |
| `auth_generate` | ✅ Implemented | JWT/OAuth tokens/API keys |

### Content & Markdown — `contentMarkdownTools.js` (5 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `markdown_convert` | ✅ Implemented | To HTML/PDF/DOCX/LaTeX |
| `markdown_validate` | ✅ Implemented | Check links/syntax/frontmatter |
| `markdown_generate` | ✅ Implemented | From templates/data/code comments |
| `markdown_toc` | ✅ Implemented | Auto-generate TOC |
| `markdown_format` | ✅ Implemented | Prettier/lint/normalize |

### Analytics & Monitoring — `analyticsTools.js` (5 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `analytics_track` | ✅ Implemented | Log events/metrics/user behavior |
| `analytics_dashboard` | ✅ Implemented | Real-time stats/charts/reports |
| `log_parse` | ✅ Implemented | Analyze logs (errors/patterns) |
| `monitor_health` | ✅ Implemented | Uptime/performance/alerts |
| `telemetry_send` | ✅ Implemented | Send telemetry to services |

### Document Parsing — `documentParsingTools.js` (7 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `parse_pdf` | ✅ Implemented | Extract text from PDFs |
| `parse_docx` | ✅ Implemented | Extract text from Word docs |
| `parse_csv` | ✅ Implemented | Parse CSV to structured rows |
| `parse_json` | ✅ Implemented | Parse/validate/transform JSON |
| `parse_markdown` | ✅ Implemented | Extract headers/links/code blocks |
| `parse_html` | ✅ Implemented | Extract structured data (DOM) |
| `transcribe_audio` | ✅ Implemented | Speech-to-text (Whisper) |

### File System (Extended) — `fileSystemTools.js` (3 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `file_watch` | ✅ Implemented | Watch files for changes/events |
| `sync_files` | ✅ Implemented | Bidirectional sync |
| `file_diff` | ✅ Implemented | File comparison |

### Deployment & Docker — `deploymentDockerTools.js` (5 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `docker_build` | ✅ Implemented | Build Docker images |
| `docker_run` | ✅ Implemented | Run containers |
| `docker_compose` | ✅ Implemented | Docker Compose up/down |
| `deploy_generate` | ✅ Implemented | Generate deploy configs |
| `docker_manage` | ✅ Implemented | Manage containers |

### Communication — `communicationTools.js` (4 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `send_email` | ✅ Implemented | Send emails |
| `send_webhook` | ✅ Implemented | Dispatch webhooks |
| `send_push` | ✅ Implemented | Push notifications |
| `send_sms` | ✅ Implemented | SMS messages |

### Code — `codeTools.js` (5 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `code_execute` | ✅ Implemented | Run code in sandbox |
| `code_format` | ✅ Implemented | Format code (Prettier) |
| `code_lint` | ✅ Implemented | Lint code |
| `code_analyze` | ✅ Implemented | Code analysis |
| `code_transform` | ✅ Implemented | AST transforms |

### Editor — `editorTools.js` (3 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `editor_select` | ✅ Implemented | Get/insert/replace selection |
| `editor_insert` | ✅ Implemented | Insert at cursor |
| `editor_action` | ✅ Implemented | Editor commands |

### Backend — `backendTools.js` (4 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `backend_scaffold` | ✅ Implemented | Scaffold API projects |
| `backend_route` | ✅ Implemented | Generate routes |
| `backend_middleware` | ✅ Implemented | Generate middleware |
| `backend_schema` | ✅ Implemented | Generate DB schemas |

### Agent Control — `agentControlTools.js` (1 tool)

| Tool | Status | Notes |
|------|--------|-------|
| `agent_control` | ✅ Implemented | 5 operations: get_state, set_mode, cancel, set_context, get_context |

### UI Interaction — `uiInteractionTools.js` (6 tools)

| Tool | Status | Notes |
|------|--------|-------|
| `show_message` | ✅ Implemented | Show messages to user |
| `show_warning` | ✅ Implemented | Show warnings |
| `show_error` | ✅ Implemented | Show errors |
| `request_approval` | ✅ Implemented | Request user approval |
| `check_permission` | ✅ Implemented | Check permissions |
| `ask_user` | ✅ Implemented | Ask user questions |

---

## Summary of Implemented vs User's Wish List

### ✅ IMPLEMENTED (145 unique tools across 23 categories)

All tools listed in the existing `tool-list.md` are implemented in the codebase with real executor logic (not stubs). Only 4 files had any "TODO/placeholder" text (agentOrchestrator: 1, codeTools: 1, devTools: 2, webFrontendTools: 1) — minor todos, not full stubs.

### ❌ NOT IMPLEMENTED — From User's Wish List

These tools appear in the `tool-list.md` wish list sections but have **no code implementation**:

#### 🔄 Workflow Automation (0/5 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `workflow_create` | ❌ Missing | ✅ `Workflow`, `WorkflowPipeline` models exist |
| `workflow_execute` | ❌ Missing | ✅ `WorkflowRun`, `WorkflowPipelineRun` models exist |
| `workflow_schedule` | ❌ Missing | ✅ `ScheduledJob` model exists |
| `workflow_visualize` | ❌ Missing | ❌ No model |
| `workflow_optimize` | ❌ Missing | ❌ No model |

#### 🧩 Knowledge Graph (0/5 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `kg_create` | ❌ Missing | ✅ `KgEntity`, `KgRelation` models exist |
| `kg_query` | ❌ Missing | ✅ Models exist |
| `kg_visualize` | ❌ Missing | ❌ No model |
| `kg_merge` | ❌ Missing | ❌ No model |
| `kg_reason` | ❌ Missing | ❌ No model |

#### 💰 Business & Growth (0/6 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `growth_analyze` | ❌ Missing | ✅ `GrowthFunnel` model exists |
| `pricing_simulate` | ❌ Missing | ✅ `PricingSimulation` model exists |
| `ab_test_run` | ❌ Missing | ✅ `AbTest` model exists |
| `ab_test_analyze` | ❌ Missing | ✅ `AbTest` model exists |
| `lead_enrich` | ❌ Missing | ✅ `Lead` model exists |
| `campaign_generate` | ❌ Missing | ✅ `Campaign` model exists |

#### 🤝 Collaboration (0/5 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `team_invite` | ❌ Missing | ✅ `TeamMember` model exists |
| `role_assign` | ❌ Missing | ❌ No RBAC model |
| `comment_thread` | ❌ Missing | ✅ `CommentThread`, `ReviewComment` models exist |
| `task_assign` | ❌ Missing | ✅ `TaskItem` model exists |
| `approval_flow` | ❌ Missing | ✅ `ApprovalRequest` model exists |

#### 🧠 Advanced AI Control (0/7 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `llm_router` | ❌ Missing | ✅ `LlmRouteLog` model exists |
| `llm_cost_optimize` | ❌ Missing | ❌ No model |
| `llm_guardrail` | ❌ Missing | ✅ `LlmGuardrailLog` model exists |
| `llm_evaluate` | ❌ Missing | ✅ `LlmEvaluation` model exists |
| `agent_spawn` | ❌ Missing | ✅ `AgentInstance`, `AgentTask` models exist |
| `agent_delegate` | ❌ Missing | ✅ Models exist |
| `agent_reflect` | ❌ Missing | ❌ No model |

#### 🧪 Data Science & Experimentation (0/5 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `data_profile` | ❌ Missing | ✅ `DataProfile` model exists |
| `data_clean` | ❌ Missing | ✅ `DataCleanJob` model exists |
| `data_visualize` | ❌ Missing | ✅ `DataVisualization` model exists |
| `feature_engineer` | ❌ Missing | ❌ No model |
| `model_compare` | ❌ Missing | ✅ `MlModelRecord` model exists |

#### 🌍 Geo & Location (0/4 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `geo_geocode` | ❌ Missing | ✅ `GeoRecord` model exists |
| `geo_route` | ❌ Missing | ❌ No model |
| `geo_distance` | ❌ Missing | ❌ No model |
| `geo_fence` | ❌ Missing | ❌ No model |

#### 📦 Cloud Control (0/5 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `cloud_deploy` | ❌ Missing | ✅ `CloudDeployment` model exists |
| `cloud_scale` | ❌ Missing | ✅ `CloudScalingConfig` model exists |
| `cloud_logs` | ❌ Missing | ✅ `CloudLog` model exists |
| `cloud_secrets` | ❌ Missing | ❌ No model (UserSecret is different) |
| `cloud_cost` | ❌ Missing | ✅ `CloudCostReport` model exists |

#### 🔐 Advanced Security (0/4 — NOT IMPLEMENTED)

| Tool | Status | DB Model |
|------|--------|----------|
| `scan_vulnerabilities` | ❌ Missing | ✅ `SecurityScan` model exists |
| `policy_enforce` | ❌ Missing | ✅ `SecurityPolicy` model exists |
| `threat_model` | ❌ Missing | ✅ `ThreatModel` model exists |
| `incident_response` | ❌ Missing | ✅ `IncidentRecord` model exists |

### ⚠️ PARTIALLY IMPLEMENTED — Documented but fragmented

| Tool in Docs | Status | Notes |
|------|--------|-------|
| `generate_video` | ⚠️ Not a tool definition | Referenced in `toolsHeadquarters.js` timeouts but not in any TOOL_DEFINITIONS array. Video generation handled via `/video/generate` and `/video/runway` route endpoints in canvasApp.js, NOT via the tool system |
| `agent_memory` | ❌ Missing tool def | Listed in docs but no implementation. `AgentMemory` Prisma model exists |
| `agent_safety` | ❌ Missing tool def | Listed in docs. Partially covered by `check_permission` and `request_approval` in uiInteractionTools |
| `agent_ui` | ❌ Missing tool def | Listed in docs. Functionality split across `show_message`, `show_warning`, `show_error`, `ask_user` in uiInteractionTools |

---

## Database Models (93 models in Prisma schema)

The schema has 93 models — significantly more than the 145 tools. Many models exist to support **future** tool categories that aren't yet implemented (workflow, knowledge graph, data science, cloud, geo, growth, collaboration, advanced AI, advanced security).

**Models with matching tools:** ~60  
**Models without tools (future/planned):** ~33

---

## Frontend Panels (38 components in `canvas/components/`)

Each tool category has a matching frontend panel component:

| Panel Component | Backend Tool Module | Status |
|----------------|---------------------|--------|
| `ImageToolsPanel.tsx` | imageTools.js | ✅ Connected |
| `VideoPanel.tsx` | videoTools.js | ✅ Connected |
| `VideoProcessingPanel.tsx` | videoTools.js | ✅ Connected |
| `CodeToolsPanel.tsx` | codeTools.js | ✅ Connected |
| `DevToolsPanel.tsx` | devTools.js | ✅ Connected |
| `WebToolsPanel.tsx` | webFrontendTools.js | ✅ Connected |
| `DatabasePanel.tsx` | databaseTools.js | ✅ Connected |
| `ApiToolsPanel.tsx` | apiTools.js | ✅ Connected |
| `SecurityPanel.tsx` | securityTools.js | ✅ Connected |
| `BackendToolsPanel.tsx` | backendTools.js | ✅ Connected |
| `DockerPanel.tsx` | deploymentDockerTools.js | ✅ Connected |
| `DeployPanel.tsx` | deploymentDockerTools.js | ✅ Connected |
| `DocumentParsingPanel.tsx` | documentParsingTools.js | ✅ Connected |
| `ContentMarkdownPanel.tsx` | contentMarkdownTools.js | ✅ Connected |
| `CommunicationPanel.tsx` | communicationTools.js | ✅ Connected |
| `CollaborationPanel.tsx` | — | ⚠️ No backend tools (collaboration not implemented) |
| `AnalyticsDrawer.tsx` | analyticsTools.js | ✅ Connected |
| `AIPanel.tsx` | aiMlTools.js | ✅ Connected |
| `AssetsPanel.tsx` | — | ✅ Uses asset routes in canvasApp.js |
| `CanvasToolsPanel.tsx` | canvasTools.js | ✅ Connected |
| `BillingPanel.tsx` | — | ✅ Uses billing routes in canvasApp.js |
| `CredentialsPanel.tsx` | — | ✅ Uses credentials routes |
| `BuildPanel.tsx` | — | ✅ Uses full agent tool set |
| `ProjectPanel.tsx` | — | ✅ Uses workspace routes |
| `ProjectExplorer.tsx` | — | ✅ Uses file/canvas tools |

---

## Totals

| Metric | Count |
|--------|-------|
| **Unique implemented tools** | **145** |
| **Tool categories (modules)** | **23** |
| **Executor case statements** | **~310** (many tools support sub-operations) |
| **Wish-list tools NOT implemented** | **46** |
| **Wish-list tools with DB models ready** | **33 of 46** |
| **Prisma models** | **93** |
| **Route endpoints** | **79** |
| **Frontend panel components** | **38** |
| **Total backend lines** | **15,485** |

---

## Priority Implementation Recommendations

Based on DB model readiness (models already exist, just need tool code):

### High Priority (DB models exist, high user value)
1. **Workflow tools** (5) — `Workflow`, `WorkflowRun`, `ScheduledJob` models ready
2. **Knowledge Graph tools** (5) — `KgEntity`, `KgRelation` models ready
3. **Advanced AI** (7) — `LlmRouteLog`, `LlmGuardrailLog`, `LlmEvaluation`, `AgentInstance` ready
4. **Collaboration tools** (5) — `TeamMember`, `CommentThread`, `TaskItem`, `ApprovalRequest` ready

### Medium Priority (DB models exist, specialized)
5. **Business & Growth** (6) — `GrowthFunnel`, `AbTest`, `Campaign`, `Lead` models ready
6. **Data Science** (5) — `DataProfile`, `DataCleanJob`, `DataVisualization` models ready
7. **Cloud Control** (5) — `CloudDeployment`, `CloudScalingConfig`, `CloudLog` models ready
8. **Advanced Security** (4) — `SecurityScan`, `SecurityPolicy`, `ThreatModel` models ready

### Lower Priority (partial/no DB models)
9. **Geo & Location** (4) — Only `GeoRecord` model exists
10. **`agent_memory`** — `AgentMemory` model exists, needs tool definition + executor
11. **`generate_video` as tool** — Already works via routes, needs tool wrapper
