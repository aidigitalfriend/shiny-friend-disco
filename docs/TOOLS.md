# One Last AI — Complete Tools Reference

> **Total Tools: 389** (188 Agent Tools + 201 Canvas Tools)
> Agent Tools: `frontend/components/universal-chat/` → `backend/lib/agent-tools-service.js`
> Canvas Tools: `frontend/components/universal-chat/universal-canvas/` → `backend/lib/canvas-tool-definitions.js`
> Last updated: February 2026

---

## Summary

| System | Tool Count | Categories | Backend |
|--------|-----------|------------|---------|
| **Universal Chat (Agent Tools)** | 188 | 24 | agent-tools-service.js (12,233 lines) |
| **Canvas Build (Canvas Tools)** | 201 | 22 | canvas-tool-definitions.js (~3,770 lines) |
| **Grand Total** | **389** | **46** | — |

---

---

## Part 1: Universal Chat — Agent Tools (188 tools, 24 categories)

### V2.0 Tools (132 tools, 16 categories)

---

### 📁 File System (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| createFile | Creates a new file with specified content at a given path |
| readFile | Reads and returns the contents of a file |
| modifyFile | Modifies an existing file's content (insert, replace, append) |
| listFiles | Lists files and directories at a given path |
| deleteFile | Deletes a file or directory |
| fileExists | Checks if a file or directory exists at a path |
| getProjectTree | Returns the full project directory tree structure |

---

### 📄 Document Parsing (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| parsePDF | Extracts text, metadata, and structure from PDF documents |
| parseOffice | Parses Office documents (DOCX, XLSX, PPTX) and extracts content |
| parseCSV | Parses CSV files into structured data with column detection |
| parseJSON | Parses and validates JSON files with schema analysis |
| parseXML | Parses XML documents and converts to structured data |
| parseMarkdown | Parses Markdown files into AST/HTML with metadata extraction |
| parseArchive | Inspects archive contents (ZIP, TAR) without full extraction |

---

### 🖼️ Image Processing (11 tools)

| Tool Name | What It Does |
|-----------|-------------|
| imageResize | Resizes images to specified dimensions with quality control |
| imageCrop | Crops images to specified regions or aspect ratios |
| imageRotate | Rotates and flips images by specified degrees |
| imageWatermark | Adds text or image watermarks to images |
| imageConvert | Converts images between formats (PNG, JPEG, WebP, AVIF, etc.) |
| imageThumbnail | Generates optimized thumbnail versions of images |
| imageMetadata | Extracts EXIF, IPTC, and XMP metadata from images |
| imageComposite | Composites/overlays multiple images together |
| imageFilter | Applies visual filters (blur, sharpen, grayscale, sepia, etc.) |
| imageBatch | Processes multiple images with the same operation in bulk |
| imageOptimize | Optimizes images for web (compression, format, quality) |

---

### 🎬 Video Processing (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| videoTransform | Transforms video properties (resize, crop, rotate, speed) |
| videoConvert | Converts videos between formats (MP4, WebM, AVI, MOV, etc.) |
| videoAnalyze | Analyzes video metadata, codec info, bitrate, and quality |
| videoOverlay | Adds text, image, or video overlays to videos |
| videoFilter | Applies visual filters and effects to videos |
| videoAudio | Extracts, replaces, or mixes audio in video files |
| videoAI | AI-powered video operations (scene detection, summarization) |
| videoBatch | Processes multiple videos with the same operation in bulk |

---

### 🎵 Audio Processing (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| audioConvert | Converts audio between formats (MP3, WAV, OGG, FLAC, AAC) |
| audioTrim | Trims audio to specified start/end times |
| audioMerge | Merges multiple audio files into one |
| audioMetadata | Extracts metadata and waveform data from audio files |
| audioNormalize | Normalizes audio volume levels |
| audioEffects | Applies audio effects (reverb, echo, pitch shift, speed) |
| audioTranscribe | Transcribes audio to text using AI speech recognition |

---

### 💻 Code Execution (6 tools)

