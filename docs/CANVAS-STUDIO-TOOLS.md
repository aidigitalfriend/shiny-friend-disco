# Canvas Studio — Complete Tools Reference

> **Last updated:** March 31, 2026
> **Total tools:** 287 (agent-tools-service) + 200 (canvas IDE tools) = 487 combined (474 unique after 13 shared image tools)
> **Backend:** `backend/canvas-studio-backend/`
> **Definitions:** `lib/canvas-tool-definitions.js` (200 tool schemas) + `lib/agent-tools-service.js` (287 top-level tools, 23,095 lines)
> **Executor:** `lib/canvas-tool-executor.js` — 195 case branches + framework sub-routing

---

## Table of Contents

1. [Core Utilities](#1-core-utilities-8)
2. [File System](#2-file-system-20)
3. [Document Parsing](#3-document-parsing-7)
4. [Image Processing](#4-image-processing-13)
5. [Video Processing](#5-video-processing-8)
6. [Archive & ZIP](#6-archive--zip-8)
7. [Developer Tools](#7-developer-tools-8)
8. [Web & Frontend](#8-web--frontend-7)
9. [Database](#9-database-6)
10. [API & Integrations](#10-api--integrations-11)
11. [AI & ML](#11-ai--ml-8)
12. [AI Orchestration](#12-ai-orchestration-8)
13. [Security (Basic)](#13-security-basic-9)
14. [Advanced Security](#14-advanced-security-11)
15. [Agent Intelligence](#15-agent-intelligence-8)
16. [Content & Markdown](#16-content--markdown-8)
17. [Analytics & Monitoring](#17-analytics--monitoring-8)
18. [Workflow & Automation](#18-workflow--automation-8)
19. [Knowledge Graph](#19-knowledge-graph-8)
20. [Growth & Marketing](#20-growth--marketing-10)
21. [Collaboration & Team](#21-collaboration--team-8)
22. [Data Science & ML](#22-data-science--ml-8)
23. [Geospatial](#23-geospatial-10)
24. [Cloud & Infrastructure](#24-cloud--infrastructure-11)
25. [Canvas IDE Project Tools](#25-canvas-ide-project-tools-7)
26. [Business & Enterprise](#26-business--enterprise-50)

---

## 1. Core Utilities (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `web_search` | — | Search the web via DuckDuckGo/SerpAPI |
| 2 | `fetch_url` | — | Fetch & extract webpage content |
| 3 | `fetch_webpage` | — | Fetch webpage with structured extraction (text/links/metadata) |
| 4 | `execute_code` | — | Run JS/TS/Python/Bash in sandbox |
| 5 | `calculate` | — | Evaluate math expressions |
| 6 | `get_current_time` | — | Current date/time with timezone |
| 7 | `get_weather` | — | Weather by location |
| 8 | `generate_video` | — | AI video generation (RunwayML) |

---

## 2. File System (20)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `create_file` | `canvas_file_create` | Create a new file (overwrites if exists) |
| 2 | `read_file` | `canvas_file_read` | Read file contents |
| 3 | `modify_file` | — | Edit file (replace/append/find_replace/insert_at_line) |
| 4 | `write_file` | `canvas_write_file` | Write/overwrite file (upsert — always succeeds) |
| 5 | `list_files` | `canvas_list_directory` | List files in directory (recursive option) |
| 6 | `delete_file` | `canvas_file_delete` | Delete a file |
| 7 | `move_file` | `canvas_move_file` | Move file to new path |
| 8 | `copy_file` | `canvas_file_copy` | Copy file to new path |
| 9 | `rename_file` | `canvas_file_rename` | Rename/move a file |
| 10 | `create_folder` | `canvas_create_folder` | Create directory (with parents) |
| 11 | `list_folders` | `canvas_list_folders` | List directories only |
| 12 | `zip_files` | `canvas_zip_files` | Compress files to ZIP |
| 13 | `unzip_files` | `canvas_unzip_files` | Extract ZIP archive |
| 14 | `create_zip` | — | Create ZIP archive (alias with named entries support) |
| 15 | `extract_zip` | — | Extract ZIP archive (alias with filter support) |
| 16 | `list_zip_contents` | — | List contents of a ZIP without extracting |
| 17 | `file_exists` | `canvas_file_exists` | Check if path exists (returns type + metadata) |
| 18 | `get_project_tree` | `canvas_get_project_tree` | Full hierarchical directory tree |
| 19 | `file_watch` | `canvas_file_watch` | Watch files for changes/events |
| 20 | `sync_files` | `canvas_sync_files` | Bidirectional file synchronization |

**Also available:** `canvas_file_edit` (full replace OR targeted line-level diff)

---

## 3. Document Parsing (7)

| # | Tool | What It Does |
|---|------|-------------|
| 1 | `parse_pdf` | Extract text from PDFs |
| 2 | `parse_docx` | Extract text from Word documents |
| 3 | `parse_csv` | Parse CSV to structured rows |
| 4 | `parse_json` | Parse/validate/transform JSON (schema validation) |
| 5 | `parse_markdown` | Extract headers/links/code blocks/frontmatter |
| 6 | `parse_html` | Extract structured data (DOM traversal/selectors) |
| 7 | `transcribe_audio` | Speech-to-text via OpenAI Whisper |

---

## 4. Image Processing (13)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `image_create` | `image_create` | Create from scratch (blank/gradient/pattern/SVG/text/sprite) |
| 2 | `image_transform` | `image_transform` | Resize/crop/rotate/flip/extend/trim |
| 3 | `image_convert` | `image_convert` | Format conversion/compress/responsive/thumbnail |
| 4 | `image_compose` | `image_compose` | Text overlay/watermark/composite/merge/collage/shadow |
| 5 | `image_filter` | `image_filter` | 24 filters: blur/sharpen/grayscale/sepia/vintage/etc. |
| 6 | `image_analyze` | `image_analyze` | Metadata/stats/hash/colors/EXIF/similarity |
| 7 | `image_batch` | `image_batch` | Bulk processing pipeline |
| 8 | `image_background` | `image_background` | Remove/replace/blur background |
| 9 | `image_face` | `image_face` | Face detect/blur/crop/landmarks |
| 10 | `image_ai` | `image_ai` | AI vision (describe/analyze/OCR/compare/classify/QA) |
| 11 | `image_export` | `image_export` | Export to ASCII/base64/data_url/raw_pixels |
| 12 | `image_ocr` | `image_ocr` | Optical character recognition |
| 13 | `generate_image` | `generate_image` | AI image generation (DALL-E 3 with S3 upload) |

---

## 5. Video Processing (8)

| # | Tool | What It Does |
|---|------|-------------|
| 1 | `video_transform` | Trim/split/concat/speed/resize/crop |
| 2 | `video_convert` | Format/compress/GIF/thumbnail/responsive |
| 3 | `video_analyze` | Metadata/scenes/silence/validate |
| 4 | `video_overlay` | Text/subtitle/watermark/lower_third/hook |
| 5 | `video_filter` | Color correct/cinematic/blur BG/stabilize |
| 6 | `video_audio` | Extract/replace/volume/normalize/fade/denoise/mute |
| 7 | `video_ai` | Describe/transcribe/highlights/caption/moderate/smart crop |
| 8 | `video_batch` | Multi-step batch processing |

---

## 6. Archive & ZIP (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `archive_core` | `canvas_archive_core` | Create/extract/repack/rename/compress/split/merge (ZIP/TAR/TAR.GZ) |
| 2 | `archive_edit` | `canvas_archive_edit` | In-place ZIP editing (add/remove/replace/edit/patch config) |
| 3 | `archive_structure` | `canvas_archive_structure` | Inspect/validate/normalize/flatten/nest |
| 4 | `archive_security` | `canvas_archive_security` | Zip bomb check/size limit/symlink/encrypt/scan |
| 5 | `archive_bulk` | `canvas_archive_bulk` | Bulk extract/rezip/rename/dedup/chunk |
| 6 | `archive_convert` | `canvas_archive_convert` | Format conversion (ZIP↔TAR↔TAR.GZ↔7Z↔RAR) |
| 7 | `archive_intelligence` | `canvas_archive_intelligence` | AI analysis (summarize/find/search/readme/detect/secrets) |
| 8 | `archive_deploy` | `canvas_archive_deploy` | Dev packaging (build/deploy/env/strip/optimize/version) |

---

## 7. Developer Tools (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `dev_filesystem` | `canvas_dev_filesystem` | Project tree/file stats/diff/duplicates/disk usage |
| 2 | `dev_search` | `canvas_dev_search` | Grep/find by name/content/regex/find-and-replace |
| 3 | `dev_intelligence` | `canvas_dev_intelligence` | Symbols/references/definitions/language detect/imports/framework |
| 4 | `dev_debug` | `canvas_dev_debug` | Error parse/stack trace/lint/dependency audit/dead code/TODOs |
| 5 | `dev_test` | `canvas_dev_test` | Run/mock/coverage/report (Jest/Vitest/Pytest) |
| 6 | `dev_git` | `canvas_dev_git` | Clone/commit/push/PR/branch/merge/history/blame |
| 7 | `dev_npm` | `canvas_dev_npm` | Install/update/audit/publish/version/script |
| 8 | `dev_docker` | `canvas_dev_docker` | Build/run/compose/push/registry/health check |

**Also available:** `generate_code`, `debug_code`, `think_step_by_step`, `search_in_files`, `find_file_by_name`, `run_command`, `git_status`, `git_log`, `get_symbols`, `read_json`, `summarize_file`, `run_code`

---

## 8. Web & Frontend (7)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `web_analyze` | `canvas_web_analyze` | HTML validate/CSS analyze/accessibility/responsive/SEO/performance |
| 2 | `web_scaffold` | `canvas_web_scaffold` | Generate React/Next.js components/routes/forms/hooks/stores |
| 3 | `web_optimize` | `canvas_web_optimize` | Meta tags/sitemap/robots.txt/PWA manifest/service worker |
| 4 | `web_transform` | `canvas_web_transform` | Tailwind config/dark mode/PWA setup/responsive/animations |
| 5 | `web_screenshot` | `canvas_web_screenshot` | Capture webpage (full page/responsive/element/PDF) |
| 6 | `web_lighthouse` | `canvas_web_lighthouse` | Performance audit (speed/accessibility/SEO/best practices) |
| 7 | `web_scrape` | `canvas_web_scrape` | Extract structured data (tables/links/text/JSON-LD) |

---

## 9. Database (6)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `db_query` | `canvas_db_query` | Execute SQL (SELECT/INSERT/UPDATE/DELETE/JOIN) |
| 2 | `db_schema` | `canvas_db_schema` | Inspect/create/alter tables/indexes/constraints |
| 3 | `db_backup` | `canvas_db_backup` | Export/import/snapshot/restore |
| 4 | `db_migrate` | `canvas_db_migrate` | Run migrations/version control |
| 5 | `db_analyze` | `canvas_db_analyze` | Query optimization/explain plan/statistics |
| 6 | `db_connect` | `canvas_db_connect` | Connect to PostgreSQL/MySQL/SQLite/MongoDB |

---

## 10. API & Integrations (11)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `api_request` | `canvas_api_request` | HTTP requests (GET/POST/PUT/DELETE/PATCH with auth/headers) |
| 2 | `api_mock` | `canvas_api_mock` | Create mock endpoints/responses/delays |
| 3 | `api_document` | `canvas_api_document` | Generate OpenAPI/Swagger docs from code |
| 4 | `api_test` | `canvas_api_test` | Automated API testing (assertions/load test) |
| 5 | `api_transform` | `canvas_api_transform` | GraphQL/REST conversion/schema validation |
| 6 | `api_validate` | `canvas_api_validate` | Input/schema validation |
| 7 | `api_proxy` | `canvas_api_proxy` | API proxy with CORS/cache/transform |
| 8 | `api_diff` | `canvas_api_diff` | Compare API schemas/responses |
| 9 | `webhook_listen` | `canvas_webhook_listen` | Listen for webhooks/events/log traffic |
| 10 | `sdk_generate` | `canvas_sdk_generate` | Auto-generate SDK from API spec |
| 11 | `http_request` | — | Simple HTTP request (GET/POST/PUT/DELETE) |

---

## 11. AI & ML (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `llm_chat` | `canvas_llm_chat` | Multi-turn conversations (GPT/Claude/Mistral) |
| 2 | `llm_embed` | `canvas_llm_embed` | Text embeddings (semantic search) |
| 3 | `llm_finetune` | `canvas_llm_finetune` | Fine-tune models on custom data |
| 4 | `llm_analyze` | `canvas_llm_analyze` | Text analysis (sentiment/classify/entity/topic) |
| 5 | `llm_moderate` | `canvas_llm_moderate` | Content moderation/toxicity detection |
| 6 | `ml_train` | `canvas_ml_train` | Train/evaluate models (sklearn/TensorFlow/PyTorch) |
| 7 | `ml_predict` | `canvas_ml_predict` | Load/run pre-trained models (inference) |
| 8 | `ml_pipeline` | `canvas_ml_pipeline` | ML pipeline management |

---

## 12. AI Orchestration (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `llm_router` | `canvas_llm_router` | Route queries to best model by task type/priority |
| 2 | `llm_cost_optimize` | `canvas_llm_cost_optimize` | Token cost estimation/cheapest model/budget tracking |
| 3 | `llm_guardrail` | `canvas_llm_guardrail` | Prompt injection detection/input validation/output sanitization |
| 4 | `llm_evaluate` | `canvas_llm_evaluate` | Grade AI responses/compare models/test suites |
| 5 | `agent_reflect` | `canvas_agent_reflect` | Self-evaluation/critique/improvement suggestions |
| 6 | `llm_fallback` | `canvas_llm_fallback` | Ordered model fallback chains for reliability |
| 7 | `llm_cache` | `canvas_llm_cache` | Response caching with TTL/stats/savings tracking |
| 8 | `agent_handoff` | `canvas_agent_handoff` | Transfer context between agents/accept/reject/rollback |

---

## 13. Security — Basic (9)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `crypto_hash` | `canvas_crypto_hash` | SHA/MD5/bcrypt hashing |
| 2 | `crypto_encrypt` | `canvas_crypto_encrypt` | Encrypt/decrypt (AES-256-GCM/RSA) |
| 3 | `crypto_sign` | `canvas_crypto_sign` | Sign/verify cryptographic signatures |
| 4 | `scan_secrets` | `canvas_scan_secrets` | Detect exposed API keys/credentials |
| 5 | `scan_malware` | `canvas_scan_malware` | File scanning (VirusTotal integration) |
| 6 | `auth_generate` | `canvas_auth_generate` | JWT/OAuth tokens/API keys |
| 7 | `scan_dependency` | `canvas_scan_dependency` | Dependency vulnerability audit |
| 8 | `password_audit` | `canvas_password_audit` | Password strength/policy/generation |
| 9 | `ssl_inspect` | `canvas_ssl_inspect` | SSL certificate inspection/validation |

---

## 14. Advanced Security (11)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `scan_vulnerabilities` | `canvas_scan_vulnerabilities` | SAST/DAST/SCA/container/IaC scanning |
| 2 | `policy_enforce` | `canvas_policy_enforce` | SOC2/ISO27001/GDPR/HIPAA/PCI-DSS compliance |
| 3 | `threat_model` | `canvas_threat_model` | STRIDE/DREAD analysis/attack trees/risk matrix |
| 4 | `incident_response` | `canvas_incident_response` | Create/triage/contain/forensics/playbooks |
| 5 | `pentest_recon` | `canvas_pentest_recon` | Port scan/fingerprint/subdomain/DNS/SSL/header audit |
| 6 | `waf_manage` | `canvas_waf_manage` | WAF rules/IP block/rate limit/geo-block/OWASP CRS |
| 7 | `siem_query` | `canvas_siem_query` | Search events/correlate/triage alerts/threat intel |
| 8 | `zero_trust` | `canvas_zero_trust` | Identity verify/device posture/micro-segment/access policy |
| 9 | `container_security` | `canvas_container_security` | Image scan/runtime protect/admission/CIS benchmark |
| 10 | `api_security` | `canvas_api_security` | Auth audit/OWASP API Top-10/schema fuzz/JWT audit |
| 11 | `supply_chain` | `canvas_supply_chain` | SBOM (SPDX)/provenance/signing/license audit |

---

## 15. Agent Intelligence (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `agent_memory` | `canvas_agent_memory` | Save/get/clear/search/stats on persistent memory |
| 2 | `agent_safety` | `canvas_agent_safety` | Permission checks/approval/audit log |
| 3 | `agent_ui` | `canvas_agent_ui` | Show messages/warnings/errors/toasts/progress/ask user |
| 4 | `agent_control` | `canvas_agent_control` | Switch modes/get state/cancel tasks/set context |
| 5 | `editor_select` | `canvas_editor_select` | Get/insert/replace selection, cursor position |
| 6 | `agent_workflow` | `canvas_agent_workflow` | Multi-step agent workflow orchestration |
| 7 | `agent_delegate` | `canvas_agent_delegate` | Assign task to autonomous sub-agent |
| 8 | `agent_metrics` | `canvas_agent_metrics` | Agent performance/usage metrics |

**Also available:** `canvas_save_context` / `canvas_recall_context` (persistent key-value storage)

> **Undocumented aliases in agent-tools-service:** `save_context` and `recall_context` are also available as non-canvas agent tools for persistent key-value storage per user/agent.

---

## 16. Content & Markdown (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `markdown_convert` | `canvas_markdown_convert` | Convert to HTML/LaTeX/plain text |
| 2 | `markdown_validate` | `canvas_markdown_validate` | Check links/syntax/frontmatter/heading hierarchy |
| 3 | `markdown_generate` | `canvas_markdown_generate` | Generate README/changelog/API docs/contributing guide |
| 4 | `markdown_toc` | `canvas_markdown_toc` | Auto-generate table of contents |
| 5 | `markdown_format` | `canvas_markdown_format` | Normalize whitespace/headings/list markers |
| 6 | `markdown_merge` | `canvas_markdown_merge` | Merge multiple documents with separators |
| 7 | `markdown_extract` | `canvas_markdown_extract` | Extract headings/links/images/code/frontmatter/tables/todos |
| 8 | `markdown_slides` | `canvas_markdown_slides` | Convert to Reveal.js presentation slides |

---

## 17. Analytics & Monitoring (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `analytics_track` | `canvas_analytics_track` | Log events/metrics/user behavior to PostgreSQL |
| 2 | `analytics_dashboard` | `canvas_analytics_dashboard` | Real-time stats/charts/tool usage/user activity |
| 3 | `analytics_export` | `canvas_analytics_export` | Export events as CSV/JSON with filters |
| 4 | `log_parse` | `canvas_log_parse` | Analyze logs (errors/warnings/timeline/patterns) |
| 5 | `log_aggregate` | `canvas_log_aggregate` | Aggregate by severity/hour/pattern/source |
| 6 | `monitor_health` | `canvas_monitor_health` | System health (DB/memory/uptime) or URL probe |
| 7 | `telemetry_send` | `canvas_telemetry_send` | Send telemetry to internal DB + optional external endpoint |
| 8 | `metrics_collect` | `canvas_metrics_collect` | System metrics (CPU/memory/Node.js) + custom metrics |

---

## 18. Workflow & Automation (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `workflow_create` | `canvas_workflow_create` | Create multi-step pipelines (conditional/parallel/dependencies) |
| 2 | `workflow_execute` | `canvas_workflow_execute` | Run workflows with state tracking/dry-run/variables |
| 3 | `workflow_schedule` | `canvas_workflow_schedule` | Cron-based/event-triggered/one-time scheduling |
| 4 | `workflow_visualize` | `canvas_workflow_visualize` | DAG visualization (Mermaid/ASCII/JSON) |
| 5 | `workflow_optimize` | `canvas_workflow_optimize` | Suggest parallelization/batching/error handling |
| 6 | `workflow_template` | `canvas_workflow_template` | Pre-built templates (CI/CD/data pipeline/security audit) |
| 7 | `workflow_history` | `canvas_workflow_history` | Execution history/timing/replay past runs |
| 8 | `workflow_validate` | `canvas_workflow_validate` | Check dependencies/circular refs/unreachable steps |

---

## 19. Knowledge Graph (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `kg_create` | `canvas_kg_create` | Create entities/relationships (typed nodes, weighted edges) |
| 2 | `kg_query` | `canvas_kg_query` | Traverse/path-find/semantic search/pattern match |
| 3 | `kg_visualize` | `canvas_kg_visualize` | Render as Mermaid/ASCII/JSON/DOT graph |
| 4 | `kg_merge` | `canvas_kg_merge` | Deduplicate entities (fuzzy matching/consolidation) |
| 5 | `kg_reason` | `canvas_kg_reason` | Inference/transitive closure/contradiction/classify |
| 6 | `kg_import` | `canvas_kg_import` | Bulk import from JSON/CSV/RDF triples |
| 7 | `kg_export` | `canvas_kg_export` | Export as JSON-LD/RDF/CSV |
| 8 | `kg_stats` | `canvas_kg_stats` | Counts/type distributions/density/clustering/degree |

---

## 20. Growth & Marketing (10)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `growth_analyze` | `canvas_growth_analyze` | Funnel conversion/churn/retention/engagement scoring |
| 2 | `pricing_simulate` | `canvas_pricing_simulate` | Model tiers/forecast revenue/price elasticity |
| 3 | `ab_test_run` | `canvas_ab_test_run` | Create/start/pause/stop A/B experiments |
| 4 | `ab_test_analyze` | `canvas_ab_test_analyze` | Frequentist/Bayesian significance/timeline/segment |
| 5 | `ab_test` | — | Unified A/B test tool (create/start/pause/stop — agent-tools alias) |
| 6 | `lead_enrich` | `canvas_lead_enrich` | Enrich leads/score/segment/dedupe/validate emails |
| 7 | `campaign_generate` | `canvas_campaign_generate` | Email/ad/social/landing page/drip sequence generation |
| 8 | `cohort_analyze` | `canvas_cohort_analyze` | Retention tables/LTV/behavior segmentation |
| 9 | `funnel_optimize` | `canvas_funnel_optimize` | Drop-off analysis/recommendations/simulate/benchmark |
| 10 | `attribution_model` | `canvas_attribution_model` | First/last touch/linear/time-decay/U-shaped/ROI |

---

## 21. Collaboration & Team (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `team_invite` | `canvas_team_invite` | Send/list/accept/reject/revoke invitations |
| 2 | `role_assign` | `canvas_role_assign` | RBAC: assign/revoke/check/create custom roles |
| 3 | `comment_thread` | `canvas_comment_thread` | Contextual discussions on files/code (create/reply/resolve) |
| 4 | `task_assign` | `canvas_task_assign` | Create/assign/update/complete/track workload |
| 5 | `approval_flow` | `canvas_approval_flow` | Multi-step approval chains (submit/approve/reject/escalate) |
| 6 | `activity_log` | `canvas_activity_log` | Team activity feed/query/reports/audit trail |
| 7 | `access_audit` | `canvas_access_audit` | Access review/anomaly/compliance/least privilege |
| 8 | `notify_team` | `canvas_notify_team` | Alerts/broadcasts/reminders (email/in-app/Slack/webhook) |

---

## 22. Data Science & ML (8)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `data_profile` | `canvas_data_profile` | Schema/types/stats/nulls/duplicates/correlations/quality |
| 2 | `data_clean` | `canvas_data_clean` | Drop nulls/fill/dedup/outliers/normalize/coerce/auto-clean |
| 3 | `data_visualize` | `canvas_data_visualize` | Bar/line/pie/scatter/heatmap/treemap/funnel/gauge charts |
| 4 | `feature_engineer` | `canvas_feature_engineer` | Derive/bin/encode/date features/polynomial/importance |
| 5 | `model_compare` | `canvas_model_compare` | Train/cross-validate/rank by accuracy/F1/AUC/RMSE |
| 6 | `data_transform` | `canvas_data_transform` | Pivot/unpivot/group-by/join/sort/filter/reshape |
| 7 | `data_pipeline` | `canvas_data_pipeline` | Multi-step ETL pipelines/validate/schedule/lineage |
| 8 | `model_explain` | `canvas_model_explain` | SHAP feature importance/partial dependence/bias/fairness |

---

## 23. Geospatial (10)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `geo_geocode` | `canvas_geo_geocode` | Forward/reverse geocode/batch/validate/autocomplete |
| 2 | `geo_route` | `canvas_geo_route` | Directions/optimize stops/alternatives/ETA/isochrones |
| 3 | `geo_distance` | `canvas_geo_distance` | Haversine/vincenty/matrix/area/point-in-polygon/bearing |
| 4 | `geo_fence` | `canvas_geo_fence` | Create circle/polygon/rect fences/check/trigger |
| 5 | `geo_search` | `canvas_geo_search` | POI/nearby places/text search/autocomplete/categories |
| 6 | `geo_timezone` | `canvas_geo_timezone` | Lookup/convert/UTC offset/DST status |
| 7 | `geo_elevation` | `canvas_geo_elevation` | Point/path profiles/area/slope/terrain classification |
| 8 | `geo_ip` | `canvas_geo_ip` | IP geolocation/ISP/VPN detection/batch |
| 9 | `geo_cluster` | `canvas_geo_cluster` | K-means/DBSCAN/hierarchical/heatmap/convex hull |
| 10 | `geo_transform` | `canvas_geo_transform` | CRS conversion/DMS↔decimal/GeoJSON/WKT/buffer |

---

## 24. Cloud & Infrastructure (11)

| # | Tool | Canvas Name | What It Does |
|---|------|------------|--------------|
| 1 | `cloud_deploy` | `canvas_cloud_deploy` | Deploy/rollback/promote/destroy (AWS/GCP/Azure/DO/Heroku) |
| 2 | `cloud_scale` | `canvas_cloud_scale` | Auto-scaling policies/schedule/scale-to-zero |
| 3 | `cloud_logs` | `canvas_cloud_logs` | Fetch/search/tail/export/analyze cloud logs |
| 4 | `cloud_secrets` | `canvas_cloud_secrets` | Get/set/rotate/audit/version secrets |
| 5 | `cloud_cost` | `canvas_cloud_cost` | Spend summary/forecast/optimize/budget alerts |
| 6 | `cloud_storage` | `canvas_cloud_storage` | S3/GCS/Blob: upload/download/presign/lifecycle/ACL |
| 7 | `cloud_dns` | `canvas_cloud_dns` | DNS records/zones/health checks/propagation |
| 8 | `cloud_monitor` | `canvas_cloud_monitor` | Health/alarms/dashboards/metrics/SLOs/incidents |
| 9 | `cloud_network` | `canvas_cloud_network` | VPC/subnets/firewall/load balancers/peering/NAT |
| 10 | `cloud_container` | `canvas_cloud_container` | ECS/GKE/AKS: cluster/service/pods/scale/rollout |
| 11 | `cloud_iam` | `canvas_cloud_iam` | Users/roles/policies/service accounts/MFA/audit |

---

## 25. Canvas IDE Project Tools (7)

These are canvas-only tools for managing projects within the IDE:

| # | Canvas Name | What It Does |
|---|------------|--------------|
| 1 | `canvas_terminal_run` | Execute shell commands in project sandbox (npm/git/build) |
| 2 | `canvas_build_validate` | Validate project build (syntax/deps/imports) |
| 3 | `canvas_project_set_framework` | Set framework (html/vite_react/nextjs/express/vue/svelte/astro) |
| 4 | `canvas_project_add_dependency` | Add npm packages |
| 5 | `canvas_project_set_env` | Set environment variables |
| 6 | `canvas_search_files` | Full-text search across project files |
| 7 | `canvas_deploy` | Deploy to Vercel/Railway/Netlify/Cloudflare/OneLast AI |

---

## 26. Business & Enterprise (50+)

Additional tools available in the agent-tools-service for business workflows:

### Finance & Accounting
| Tool | What It Does |
|------|-------------|
| `invoice_generate` | Generate invoices |
| `expense_track` | Expense tracking |
| `financial_report` | Financial reports |
| `tax_calculate` | Tax calculations |
| `budget_plan` | Budget planning |
| `payroll_calculate` | Payroll processing |
| `currency_convert` | Currency conversion |
| `payment_process` | Payment processing |

### Sales & CRM
| Tool | What It Does |
|------|-------------|
| `deal_forecast` | Sales deal forecasting |
| `lead_track` | Lead tracking |
| `sales_report` | Sales reports |
| `customer_profile` | Customer profiling |
| `pipeline_manage` | Sales pipeline management |
| `forecast_model` | Revenue forecasting |

### HR & People
| Tool | What It Does |
|------|-------------|
| `employee_onboard` | Employee onboarding workflows |
| `interview_schedule` | Interview scheduling |
| `performance_review` | Performance reviews |
| `job_post` | Job posting generation |
| `resume_parse` | Resume/CV parsing |
| `org_chart` | Organization chart generation |

### Marketing & Content
| Tool | What It Does |
|------|-------------|
| `seo_audit` | SEO analysis |
| `keyword_research` | Keyword research |
| `social_post` | Social media post generation |
| `content_calendar` | Content calendar management |
| `newsletter_create` | Newsletter creation |
| `brand_monitor` | Brand monitoring |
| `campaign_track` | Campaign performance tracking |
| `trend_analyze` | Trend analysis |

### Legal & Compliance
| Tool | What It Does |
|------|-------------|
| `contract_draft` | Contract drafting |
| `contract_analyze` | Contract analysis |
| `nda_generate` | NDA generation |
| `terms_generate` | Terms of service generation |
| `compliance_check` | Compliance checks |
| `privacy_audit` | Privacy audit |
| `regulatory_report` | Regulatory reporting |

### Project Management
| Tool | What It Does |
|------|-------------|
| `project_create` | Project creation |
| `task_manage` | Task management |
| `sprint_plan` | Sprint planning |
| `gantt_generate` | Gantt chart generation |
| `milestone_track` | Milestone tracking |
| `resource_allocate` | Resource allocation |
| `deadline_track` | Deadline tracking |
| `report_generate` | Report generation |

### Communication
| Tool | What It Does |
|------|-------------|
| `email_draft` | Email drafting |
| `email_template` | Email template generation |
| `sms_send` | SMS sending |
| `meeting_schedule` | Meeting scheduling |
| `calendar_manage` | Calendar management |
| `notification_send` | Push notifications |
| `proposal_generate` | Proposal generation |

### Data & Analytics
| Tool | What It Does |
|------|-------------|
| `data_export` | Data export (CSV/JSON/Excel) |
| `pivot_table` | Pivot table generation |
| `kpi_dashboard` | KPI dashboard |
| `ip_search` | IP lookup/intelligence |

---

## Architecture

```
canvas-studio (Frontend - Vite/React/TS)  v2.1.0
  ├── App.tsx → SSE streaming → /api/canvas/agent-stream
  │     ├── tool_start events → show progress
  │     └── tool_result events → apply file changes
  ├── components/          (16 top-level + 6 subdirs: ai/, billing/, deploy/, editor/, preview/, shared/, sidebar/, video/)
  ├── services/            (canvasAppsService, dbStorage, deploymentService, editorBridge, speechService, videoEditorService)
  ├── stores/              (buildStore, deployStore, draftsStore, editorStore, projectStore, terminalStore, videoEditorStore)
  └── hooks/

canvas-studio-backend (Backend - Express/Node.js)  server.js on port 3006
  ├── routes/  (22 files, 12,408 lines)
  │   ├── api-router.js              → Main API router (mounts all sub-routers under /api)
  │   ├── canvas-routes.js           → Agent stream endpoint (/api/canvas)
  │   ├── canvas-project-routes.js   → Project CRUD (/api/canvas-projects)
  │   ├── canvas-builder-routes.js   → Canvas builder flows (/api/canvas-builder)
  │   ├── canvas-git-routes.js       → Virtual git snapshots (/api/canvas-git)
  │   ├── canvas-database-routes.js  → DB management (/api/database)
  │   ├── canvas-deploy-routes.js    → Deploy to Vercel/Railway/etc. (/api/canvas)
  │   ├── canvas-image-routes.js     → Image processing (/api/canvas-images)
  │   ├── canvas-builds-routes.js    → Build management (/api/builds + /api/canvas/builds)
  │   ├── canvas-deps-routes.js      → Dependency management (/api/canvas-deps)
  │   ├── canvas-env-routes.js       → Environment variables (/api/canvas-env)
  │   ├── canvas-monitoring-routes.js → Monitoring (/api/monitoring)
  │   ├── canvas-asset-routes.js     → Asset uploads/management (/api/assets)
  │   ├── canvas-video-editor-routes.js → Video editor API (/api/video-editor)
  │   ├── canvas-agent-ops-routes.js → Agent operations (/api/agent-ops)
  │   ├── editor-bridge-routes.js    → Editor state sync (/api/editor)
  │   ├── apps-routes.js             → Canvas apps CRUD (/api/apps)
  │   ├── app-hosting-routes.js      → App hosting & deployment (/api/apps/hosting)
  │   ├── sandbox-routes.js          → Sandbox execution (/api/sandbox)
  │   ├── agentSubscriptions.js      → Subscription/plan management (/api/subscriptions)
  │   ├── analytics.js               → Error reporting from frontend (/api/analytics)
  │   └── user-preferences.js        → User preferences/state (/api/user/preferences)
  ├── lib/  (21 files, 48,997 lines)
  │   ├── canvas-tool-definitions.js   → 200 tool schemas (source of truth)
  │   ├── canvas-tool-executor.js      → Dispatch switch (195 cases + framework sub-routing)
  │   ├── agent-tools-service.js       → 287 tool implementations (23,095 lines)
  │   ├── agent-intelligence-service.js → Agent memory/safety/UI/control (1,584 lines)
  │   ├── web-dev-tools-service.js     → Dev filesystem/search/intelligence/debug (2,650 lines)
  │   ├── web-frontend-service.js      → Web analyze/scaffold/optimize/transform (2,579 lines)
  │   ├── image-processing-service.js  → 12 image tools — Sharp + AI (3,074 lines)
  │   ├── video-processing-service.js  → 8 video tools — FFmpeg + AI (2,496 lines)
  │   ├── archive-processing-service.js → 8 archive tools (3,497 lines)
  │   ├── ai-canvas-provider.js        → AI model provider routing (385 lines)
  │   ├── analytics-tracker.js         → Analytics event tracker (651 lines)
  │   ├── auth-middleware.js           → JWT/session auth middleware (443 lines)
  │   ├── azure-vision-service.js      → Azure Computer Vision integration (500 lines)
  │   ├── cache.js                     → Redis/in-memory cache + rate limiters (363 lines)
  │   ├── cloud-storage.js             → S3 cloud storage client (217 lines)
  │   ├── job-queue.js                 → Background job queue (419 lines)
  │   ├── job-workers.js               → Job worker implementations (435 lines)
  │   ├── plan-middleware.js           → Subscription plan gating middleware (58 lines)
  │   ├── prisma.js                    → Prisma client singleton (53 lines)
  │   ├── source-utils.js              → Source file utilities (88 lines)
  │   └── tracking-middleware.js       → Visitor/pageview/API tracking (208 lines)
  ├── services/  (3 files)
  │   ├── editor-bridge.js             → Real-time editor state via Socket.IO (929 lines)
  │   ├── email.js                     → Email service — transactional + templates (1,070 lines)
  │   └── subscription-cron.js         → Subscription expiration cron job (83 lines)
  ├── models/
  ├── prisma/                          → schema.prisma (1,923 lines, 59 models)
  ├── sandbox-container/               → Docker sandbox for code execution
  └── uploads/
```

---

## Tool Naming Convention

- **Canvas tools** (used by IDE agent): `canvas_<category>_<action>` → e.g. `canvas_file_create`, `canvas_db_query`
- **Agent tools** (non-prefixed): `<action>` or `<category>_<action>` → e.g. `web_search`, `generate_image`
- **Image tools** (delegated): No `canvas_` prefix → e.g. `image_transform`, `generate_image`

---

## Summary by Category

| Category | Tools | Status |
|----------|-------|--------|
| Core Utilities | 8 | ✅ All implemented |
| File System | 20 | ✅ All implemented |
| Document Parsing | 7 | ✅ All implemented |
| Image Processing | 13 | ✅ All implemented (DALL-E 3 + Sharp) |
| Video Processing | 8 | ✅ All implemented (FFmpeg + AI) |
| Archive & ZIP | 8 | ✅ All implemented |
| Developer Tools | 8 (+12 helpers) | ✅ All implemented |
| Web & Frontend | 7 | ✅ All implemented |
| Database | 6 | ✅ All implemented |
| API & Integrations | 11 | ✅ All implemented |
| AI & ML | 8 | ✅ All implemented |
| AI Orchestration | 8 | ✅ All implemented |
| Security (Basic) | 9 | ✅ All implemented |
| Advanced Security | 11 | ✅ All implemented |
| Agent Intelligence | 8 (+2 context) | ✅ All implemented |
| Content & Markdown | 8 | ✅ All implemented |
| Analytics & Monitoring | 8 | ✅ All implemented |
| Workflow & Automation | 8 | ✅ All implemented |
| Knowledge Graph | 8 | ✅ All implemented |
| Growth & Marketing | 10 | ✅ All implemented |
| Collaboration & Team | 8 | ✅ All implemented |
| Data Science & ML | 8 | ✅ All implemented |
| Geospatial | 10 | ✅ All implemented |
| Cloud & Infrastructure | 11 | ✅ All implemented |
| Canvas IDE Project | 7 | ✅ All implemented |
| Business & Enterprise | 50+ | ✅ All implemented |
| **TOTAL** | **~298 unique** | **✅ All defined, dispatched & implemented** |

---

## Known Gaps (Not Yet Implemented)

| Tool | Description | Workaround |
|------|-------------|------------|
| `format_code` | Prettier/Black/autopep8 formatting | Use `canvas_terminal_run` with `npx prettier` |
| `lint_code` | ESLint/Pylint/Rustfmt linting | Use `canvas_terminal_run` with `npx eslint` |
| `git_stash` | Git stash support | Virtual git uses snapshots — commit instead |
| `git_merge` | Branch merging | Single "main" branch in virtual git |
| `rename_symbol` | Cross-file symbol rename | Use `dev_search` find-and-replace |
| `generate_speech` | Text-to-speech (TTS) | Only speech-to-text (Whisper) available |
