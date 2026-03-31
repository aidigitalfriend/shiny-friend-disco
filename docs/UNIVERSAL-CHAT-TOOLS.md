# Universal Chat — Complete Tool & Feature Audit

> **Last audited:** March 31, 2026  
> **Frontend:** `frontend/components/universal-chat/`  
> **Backend:** `backend/universal-chat-backend/`  
> **Total Tools:** 278 agent tools + 36 frontend features  
> **Stubs/Placeholders:** 0 backend stubs, 12 legacy/dead frontend items

---

## Audit Summary

| Area | Fully Implemented | Partial / Legacy | Stubs |
|------|:-:|:-:|:-:|
| **Backend Agent Tools** | 278 | 0 | 0 |
| **Backend Routes** | 28 | 0 | 0 |
| **Backend Services** | 8 | 0 | 0 |
| **Backend Lib** | 21 | 0 | 0 |
| **Frontend Features** | 36 | 1 (video mode) | 0 |
| **Frontend Legacy (dead code)** | — | 11 | — |

---

## Part 1 — Frontend Features

### Chat Modes

| Mode | Status | API Endpoint |
|------|--------|-------------|
| Chat (default) | ✅ Real | `POST /api/agent/chat-stream` (SSE streaming) |
| Images | ✅ Real | `POST /api/media/generate-image` → chat stream |
| Code | ✅ Real | Same stream, `temperature: 0.3`, `maxTokens: 8192` |
| Search | ✅ Real | `POST /api/agent/search` → chat stream |
| Video | ⚠️ No special handling | Falls through to default chat (no `/api/media/generate-video` call) |

### Voice Features

| Feature | Status | Implementation |
|---------|--------|----------------|
| Speech-to-Text (Mic Input) | ✅ Real | Browser `SpeechRecognition` API, continuous |
| Text-to-Speech (Listen) | ✅ Real | `POST /api/tts` (ElevenLabs) + browser fallback |
| Realtime Voice Call | ✅ Real | OpenAI Realtime API via WebSocket, AudioWorklets, VAD, 20+ agent voices |

### File Handling

| Feature | Status | Implementation |
|---------|--------|----------------|
| File Upload (Attachments) | ✅ Real | Presigned S3 via `POST /api/uploads/presign`, max 25MB/file, 10/upload |
| File Preview Panel | ✅ Real | Syntax highlighting, line numbers, copy, download, live HTML/SVG preview |

### Panels

| Panel | Status | Implementation |
|-------|--------|----------------|
| Research Panel | ✅ Real | Tabbed browser, iframe preview + extracted text, auto-opens on `web_data` |
| Map Panel | ✅ Real | OpenStreetMap embed, multi-location pins, routes, directions |
| Quick Actions | ✅ Real | 10 predefined prompts (Explain, Summarize, Brainstorm, Write, Code, Debug, Translate, Calculate, Chat, Creative) |
| Session Stats | ✅ Real | Live token/tool/request counts, type breakdowns |
| Memory Panel | ✅ Real | User profile editor, auto-extracted memories, categories |
| Export Panel | ✅ Real | Markdown/JSON/text export |
| Keyboard Shortcuts | ✅ Real | Shortcut reference |
| Emoji Picker | ✅ Real | Search + insert |

### Message Interactions

| Feature | Status |
|---------|--------|
| Copy Message | ✅ `navigator.clipboard` |
| Share Message | ✅ `navigator.share()` + fallback |
| Thumbs Up/Down | ✅ `PUT /api/user/preferences/message-feedback` |
| Pin Message | ✅ `PATCH /api/chat/messages/:id/pin` |
| Save/Bookmark | ✅ `PATCH /api/chat/messages/:id/save` |
| Edit User Message | ✅ In-place edit + AI regeneration |
| Regenerate Response | ✅ Re-send to `/api/agent/chat-stream` |
| Scroll to Pinned/Saved | ✅ Smooth scroll + highlight |

### Memory System

| Feature | Status |
|---------|--------|
| User Memory (DB-backed) | ✅ `GET/PUT /api/user/memory` |
| Auto-Extract from User Messages | ✅ Regex-based categorization |
| Auto-Extract from AI Responses | ✅ `<!--MEMORY_EXTRACT:-->` markers |
| Memory Context Injection | ✅ `buildMemoryContext()` → system prompt |
| Per-Session Memory Cleanup | ✅ `deleteSessionMemories()` |

### Session Management