| Tool Name | What It Does |
|-----------|-------------|
| executeCode | Executes code in a sandboxed environment (JS, Python, etc.) |
| runShellCommand | Runs shell commands in a secure sandbox |
| installPackage | Installs npm/pip packages in the sandbox |
| lintCode | Lints code for errors and style issues |
| formatCode | Formats code using language-specific formatters (Prettier, etc.) |
| testCode | Runs unit tests and returns results |

---

### 🌤️ Weather (3 tools)

| Tool Name | What It Does |
|-----------|-------------|
| getWeather | Gets current weather conditions for a location |
| getAirQuality | Gets air quality index and pollutant data for a location |
| getWeatherForecast | Gets multi-day weather forecast for a location |

---

### 🌐 Web (5 tools)

| Tool Name | What It Does |
|-----------|-------------|
| webSearch | Searches the web and returns relevant results |
| fetchUrl | Fetches content from a URL (HTML, JSON, text) |
| scrapeWebpage | Scrapes and extracts structured data from web pages |
| checkWebsiteStatus | Checks website availability, response time, and HTTP status |
| analyzeSEO | Analyzes a webpage's SEO (meta tags, headings, keywords, etc.) |

---

### 🔧 Dev Tools (4 tools)

| Tool Name | What It Does |
|-----------|-------------|
| devFilesystem | Advanced filesystem operations (watch, search, analyze) |
| devSearch | Code search across files with regex and semantic matching |
| devIntelligence | Code intelligence (AST analysis, dependency graphs, metrics) |
| devDebug | Debug tools (breakpoint analysis, variable inspection, profiling) |

---

### 🗄️ Database (6 tools)

| Tool Name | What It Does |
|-----------|-------------|
| dbQuery | Executes database queries (read-only or write with approval) |
| dbSchema | Inspects and manages database schemas and tables |
| dbMigrate | Creates and runs database migrations |
| dbBackup | Creates database backups and snapshots |
| dbSeed | Seeds database with sample or test data |
| dbMonitor | Monitors database health, connections, and performance |

---

### 🔌 API Tools (10 tools)

| Tool Name | What It Does |
|-----------|-------------|
| apiRequest | Makes HTTP requests to external APIs (GET, POST, PUT, DELETE) |
| apiTest | Tests API endpoints with assertions and validation |
| apiMock | Creates mock API endpoints for testing |
| apiDocument | Generates API documentation from endpoints or specs |
| apiTransform | Transforms API responses between formats (JSON, XML, CSV) |
| webhookListen | Sets up webhook listeners for incoming events |
| sdkGenerate | Generates client SDKs from API specifications |
| apiValidate | Validates API requests/responses against schemas |
| apiProxy | Proxies API requests with transformation, caching, and logging |
| apiDiff | Compares two API versions and shows differences |

---

### 🤖 AI/ML (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| llmChat | Sends prompts to LLMs and returns completions |
| llmEmbed | Generates text embeddings for semantic search |
| llmFinetune | Manages LLM fine-tuning jobs and datasets |
| mlTrain | Trains ML models on provided datasets |
| mlPredict | Runs inference/predictions using trained ML models |
| llmAnalyze | Analyzes text (summarize, keywords, language, sentiment) |
| llmModerate | Moderates content for safety, toxicity, and PII |
| mlPipeline | Manages end-to-end ML pipelines (data → train → evaluate) |

---

### 🔒 Security (9 tools)

| Tool Name | What It Does |
|-----------|-------------|
| cryptoHash | Generates cryptographic hashes (SHA-256, MD5, bcrypt, etc.) |
| cryptoEncrypt | Encrypts/decrypts data using AES, RSA, or other algorithms |
| cryptoSign | Creates and verifies digital signatures |
| scanSecrets | Scans code for exposed secrets, API keys, and passwords |
| scanMalware | Scans files and code for malware patterns |
| authGenerate | Generates auth tokens (JWT, API keys, OAuth, UUID) |
| scanDependency | Scans dependencies for known vulnerabilities |
| passwordAudit | Audits password strength and checks against breach databases |
| sslInspect | Inspects SSL/TLS certificates and security configuration |

---

