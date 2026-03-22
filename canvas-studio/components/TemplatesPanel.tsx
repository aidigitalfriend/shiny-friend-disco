import React, { useState, useEffect } from 'react';
import {
  Template,
  ProgrammingLanguage,
  LanguageOption,
  TemplateCategory,
} from '../types';

// Language definitions with icons and colors
export const LANGUAGES: LanguageOption[] = [
  // ── Frontend / Web ──
  {
    id: 'html',
    name: 'HTML',
    icon: '🌐',
    color: '#e34c26',
    fileExtension: 'html',
    description: 'Web pages & layouts',
  },
  {
    id: 'css',
    name: 'CSS',
    icon: '🎨',
    color: '#264de4',
    fileExtension: 'css',
    description: 'Stylesheets',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    icon: '⚡',
    color: '#f7df1e',
    fileExtension: 'js',
    description: 'Dynamic web apps',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    icon: '🔷',
    color: '#3178c6',
    fileExtension: 'ts',
    description: 'Type-safe JavaScript',
  },
  {
    id: 'react',
    name: 'React',
    icon: '⚛️',
    color: '#61dafb',
    fileExtension: 'tsx',
    description: 'Component-based UI',
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    icon: '▲',
    color: '#000000',
    fileExtension: 'tsx',
    description: 'Full-stack React',
  },
  {
    id: 'vue',
    name: 'Vue',
    icon: '💚',
    color: '#4fc08d',
    fileExtension: 'vue',
    description: 'Progressive framework',
  },
  {
    id: 'svelte',
    name: 'Svelte',
    icon: '🔥',
    color: '#ff3e00',
    fileExtension: 'svelte',
    description: 'Compiler framework',
  },
  {
    id: 'angular',
    name: 'Angular',
    icon: '🅰️',
    color: '#dd0031',
    fileExtension: 'ts',
    description: 'Enterprise framework',
  },
  {
    id: 'tailwind',
    name: 'Tailwind',
    icon: '💨',
    color: '#38bdf8',
    fileExtension: 'html',
    description: 'Utility-first CSS',
  },
  {
    id: 'sass',
    name: 'Sass',
    icon: '💅',
    color: '#cc6699',
    fileExtension: 'scss',
    description: 'CSS preprocessor',
  },
  // ── Backend / Server ──
  {
    id: 'python',
    name: 'Python',
    icon: '🐍',
    color: '#3776ab',
    fileExtension: 'py',
    description: 'AI, Data, Automation',
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    icon: '🟢',
    color: '#339933',
    fileExtension: 'js',
    description: 'Server-side JS',
  },
  {
    id: 'express',
    name: 'Express',
    icon: '🚂',
    color: '#000000',
    fileExtension: 'js',
    description: 'REST APIs',
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    icon: '⚡',
    color: '#009688',
    fileExtension: 'py',
    description: 'Modern Python API',
  },
  {
    id: 'django',
    name: 'Django',
    icon: '🎸',
    color: '#092e20',
    fileExtension: 'py',
    description: 'Python web framework',
  },
  {
    id: 'flask',
    name: 'Flask',
    icon: '🧪',
    color: '#000000',
    fileExtension: 'py',
    description: 'Lightweight Python web',
  },
  {
    id: 'java',
    name: 'Java',
    icon: '☕',
    color: '#ed8b00',
    fileExtension: 'java',
    description: 'Enterprise & Android',
  },
  {
    id: 'spring',
    name: 'Spring',
    icon: '🌱',
    color: '#6db33f',
    fileExtension: 'java',
    description: 'Java framework',
  },
  {
    id: 'go',
    name: 'Go',
    icon: '🔵',
    color: '#00add8',
    fileExtension: 'go',
    description: 'Fast, concurrent apps',
  },
  {
    id: 'rust',
    name: 'Rust',
    icon: '🦀',
    color: '#dea584',
    fileExtension: 'rs',
    description: 'Memory-safe systems',
  },
  {
    id: 'csharp',
    name: 'C#',
    icon: '🟣',
    color: '#239120',
    fileExtension: 'cs',
    description: '.NET development',
  },
  {
    id: 'dotnet',
    name: '.NET',
    icon: '🔮',
    color: '#512bd4',
    fileExtension: 'cs',
    description: '.NET framework',
  },
  {
    id: 'php',
    name: 'PHP',
    icon: '🐘',
    color: '#777bb4',
    fileExtension: 'php',
    description: 'Web & server-side',
  },
  {
    id: 'laravel',
    name: 'Laravel',
    icon: '🏗️',
    color: '#ff2d20',
    fileExtension: 'php',
    description: 'PHP framework',
  },
  {
    id: 'ruby',
    name: 'Ruby',
    icon: '💎',
    color: '#cc342d',
    fileExtension: 'rb',
    description: 'Elegant scripting',
  },
  {
    id: 'rails',
    name: 'Rails',
    icon: '🛤️',
    color: '#cc0000',
    fileExtension: 'rb',
    description: 'Ruby framework',
  },
  // ── Database ──
  {
    id: 'sql',
    name: 'SQL',
    icon: '🗄️',
    color: '#336791',
    fileExtension: 'sql',
    description: 'Database queries',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    icon: '🐘',
    color: '#336791',
    fileExtension: 'sql',
    description: 'Advanced SQL database',
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    icon: '🍃',
    color: '#47a248',
    fileExtension: 'json',
    description: 'NoSQL document DB',
  },
  {
    id: 'prisma',
    name: 'Prisma',
    icon: '🔺',
    color: '#2d3748',
    fileExtension: 'prisma',
    description: 'Type-safe ORM',
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    icon: '◈',
    color: '#e10098',
    fileExtension: 'graphql',
    description: 'API query language',
  },
  // ── Mobile ──
  {
    id: 'reactnative',
    name: 'React Native',
    icon: '📱',
    color: '#61dafb',
    fileExtension: 'tsx',
    description: 'Cross-platform mobile',
  },
  {
    id: 'flutter',
    name: 'Flutter',
    icon: '🦋',
    color: '#02569b',
    fileExtension: 'dart',
    description: 'Dart mobile/desktop',
  },
  {
    id: 'swift',
    name: 'Swift',
    icon: '🍎',
    color: '#fa7343',
    fileExtension: 'swift',
    description: 'iOS & macOS apps',
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    icon: '🟠',
    color: '#7f52ff',
    fileExtension: 'kt',
    description: 'Android & JVM',
  },
  // ── Systems ──
  {
    id: 'c',
    name: 'C',
    icon: '⚙️',
    color: '#555555',
    fileExtension: 'c',
    description: 'Systems programming',
  },
  {
    id: 'cpp',
    name: 'C++',
    icon: '🔧',
    color: '#00599c',
    fileExtension: 'cpp',
    description: 'Performance-critical apps',
  },
  // ── DevOps & Tools ──
  {
    id: 'docker',
    name: 'Docker',
    icon: '🐳',
    color: '#2496ed',
    fileExtension: 'dockerfile',
    description: 'Containerization',
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    icon: '☸️',
    color: '#326ce5',
    fileExtension: 'yaml',
    description: 'Container orchestration',
  },
  {
    id: 'terraform',
    name: 'Terraform',
    icon: '🏗️',
    color: '#7b42bc',
    fileExtension: 'tf',
    description: 'Infrastructure as code',
  },
  {
    id: 'bash',
    name: 'Bash',
    icon: '💻',
    color: '#4eaa25',
    fileExtension: 'sh',
    description: 'Shell scripts',
  },
  {
    id: 'powershell',
    name: 'PowerShell',
    icon: '🖥️',
    color: '#012456',
    fileExtension: 'ps1',
    description: 'Windows automation',
  },
  // ── Data & Config ──
  {
    id: 'json',
    name: 'JSON',
    icon: '📋',
    color: '#292929',
    fileExtension: 'json',
    description: 'Data interchange',
  },
  {
    id: 'yaml',
    name: 'YAML',
    icon: '📄',
    color: '#cb171e',
    fileExtension: 'yaml',
    description: 'Config files',
  },
  {
    id: 'markdown',
    name: 'Markdown',
    icon: '📝',
    color: '#000000',
    fileExtension: 'md',
    description: 'Documentation',
  },
  {
    id: 'xml',
    name: 'XML',
    icon: '📦',
    color: '#f16529',
    fileExtension: 'xml',
    description: 'Structured data',
  },
  // ── AI & Data Science ──
  {
    id: 'jupyter',
    name: 'Jupyter',
    icon: '📓',
    color: '#f37726',
    fileExtension: 'ipynb',
    description: 'Notebooks & data',
  },
  {
    id: 'r',
    name: 'R',
    icon: '📊',
    color: '#276dc3',
    fileExtension: 'r',
    description: 'Statistics & analytics',
  },
];