| Feature | Status | Endpoint |
|---------|--------|----------|
| Create Session | ✅ | `POST /api/chat/sessions` |
| Load Sessions | ✅ | `GET /api/chat/sessions?agentId=` |
| Delete Session | ✅ | `DELETE /api/chat/sessions/:id` |
| Rename Session | ✅ | `PUT /api/chat/sessions/:id` |
| Export Session | ✅ | Markdown download |
| Save Messages | ✅ | `POST /api/chat/sessions/:id/messages` |

### Settings & Preferences

| Feature | Status |
|---------|--------|
| Temperature / Max Tokens | ✅ Sliders with presets |
| Response Style | ✅ Concise/Balanced/Detailed |
| 6 Presets | ✅ Educational/Professional/Creative/Coding/Casual/Experimental |
| System Prompt Editor | ✅ Editable |
| Settings Persistence | ✅ `PUT /api/user/preferences/agent-settings/:agentId` |
| Theme Toggle | ✅ Light/Dark via ThemeContext |

### Legacy / Dead Code (NOT active in current UI)

| Item | File | Notes |
|------|------|-------|
| `NAV_ITEMS` (9 tools) | `constants.tsx` | Old tool definitions. Not imported by `UniversalAgentChat.tsx` |
| `chatService.ts` | `services/chatService.ts` | Old `/api/studio/chat` service. Unused. |
| `geminiService.ts` | `services/geminiService.ts` | Client-side Gemini. Unused. |
| `App.tsx` | `App.tsx` | Old entry point. Dead code. |
| `NavigationDrawer.tsx` | `components/` | Old nav. Dead code. |
| `CanvasAppDrawer.tsx` | `components/` | Old canvas launcher. Dead code. |

---

## Part 2 — Backend Agent Tools (278 tools)

### Category 1: Web & Search (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 1 | `web_search` | Search the web using DuckDuckGo/SerpAPI |
| 2 | `fetch_url` | Fetch URL content and extract text |
| 3 | `fetch_webpage` | Fetch a webpage as clean text, HTML, or markdown |
| 4 | `http_request` | Make HTTP requests (GET/POST/PUT/DELETE) |
| 5 | `web_screenshot` | Capture webpage screenshots (full page, viewport, element, PDF) |
| 6 | `web_lighthouse` | Run Lighthouse performance audit |
| 7 | `web_scrape` | Extract structured data (tables, links, JSON-LD) |
| 8 | `get_weather` | Get current weather data for a location |

### Category 2: Image Processing (13 tools)

| # | Tool | Description |
|---|------|-------------|
| 9 | `image_create` | Create blank, gradient, pattern, placeholder, SVG, text, sprite sheets |
| 10 | `image_transform` | Resize, crop, rotate, flip, extend, trim |
| 11 | `image_convert` | Format conversion, compress, responsive, thumbnail |
| 12 | `image_compose` | Text overlay, watermark, composite, merge, collage, shadow |
| 13 | `image_filter` | 25+ filters: blur, sharpen, grayscale, sepia, noise, vintage |
| 14 | `image_analyze` | Metadata, stats, validate, hash, dominant colors, histogram |
| 15 | `image_batch` | Bulk processing pipeline |
| 16 | `image_background` | Remove, replace, blur backgrounds |
| 17 | `image_face` | Detect, blur, crop faces, landmarks (AI vision) |
| 18 | `image_ai` | AI-powered describe, analyze, OCR, compare, classify, Q&A |
| 19 | `image_export` | ASCII art, base64, data_url, raw pixels |
| 20 | `generate_image` | Generate images using DALL-E |
| 21 | `image_ocr` | OCR — extract text from images |

### Category 3: Video Processing (9 tools)

| # | Tool | Description |
|---|------|-------------|
| 22 | `video_transform` | Trim, split, concat, speed, resize, crop_platform |
| 23 | `video_convert` | Format conversion, compress, GIF, thumbnail, responsive |
| 24 | `video_analyze` | Metadata, scenes, silence, validate |
| 25 | `video_overlay` | Text, subtitle burn, watermark, lower third, hook |
| 26 | `video_filter` | Color correct, cinematic, brightness, blur bg, speed ramp |
| 27 | `video_audio` | Extract, replace, volume, normalize, fade, remove noise |
| 28 | `video_ai` | AI-powered: describe, transcribe, highlights, caption, moderate |
| 29 | `video_batch` | Batch process/pipeline on video files |
| 30 | `generate_video` | Generate video via RunwayML Gen-4 |