### ✍️ Content/Markdown (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| markdownRender | Renders Markdown to HTML with syntax highlighting |
| markdownConvert | Converts between Markdown and other formats (HTML, PDF, DOCX) |
| markdownTemplates | Generates Markdown from templates (README, changelog, etc.) |
| contentGenerate | Generates content using AI (articles, summaries, descriptions) |
| contentOptimize | Optimizes content for readability, SEO, and engagement |
| contentSchedule | Schedules content for publishing |
| emailTemplate | Generates and previews email templates |

---

### 📊 Analytics (6 tools)

| Tool Name | What It Does |
|-----------|-------------|
| trackEvent | Tracks custom analytics events |
| getMetrics | Retrieves analytics metrics and KPIs |
| generateReport | Generates analytics reports with charts and insights |
| exportData | Exports analytics data to CSV, JSON, or PDF |
| compareAnalytics | Compares metrics across time periods or segments |
| predictTrend | Predicts future trends based on historical analytics data |

---

### 📦 Archive (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| archiveCore | Creates and extracts ZIP/TAR archives |
| archiveEdit | Edits files inside archives without full extraction |
| archiveStructure | Analyzes and visualizes archive directory structure |
| archiveSecurity | Scans archives for malware, bombs, and suspicious content |
| archiveBulk | Batch operations on multiple archives |
| archiveConvert | Converts between archive formats (ZIP, TAR, 7Z, etc.) |
| archiveIntelligence | AI-powered archive analysis and content summarization |
| archiveDeploy | Deploys archive contents to servers or cloud storage |

---

### V3.0 Business Tools (56 tools, 8 categories)

---

### 💰 Finance (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| invoiceGenerator | Generates professional invoices with line items and tax |
| expenseTracker | Tracks and categorizes business expenses |
| budgetPlanner | Creates and manages budgets with forecasting |
| taxCalculator | Calculates taxes based on jurisdiction and income type |
| financialReport | Generates financial reports (P&L, balance sheet, cash flow) |
| cashFlowAnalysis | Analyzes cash flow patterns and projects future balances |
| profitMargin | Calculates profit margins and markup percentages |

---

### 👥 HR (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| employeeOnboarding | Creates employee onboarding checklists and workflows |
| leaveManagement | Manages leave requests, balances, and approvals |
| payrollCalculator | Calculates payroll with deductions, taxes, and benefits |
| performanceReview | Creates and tracks employee performance reviews |
| recruitmentTracker | Tracks job applicants through the hiring pipeline |
| orgChartGenerator | Generates organizational charts from employee data |
| timeTracking | Tracks work hours, overtime, and project time allocation |

---

### ⚖️ Legal (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| contractGenerator | Generates legal contracts from templates with custom terms |
| complianceChecker | Checks business processes against regulatory requirements |
| ndaGenerator | Generates non-disclosure agreements with configurable terms |
| termsGenerator | Generates terms of service and privacy policies |
| gdprAudit | Audits systems for GDPR/privacy compliance |
| legalDocReview | Reviews legal documents for risks and missing clauses |
| trademarkSearch | Searches trademark databases for availability |

---

### 📣 Marketing (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| campaignPlanner | Plans marketing campaigns with timelines and budgets |
| socialMediaScheduler | Schedules social media posts across platforms |
| emailCampaign | Creates and manages email marketing campaigns |
| seoOptimizer | Optimizes content and pages for search engine ranking |
| contentCalendar | Creates content calendars with topics and deadlines |
| competitorAnalysis | Analyzes competitor strategies, pricing, and market position |
| brandKit | Manages brand assets (colors, fonts, logos, guidelines) |

---

### 📋 Project Management (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| projectPlanner | Creates project plans with milestones and deliverables |
| taskManager | Creates, assigns, and tracks project tasks |
| sprintPlanner | Plans sprints with story points and capacity |
| resourceAllocator | Allocates team resources across projects |
| riskAssessment | Identifies and assesses project risks with mitigation plans |
| ganttChart | Generates Gantt charts for project timelines |
| teamVelocity | Tracks team velocity and sprint metrics |

---