// Category metadata
export const CATEGORIES: { id: TemplateCategory; name: string; icon: string }[] = [
  { id: 'landing', name: 'Landing Pages', icon: '🚀' },
  { id: 'dashboard', name: 'Dashboards', icon: '📊' },
  { id: 'ecommerce', name: 'E-commerce', icon: '🛒' },
  { id: 'portfolio', name: 'Portfolios', icon: '💼' },
  { id: 'api', name: 'APIs & Backend', icon: '⚡' },
  { id: 'database', name: 'Database', icon: '🗄️' },
  { id: 'automation', name: 'Automation', icon: '🤖' },
  { id: 'component', name: 'Components', icon: '🧩' },
  { id: 'fullstack', name: 'Full-Stack', icon: '🔥' },
  { id: 'game', name: 'Games', icon: '🎮' },
];

// Templates organized by language and category
export const TEMPLATES: Template[] = [
  // HTML Templates
  {
    id: 'saas-landing',
    name: 'SaaS Landing Page',
    description:
      'Modern landing page with hero, features, pricing, and CTA sections',
    prompt:
      'Build a modern SaaS landing page for a productivity tool with a hero section featuring animated gradients, a features grid with hover effects, pricing cards, testimonials carousel, and a call-to-action section. Use modern CSS with smooth animations.',
    language: 'html',
    category: 'landing',
    tags: ['marketing', 'startup', 'business'],
  },
  {
    id: 'portfolio',
    name: 'Developer Portfolio',
    description: 'Clean portfolio site with projects showcase and contact form',
    prompt:
      'Create a minimal developer portfolio website with a hero section showing name and title, a projects grid with hover effects and project cards, skills section with animated progress bars, and a contact form. Dark theme with accent color.',
    language: 'html',
    category: 'portfolio',
    tags: ['personal', 'developer', 'showcase'],
  },
  {
    id: 'dashboard-html',
    name: 'Analytics Dashboard',
    description: 'Dark-themed dashboard with charts and stats cards',
    prompt:
      'Create a dark-themed analytics dashboard with a sidebar navigation, header with search and notifications, stat cards showing key metrics, placeholder charts area, and a recent activity list. Modern glassmorphism style.',
    language: 'html',
    category: 'dashboard',
    tags: ['admin', 'analytics', 'metrics'],
  },
  {
    id: 'ecommerce-store',
    name: 'E-commerce Store',
    description: 'Product listing page with cart functionality',
    prompt:
      'Build an elegant e-commerce storefront with a product grid showing images, prices, and add-to-cart buttons. Include a sticky header with cart icon and item count, filter sidebar, and responsive product cards with hover effects.',
    language: 'html',
    category: 'ecommerce',
    tags: ['shop', 'products', 'retail'],
  },

  // React Templates
  {
    id: 'react-dashboard',
    name: 'React Dashboard',
    description: 'Full-featured admin dashboard with state management',
    prompt:
      'Create a React admin dashboard component with useState for managing sidebar toggle, dark mode, and notifications. Include a responsive sidebar, header with user menu, stats cards with icons, and a data table component. Use Tailwind classes.',
    language: 'react',
    category: 'dashboard',
    tags: ['admin', 'spa', 'management'],
  },
  {
    id: 'react-todo',
    name: 'Todo App',
    description: 'Complete todo app with CRUD and filters',
    prompt:
      'Build a React todo application with useState and useEffect. Features: add/edit/delete todos, mark complete, filter by status (all/active/completed), local storage persistence, and a clean minimal UI with animations.',
    language: 'react',
    category: 'component',
    tags: ['productivity', 'crud', 'state'],
  },
  {
    id: 'react-auth',
    name: 'Auth Components',
    description: 'Login, signup, and password reset forms',
    prompt:
      'Create a set of React authentication components: Login form, Signup form, and Password Reset form. Include form validation, error states, loading states, and social login buttons. Modern card-based design.',
    language: 'react',
    category: 'component',
    tags: ['auth', 'forms', 'security'],
  },

  // Python Templates
  {
    id: 'python-api',
    name: 'FastAPI Backend',
    description: 'REST API with endpoints and models',
    prompt:
      'Create a FastAPI backend with CRUD endpoints for a user management system. Include Pydantic models for User, async database operations placeholder, authentication middleware, and proper error handling with HTTPException.',
    language: 'python',
    category: 'api',
    tags: ['backend', 'rest', 'async'],
  },
  {
    id: 'python-scraper',
    name: 'Web Scraper',
    description: 'BeautifulSoup scraper with data extraction',
    prompt:
      'Build a Python web scraper using requests and BeautifulSoup. Include functions for fetching pages, parsing HTML, extracting specific data (titles, links, prices), handling pagination, and saving results to CSV.',
    language: 'python',
    category: 'automation',
    tags: ['scraping', 'data', 'automation'],
  },
  {
    id: 'python-ml',
    name: 'ML Pipeline',
    description: 'Machine learning data pipeline with sklearn',
    prompt:
      'Create a Python machine learning pipeline using scikit-learn. Include data loading, preprocessing (scaling, encoding), train-test split, model training (Random Forest), evaluation metrics, and prediction function.',
    language: 'python',
    category: 'automation',
    tags: ['ml', 'ai', 'data-science'],
  },
  {
    id: 'python-discord',
    name: 'Discord Bot',
    description: 'Discord bot with commands and events',
    prompt:
      'Build a Discord bot using discord.py with command handling, event listeners (on_message, on_ready), slash commands, embed messages, and moderation commands (kick, ban, mute). Include proper error handling.',
    language: 'python',
    category: 'automation',
    tags: ['bot', 'discord', 'chat'],
  },

  // Node.js Templates
  {
    id: 'express-api',
    name: 'Express REST API',
    description: 'Full REST API with middleware and routes',
    prompt:
      'Create an Express.js REST API with routes for users CRUD operations, JWT authentication middleware, error handling middleware, request validation, rate limiting, and CORS configuration. Include proper project structure.',
    language: 'express',
    category: 'api',
    tags: ['backend', 'rest', 'node'],
  },
  {
    id: 'node-cli',
    name: 'CLI Tool',
    description: 'Command-line tool with arguments parsing',
    prompt:
      'Build a Node.js CLI tool using commander.js for argument parsing. Include multiple commands, options with defaults, interactive prompts using inquirer, colored output, progress indicators, and help documentation.',
    language: 'nodejs',
    category: 'automation',
    tags: ['cli', 'tool', 'utility'],
  },
  {
    id: 'node-websocket',
    name: 'WebSocket Server',
    description: 'Real-time WebSocket server with rooms',
    prompt:
      'Create a Node.js WebSocket server using ws library. Include connection handling, room/channel management, broadcast messaging, private messages, heartbeat/ping-pong, and connection cleanup.',
    language: 'nodejs',
    category: 'api',
    tags: ['realtime', 'websocket', 'chat'],
  },

  // TypeScript Templates
  {
    id: 'ts-types',
    name: 'Type Definitions',
    description: 'TypeScript interfaces and type utilities',
    prompt:
      'Create a comprehensive TypeScript type definitions file with interfaces for User, Product, Order entities. Include utility types, generic types, discriminated unions, type guards, and mapped types examples.',
    language: 'typescript',
    category: 'component',
    tags: ['types', 'interfaces', 'utility'],
  },

  // SQL Templates
  {
    id: 'sql-schema',
    name: 'Database Schema',
    description: 'Complete database schema with relationships',
    prompt:
      'Create a SQL database schema for an e-commerce system. Include tables for users, products, categories, orders, order_items, reviews, and addresses. Add proper foreign keys, indexes, and constraints.',
    language: 'sql',
    category: 'database',
    tags: ['schema', 'database', 'relations'],
  },
  {
    id: 'sql-queries',
    name: 'Advanced Queries',
    description: 'Complex SQL queries with joins and aggregations',
    prompt:
      'Write advanced SQL queries including: complex JOINs across multiple tables, subqueries, CTEs (Common Table Expressions), window functions, aggregations with GROUP BY and HAVING, and performance-optimized queries.',
    language: 'sql',
    category: 'database',
    tags: ['queries', 'joins', 'analytics'],
  },

  // Next.js Templates
  {
    id: 'nextjs-blog',
    name: 'Blog with MDX',
    description: 'Next.js blog with markdown support',
    prompt:
      'Create a Next.js 14 blog application with App Router. Include a home page listing posts, individual post pages with MDX rendering, categories, search functionality, and SEO metadata. Use Server Components.',
    language: 'nextjs',
    category: 'fullstack',
    tags: ['blog', 'mdx', 'seo'],
  },
  {
    id: 'nextjs-saas',
    name: 'SaaS Starter',
    description: 'Full SaaS boilerplate with auth and billing',
    prompt:
      'Create a Next.js 14 SaaS starter with App Router. Include authentication pages, dashboard layout, subscription/pricing page, settings page, and API route handlers. Use TypeScript and Tailwind.',
    language: 'nextjs',
    category: 'fullstack',
    tags: ['saas', 'auth', 'subscription'],
  },

  // Tailwind Templates
  {
    id: 'tailwind-components',
    name: 'UI Component Library',
    description: 'Reusable Tailwind components collection',
    prompt:
      'Create a collection of reusable Tailwind CSS components: buttons (variants), input fields, cards, modals, dropdowns, navigation bar, footer, alert/toast notifications, badges, and avatar components.',
    language: 'tailwind',
    category: 'component',
    tags: ['ui', 'components', 'library'],
  },

  // Game Templates
  {
    id: 'html-game',
    name: 'Canvas Game',
    description: 'Simple HTML5 canvas game',
    prompt:
      'Create an HTML5 canvas game - a simple space shooter. Include player movement with arrow keys, shooting with spacebar, enemy spawning, collision detection, score tracking, and game over state.',
    language: 'html',
    category: 'game',
    tags: ['game', 'canvas', 'interactive'],
  },

  // Bash Templates
  {
    id: 'bash-deploy',
    name: 'Deploy Script',
    description: 'Automated deployment script with rollback',
    prompt:
      'Create a Bash deployment script with: argument parsing for environment (staging/production), pre-deployment checks (disk space, dependencies), git pull and build steps, service restart with health check, automatic rollback on failure, and colored log output. Use set -euo pipefail.',
    language: 'bash',
    category: 'automation',
    tags: ['deploy', 'devops', 'ci-cd'],
  },
  {
    id: 'bash-setup',
    name: 'Dev Environment Setup',
    description: 'System setup script for new dev machines',
    prompt:
      'Create a Bash script that sets up a development environment: detect OS (macOS/Ubuntu), install Homebrew or apt packages (git, node, python, docker), configure shell (zsh with oh-my-zsh), set up SSH keys, clone project repos, and create aliases. Include --dry-run flag.',
    language: 'bash',
    category: 'automation',
    tags: ['setup', 'environment', 'devops'],
  },

  // PHP Templates
  {
    id: 'php-api',
    name: 'PHP REST API',
    description: 'Clean REST API with routing and middleware',
    prompt:
      'Create a PHP 8.2+ REST API from scratch with: a simple router class, JSON request/response handling, middleware support (CORS, auth), CRUD endpoints for a "products" resource, PDO database abstraction, input validation, and proper error handling with HTTP status codes. No framework required.',
    language: 'php',
    category: 'api',
    tags: ['backend', 'rest', 'api'],
  },
  {
    id: 'php-auth',
    name: 'PHP Authentication System',
    description: 'Secure login/register with sessions and JWT',
    prompt:
      'Build a PHP 8+ authentication system with: user registration with password hashing (password_hash), login with session management, JWT token generation and validation, CSRF protection, rate limiting on login attempts, and a simple HTML login/register form. Use PDO for database.',
    language: 'php',
    category: 'component',
    tags: ['auth', 'security', 'sessions'],
  },

  // Go Templates
  {
    id: 'go-api',
    name: 'Go REST API',
    description: 'HTTP server with routing and middleware',
    prompt:
      'Create a Go REST API using the standard net/http package with: a custom router with path parameters, middleware chain (logging, CORS, auth), JSON encode/decode helpers, CRUD handlers for a "tasks" resource, graceful shutdown, and structured error responses. Use Go modules (go.mod).',
    language: 'go',
    category: 'api',
    tags: ['backend', 'rest', 'http'],
  },
  {
    id: 'go-cli',
    name: 'Go CLI Tool',
    description: 'Command-line tool with subcommands',
    prompt:
      'Build a Go CLI application with: subcommands (init, run, status), flag parsing for each subcommand, colored terminal output, a config file reader (JSON/YAML), progress spinner for long operations, and proper error handling with exit codes. Use only the standard library.',
    language: 'go',
    category: 'automation',
    tags: ['cli', 'tool', 'utility'],
  },
  {
    id: 'go-concurrent',
    name: 'Concurrent Worker Pool',
    description: 'Goroutine worker pool with channels',
    prompt:
      'Create a Go program demonstrating concurrent programming: a worker pool pattern with configurable workers, job queue using channels, context-based cancellation, WaitGroup synchronization, rate limiting, error collection from workers, and a progress reporter. Include main() with example usage.',
    language: 'go',
    category: 'automation',
    tags: ['concurrency', 'goroutines', 'channels'],
  },

  // Java Templates
  {
    id: 'java-api',
    name: 'Java REST API',
    description: 'Spring Boot REST API with JPA',
    prompt:
      'Create a Java Spring Boot REST API with: a main Application class, a User entity with JPA annotations, a UserRepository interface extending JpaRepository, a UserService with business logic, a UserController with CRUD endpoints (@GetMapping, @PostMapping, etc.), proper DTOs, exception handling with @ControllerAdvice, and application.properties config.',
    language: 'java',
    category: 'api',
    tags: ['spring', 'backend', 'rest'],
  },
  {
    id: 'java-patterns',
    name: 'Design Patterns',
    description: 'Common OOP design patterns in Java',
    prompt:
      'Implement common Java design patterns in a single file: Singleton (thread-safe), Factory Method, Observer, Strategy, Builder, and Decorator patterns. Each pattern should have a clear interface/abstract class, concrete implementations, and a demo in main() showing usage. Include Javadoc comments.',
    language: 'java',
    category: 'component',
    tags: ['oop', 'patterns', 'architecture'],
  },

  // C Templates
  {
    id: 'c-data-structures',
    name: 'Data Structures',
    description: 'Linked list, stack, queue in C',
    prompt:
      'Create a C program implementing core data structures: a singly linked list with insert/delete/search/print, a stack using arrays with push/pop/peek, and a queue using arrays with enqueue/dequeue. Include proper memory management (malloc/free), header guards, error handling for overflow/underflow, and a main() function demonstrating all operations.',
    language: 'c',
    category: 'component',
    tags: ['algorithms', 'data-structures', 'memory'],
  },
  {
    id: 'c-file-io',
    name: 'File I/O Utility',
    description: 'File reading, writing, and parsing in C',
    prompt:
      'Create a C program for file operations: read a CSV file line by line, parse fields into a struct array, sort records by a field, write results to a new file, and print a formatted table to stdout. Include proper fopen/fclose error handling, dynamic memory allocation, and command-line argument parsing for input/output filenames.',
    language: 'c',
    category: 'automation',
    tags: ['file-io', 'parsing', 'utility'],
  },

  // C++ Templates
  {
    id: 'cpp-modern',
    name: 'Modern C++ Showcase',
    description: 'C++17/20 features demo',
    prompt:
      'Create a modern C++ program showcasing C++17/20 features: std::optional, std::variant, structured bindings, if-constexpr, fold expressions, std::filesystem for directory listing, range-based algorithms, smart pointers (unique_ptr, shared_ptr), lambda expressions, and a simple template class. Include a main() demonstrating each feature with comments.',
    language: 'cpp',
    category: 'component',
    tags: ['modern', 'c++17', 'features'],
  },
  {
    id: 'cpp-oop',
    name: 'OOP Class Hierarchy',
    description: 'Inheritance, polymorphism, RAII in C++',
    prompt:
      'Create a C++ program demonstrating OOP: a Shape base class with pure virtual area()/perimeter(), derived Circle/Rectangle/Triangle classes, operator overloading (<<, ==), copy/move constructors, RAII resource management, a ShapeCollection using std::vector<std::unique_ptr<Shape>>, and factory method pattern. Include main() with polymorphic usage.',
    language: 'cpp',
    category: 'component',
    tags: ['oop', 'raii', 'polymorphism'],
  },

  // Rust Templates
  {
    id: 'rust-cli',
    name: 'Rust CLI App',
    description: 'Command-line tool with clap and error handling',
    prompt:
      'Create a Rust CLI application with: argument parsing with clap derive macros, file reading and processing, custom error types with thiserror, Result-based error handling, colored terminal output, and a main function demonstrating usage. Include Cargo.toml with dependencies.',
    language: 'rust',
    category: 'automation',
    tags: ['cli', 'systems', 'tool'],
  },
  {
    id: 'rust-web',
    name: 'Rust Web Server',
    description: 'Actix-web REST API with handlers',
    prompt:
      'Build a Rust REST API with actix-web: define routes for CRUD operations on a "tasks" resource, use serde for JSON serialization, implement middleware for logging, structured error responses, an in-memory store using Arc<Mutex<Vec<Task>>>, and health check endpoint. Include Cargo.toml.',
    language: 'rust',
    category: 'api',
    tags: ['web', 'actix', 'rest'],
  },

  // Swift Templates
  {
    id: 'swift-ios',
    name: 'Swift iOS View',
    description: 'SwiftUI view with state management',
    prompt:
      'Create a SwiftUI iOS app with: a main ContentView using NavigationStack, a list view with search, a detail view, @State and @ObservedObject for state management, a ViewModel class with async data fetching, custom modifiers, and dark mode support. Include model structs with Codable.',
    language: 'swift',
    category: 'component',
    tags: ['ios', 'swiftui', 'mobile'],
  },

  // Kotlin Templates
  {
    id: 'kotlin-android',
    name: 'Kotlin Android Activity',
    description: 'Android Compose UI with ViewModel',
    prompt:
      'Create a Kotlin Android app with Jetpack Compose: a main screen composable with top bar and FAB, a list/detail navigation pattern, a ViewModel with StateFlow, data class models, a repository pattern for data access, and Material3 theming. Include preview composables.',
    language: 'kotlin',
    category: 'component',
    tags: ['android', 'compose', 'mobile'],
  },

  // C# Templates
  {
    id: 'csharp-api',
    name: 'C# Web API',
    description: 'ASP.NET Core minimal API',
    prompt:
      'Create a C# ASP.NET Core minimal API with: builder.Services and app.Map* pattern, CRUD endpoints for a "Products" resource, Entity Framework Core model and DbContext, DTOs with record types, input validation, error handling middleware, and Swagger/OpenAPI configuration. Include Program.cs with dependency injection setup.',
    language: 'csharp',
    category: 'api',
    tags: ['dotnet', 'backend', 'rest'],
  },
  {
    id: 'csharp-patterns',
    name: 'C# Design Patterns',
    description: 'SOLID patterns with modern C#',
    prompt:
      'Implement design patterns in modern C# 12: Repository pattern with generics, Mediator pattern, Options pattern for configuration, Result<T> pattern for error handling, extension methods, async/await best practices, nullable reference types, and primary constructors. Include a Program.cs with demo usage.',
    language: 'csharp',
    category: 'component',
    tags: ['patterns', 'solid', 'architecture'],
  },

  // Ruby Templates
  {
    id: 'ruby-script',
    name: 'Ruby Automation Script',
    description: 'Task automation with file processing',
    prompt:
      'Create a Ruby script for file automation: parse command-line arguments with OptionParser, read and process CSV/JSON files, transform data with map/select/reduce, generate reports, write output files, colorized logging with proper error handling, and a class-based architecture. Include Gemfile.',
    language: 'ruby',
    category: 'automation',
    tags: ['scripting', 'automation', 'utility'],
  },

  // Docker Templates
  {
    id: 'docker-node',
    name: 'Node.js Dockerfile',
    description: 'Production-ready multi-stage Docker build',
    prompt:
      'Create a production-ready Dockerfile for a Node.js application: multi-stage build (deps, builder, runner stages), node:20-alpine base, non-root user, health check, .dockerignore file, docker-compose.yml with the app service plus PostgreSQL and Redis, environment variables, volume mounts, and network configuration.',
    language: 'docker',
    category: 'automation',
    tags: ['container', 'deployment', 'devops'],
  },

  // Terraform Templates
  {
    id: 'terraform-aws',
    name: 'AWS Infrastructure',
    description: 'Terraform AWS VPC, EC2, RDS setup',
    prompt:
      'Create a Terraform configuration for AWS: VPC with public/private subnets, security groups, an EC2 instance with user data, an RDS PostgreSQL instance, S3 bucket with policy, IAM roles, variables.tf for configuration, outputs.tf for exported values, and terraform.tfvars example. Use terraform block with required_providers.',
    language: 'terraform',
    category: 'automation',
    tags: ['aws', 'iac', 'cloud'],
  },

  // GraphQL Templates
  {
    id: 'graphql-schema',
    name: 'GraphQL API Schema',
    description: 'Complete schema with resolvers',
    prompt:
      'Create a GraphQL API with Apollo Server: type definitions for User, Post, Comment with relationships, queries (getUser, listPosts, searchPosts), mutations (createUser, createPost, addComment), input types, enums, custom scalars (DateTime), and resolvers for each operation. Include server setup with playground enabled.',
    language: 'graphql',
    category: 'api',
    tags: ['api', 'schema', 'apollo'],
  },

  // Vue Templates
  {
    id: 'vue-dashboard',
    name: 'Vue Dashboard',
    description: 'Vue 3 Composition API dashboard',
    prompt:
      'Create a Vue 3 dashboard using Composition API (script setup): a responsive layout with sidebar navigation, stat cards with reactive data, a filterable data table component, dark/light theme toggle with provide/inject, Pinia store for state, and chart placeholder components. Use Tailwind for styling.',
    language: 'vue',
    category: 'dashboard',
    tags: ['vue3', 'composition', 'admin'],
  },

  // React Native Templates
  {
    id: 'reactnative-app',
    name: 'React Native App',
    description: 'Mobile app with navigation and screens',
    prompt:
      'Create a React Native app with: React Navigation stack and tab navigators, a home screen with FlatList, a detail screen with ScrollView, a settings screen with switches, custom theme context, AsyncStorage for persistence, and reusable components (Button, Card, Avatar). Include TypeScript types.',
    language: 'reactnative',
    category: 'component',
    tags: ['mobile', 'navigation', 'cross-platform'],
  },

  // R Templates
  {
    id: 'r-analysis',
    name: 'R Data Analysis',
    description: 'Statistical analysis with ggplot2 visualization',
    prompt:
      'Create an R script for data analysis: load a dataset (mtcars or iris), clean and transform data with dplyr (filter, mutate, group_by, summarize), compute descriptive statistics, perform a linear regression, create ggplot2 visualizations (scatter, box, histogram, faceted plots), and output a summary report. Include library() calls.',
    language: 'r',
    category: 'automation',
    tags: ['statistics', 'visualization', 'data-science'],
  },

  // FastAPI Templates
  {
    id: 'fastapi-crud',
    name: 'FastAPI CRUD',
    description: 'Full CRUD API with Pydantic models',
    prompt:
      'Create a FastAPI application with: Pydantic models for request/response schemas, CRUD endpoints for a "products" resource, async SQLAlchemy database operations, dependency injection for DB sessions, built-in validation with error details, OAuth2 password bearer auth, and auto-generated OpenAPI docs. Include requirements.txt.',
    language: 'fastapi',
    category: 'api',
    tags: ['python', 'async', 'rest'],
  },

  // Django Templates
  {
    id: 'django-app',
    name: 'Django Web App',
    description: 'Django project with models and views',
    prompt:
      'Create a Django application with: models.py with Blog and Comment models, views.py with class-based views (ListView, DetailView, CreateView), urls.py with path routing, serializers.py for DRF API, admin.py with model registration, settings.py essentials, and templates/ with a base layout. Include requirements.txt.',
    language: 'django',
    category: 'fullstack',
    tags: ['python', 'web', 'orm'],
  },

  // Laravel Templates
  {
    id: 'laravel-crud',
    name: 'Laravel CRUD',
    description: 'Eloquent models with controllers and routes',
    prompt:
      'Create a Laravel application structure: an Article model with migration, a ResourceController with index/show/store/update/destroy, Form Request validation classes, API resource transformers, web.php and api.php routes, Blade view for the index page, and Factory/Seeder for test data. Include artisan command examples.',
    language: 'laravel',
    category: 'fullstack',
    tags: ['php', 'eloquent', 'mvc'],
  },

  // Spring Boot Templates
  {
    id: 'spring-microservice',
    name: 'Spring Microservice',
    description: 'Spring Boot microservice with REST and JPA',
    prompt:
      'Create a Spring Boot microservice with: @SpringBootApplication main class, @Entity Order model with JPA annotations, @Repository interface, @Service with business logic, @RestController with CRUD endpoints, global @ExceptionHandler, application.yml configuration, and Dockerfile. Include pom.xml dependencies.',
    language: 'spring',
    category: 'api',
    tags: ['java', 'microservice', 'enterprise'],
  },

  // Rails Templates
  {
    id: 'rails-api',
    name: 'Rails API',
    description: 'Rails API-only with serializers',
    prompt:
      'Create a Rails API-only application with: a User model with validations and has_many associations, a controller with jbuilder responses, routes with namespace and versioning, ActiveModel::Serializer, JWT authentication concern, rate limiting with Rack::Attack, and database migration. Include Gemfile.',
    language: 'rails',
    category: 'api',
    tags: ['ruby', 'rest', 'backend'],
  },

  // Svelte Templates
  {
    id: 'svelte-app',
    name: 'Svelte Dashboard',
    description: 'Reactive dashboard with stores',
    prompt:
      'Create a Svelte application with: a main App.svelte with routing, a Dashboard component with reactive stores, a DataTable component with sorting and filtering, a ThemeStore for dark/light mode, fetch-based API integration, transitions and animations, and CSS scoped styles. Include package.json scripts.',
    language: 'svelte',
    category: 'dashboard',
    tags: ['reactive', 'compile', 'fast'],
  },

  // Angular Templates
  {
    id: 'angular-app',
    name: 'Angular App',
    description: 'Angular component with services and routing',
    prompt:
      'Create an Angular application with: AppComponent with router-outlet, a ProductListComponent with input/output, a ProductService with HttpClient and Observable, a routing module with lazy loading, a shared module with pipes and directives, reactive forms with validation, and Angular Material integration. Include app.module.ts.',
    language: 'angular',
    category: 'fullstack',
    tags: ['enterprise', 'typescript', 'rxjs'],
  },

  // Flutter Templates
  {
    id: 'flutter-app',
    name: 'Flutter App',
    description: 'Dart mobile app with state management',
    prompt:
      'Create a Flutter application with: main.dart with MaterialApp and theme, a HomeScreen with BottomNavigationBar, a ListView with pull-to-refresh, a DetailScreen with Hero animation, a Provider-based state management, a model class with JSON serialization, and an API service with http package. Include pubspec.yaml.',
    language: 'flutter',
    category: 'component',
    tags: ['dart', 'mobile', 'cross-platform'],
  },
];