### Category 4: Archive Processing (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 31 | `archive_core` | Create, extract, repack, rename, compress, split, merge |
| 32 | `archive_edit` | Add/remove/replace files, edit text, patch config |
| 33 | `archive_structure` | Inspect, validate layout, normalize, flatten, nest |
| 34 | `archive_security` | Zip bomb check, size limit, symlink check, encrypt |
| 35 | `archive_bulk` | Bulk extract, rezip, deduplicate, chunk |
| 36 | `archive_convert` | zip↔tar, zip↔targz, zip↔7z, rar extract |
| 37 | `archive_intelligence` | Summarize, find files, search text, detect project, flag secrets |
| 38 | `archive_deploy` | Package build, prepare deploy, inject env, size optimize |

### Category 5: File Operations (20 tools)

| # | Tool | Description |
|---|------|-------------|
| 39 | `create_file` | Create a new file with content |
| 40 | `read_file` | Read contents of a file |
| 41 | `modify_file` | Replace, append, find_replace, insert_at_line |
| 42 | `write_file` | Write content to a file (upsert) |
| 43 | `list_files` | List files and folders in a directory |
| 44 | `delete_file` | Delete a file |
| 45 | `move_file` | Move a file |
| 46 | `copy_file` | Copy a file |
| 47 | `rename_file` | Rename a file |
| 48 | `create_folder` | Create a directory |
| 49 | `list_folders` | List directories |
| 50 | `zip_files` | Compress files into ZIP |
| 51 | `unzip_files` | Extract from ZIP |
| 52 | `file_exists` | Check if file/folder exists |
| 53 | `get_project_tree` | Full directory tree |
| 54 | `create_zip` | Create ZIP from files/memory |
| 55 | `list_zip_contents` | List files inside a ZIP |
| 56 | `extract_zip` | Extract all or specific files from ZIP |
| 57 | `file_watch` | Watch files/directories for changes |
| 58 | `sync_files` | Bidirectional file sync |

### Category 6: Code & Dev Tools (12 tools)

| # | Tool | Description |
|---|------|-------------|
| 59 | `execute_code` | Execute code in sandboxed environment |
| 60 | `generate_code` | Generate code from description |
| 61 | `debug_code` | Analyze code to find bugs |
| 62 | `search_in_files` | Search for text pattern across project |
| 63 | `find_file_by_name` | Find files matching a name pattern |
| 64 | `run_command` | Execute shell command |
| 65 | `get_symbols` | Extract functions, classes, variables |
| 66 | `think_step_by_step` | Structured reasoning and analysis |
| 67 | `summarize_file` | Generate structured file summary |
| 68 | `dev_test` | Run tests, generate mocks, coverage (Jest, Vitest, Pytest) |
| 69 | `dev_npm` | NPM/Yarn/PNPM package management |
| 70 | `dev_docker` | Docker: build, run, compose, push, inspect, logs |

### Category 7: Dev IDE Intelligence (4 tools)

| # | Tool | Description |
|---|------|-------------|
| 71 | `dev_filesystem` | Project tree, stats, diffs, duplicates, disk usage |
| 72 | `dev_search` | Grep, find by name/content, regex, find-and-replace |
| 73 | `dev_intelligence` | Symbols, references, language detect, imports, frameworks |
| 74 | `dev_debug` | Error parsing, stack traces, lint, dependency audit |

### Category 8: Web Frontend (4 tools)

| # | Tool | Description |
|---|------|-------------|
| 75 | `web_analyze` | HTML validation, CSS analysis, accessibility, SEO audit |
| 76 | `web_scaffold` | Generate React/Next.js components, routes, forms, auth |
| 77 | `web_optimize` | Meta tags, sitemaps, robots.txt, PWA manifest, service workers |
| 78 | `web_transform` | Tailwind config, dark mode, PWA setup, responsive, animations |

### Category 9: Git & Version Control (3 tools)

| # | Tool | Description |
|---|------|-------------|
| 79 | `git_status` | Show repo status (staged, unstaged, untracked) |
| 80 | `git_log` | Show recent commit history |
| 81 | `dev_git` | Full git: clone, commit, push, pull, branch, merge, diff, blame, stash, PR |

### Category 10: Parsing & Data Extraction (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 82 | `parse_pdf` | Parse PDF documents |
| 83 | `parse_docx` | Parse DOCX documents |
| 84 | `parse_csv` | Parse CSV files |
| 85 | `parse_json` | Parse, validate, transform JSON (JSONPath, schema, diff) |
| 86 | `parse_markdown` | Parse Markdown (headers, links, code blocks, frontmatter) |
| 87 | `parse_html` | Parse HTML (CSS selectors, DOM traversal, tables, meta) |
| 88 | `read_json` | Read and parse a JSON file |

### Category 11: Audio (1 tool)

| # | Tool | Description |
|---|------|-------------|
| 89 | `transcribe_audio` | Transcribe audio using OpenAI Whisper |

### Category 12: Utility (2 tools)