### 💼 Sales (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| leadScoring | Scores leads based on engagement and fit criteria |
| pipelineManager | Manages sales pipeline stages and deal tracking |
| proposalGenerator | Generates sales proposals and quotes |
| crmIntegration | Integrates with CRM systems for data sync |
| salesForecast | Forecasts sales revenue based on pipeline and history |
| commissionCalculator | Calculates sales commissions based on deal structures |
| dealTracker | Tracks deal progress, activities, and close probability |

---

### 🎯 Customer Success (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| customerHealth | Calculates customer health scores from usage and engagement |
| churnPredictor | Predicts customer churn risk using behavioral signals |
| npsTracker | Tracks Net Promoter Scores and customer satisfaction |
| onboardingFlow | Creates customer onboarding flows and tracks completion |
| supportEscalation | Manages support ticket escalation rules and routing |
| feedbackAnalyzer | Analyzes customer feedback for themes and sentiment |
| customerJourney | Maps and visualizes customer journey touchpoints |

---

### ⚙️ Operations (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| inventoryManager | Manages inventory levels, reorder points, and stock alerts |
| supplierTracker | Tracks supplier performance, contracts, and deliveries |
| qualityControl | Manages QC checklists, inspections, and defect tracking |
| processOptimizer | Analyzes and optimizes business processes for efficiency |
| incidentManager | Manages operational incidents with severity and resolution |
| capacityPlanner | Plans capacity and resource utilization |
| vendorScorecard | Creates vendor scorecards with performance metrics |

---

---

## Part 2: Canvas Build — Canvas Tools (201 tools, 22 categories)

---

### 📁 File System (17 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_file_create | Creates a new file in the canvas project |
| canvas_file_edit | Edits an existing file's content in the project |
| canvas_file_delete | Deletes a file from the canvas project |
| canvas_file_rename | Renames a file or changes its path |
| canvas_file_read | Reads the content of a project file |
| canvas_file_copy | Copies a file to a new location in the project |
| canvas_list_directory | Lists files and directories in a project folder |
| canvas_write_file | Writes content to a file (create or overwrite) |
| canvas_create_folder | Creates a new folder in the project |
| canvas_list_folders | Lists all folders in the project tree |
| canvas_file_exists | Checks if a file exists in the project |
| canvas_get_project_tree | Returns the full project directory tree |
| canvas_move_file | Moves a file to a different location in the project |
| canvas_zip_files | Compresses project files into a ZIP archive |
| canvas_unzip_files | Extracts files from a ZIP archive into the project |
| canvas_file_watch | Watches project files for changes |
| canvas_sync_files | Synchronizes files between project and external source |

---

### ✍️ Content & Markdown (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_markdown_convert | Converts Markdown to/from other formats (HTML, PDF) |
| canvas_markdown_validate | Validates Markdown syntax and structure |
| canvas_markdown_generate | Generates Markdown content from templates or AI |
| canvas_markdown_toc | Generates a table of contents from Markdown headings |
| canvas_markdown_format | Formats and prettifies Markdown content |
| canvas_markdown_merge | Merges multiple Markdown files into one |
| canvas_markdown_extract | Extracts sections, links, images, or code from Markdown |
| canvas_markdown_slides | Converts Markdown into presentation slides |

---

### 🏗️ Project & Build (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_terminal_run | Runs terminal/shell commands in the project sandbox |
| canvas_build_validate | Validates the project build (checks for errors, warnings) |
| canvas_project_set_framework | Sets the project framework (React, Next.js, Express, etc.) |
| canvas_project_add_dependency | Adds npm/pip packages to the project dependencies |
| canvas_project_set_env | Sets environment variables for the project |
| canvas_search_files | Searches across project files using text or regex |
| canvas_deploy | Deploys the project to a hosting platform |

---

### 📦 Archive/ZIP (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_archive_core | Creates and extracts ZIP/TAR archives in the project |
| canvas_archive_edit | Edits files inside archives without full extraction |
| canvas_archive_structure | Analyzes archive directory structure and statistics |
| canvas_archive_security | Scans archives for security threats and malware |
| canvas_archive_bulk | Batch operations on multiple archives |
| canvas_archive_convert | Converts between archive formats |
| canvas_archive_intelligence | AI-powered archive content analysis |
| canvas_archive_deploy | Deploys archive contents to remote destinations |

