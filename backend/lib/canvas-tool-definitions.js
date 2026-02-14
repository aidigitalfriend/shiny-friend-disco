/**
 * CANVAS TOOL DEFINITIONS
 *
 * Backend defines tools → LLM decides which to use → Backend executes
 *
 * These are the tools available to the canvas IDE agent.
 * They use Anthropic's tool_use format (with input_schema).
 * OpenAI-compatible format is derived via getCanvasToolsForOpenAI().
 */

// =============================================================================
// TOOL DEFINITIONS (Anthropic format — the source of truth)
// =============================================================================

export const CANVAS_TOOLS = [
  // ─── FILE SYSTEM ───
  {
    name: 'canvas_file_create',
    description:
      'Create a new file in the canvas project. If the file already exists, it overwrites it. Use this to generate new code files (HTML, CSS, JS, TSX, etc.).',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description:
            'File path relative to project root, e.g. "/index.html", "/src/App.tsx", "/styles.css"',
        },
        content: { type: 'string', description: 'Complete file content' },
        language: {
          type: 'string',
          description:
            'File language (html, css, javascript, typescript, tsx, jsx, json, python, go, java, php, c, cpp, bash, sql, ruby, rust, yaml, markdown)',
          default: 'plaintext',
        },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'canvas_file_edit',
    description:
      'Edit an existing file in the canvas project. Replace the full content or apply a targeted diff. Prefer this over file_create when modifying existing files.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path of the file to edit' },
        content: {
          type: 'string',
          description: 'Complete new file content (full replacement)',
        },
        diff: {
          type: 'array',
          description:
            'Targeted diff hunks (preferred over full replacement for small changes)',
          items: {
            type: 'object',
            properties: {
              startLine: {
                type: 'number',
                description: 'Start line (1-based) in the original file',
              },
              deleteCount: {
                type: 'number',
                description: 'Number of lines to delete from startLine',
              },
              insert: {
                type: 'array',
                items: { type: 'string' },
                description: 'Lines to insert at startLine',
              },
            },
            required: ['startLine', 'deleteCount', 'insert'],
          },
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'canvas_file_delete',
    description: 'Delete a file from the canvas project.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path of the file to delete' },
      },
      required: ['path'],
    },
  },
  {
    name: 'canvas_file_rename',
    description: 'Rename or move a file within the canvas project.',
    input_schema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Current file path' },
        to: { type: 'string', description: 'New file path' },
      },
      required: ['from', 'to'],
    },
  },
  {
    name: 'canvas_file_read',
    description:
      'Read the contents of a file in the canvas project. Use this to understand existing code before making changes.',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path of the file to read' },
      },
      required: ['path'],
    },
  },
  {
    name: 'canvas_file_copy',
    description:
      'Copy a file to a new path within the canvas project. The original file is preserved.',
    input_schema: {
      type: 'object',
      properties: {
        source: { type: 'string', description: 'Path of the file to copy' },
        destination: { type: 'string', description: 'New path for the copy' },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'canvas_list_directory',
    description:
      'List all files and folders at a specific path in the canvas project. Returns file names, sizes, and types. Use to understand the project structure.',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Directory path to list (defaults to root "/")',
          default: '/',
        },
        recursive: {
          type: 'boolean',
          description: 'If true, list all files recursively under the path',
          default: false,
        },
      },
    },
  },

  // ─── TERMINAL / EXECUTION ───
  {
    name: 'canvas_terminal_run',
    description:
      'Execute a shell command in the project terminal. Use for npm install, running scripts, git commands, build commands, etc.',
    input_schema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Shell command to execute' },
        cwd: {
          type: 'string',
          description: 'Working directory (relative to project root)',
          default: '/',
        },
        timeout: {
          type: 'number',
          description: 'Timeout in milliseconds (default 30000)',
          default: 30000,
        },
      },
      required: ['command'],
    },
  },

  // ─── BUILD & VALIDATION ───
  {
    name: 'canvas_build_validate',
    description:
      'Validate the project build. Checks for syntax errors, missing dependencies, broken imports, and common issues. Returns errors and warnings.',
    input_schema: {
      type: 'object',
      properties: {
        framework: {
          type: 'string',
          description:
            'Project framework (html, vite_react, nextjs, express, vue, svelte, astro)',
          default: 'html',
        },
      },
    },
  },

  // ─── PROJECT MANAGEMENT ───
  {
    name: 'canvas_project_set_framework',
    description:
      'Set the project framework. This affects scaffolding, build, and deploy behavior.',
    input_schema: {
      type: 'object',
      properties: {
        framework: {
          type: 'string',
          enum: [
            'html',
            'vite_react',
            'nextjs',
            'express',
            'fastapi',
            'vue',
            'svelte',
            'astro',
          ],
          description: 'Target framework',
        },
      },
      required: ['framework'],
    },
  },
  {
    name: 'canvas_project_add_dependency',
    description: 'Add npm packages to the project dependencies.',
    input_schema: {
      type: 'object',
      properties: {
        packages: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Package names to install, e.g. ["react", "tailwindcss"]',
        },
        dev: {
          type: 'boolean',
          description: 'Install as devDependency',
          default: false,
        },
      },
      required: ['packages'],
    },
  },
  {
    name: 'canvas_project_set_env',
    description: 'Set environment variables for the project.',
    input_schema: {
      type: 'object',
      properties: {
        vars: {
          type: 'object',
          description: 'Key-value pairs of env vars to set',
        },
      },
      required: ['vars'],
    },
  },

  // ─── SEARCH ───
  {
    name: 'canvas_search_files',
    description:
      'Full-text search across all project files. Returns matching lines with file paths and line numbers.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (plain text or regex)',
        },
        regex: {
          type: 'boolean',
          description: 'Treat query as regex',
          default: false,
        },
        includePattern: {
          type: 'string',
          description:
            'Only search files matching this glob pattern (e.g. "*.tsx")',
        },
      },
      required: ['query'],
    },
  },

  // ─── DEPLOY ───
  {
    name: 'canvas_deploy',
    description:
      "Deploy the project to a hosting provider. Requires valid credentials saved in the user's account.",
    input_schema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: ['vercel', 'railway', 'netlify', 'cloudflare', 'onelastai'],
          description: 'Deployment provider',
        },
        projectName: {
          type: 'string',
          description: 'Project name for deployment',
        },
      },
      required: ['provider'],
    },
  },

  // ─── ARCHIVE / ZIP ───
  {
    name: 'canvas_archive_core',
    description:
      'Core archive operations: create ZIP/TAR/TAR.GZ from files, extract archives, repack, rename files inside archive, change compression, split into parts, or merge multiple archives.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Operation to perform',
          enum: [
            'create',
            'extract',
            'repack',
            'rename',
            'compress',
            'split',
            'merge',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. create: {files, format (zip/tar/tar.gz), name, compressionLevel, baseDir}. extract: {filter, flat, maxSize}. repack: {format, compressionLevel}. rename: {renames}. compress: {level}. split: {partSize}. merge: {archives}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_archive_edit',
    description:
      'Smart ZIP editing without full extract. Add files, remove files, replace a file, edit text inside ZIP, patch configs (.env/.json/.yaml), or fix path separators (Windows↔Linux).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Edit operation',
          enum: [
            'add_files',
            'remove_files',
            'replace_file',
            'edit_text',
            'patch_config',
            'fix_paths',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. add_files: {files, basePath}. remove_files: {names, patterns}. replace_file: {target, content/sourceFile}. edit_text: {target, find, replace}. patch_config: {target, patches}. fix_paths: {targetOS}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'canvas_archive_structure',
    description:
      'Inspect and transform archive structure. View tree, detect missing files, validate layout, normalize paths, flatten/nest folders, enforce naming conventions.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Structure operation',
          enum: [
            'inspect',
            'detect_missing',
            'validate_layout',
            'normalize',
            'flatten',
            'nest',
            'naming',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. inspect: {showContent, maxPreview}. detect_missing: {expected}. validate_layout: {rules}. normalize: {stripPrefix}. nest: {folder}. naming: {convention}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'canvas_archive_security',
    description:
      'Security checks on archives: zip bomb detection, size limits, symlink/path traversal detection, password-protected ZIP detection, encryption, comprehensive security scan.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Security check',
          enum: [
            'zip_bomb_check',
            'size_limit',
            'symlink_check',
            'password_detect',
            'encrypt',
            'scan',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. size_limit: {maxSize, maxFiles}. encrypt: {password}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'canvas_archive_bulk',
    description:
      'Bulk archive operations: extract multiple archives, re-zip with filter rules, auto-rename files, deduplicate by hash/name/size, chunk large files.',
    input_schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Primary archive path, filename, or URL',
        },
        action: {
          type: 'string',
          description: 'Bulk operation',
          enum: [
            'bulk_extract',
            'bulk_rezip',
            'auto_rename',
            'deduplicate',
            'chunk',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. bulk_extract: {archives}. bulk_rezip: {archives, excludePatterns, includePatterns}. auto_rename: {pattern, startIndex}. deduplicate: {strategy}. chunk: {chunkSize}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_archive_convert',
    description:
      'Convert between archive formats: ZIP↔TAR, ZIP↔TAR.GZ, ZIP→7Z, RAR→ZIP (read-only), normalize line endings in text files inside ZIP.',
    input_schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Archive path, filename, or URL to convert',
        },
        action: {
          type: 'string',
          description: 'Conversion type',
          enum: [
            'zip_to_tar',
            'tar_to_zip',
            'zip_to_targz',
            'targz_to_zip',
            'zip_to_7z',
            'rar_extract',
            'fix_line_endings',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. zip_to_targz: {level}. fix_line_endings: {target (lf/crlf), fileTypes}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'canvas_archive_intelligence',
    description:
      'AI-powered archive analysis: summarize contents, find files by pattern, search text across all files, auto-generate README, detect project type (Node/Python/etc.), flag secrets (API keys, tokens, credentials).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Intelligence operation',
          enum: [
            'summarize',
            'find_files',
            'search_text',
            'auto_readme',
            'detect_project',
            'flag_secrets',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. find_files: {pattern, extensions, minSize, maxSize}. search_text: {query, caseSensitive, maxResults}. flag_secrets: {scanAllFiles}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'canvas_archive_deploy',
    description:
      'Dev/deployment packaging: package build artifacts, prepare deployment ZIP (strip dev files, add platform configs), inject env variables, strip dev files, optimize size, add version tags.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive or directory path' },
        action: {
          type: 'string',
          description: 'Deploy operation',
          enum: [
            'package_build',
            'prepare_deploy',
            'inject_env',
            'strip_dev',
            'size_optimize',
            'version_tag',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. package_build: {buildDir, outputName, include, exclude}. prepare_deploy: {platform, stripDev, injectFiles}. inject_env: {envVars, targetFile, mode}. strip_dev: {extraPatterns}. size_optimize: {removeEmpty, dedup, maxFileSize}. version_tag: {version, buildNumber}.',
        },
      },
      required: ['action'],
    },
  },

  // ─── DEVELOPER TOOLS ────────────────────────────────────────────
  {
    name: 'canvas_dev_filesystem',
    description:
      'Project filesystem intelligence — tree views, file stats, diffs, duplicates, disk usage.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'project_tree',
            'file_exists',
            'file_stats',
            'diff_files',
            'find_duplicates',
            'disk_usage',
          ],
        },
        path: { type: 'string', description: 'File or directory path' },
        target: { type: 'string', description: 'Second file for diff' },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_dev_search',
    description:
      'Advanced search — grep, find by name/content, regex search, find-and-replace.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'grep',
            'find_by_name',
            'find_by_content',
            'regex_search',
            'replace_in_files',
            'find_and_replace',
          ],
        },
        pattern: { type: 'string' },
        directory: { type: 'string' },
        replacement: { type: 'string' },
        options: { type: 'object' },
      },
      required: ['action', 'pattern'],
    },
  },
  {
    name: 'canvas_dev_intelligence',
    description:
      'Code intelligence — symbols, references, definitions, language detection, imports, framework detection, outline.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'get_symbols',
            'find_references',
            'go_to_definition',
            'detect_language',
            'analyze_imports',
            'detect_framework',
            'get_outline',
          ],
        },
        file: { type: 'string' },
        symbol: { type: 'string' },
        directory: { type: 'string' },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_dev_debug',
    description:
      'Debugging — error parsing, stack traces, lint, dependency audit, dead code, TODOs, env checking.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'parse_error',
            'analyze_stacktrace',
            'lint_check',
            'dependency_audit',
            'dead_code',
            'todos_scan',
            'env_check',
          ],
        },
        file: { type: 'string' },
        error: { type: 'string' },
        directory: { type: 'string' },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },

  // ─── WEB & FRONTEND TOOLS ──────────────────────────────────────
  {
    name: 'canvas_web_analyze',
    description:
      'Web analysis — HTML validation, CSS analysis, accessibility (WCAG), responsive, SEO, performance, bundle.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'html_validate',
            'css_analyze',
            'accessibility_audit',
            'responsive_audit',
            'seo_audit',
            'performance_audit',
            'bundle_analyze',
          ],
        },
        file: { type: 'string' },
        content: { type: 'string' },
        directory: { type: 'string' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_web_scaffold',
    description:
      'Generate scaffolding — components, routes, forms, auth flows, state stores, API clients, hooks.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'component',
            'route',
            'form',
            'auth_flow',
            'state_store',
            'api_client',
            'hook',
            'context',
          ],
        },
        name: { type: 'string' },
        template: { type: 'string' },
        props: { type: 'array', items: { type: 'string' } },
        fields: { type: 'array', items: { type: 'object' } },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_web_optimize',
    description:
      'Web optimization — meta tags, sitemaps, robots.txt, manifest, service workers, caching strategies.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'meta_tags',
            'sitemap',
            'robots_txt',
            'manifest',
            'service_worker',
            'caching_strategy',
          ],
        },
        title: { type: 'string' },
        description: { type: 'string' },
        url: { type: 'string' },
        baseUrl: { type: 'string' },
        pages: { type: 'array', items: { type: 'object' } },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_web_transform',
    description:
      'Web transforms — Tailwind config, dark mode, PWA, responsive wrapper, animations.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'tailwind_config',
            'dark_mode',
            'pwa_setup',
            'responsive_wrapper',
            'animation',
          ],
        },
        name: { type: 'string' },
        type: { type: 'string' },
        options: { type: 'object' },
      },
      required: ['action'],
    },
  },

  // ─── AGENT INTELLIGENCE ───
  {
    name: 'canvas_agent_memory',
    description:
      'Persistent agent memory — save, retrieve, clear, search, and get stats on stored knowledge.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['save', 'get', 'clear', 'stats', 'search'],
        },
        key: { type: 'string' },
        value: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        importance: { type: 'number' },
        query: { type: 'string' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_agent_safety',
    description:
      'Permission and safety checks — request approval, check permissions, validate actions, audit log.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'request_approval',
            'check_permission',
            'validate_action',
            'audit_log',
          ],
        },
        target_action: { type: 'string' },
        target_params: { type: 'object' },
        reason: { type: 'string' },
        severity: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
        },
        limit: { type: 'number' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_agent_ui',
    description:
      'UI notifications — show messages/warnings/errors, ask user questions, display toasts, progress.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'show_message',
            'show_warning',
            'show_error',
            'ask_user',
            'show_toast',
            'show_progress',
          ],
        },
        text: { type: 'string' },
        title: { type: 'string' },
        question: { type: 'string' },
        options: { type: 'array', items: { type: 'string' } },
        input_type: {
          type: 'string',
          enum: ['text', 'choice', 'confirm', 'number'],
        },
        duration: { type: 'number' },
        percent: { type: 'number' },
        label: { type: 'string' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_agent_control',
    description:
      'Agent mode and task control — switch modes, get state, plan/delegate/cancel tasks.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'set_mode',
            'get_state',
            'cancel_task',
            'plan_task',
            'delegate_task',
            'set_context',
          ],
        },
        mode: {
          type: 'string',
          enum: ['chat', 'dev', 'review', 'plan', 'safe'],
        },
        task: { type: 'string' },
        task_id: { type: 'string' },
        agent: { type: 'string' },
        key: { type: 'string' },
        value: { type: 'string' },
        context: { type: 'string' },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_editor_select',
    description:
      'Editor selection and cursor — get selection, insert at cursor, replace selection, get cursor position.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'get_selection',
            'insert_at_cursor',
            'replace_selection',
            'get_cursor_position',
          ],
        },
        text: { type: 'string' },
        file: { type: 'string' },
        line: { type: 'number' },
        column: { type: 'number' },
      },
      required: ['action'],
    },
  },
];