| # | Tool | Description |
|---|------|-------------|
| 90 | `calculate` | Math/calculator operations |
| 91 | `get_current_time` | Get current date/time with timezone |

### Category 13: Agent Intelligence (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 92 | `agent_memory` | Persistent memory — save, retrieve, clear, search, stats |
| 93 | `agent_safety` | Permission/safety checks — request approval, audit log |
| 94 | `agent_ui` | UI notifications — messages, warnings, toasts, progress |
| 95 | `agent_control` | Mode/task control — switch modes, get state, cancel |
| 96 | `editor_select` | Editor selection/cursor — get, insert, replace |
| 97 | `agent_workflow` | Multi-step workflow management with checkpoints |
| 98 | `agent_delegate` | Delegate sub-tasks to specialized agent modes |
| 99 | `agent_metrics` | Performance metrics — usage, response times, success |

### Category 14: Context & Memory (2 tools)

| # | Tool | Description |
|---|------|-------------|
| 100 | `save_context` | Save key-value pair to PostgreSQL |
| 101 | `recall_context` | Retrieve previously saved value |

### Category 15: Database (6 tools)

| # | Tool | Description |
|---|------|-------------|
| 102 | `db_query` | Execute SQL queries via Prisma |
| 103 | `db_schema` | Inspect/modify schema — tables, columns, indexes |
| 104 | `db_backup` | Database backup/restore — JSON/SQL |
| 105 | `db_migrate` | Run Prisma migrations |
| 106 | `db_analyze` | EXPLAIN, slow queries, index recommendations |
| 107 | `db_connect` | Connection management — test, info, pool stats |

### Category 16: API & Integration (10 tools)

| # | Tool | Description |
|---|------|-------------|
| 108 | `api_request` | HTTP requests with auth, headers, body, timeout |
| 109 | `api_mock` | Create mock API endpoints |
| 110 | `api_document` | Generate OpenAPI/Swagger docs |
| 111 | `api_test` | Automated API testing — assertions, load, schema validation |
| 112 | `api_transform` | Convert GraphQL ↔ REST |
| 113 | `webhook_listen` | Register webhooks, log events, inspect payloads |
| 114 | `sdk_generate` | Auto-generate SDK client from OpenAPI |
| 115 | `api_validate` | Validate OpenAPI specs, JSON Schema |
| 116 | `api_proxy` | Proxy requests with caching, latency injection |
| 117 | `api_diff` | Compare API specs for breaking changes |

### Category 17: AI & ML (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 118 | `llm_chat` | Multi-turn LLM conversations (GPT-4, Claude, Mistral) |
| 119 | `llm_embed` | Generate text embeddings |
| 120 | `llm_finetune` | Fine-tune language models |
| 121 | `ml_train` | Train ML models — classification, regression, clustering |
| 122 | `ml_predict` | Run inference with models |
| 123 | `llm_analyze` | Summarize, entities, sentiment, language detection |
| 124 | `llm_moderate` | Content moderation — toxicity, PII, safety |
| 125 | `ml_pipeline` | ML pipeline — preprocessing, feature engineering |

### Category 18: Security & Crypto (9 tools)

| # | Tool | Description |
|---|------|-------------|
| 126 | `crypto_hash` | SHA-256, SHA-512, MD5, bcrypt |
| 127 | `crypto_encrypt` | AES-256-GCM, RSA encrypt/decrypt |
| 128 | `crypto_sign` | RSA/ECDSA sign/verify |
| 129 | `scan_secrets` | Scan code for exposed keys/passwords |
| 130 | `scan_malware` | File security scanning |
| 131 | `auth_generate` | Generate JWT, OAuth, API keys, session tokens |
| 132 | `scan_dependency` | Dependency vulnerability scanning (CVEs) |
| 133 | `password_audit` | Password strength, entropy, policy compliance |
| 134 | `ssl_inspect` | SSL/TLS certificate inspection |

### Category 19: Markdown (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 135 | `markdown_convert` | Markdown → HTML, PDF, DOCX, LaTeX |
| 136 | `markdown_validate` | Broken links, syntax errors, heading hierarchy |
| 137 | `markdown_generate` | Generate from templates, data, code comments |
| 138 | `markdown_toc` | Generate/update table of contents |
| 139 | `markdown_format` | Format/lint (prettier, whitespace) |
| 140 | `markdown_merge` | Merge multiple documents |
| 141 | `markdown_extract` | Extract headings, links, images, code blocks, TODOs |
| 142 | `markdown_slides` | Convert to Reveal.js slides |