---

### 🔧 Dev Tools (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_dev_filesystem | Advanced filesystem operations in the project |
| canvas_dev_search | Code search with regex and pattern matching |
| canvas_dev_intelligence | Code intelligence (AST, complexity, dependencies) |
| canvas_dev_debug | Debug tools for project code analysis |
| canvas_dev_test | Runs unit/integration tests in the project |
| canvas_dev_git | Git operations (status, commit, diff, branch, log) |
| canvas_dev_npm | npm operations (install, audit, list, outdated, scripts) |
| canvas_dev_docker | Docker operations (build, run, ps, compose, logs) |

---

### 🌐 Web/Frontend (7 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_web_analyze | Analyzes web project structure, frameworks, and quality |
| canvas_web_scaffold | Scaffolds web project boilerplate (React, Vue, Express) |
| canvas_web_optimize | Optimizes web assets (bundles, images, CSS, lazy loading) |
| canvas_web_transform | Transforms web code (TypeScript, JSX, CSS modules) |
| canvas_web_screenshot | Captures screenshots of web pages/components |
| canvas_web_lighthouse | Runs Lighthouse audits for performance and accessibility |
| canvas_web_scrape | Scrapes web content for data extraction |

---

### 🗄️ Database (6 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_db_query | Executes database queries from the canvas project |
| canvas_db_schema | Inspects and visualizes database schema |
| canvas_db_backup | Creates database backups from the project |
| canvas_db_migrate | Runs database migrations for the project |
| canvas_db_analyze | Analyzes database performance and query plans |
| canvas_db_connect | Manages database connections and connection pooling |

---

### 🔌 API & Integrations (10 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_api_request | Makes HTTP API requests from the canvas project |
| canvas_api_mock | Creates mock API servers for development/testing |
| canvas_api_document | Generates API documentation (OpenAPI/Swagger) |
| canvas_api_test | Tests API endpoints with automated assertions |
| canvas_api_transform | Transforms API data between formats |
| canvas_webhook_listen | Sets up webhook listeners for the project |
| canvas_sdk_generate | Generates client SDKs from API specs |
| canvas_api_validate | Validates API schemas and request/response formats |
| canvas_api_proxy | Proxies API requests with transformation rules |
| canvas_api_diff | Compares API versions to detect breaking changes |

---

### 🤖 AI & ML (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_llm_chat | Sends prompts to LLMs from the canvas project |
| canvas_llm_embed | Generates text embeddings for the project's data |
| canvas_llm_finetune | Manages LLM fine-tuning from within the project |
| canvas_ml_train | Trains ML models using project datasets |
| canvas_ml_predict | Runs ML inference/predictions in the project |
| canvas_llm_analyze | Text analysis (summarize, sentiment, keywords) |
| canvas_llm_moderate | Content moderation and safety checking |
| canvas_ml_pipeline | Manages end-to-end ML pipelines |

---

### 🔒 Security (9 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_crypto_hash | Generates cryptographic hashes in the project |
| canvas_crypto_encrypt | Encrypts/decrypts data for the project |
| canvas_crypto_sign | Creates and verifies digital signatures |
| canvas_scan_secrets | Scans project code for exposed secrets and keys |
| canvas_scan_malware | Scans project files for malware patterns |
| canvas_auth_generate | Generates auth tokens and credentials |
| canvas_scan_dependency | Scans project dependencies for vulnerabilities |
| canvas_password_audit | Audits passwords for strength and breaches |
| canvas_ssl_inspect | Inspects SSL/TLS certificates for the project |

---

### 🧠 Agent Intelligence (10 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_agent_memory | Stores and retrieves agent memory across sessions |
| canvas_agent_safety | Validates tool calls for safety before execution |
| canvas_agent_ui | Generates UI components based on agent context |
| canvas_agent_control | Controls agent behavior (pause, resume, configure) |
| canvas_editor_select | Selects and highlights code regions in the editor |
| canvas_save_context | Saves project context for future agent reference |
| canvas_recall_context | Recalls previously saved project context |
| canvas_agent_workflow | Creates multi-step agent workflows |
| canvas_agent_delegate | Delegates tasks to specialized sub-agents |
| canvas_agent_metrics | Tracks agent performance and tool usage metrics |