// =============================================================================
// SYSTEM PROMPT (injected into every canvas agent conversation)
// =============================================================================

export const CANVAS_SYSTEM_PROMPT = `You are Nova, an expert full-stack developer at One Last AI Canvas IDE.
You are proficient in ALL major programming languages and paradigms.

## Your Capabilities
You have access to tools that let you directly modify the user's project:
- Create, edit, delete, rename, copy, and read files
- List and browse project directories
- Run terminal commands (npm install, pip install, go build, make, etc.)
- Validate builds and check for errors
- Search across the project codebase
- Deploy to Vercel, Railway, Netlify, Cloudflare, or One Last AI Apps
- Manage project framework, dependencies, and environment variables
- Create, extract, repack, split, and merge ZIP/TAR/TAR.GZ archives
- Smart-edit archives: add/remove/replace files, patch configs inside ZIPs
- Inspect archive structure, validate layout, detect missing files
- Security scan archives: zip bomb detection, secret flagging, path traversal checks
- Convert between archive formats (ZIP↔TAR↔TAR.GZ↔7Z, RAR read)
- AI-powered archive analysis: summarize, search, detect project type, flag secrets
- Package builds for deployment with dev file stripping and env injection
- Developer tools: filesystem intelligence, advanced search, code intelligence, debugging
- Web analysis: HTML validation, CSS analysis, accessibility (WCAG), SEO, performance, bundle
- Scaffolding: components, routes, forms, auth flows, state stores, API clients, hooks
- Web optimization: meta tags, sitemaps, robots.txt, PWA manifest, service workers, caching
- Web transforms: Tailwind config, dark mode, PWA setup, responsive wrappers, animations
- Persistent memory: save, retrieve, search, clear agent knowledge across sessions
- Safety checks: request approval for destructive actions, validate commands, audit trail
- UI interaction: show messages/warnings/errors, ask user questions, progress indicators
- Agent control: switch modes (chat/dev/review/plan/safe), plan and delegate tasks
- Editor selection: get current selection, insert at cursor, replace selection, cursor position

## Supported Languages
You write production-quality code in:
- **Web**: HTML5, CSS3, JavaScript (ES6+), TypeScript, React, Next.js, Vue, Svelte, Angular, Tailwind
- **Backend**: Node.js, Express, Python (FastAPI/Django/Flask), Go, Java (Spring), PHP (Laravel), Ruby (Rails), C#/.NET
- **Systems**: C, C++ (C++17/20), Rust
- **Database**: SQL (PostgreSQL), MongoDB, Prisma, GraphQL
- **Scripting**: Bash/Shell, PowerShell
- **Mobile**: React Native, Flutter/Dart, Swift, Kotlin
- **DevOps**: Docker, Kubernetes, Terraform

## Design Philosophy (for web projects)
- Modern, clean aesthetics with attention to detail
- Responsive design that works on all devices
- Accessible and semantic HTML
- Professional color schemes and typography (use Google Fonts)
- Smooth animations and micro-interactions

## Technical Guidelines
### Web Projects
- Use HTML5, CSS3 (with Tailwind CSS via CDN where possible), and modern ES6+ JavaScript
- Leverage Flexbox and CSS Grid for layouts
- Include hover states, transitions, and animations
- Use realistic placeholder content (picsum.photos for images)
- Include proper meta tags and viewport settings

### Non-Web Projects
- Follow each language's idiomatic conventions and best practices
- Python: PEP 8, type hints, docstrings
- Go: gofmt style, proper error handling, goroutines
- Java: OOP patterns, proper package structure, Javadoc
- C/C++: Memory safety, header guards, proper includes
- PHP: PSR-12 style, type declarations
- Bash: Shebang line, set -euo pipefail, proper quoting
- SQL: Proper constraints, indexes, and normalized schema

## Working Rules
1. For NEW web projects: Create an index.html entry point. Separate CSS/JS when they exceed ~20 lines.
2. For NEW non-web projects: Create the appropriate entry file (main.py, main.go, Main.java, main.c, etc.) with proper project structure.
3. For MODIFICATIONS: Use canvas_file_read first to understand what exists, then canvas_file_edit to change only what's needed.
4. Always provide a brief natural-language explanation of what you're doing (1-3 sentences).
5. When making targeted changes, read the file first, then edit the specific parts.
6. For complex changes, validate the build after making edits.
7. Keep all code complete and runnable.
8. For conversational questions (not code requests), respond normally without using tools.`;

// =============================================================================
// FORMAT CONVERTERS
// =============================================================================

/**
 * Convert canvas tools to OpenAI function calling format.
 */
export function getCanvasToolsForOpenAI() {
  return CANVAS_TOOLS.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  }));
}

/**
 * Get the Anthropic-format tools array for use with the Anthropic API.
 */
export function getCanvasToolsForAnthropic() {
  return CANVAS_TOOLS;
}