### Category 20: Workflow Automation (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 143 | `workflow_create` | Create multi-step pipeline with branches |
| 144 | `workflow_execute` | Execute saved workflow by ID |
| 145 | `workflow_schedule` | Schedule workflows (cron, event-based) |
| 146 | `workflow_visualize` | Generate DAG visualization (Mermaid/ASCII) |
| 147 | `workflow_optimize` | Suggest optimizations (parallelization, cost) |
| 148 | `workflow_template` | Pre-built templates (CI/CD, ETL, monitoring) |
| 149 | `workflow_history` | Past execution history |
| 150 | `workflow_validate` | Validate workflow definitions |

### Category 21: Knowledge Graph (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 151 | `kg_create` | Create knowledge graphs with entities/relationships |
| 152 | `kg_query` | SPARQL-like queries |
| 153 | `kg_visualize` | Interactive diagram visualization |
| 154 | `kg_merge` | Merge graphs with entity resolution |
| 155 | `kg_reason` | Infer relationships and find patterns |
| 156 | `kg_import` | Import from CSV, JSON, RDF |
| 157 | `kg_export` | Export in various formats |
| 158 | `kg_stats` | Graph statistics and metrics |

### Category 22: Growth & Marketing Analytics (9 tools)

| # | Tool | Description |
|---|------|-------------|
| 159 | `growth_analyze` | MRR, churn, LTV, CAC analysis |
| 160 | `pricing_simulate` | Pricing strategy simulation |
| 161 | `ab_test_run` | Run A/B experiments |
| 162 | `ab_test_analyze` | Analyze A/B test significance |
| 163 | `lead_enrich` | Enrich lead data from public sources |
| 164 | `campaign_generate` | Generate campaign content/strategy |
| 165 | `cohort_analyze` | Cohort retention/engagement analysis |
| 166 | `funnel_optimize` | Conversion funnel optimization |
| 167 | `attribution_model` | Multi-touch attribution modeling |

### Category 23: Team & Collaboration (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 168 | `team_invite` | Invite team members with roles |
| 169 | `role_assign` | Manage team roles and permissions |
| 170 | `comment_thread` | Threaded comments on files/code |
| 171 | `task_assign` | Assign tasks with tracking |
| 172 | `approval_flow` | Multi-step approval workflows |
| 173 | `activity_log` | Team activity and audit trail |
| 174 | `access_audit` | Audit team access/permissions |
| 175 | `notify_team` | Send notifications to team |

### Category 24: Analytics & Monitoring (8 tools)

| # | Tool | Description |
|---|------|-------------|
| 176 | `analytics_track` | Track events and user interactions |
| 177 | `analytics_dashboard` | Create analytics dashboards |
| 178 | `log_parse` | Parse and analyze log files |
| 179 | `monitor_health` | Health monitoring and uptime checks |
| 180 | `telemetry_send` | Send telemetry data |
| 181 | `analytics_export` | Export analytics data |
| 182 | `log_aggregate` | Aggregate and summarize logs |
| 183 | `metrics_collect` | Collect performance metrics |

### Category 25: Finance & Billing (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 184 | `invoice_generate` | Generate invoices with line items, taxes |
| 185 | `expense_track` | Track expenses with categorization |
| 186 | `budget_plan` | Create/manage budgets |
| 187 | `financial_report` | P&L, balance sheet, cash flow |
| 188 | `tax_calculate` | Income, sales, VAT, corporate, payroll |
| 189 | `currency_convert` | Convert currencies (real-time/historical rates) |
| 190 | `payment_process` | Process/track payments |

### Category 26: Project Management (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 191 | `project_create` | Create/manage projects |
| 192 | `task_manage` | Create, assign, track tasks |
| 193 | `milestone_track` | Track milestones with deliverables |
| 194 | `gantt_generate` | Generate Gantt charts |
| 195 | `sprint_plan` | Agile sprint planning |
| 196 | `resource_allocate` | Allocate resources across projects |
| 197 | `deadline_track` | Track deadlines with alerts |

### Category 27: Communication (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 198 | `email_draft` | Draft professional emails |
| 199 | `email_template` | Create reusable email templates |
| 200 | `newsletter_create` | Create newsletter content |
| 201 | `notification_send` | Push, in-app, email, webhook notifications |
| 202 | `sms_send` | SMS — single, bulk, templates |
| 203 | `calendar_manage` | Events, availability, reminders |
| 204 | `meeting_schedule` | Schedule with agenda, attendees, timezone |

### Category 28: CRM & Sales (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 205 | `lead_track` | Track leads through qualification stages |
| 206 | `pipeline_manage` | Sales pipeline — stages, deals, forecasting |
| 207 | `deal_forecast` | Weighted pipeline, revenue projections |
| 208 | `customer_profile` | Contact, history, LTV profiles |
| 209 | `sales_report` | Reports by rep/product/region/period |
| 210 | `proposal_generate` | Generate proposals with scope/pricing |
| 211 | `contract_draft` | Draft service, NDA, SOW, employment contracts |