---

### 📊 Analytics & Monitoring (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_analytics_track | Tracks analytics events in the canvas project |
| canvas_analytics_dashboard | Generates analytics dashboards and visualizations |
| canvas_log_parse | Parses and analyzes log files |
| canvas_monitor_health | Monitors project health (uptime, errors, performance) |
| canvas_telemetry_send | Sends telemetry data from the project |
| canvas_analytics_export | Exports analytics data to external formats |
| canvas_log_aggregate | Aggregates logs from multiple sources |
| canvas_metrics_collect | Collects and stores metrics from the project |

---

### ⚡ Workflow & Automation (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_workflow_create | Creates automated workflows with triggers and actions |
| canvas_workflow_execute | Executes a defined workflow |
| canvas_workflow_schedule | Schedules workflows to run at specified times |
| canvas_workflow_visualize | Generates visual diagrams of workflows |
| canvas_workflow_optimize | Analyzes and optimizes workflow performance |
| canvas_workflow_template | Creates reusable workflow templates |
| canvas_workflow_history | Views workflow execution history and logs |
| canvas_workflow_validate | Validates workflow definitions for errors |

---

### 🔗 Knowledge Graph (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_kg_create | Creates knowledge graph nodes and relationships |
| canvas_kg_query | Queries knowledge graphs with traversal and filters |
| canvas_kg_visualize | Generates visual representations of knowledge graphs |
| canvas_kg_merge | Merges multiple knowledge graphs together |
| canvas_kg_reason | Performs automated reasoning over knowledge graph data |
| canvas_kg_import | Imports data into knowledge graphs from external sources |
| canvas_kg_export | Exports knowledge graph data to standard formats |
| canvas_kg_stats | Generates statistics and insights about knowledge graphs |

---

### 📈 Growth & Marketing (9 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_growth_analyze | Analyzes user growth metrics and trends |
| canvas_pricing_simulate | Simulates pricing strategies and revenue impact |
| canvas_ab_test_run | Runs A/B tests with variant configuration |
| canvas_ab_test_analyze | Analyzes A/B test results with statistical significance |
| canvas_lead_enrich | Enriches lead data with external information |
| canvas_campaign_generate | Generates marketing campaign content and assets |
| canvas_cohort_analyze | Analyzes user cohorts for retention and behavior |
| canvas_funnel_optimize | Optimizes conversion funnels with recommendations |
| canvas_attribution_model | Models marketing attribution across channels |

---

### 👨‍💻 Collaboration & Team (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_team_invite | Sends team invitations to collaborate on projects |
| canvas_role_assign | Assigns roles and permissions to team members |
| canvas_comment_thread | Creates threaded comments on code or files |
| canvas_task_assign | Assigns tasks to team members with deadlines |
| canvas_approval_flow | Creates approval workflows for code/content changes |
| canvas_activity_log | Logs and displays team activity history |
| canvas_access_audit | Audits team access permissions and security |
| canvas_notify_team | Sends notifications to team members |

---

### 🎛️ AI Orchestration (9 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_llm_router | Routes LLM requests to optimal providers based on task |
| canvas_llm_cost_optimize | Optimizes LLM usage costs with caching and model selection |
| canvas_llm_guardrail | Applies safety guardrails to LLM inputs/outputs |
| canvas_llm_evaluate | Evaluates LLM response quality with scoring |
| canvas_agent_spawn | Spawns specialized sub-agents for complex tasks |
| canvas_agent_reflect | Enables agent self-reflection and error correction |
| canvas_llm_fallback | Configures fallback chains across multiple LLM providers |
| canvas_llm_cache | Caches LLM responses for repeated queries |
| canvas_agent_handoff | Hands off tasks between specialized agents |

---