// (CATEGORIES already exported above)

interface TemplatesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onUseTemplate: (template: Template) => void;
  selectedLanguage: ProgrammingLanguage | 'all';
  onLanguageChange: (language: ProgrammingLanguage | 'all') => void;
  openOnTemplate?: Template | null;
}

// Generate a simulated file tree from a template
function getTemplateFiles(template: Template): { name: string; content: string }[] {
  const ext = LANGUAGES.find((l) => l.id === template.language)?.fileExtension || 'txt';
  const base: { name: string; content: string }[] = [];

  if (['html', 'tailwind'].includes(template.language)) {
    base.push({ name: `index.${ext}`, content: template.prompt });
    base.push({ name: 'styles.css', content: `/* Styles for ${template.name} */\n/* Generated by AI based on the prompt below */` });
  } else if (['react', 'nextjs'].includes(template.language)) {
    base.push({ name: `App.${ext}`, content: template.prompt });
    base.push({ name: `index.${ext}`, content: `// Entry point for ${template.name}` });
    base.push({ name: 'styles.css', content: `/* Tailwind / custom styles */` });
  } else if (template.language === 'python') {
    base.push({ name: `main.${ext}`, content: template.prompt });
    base.push({ name: 'requirements.txt', content: `# Python dependencies for ${template.name}` });
  } else if (['nodejs', 'express'].includes(template.language)) {
    base.push({ name: `index.${ext}`, content: template.prompt });
    base.push({ name: 'package.json', content: `{ "name": "${template.id}", "version": "1.0.0" }` });
  } else if (template.language === 'typescript') {
    base.push({ name: `index.${ext}`, content: template.prompt });
    base.push({ name: 'tsconfig.json', content: `{ "compilerOptions": { "strict": true } }` });
  } else {
    base.push({ name: `${template.id}.${ext}`, content: template.prompt });
  }

  base.push({ name: 'README.md', content: `# ${template.name}\n\n${template.description}\n\n## Tags\n${(template.tags || []).map((t) => `- #${t}`).join('\n')}` });
  return base;
}

const TemplatesPanel: React.FC<TemplatesPanelProps> = ({
  isOpen,
  onClose,
  onUseTemplate,
  selectedLanguage,
  onLanguageChange,
  openOnTemplate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | 'all'>('all');
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null);
  const [viewingTemplate, setViewingTemplate] = useState<Template | null>(null);
  const [viewTab, setViewTab] = useState<'preview' | 'code'>('preview');
  const [selectedFile, setSelectedFile] = useState<{ name: string; content: string } | null>(null);

  useEffect(() => {
    if (openOnTemplate) {
      setViewingTemplate(openOnTemplate);
      setViewTab('preview');
      setSelectedFile(null);
    } else {
      setViewingTemplate(null);
    }
  }, [openOnTemplate]);

  const filteredTemplates = TEMPLATES.filter((template) => {
    const matchesLanguage =
      selectedLanguage === 'all' || template.language === selectedLanguage;
    const matchesCategory =
      selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.tags?.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );
    return matchesLanguage && matchesCategory && matchesSearch;
  });

  const getLanguageColor = (langId: ProgrammingLanguage) => {
    return LANGUAGES.find((l) => l.id === langId)?.color || '#6366f1';
  };

  const getLanguageIcon = (langId: ProgrammingLanguage) => {
    return LANGUAGES.find((l) => l.id === langId)?.icon || '📄';
  };

  const openView = (template: Template) => {
    setViewingTemplate(template);
    setViewTab('preview');
    setSelectedFile(null);
  };

  const closeView = () => {
    setViewingTemplate(null);
    setSelectedFile(null);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-[480px] bg-[#0a0a0a] shadow-2xl z-50 transform transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* ─────────────────────────────────────────────
            DETAIL VIEW — shown when viewingTemplate set
        ───────────────────────────────────────────── */}
        {viewingTemplate ? (
          <div className="flex flex-col h-full">
            {/* Detail Header */}
            <div className="p-4 border-b border-cyan-900/30 bg-gradient-to-r from-cyan-900/20 to-emerald-900/20 shrink-0">
              <div className="flex items-center gap-2 mb-3">
                <button
                  onClick={closeView}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Back to Templates
                </button>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg shrink-0"
                  style={{ backgroundColor: getLanguageColor(viewingTemplate.language) }}
                >
                  {getLanguageIcon(viewingTemplate.language)}
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-gray-200 truncate">{viewingTemplate.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500">{LANGUAGES.find((l) => l.id === viewingTemplate.language)?.name}</span>
                    <span className="text-gray-700">•</span>
                    <span className="text-xs text-gray-500">{CATEGORIES.find((c) => c.id === viewingTemplate.category)?.name}</span>
                  </div>
                </div>
                <button
                  onClick={() => { onUseTemplate(viewingTemplate); onClose(); }}
                  className="ml-auto shrink-0 px-4 py-2 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95"
                >
                  Use
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-cyan-900/30 shrink-0">
              <button
                onClick={() => setViewTab('preview')}
                className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
                  viewTab === 'preview'
                    ? 'text-cyan-400 border-b-2 border-cyan-500'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                Preview
              </button>
              <button
                onClick={() => { setViewTab('code'); setSelectedFile(null); }}
                className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
                  viewTab === 'code'
                    ? 'text-cyan-400 border-b-2 border-cyan-500'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                Code
              </button>
            </div>

            {/* Tab Content — scrollable */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {viewTab === 'preview' && (
                <div className="p-4 space-y-4">
                  {/* Description */}
                  <div className="bg-[#111] border border-cyan-900/20 rounded-xl p-4">
                    <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">About</h3>
                    <p className="text-sm text-gray-300 leading-relaxed">{viewingTemplate.description}</p>
                  </div>

                  {/* Tags */}
                  {viewingTemplate.tags && viewingTemplate.tags.length > 0 && (
                    <div className="bg-[#111] border border-cyan-900/20 rounded-xl p-4">
                      <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">Tags</h3>
                      <div className="flex flex-wrap gap-2">
                        {viewingTemplate.tags.map((tag) => (
                          <span key={tag} className="px-2.5 py-1 bg-cyan-900/20 text-cyan-400 rounded-lg text-xs font-medium">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* What's Included — parsed from prompt */}
                  <div className="bg-[#111] border border-cyan-900/20 rounded-xl p-4">
                    <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">What will be generated</h3>
                    <ul className="space-y-2">
                      {(viewingTemplate.prompt || '')
                        .split(/[,.]/)
                        .filter((s) => s.trim().length > 10)
                        .slice(0, 8)
                        .map((feature, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-gray-400">
                            <span className="text-cyan-500 mt-0.5 shrink-0">✓</span>
                            <span>{feature.trim().replace(/^(with|include|includes|and|a|an|the)\s+/i, '')}</span>
                          </li>
                        ))}
                    </ul>
                  </div>

                  {/* Language info */}
                  <div className="bg-[#111] border border-cyan-900/20 rounded-xl p-4">
                    <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">Language</h3>
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm"
                        style={{ backgroundColor: getLanguageColor(viewingTemplate.language) }}
                      >
                        {getLanguageIcon(viewingTemplate.language)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-gray-200">{LANGUAGES.find((l) => l.id === viewingTemplate.language)?.name}</p>
                        <p className="text-xs text-gray-500">{LANGUAGES.find((l) => l.id === viewingTemplate.language)?.description}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {viewTab === 'code' && (
                <div className="flex flex-col h-full">
                  {/* File Tree */}
                  <div className="p-3 border-b border-cyan-900/20 shrink-0">
                    <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-2 px-1">Expected Files</p>
                    <div className="space-y-0.5">
                      {getTemplateFiles(viewingTemplate).map((file) => (
                        <button
                          key={file.name}
                          onClick={() => setSelectedFile(selectedFile?.name === file.name ? null : file)}
                          className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                            selectedFile?.name === file.name
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : 'text-gray-400 hover:bg-white/[0.04] hover:text-gray-200'
                          }`}
                        >
                          <span className="text-sm">
                            {file.name.endsWith('.md') ? '📄' :
                             file.name.endsWith('.json') ? '📋' :
                             file.name.endsWith('.css') ? '🎨' :
                             file.name.endsWith('.txt') ? '📝' :
                             '📄'}
                          </span>
                          <span className="font-mono">{file.name}</span>
                          {selectedFile?.name === file.name && (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 ml-auto text-cyan-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* File Content */}
                  {selectedFile ? (
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                      <div className="px-3 py-2 border-b border-cyan-900/20 flex items-center gap-2 bg-[#0d0d0d] sticky top-0">
                        <span className="text-xs font-mono text-cyan-400">{selectedFile.name}</span>
                      </div>
                      <pre className="p-4 text-xs text-gray-300 font-mono whitespace-pre-wrap leading-relaxed">
                        {selectedFile.content}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-gray-600 text-xs">
                      Click a file to see its content
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ─────────────────────────────────────────────
              LIST VIEW — default templates browser
          ───────────────────────────────────────────── */
          <>
            {/* Header */}
            <div className="p-6 border-b border-cyan-900/30 bg-gradient-to-r from-cyan-900/20 to-emerald-900/20">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-200">Templates</h2>
                  <p className="text-sm text-gray-500 mt-1">Choose a template to get started</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-cyan-500/10 rounded-xl transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              {/* Search */}
              <div className="relative">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#111] border border-cyan-900/30 rounded-xl text-sm text-gray-300 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Language Filter */}
            <div className="px-6 py-4 border-b border-cyan-900/30 overflow-x-auto shrink-0">
              <div className="flex gap-2 pb-1">
                <button
                  onClick={() => onLanguageChange('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedLanguage === 'all'
                      ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white shadow-md'
                      : 'bg-[#111] text-gray-400 hover:bg-cyan-500/10 border border-cyan-900/30'
                  }`}
                >
                  All Languages
                </button>
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => onLanguageChange(lang.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                      selectedLanguage === lang.id
                        ? 'text-white shadow-md'
                        : 'bg-[#111] text-gray-400 hover:bg-cyan-500/10 border border-cyan-900/30'
                    }`}
                    style={selectedLanguage === lang.id ? { backgroundColor: lang.color } : {}}
                  >
                    <span>{lang.icon}</span>
                    {lang.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div className="px-6 py-3 border-b border-cyan-900/30 shrink-0">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    selectedCategory === 'all' ? 'bg-cyan-500 text-white' : 'text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10'
                  }`}
                >
                  All
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                      selectedCategory === cat.id ? 'bg-cyan-500 text-white' : 'text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Templates List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {filteredTemplates.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-3 opacity-50 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M12 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm">No templates found</p>
                  <p className="text-xs mt-1">Try a different filter or search</p>
                </div>
              ) : (
                filteredTemplates.map((template) => (
                  <div
                    key={template.id}
                    className={`group relative bg-[#111] border border-cyan-900/30 rounded-2xl p-4 hover:border-cyan-500/30 hover:shadow-lg transition-all duration-200 ${
                      hoveredTemplate === template.id ? 'ring-2 ring-cyan-500 ring-opacity-50' : ''
                    }`}
                    onMouseEnter={() => setHoveredTemplate(template.id)}
                    onMouseLeave={() => setHoveredTemplate(null)}
                  >
                    {/* Template Header */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm shrink-0"
                          style={{ backgroundColor: getLanguageColor(template.language) }}
                        >
                          {getLanguageIcon(template.language)}
                        </span>
                        <div>
                          <h3 className="font-semibold text-gray-200 text-sm">{template.name}</h3>
                          <p className="text-xs text-gray-500">{LANGUAGES.find((l) => l.id === template.language)?.name}</p>
                        </div>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase"
                        style={{
                          backgroundColor: `${getLanguageColor(template.language)}15`,
                          color: getLanguageColor(template.language),
                        }}
                      >
                        {CATEGORIES.find((c) => c.id === template.category)?.name}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-gray-400 mb-3 line-clamp-2">{template.description}</p>

                    {/* Tags */}
                    {template.tags && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {template.tags.map((tag) => (
                          <span key={tag} className="px-2 py-0.5 bg-cyan-900/20 text-gray-400 rounded text-[10px]">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Use + View Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => { onUseTemplate(template); onClose(); }}
                        className="flex-1 py-2 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg active:scale-[0.98]"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        Use
                      </button>
                      <button
                        onClick={() => openView(template)}
                        className="flex-1 py-2 bg-white/[0.04] hover:bg-cyan-500/10 border border-cyan-900/30 hover:border-cyan-500/40 text-gray-300 hover:text-cyan-300 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 active:scale-[0.98]"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-cyan-900/30 bg-[#111] shrink-0">
              <p className="text-xs text-gray-500 text-center">
                {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} available
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default TemplatesPanel;