### Category 29: HR & Recruiting (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 212 | `resume_parse` | Parse resumes — contact, experience, skills |
| 213 | `job_post` | Create/manage job postings |
| 214 | `interview_schedule` | Schedule interviews — panels, scoring |
| 215 | `employee_onboard` | Checklists, documents, training |
| 216 | `payroll_calculate` | Gross, deductions, taxes, net |
| 217 | `performance_review` | Goals, ratings, feedback, 360 |
| 218 | `org_chart` | Hierarchy, reporting, departments |

### Category 30: Legal & Compliance (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 219 | `contract_analyze` | Analyze risks, obligations, clauses |
| 220 | `compliance_check` | GDPR, HIPAA, SOC2, PCI-DSS, ADA, ISO27001 |
| 221 | `nda_generate` | Generate NDAs (mutual/unilateral) |
| 222 | `terms_generate` | ToS, Privacy Policy, Cookie Policy, EULA |
| 223 | `privacy_audit` | Data flows, consent, retention |
| 224 | `regulatory_report` | Regulatory compliance reports |
| 225 | `ip_search` | Trademarks, patents, copyrights, domains |

### Category 31: Marketing & SEO (7 tools)

| # | Tool | Description |
|---|------|-------------|
| 226 | `seo_audit` | Meta, headings, links, speed, structured data |
| 227 | `keyword_research` | Volume, difficulty, trends, competitors |
| 228 | `social_post` | Create/schedule social posts multi-platform |
| 229 | `campaign_track` | Budgets, metrics, A/B, ROI, attribution |
| 230 | `ab_test` | Create/analyze with statistical significance |
| 231 | `brand_monitor` | Mentions, sentiment, reputation |
| 232 | `content_calendar` | Topics, deadlines, channels |

### Category 32: Data Science & BI (14 tools)

| # | Tool | Description |
|---|------|-------------|
| 233 | `data_visualize` | Charts, graphs, heatmaps, dashboards |
| 234 | `report_generate` | Business reports — summaries, analyses |
| 235 | `kpi_dashboard` | KPI dashboards — metrics, targets, alerts |
| 236 | `data_export` | CSV, JSON, Excel, PDF, XML |
| 237 | `pivot_table` | Aggregate, group, filter |
| 238 | `trend_analyze` | Moving averages, seasonality, anomalies |
| 239 | `forecast_model` | Regression, ARIMA, smoothing |
| 240 | `data_profile` | Types, nulls, duplicates, outliers |
| 241 | `data_clean` | Nulls, duplicates, outliers, normalize |
| 242 | `feature_engineer` | Derived features, encoding, importance |
| 243 | `model_compare` | Cross-validate, rank by metric |
| 244 | `data_transform` | Pivot, join, group-by, reshape |
| 245 | `data_pipeline` | ETL pipeline — define, execute, validate |
| 246 | `model_explain` | SHAP, feature importance, bias detection |

### Category 33: Geospatial (10 tools)

| # | Tool | Description |
|---|------|-------------|
| 247 | `geo_geocode` | Forward/reverse geocoding |
| 248 | `geo_route` | Route planning and optimization |
| 249 | `geo_distance` | Distance/area calculations (haversine/vincenty) |
| 250 | `geo_fence` | Geofencing and region monitoring |
| 251 | `geo_search` | Search places, POIs, landmarks |
| 252 | `geo_timezone` | Timezone lookup by location |
| 253 | `geo_elevation` | Elevation data for coordinates |
| 254 | `geo_ip` | IP geolocation lookups |
| 255 | `geo_cluster` | Spatial clustering (K-means, DBSCAN, heatmaps) |
| 256 | `geo_transform` | Coordinate system transforms (WGS84, UTM, MGRS) |

### Category 34: Cloud Infrastructure (11 tools)

| # | Tool | Description |
|---|------|-------------|
| 257 | `cloud_deploy` | Deploy apps (AWS/GCP/Azure), rollbacks, blue-green/canary |
| 258 | `cloud_scale` | Autoscaling — policies, min/max, scheduled |
| 259 | `cloud_logs` | Fetch, search, filter, tail, analyze |
| 260 | `cloud_secrets` | Secret management (Secrets Manager, Vault) |
| 261 | `cloud_cost` | Spending, forecasts, savings, budget alerts |
| 262 | `cloud_storage` | S3/GCS/Azure Blob management |
| 263 | `cloud_dns` | DNS record management |
| 264 | `cloud_monitor` | Health, dashboards, alarms, SLOs |
| 265 | `cloud_network` | VPC, subnets, firewalls, load balancers |
| 266 | `cloud_container` | Container orchestration (ECS/GKE/AKS) |
| 267 | `cloud_iam` | Users, roles, policies, MFA |