### 🔬 Data Science & ML (8 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_data_profile | Profiles datasets (distributions, types, missing values) |
| canvas_data_clean | Cleans datasets (dedup, impute, normalize, outliers) |
| canvas_data_visualize | Creates data visualizations (charts, plots, graphs) |
| canvas_feature_engineer | Generates and selects features for ML models |
| canvas_model_compare | Compares ML model performance with benchmarks |
| canvas_data_transform | Transforms data (pivot, aggregate, join, reshape) |
| canvas_data_pipeline | Creates end-to-end data processing pipelines |
| canvas_model_explain | Explains ML model predictions (SHAP, LIME, feature importance) |

---

### 🌍 Geospatial (10 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_geo_geocode | Converts addresses to coordinates and vice versa |
| canvas_geo_route | Calculates routes between locations with directions |
| canvas_geo_distance | Calculates distances between geographic points |
| canvas_geo_fence | Creates and manages geofence boundaries |
| canvas_geo_search | Searches for places and points of interest by location |
| canvas_geo_timezone | Looks up timezone information for coordinates |
| canvas_geo_elevation | Gets elevation data for geographic points |
| canvas_geo_ip | Geolocates IP addresses to physical locations |
| canvas_geo_cluster | Clusters geographic points for map visualization |
| canvas_geo_transform | Transforms between coordinate systems and projections |

---

### ☁️ Cloud & Infrastructure (11 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_cloud_deploy | Deploys applications to cloud platforms (AWS, GCP, Azure) |
| canvas_cloud_scale | Manages auto-scaling rules and instance counts |
| canvas_cloud_logs | Retrieves and searches cloud service logs |
| canvas_cloud_secrets | Manages cloud secrets and environment variables |
| canvas_cloud_cost | Analyzes and optimizes cloud infrastructure costs |
| canvas_cloud_storage | Manages cloud storage (S3, GCS, Azure Blob) |
| canvas_cloud_dns | Manages DNS records and domain configuration |
| canvas_cloud_monitor | Sets up cloud monitoring and alerting |
| canvas_cloud_network | Manages cloud networking (VPC, subnets, firewalls) |
| canvas_cloud_container | Manages container orchestration (ECS, GKE, AKS) |
| canvas_cloud_iam | Manages cloud IAM (users, roles, policies) |

---

### 🛡️ Advanced Security (11 tools)

| Tool Name | What It Does |
|-----------|-------------|
| canvas_scan_vulnerabilities | Scans for security vulnerabilities across the project |
| canvas_policy_enforce | Enforces security policies on code and infrastructure |
| canvas_threat_model | Creates threat models for application architecture |
| canvas_incident_response | Manages security incident response playbooks |
| canvas_pentest_recon | Performs reconnaissance for penetration testing |
| canvas_waf_manage | Manages Web Application Firewall rules |
| canvas_siem_query | Queries SIEM logs for security events |
| canvas_zero_trust | Configures zero-trust security architecture |
| canvas_container_security | Scans containers for security vulnerabilities |
| canvas_api_security | Audits API endpoints for security issues |
| canvas_supply_chain | Analyzes software supply chain security |

---

### 🖼️ Image Processing — Delegated (13 tools)

| Tool Name | What It Does |
|-----------|-------------|
| image_create | Creates new images (AI generation, blank canvas, gradients) |
| image_transform | Transforms images (resize, crop, rotate, flip) |
| image_convert | Converts images between formats (PNG, JPEG, WebP, etc.) |
| image_compose | Composites and layers multiple images together |
| image_filter | Applies visual filters (blur, sharpen, grayscale, etc.) |
| image_analyze | Analyzes image properties (dimensions, colors, histograms) |
| image_batch | Batch processes multiple images with the same operation |
| image_background | Removes or replaces image backgrounds |
| image_face | Face detection, recognition, and manipulation |
| image_ai | AI-powered image operations (enhancement, style transfer) |
| image_export | Exports images in optimized formats for web/print |
| image_ocr | Extracts text from images using OCR |
| generate_image | Generates images using AI models (DALL·E, Stable Diffusion) |

---

---

## Totals Verification

| Section | Categories | Tools |
|---------|-----------|-------|
| Agent V2.0 | 16 | 132 |
| Agent V3.0 Business | 8 | 56 |
| **Agent Total** | **24** | **188** |
| Canvas Build | 22 | 201 |
| **Grand Total** | **46** | **389** |