### Category 35: Security Operations (11 tools)

| # | Tool | Description |
|---|------|-------------|
| 268 | `scan_vulnerabilities` | SAST/DAST/SCA, OWASP, CVE lookup |
| 269 | `policy_enforce` | CIS, SOC2, HIPAA, PCI-DSS validation |
| 270 | `threat_model` | STRIDE/DREAD/PASTA analysis |
| 271 | `incident_response` | Incident management, playbooks, forensics |
| 272 | `pentest_recon` | Port scanning, fingerprinting, subdomain enum |
| 273 | `waf_manage` | WAF rules, IP lists, rate limiting, bot detection |
| 274 | `siem_query` | Log correlation, threat hunting, IOC matching |
| 275 | `zero_trust` | Device posture, micro-segmentation, trust scoring |
| 276 | `container_security` | Image scanning, runtime protection, CIS benchmarks |
| 277 | `api_security` | OWASP API Top 10, auth audit, schema fuzzing |
| 278 | `supply_chain` | SBOM generation, provenance, artifact signing |

---

## Part 3 — Backend Routes & Services

### Routes (28 files)

| Route File | Endpoints | Status | DB |
|------------|-----------|--------|-----|
| `api-router.js` | Health, version, cookie consent, agent prompts, sub-mounts | ✅ Real | Prisma |
| `chat.js` | Sessions CRUD, messages, pin/save | ✅ Real | Prisma |
| `agent-chat-stream.js` | SSE streaming chat + 278 tools | ✅ Real | Prisma |
| `agents.js` | Agent CRUD, search | ✅ Real | Prisma |
| `agent-search.js` | Web search + AI summary | ✅ Real | DuckDuckGo/SerpAPI |
| `agent-performance.js` | Performance metrics | ⚠️ Bug: `prisma.conversation` doesn't exist | Prisma |
| `agentSubscriptions.js` | Subscribe, check, list | ✅ Real | Prisma + Stripe |
| `admin-dashboard.js` | 19 admin endpoints | ✅ Real | Prisma |
| `admin-analytics.js` | Admin analytics (2 endpoints) | ✅ Real | Prisma |
| `analytics.js` | Visitor/pageview/event tracking | ✅ Real | Prisma |
| `billing.js` | Transaction tracking | ✅ Real | Prisma |
| `careers.js` | Job applications | ✅ Real | Prisma |
| `chat-sessions.js` | Session create/update | ✅ Real | Prisma |
| `device-tracking.js` | SecureTrace device management | ✅ Real | Prisma |
| `favorites.js` | User favorites | ✅ Real | Prisma |
| `gamification.js` | Metrics, events, sync | ✅ Real | Prisma |
| `jobs.js` | Job queue management | ✅ Real | BullMQ |
| `marketplace-routes.js` | SDK, sandbox, plugin system | ✅ Real | Prisma + E2B |
| `media-routes.js` | Image gen/edit/process | ✅ Real | DALL-E + Sharp + S3 |
| `newsletter.js` | Subscribe/unsubscribe | ✅ Real | Prisma |
| `stripe-routes.js` | Checkout, webhooks | ✅ Real | Stripe SDK |
| `studio.js` | Studio chat (streaming) | ✅ Real | In-memory |
| `uploads.js` | Proxy image download | ✅ Real | CORS proxy |
| `user-memory.js` | Memory profile | ✅ Real | Prisma |
| `user-preferences.js` | Preferences CRUD | ✅ Real | Prisma |
| `video-router.js` | Text/image to video | ✅ Real | RunwayML Gen-4 |
| `webinars.js` | Webinar registration | ✅ Real | Prisma |
| `ai-core-routes.js` | RAG: index, search, embed | ✅ Real | Pinecone + OpenAI |

### Services (8 files)

| Service | What It Does | Status |
|---------|-------------|--------|
| `email.js` | Nodemailer SMTP (Namecheap). Welcome, reset, purchase emails | ✅ Real |
| `media-service.js` | Sharp + FFmpeg + DALL-E 3 + S3 pipeline | ✅ Real |
| `permission-system.js` | 7 permission categories, role definitions, Prisma audit | ✅ Real |
| `plugin-sdk.js` | Plugin manifest validation, lifecycle, hook/filter system | ✅ Real |
| `rag-engine.js` | Pinecone + OpenAI `text-embedding-3-small`, chunking | ✅ Real |
| `sandbox-loader.js` | E2B Code Interpreter for isolated execution | ✅ Real |
| `subscription-cron.js` | node-cron hourly subscription expiry | ✅ Real |
| `video-generation-service.js` | RunwayML Gen-4 text/image-to-video | ✅ Real |

### Core Libraries (21 files)

| Lib | What It Does | Status |
|-----|-------------|--------|
| `agent-tools-service.js` | 278 tool definitions + execution | ✅ Real |
| `agent-intelligence-service.js` | 8 intelligence tools, Redis state, safety | ✅ Real |
| `agent-memory-service.js` | Pattern learning, PostgreSQL storage | ✅ Real |
| `agent-strict-prompts.js` | Per-agent system prompts | ✅ Real |
| `analytics-tracker.js` | Prisma: visitors, sessions, pageviews, events | ✅ Real |
| `archive-processing-service.js` | 8 archive tools (zip/tar/7z) | ✅ Real |
| `auth-middleware.js` | JWT, session cookies, Prisma user lookup | ✅ Real |
| `azure-vision-service.js` | Azure Computer Vision API | ✅ Real |
| `cache.js` | Redis (ioredis) + rate limiters | ✅ Real |
| `image-processing-service.js` | 13 image tools (Sharp) | ✅ Real |
| `job-queue.js` | BullMQ + Redis, 8 queue types | ✅ Real |
| `job-workers.js` | BullMQ processor functions | ✅ Real |
| `personality-integration.js` | Agent personality injection | ✅ Real |
| `plan-middleware.js` | Subscription plan enforcement | ✅ Real |
| `prisma.js` | PrismaClient singleton | ✅ Real |
| `source-utils.js` | Source attribution helpers | ✅ Real |
| `tracking-middleware.js` | Request tracking middleware | ✅ Real |
| `validation-utils.js` | Input validation helpers | ✅ Real |
| `video-processing-service.js` | 8 video tools (FFmpeg) | ✅ Real |
| `web-dev-tools-service.js` | 4 dev intelligence tools | ✅ Real |
| `web-frontend-service.js` | 4 web frontend tools | ✅ Real |

---

## Part 4 — Known Issues (Resolved)

| Issue | Location | Status |
|-------|----------|--------|
| ~~`agent-performance.js` references `prisma.conversation`~~ | `routes/agent-performance.js` | ✅ Fixed — uses `prisma.chatSession` |
| ~~`agent-performance.js` references `sessionUser.username`~~ | `routes/agent-performance.js` | ✅ Fixed — uses `'You'` |
| ~~`careers.js` uses Mongoose adapter~~ | `routes/careers.js` | ✅ Migrated to Prisma |
| ~~`webinars.js` uses Mongoose adapter~~ | `routes/webinars.js` | ✅ Migrated to Prisma |
| ~~5 route files use Mongoose adapter layer~~ | Various | ✅ All migrated to direct Prisma |
| Video chat mode (frontend) has no special handling | `UniversalAgentChat.tsx` | ⚠️ Falls through to normal chat |
| Legacy `App.tsx`, `constants.tsx` NAV_ITEMS, services are dead code | `frontend/components/universal-chat/` | ℹ️ Cleanup opportunity |

---

## Part 5 — Database Verification

**Prisma schema** at `backend/universal-chat-backend/prisma/schema.prisma` covers **50+ models**:

| Domain | Models |
|--------|--------|
| Users & Auth | User, UserSecurity |
| Agents | Agent, AgentSubscription |
| Chat | ChatSession, ChatMessage, ChatAnalyticsInteraction, ChatFeedback, ChatSettings |
| Canvas | CanvasProject, CanvasBuildProject |
| Payments | Transaction |
| Analytics | Visitor, Session, PageView, AnalyticsEvent, UserEvent, ApiUsage, ToolUsage |
| Community | CommunityPost, CommunityComment, CommunityLike, Community, CommunityMembership, CommunityCategory |
| Marketplace | MarketplaceTool, ToolInstall, ToolReview, SandboxExecution |
| Gamification | GamificationMetrics |
| Support | SupportTicket |
| Newsletter | NewsletterSubscriber |
| Device Tracking | TrackedDevice, DeviceLocationPing |
| Memory | UserMemoryProfile, AgentMemory, AgentPersonalization |
| Preferences | UserPreferences |
| Lab | LabExperiment |
| Favorites | UserFavorites |

**All major route files verified to use matching Prisma models** — except `careers.js` (`JobApplication`), `webinars.js` (`WebinarRegistration`), and `agent-performance.js` (`Conversation`).
