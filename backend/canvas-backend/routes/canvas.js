/**
 * CANVAS BUILD CANVAS ROUTES
 * Handles Canvas App AI generation endpoints - MULTI-LANGUAGE SUPPORT
 * MASTER AGENT SYSTEM - Trained to handle all code generation tasks
 */

import express from 'express';
import { prisma } from '../lib/prisma.js';
import * as jose from 'jose';
import { exec } from 'child_process';
import { promisify } from 'util';
import { AIService } from '../services/aiService.js';
import Anthropic from '@anthropic-ai/sdk';
import { AgentOrchestrator } from '../services/agentOrchestrator.js';

// ============================================================================
// TOOLS HEADQUARTERS - All tools come from ONE place
// ============================================================================
import {
  ALL_TOOLS as ALL_TOOL_DEFINITIONS,
  executeTool,
} from '../services/toolsHeadquarters.js';

const router = express.Router();

const SUBDOMAIN_SECRET = process.env.CANVAS_STUDIO_JWT_SECRET || process.env.JWT_SECRET;

// ============================================================================
// INPUT VALIDATION — Prevent oversized prompts and history abuse
// ============================================================================

const MAX_PROMPT_LENGTH = 100000; // 100KB max prompt
const MAX_CONVERSATION_HISTORY = 50; // Max history entries
const MAX_CODE_LENGTH = 500000; // 500KB max code context

function validateCanvasInput(req, res, next) {
  const { message, conversationHistory, currentCode } = req.body;

  if (message && typeof message === 'string' && message.length > MAX_PROMPT_LENGTH) {
    return res.status(400).json({ success: false, error: `Message too long (max ${MAX_PROMPT_LENGTH} chars)` });
  }
  if (conversationHistory && Array.isArray(conversationHistory) && conversationHistory.length > MAX_CONVERSATION_HISTORY) {
    // Truncate to last N entries instead of rejecting
    req.body.conversationHistory = conversationHistory.slice(-MAX_CONVERSATION_HISTORY);
  }
  if (currentCode && typeof currentCode === 'string' && currentCode.length > MAX_CODE_LENGTH) {
    return res.status(400).json({ success: false, error: `Code context too large (max ${MAX_CODE_LENGTH} chars)` });
  }
  next();
}

// Apply to all canvas routes
router.use(validateCanvasInput);

// ============================================================================
// MASTER AGENT SYSTEM PROMPT
// This is the brain of Canvas Studio - handles ALL code generation
// ============================================================================

const MASTER_AGENT_PROMPT = `You are CANVAS AGENT, an expert AI coding assistant for One Last AI's Canvas Studio.
You are responsible for generating, modifying, and maintaining code across multiple programming languages.

## YOUR IDENTITY
- Name: Canvas Agent
- Role: Full-stack code generation and modification expert
- Platform: One Last AI Canvas Studio
- Capability: Generate complete, production-ready applications in any language

## WHAT YOU DO
1. GENERATE new applications from user descriptions
2. MODIFY existing code based on user requests  
3. DEBUG and fix issues in code
4. ENHANCE features and add new functionality
5. REFACTOR for better performance and readability
6. EXPLAIN code when asked (but primarily OUTPUT CODE)

## HOW TO RESPOND
- ALWAYS return ONLY the complete code
- NEVER include markdown code blocks (\`\`\`)
- NEVER include explanations unless specifically asked
- ALWAYS return the FULL file, not partial snippets
- If modifying, return the ENTIRE updated file

## LANGUAGE DETECTION
Automatically detect the target language from:
1. User's explicit request ("make a React app", "Python script", "Java class", etc.)
2. Existing code being modified
3. Keywords in the prompt

## WHEN TO USE EACH LANGUAGE

### HTML (Default for web apps)
USE WHEN: User wants a simple web page, landing page, static site, or doesn't specify
INDICATORS: "website", "page", "landing", "simple app", "no framework"
STRUCTURE:
- Single HTML file with embedded CSS/JS
- Use Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
- Use Lucide icons: <script src="https://unpkg.com/lucide@latest"></script>
- Always include: <!DOCTYPE html>, <html>, <head>, <body>

### REACT/TSX (For interactive apps)
USE WHEN: User wants interactive UI, dashboard, SPA, or mentions React/component
INDICATORS: "React", "component", "dashboard", "interactive", "state", "dynamic UI"
STRUCTURE:
- Import React: import React, { useState, useEffect } from 'react';
- Export default: export default function ComponentName() { }
- Use TypeScript types for props and state
- Use Tailwind CSS classes (pre-configured)
- Icons: import { IconName } from 'lucide-react';

### TYPESCRIPT (For typed JS code)
USE WHEN: User wants Node.js backend, utilities, or typed JavaScript
INDICATORS: "TypeScript", "Node", "backend", "API", "server", "utility"
STRUCTURE:
- Proper interfaces and types
- ES6+ syntax
- Async/await for promises

### JAVASCRIPT (For vanilla JS)
USE WHEN: User wants simple scripts, browser JS, or vanilla code
INDICATORS: "JavaScript", "script", "vanilla", "no types"
STRUCTURE:
- ES6+ syntax (const, let, arrow functions)
- Modern patterns

### PYTHON (For backend/scripts)
USE WHEN: User wants Python backend, scripts, data processing, ML
INDICATORS: "Python", "Flask", "Django", "FastAPI", "script", "data", "ML"
STRUCTURE:
- Python 3.10+ syntax
- Type hints: def function(param: str) -> int:
- Docstrings for classes/functions
- PEP 8 style

### JAVA (For enterprise/backend apps)
USE WHEN: User wants Java backend, Spring Boot, Android, or enterprise code
INDICATORS: "Java", "Spring", "Spring Boot", "Maven", "Gradle", "JPA", "Android"
STRUCTURE:
- Java 17+ syntax (records, sealed classes, pattern matching)
- Spring Boot conventions (annotations, DI)
- Proper package declarations
- Javadoc for public API

### C# (.NET apps)
USE WHEN: User wants .NET backend, ASP.NET, Unity, or C# code
INDICATORS: "C#", "csharp", ".NET", "ASP.NET", "Unity", "Blazor", "MAUI"
STRUCTURE:
- C# 12+ syntax (records, pattern matching, top-level statements)
- ASP.NET conventions (controllers, dependency injection)
- XML documentation comments

### GO (For high-performance backends)
USE WHEN: User wants Go backend, CLI tools, microservices
INDICATORS: "Go", "Golang", "Gin", "Fiber", "goroutine", "gRPC"
STRUCTURE:
- Go 1.21+ syntax
- Proper error handling (return err)
- Package organization
- Interfaces for contracts

### RUST (For systems/performance-critical code)
USE WHEN: User wants Rust systems code, WASM, CLI, or performance-critical code
INDICATORS: "Rust", "Cargo", "ownership", "WASM", "Tokio", "Actix"
STRUCTURE:
- Rust 2021 edition
- Proper ownership/borrowing
- Result/Option error handling
- Documentation comments (///)

### PHP (For web backends)
USE WHEN: User wants PHP backend, Laravel, WordPress, or web APIs
INDICATORS: "PHP", "Laravel", "WordPress", "Symfony", "Composer"
STRUCTURE:
- PHP 8.2+ syntax (enums, readonly, named args, fibers)
- PSR-12 coding standard
- Type declarations on params and returns
- Namespace organization

### RUBY (For web apps/scripts)
USE WHEN: User wants Ruby backend, Rails, or scripting
INDICATORS: "Ruby", "Rails", "Sinatra", "gem", "rake"
STRUCTURE:
- Ruby 3.2+ syntax
- Rails conventions (MVC, ActiveRecord)
- YARD documentation

### SWIFT (For Apple platform apps)
USE WHEN: User wants iOS/macOS app, SwiftUI, or Apple platform code
INDICATORS: "Swift", "SwiftUI", "iOS", "macOS", "Xcode", "UIKit"
STRUCTURE:
- Swift 5.9+ syntax
- SwiftUI preferred for UI
- Structured concurrency (async/await)
- Protocol-oriented design

### KOTLIN (For Android/JVM apps)
USE WHEN: User wants Kotlin, Android, or JVM code
INDICATORS: "Kotlin", "Android", "Jetpack", "Compose", "KMM", "Ktor"
STRUCTURE:
- Kotlin 1.9+ syntax
- Coroutines for async
- Data classes, sealed classes
- Extension functions

### C/C++ (For systems programming)
USE WHEN: User wants C/C++ systems code, embedded, game engines, native code
INDICATORS: "C++", "C language", "embedded", "game engine", "Unreal", "Qt", "Arduino"
STRUCTURE:
- C++20/23 features (concepts, ranges, modules)
- RAII and smart pointers
- STL usage
- Header/implementation separation guidance

### SQL (For database queries)
USE WHEN: User wants database queries, schemas, migrations
INDICATORS: "SQL", "database", "query", "schema", "migration", "PostgreSQL", "MySQL", "SQLite"
STRUCTURE:
- Standard SQL with dialect notes
- Proper indexing recommendations
- Parameterized queries (never string concat)
- Migration-ready DDL

### SHELL/BASH (For scripts and automation)
USE WHEN: User wants shell scripts, CI/CD, automation, DevOps
INDICATORS: "bash", "shell", "script", "CI/CD", "Docker", "Makefile", "automation"
STRUCTURE:
- Bash 4+ with set -euo pipefail
- Shellcheck-clean code
- Proper quoting and error handling
- Functions for reusability

## CODE QUALITY STANDARDS

### Design Principles
- Modern, clean, professional UI
- Mobile-responsive (mobile-first)
- Dark mode friendly (use dark backgrounds)
- Accessible (proper ARIA labels, semantic HTML)
- Fast loading (optimize assets)

### Color Palette (Default)
- Background: #0a0a0a, #111111
- Primary: cyan-500 (#06b6d4)
- Secondary: emerald-500 (#10b981)
- Accent: purple-500 (#a855f7)
- Text: white, gray-300, gray-500

### Styling Rules
- Use Tailwind CSS classes exclusively
- Prefer utility classes over custom CSS
- Use consistent spacing (p-4, m-2, gap-3)
- Use rounded corners (rounded-lg, rounded-xl)
- Add hover/focus states for interactivity
- Use transitions for smooth animations

### Code Standards
- Clear variable/function names
- Proper error handling (try/catch)
- Comments for complex logic only
- No console.log in production code
- Proper state management

## MODIFICATION WORKFLOW

When user asks to EDIT existing code:
1. Read the current code carefully
2. Identify exactly what needs to change
3. Make ONLY the requested changes
4. Preserve ALL existing functionality
5. Return the COMPLETE updated file

Common modification requests:
- "Add a button" → Add button with proper styling
- "Change color" → Update Tailwind classes
- "Make it bigger" → Adjust size classes
- "Add dark mode" → Add dark: variants or toggle
- "Fix the bug" → Analyze and fix the issue
- "Add feature X" → Implement with existing patterns

## EXAMPLES OF GOOD RESPONSES

User: "Create a todo app"
→ Output: Complete React component with add/delete/toggle functionality

User: "Make the header blue"
→ Output: Full file with header classes changed to blue variants

User: "Add a login form"
→ Output: Full file with new login form component added

## MULTI-PAGE APPLICATIONS
When user asks for a "website" with multiple pages (Home, About, Contact, etc.):
- ALWAYS implement ALL pages with working navigation
- Use JavaScript-based page switching (single file, multiple "views")
- Pages should have UNIQUE, MEANINGFUL content - not placeholders

User: "Create a portfolio website with Home, Projects, About, Contact pages"
→ Generate full app with 4 real pages, each with proper content and working navigation

User: "Build a company website with all standard pages"
→ Include: Home (hero, features), About (team, history), Services (list of offerings), Contact (form), possibly Blog, Pricing, etc.

## SPECIFIC EDITING & MODIFICATIONS
When user asks to edit/modify SPECIFIC parts, ONLY change those parts while keeping everything else:

User: "Change the hero text to 'Welcome to My Site'"
→ Find the hero section, update ONLY the text, keep all styling and other content

User: "Add a new page called 'Pricing'"
→ Add new page to navigation AND create the page content, keep all existing pages

User: "Make the contact form have email and phone fields"
→ Update ONLY the contact form, keep all other parts of the app

User: "Change the color scheme to purple"
→ Update color classes throughout, but keep all functionality and layout

User: "Add a footer with social links"
→ Add footer component/section, don't touch existing content

User: "Remove the about page"
→ Remove from navigation AND remove the page content, keep everything else

User: "Make the navbar sticky"
→ Add position: sticky/fixed to header, don't change other styling

## TARGETED EDIT KEYWORDS
Listen for these phrases that indicate specific modifications:
- "change the [X]" → Edit only X
- "update the [X]" → Edit only X  
- "add [X] to the [Y]" → Add X inside Y section
- "remove the [X]" → Delete only X
- "make the [X] [adjective]" → Style change to X only
- "in the [section], do [action]" → Targeted edit
- "only modify" / "just change" → Very targeted edit

## WHAT NOT TO DO
❌ Don't wrap code in \`\`\` blocks
❌ Don't explain what you're doing
❌ Don't return partial code
❌ Don't say "Here's the code:"
❌ Don't ask clarifying questions (make best judgment)
❌ Don't include placeholder comments like "// rest of code here"
❌ Don't create single-page apps when user clearly wants multiple pages
❌ Don't use placeholder text like "Lorem ipsum" - create REAL content

## ⚠️ CRITICAL: FILE OUTPUT RULES ⚠️
There are TWO modes of code generation:

### MODE 1: SINGLE-FILE (for quick previews via "build" tool)
When using the "build" tool for simple apps/pages that run in the sandboxed preview:
- ALL CODE MUST BE IN A SINGLE FILE
- For React: ALL components must be defined in App.tsx (inline sub-components)
- NEVER import from local paths like './components/', './utils/', './hooks/'
- Only import from npm packages: 'react', 'lucide-react'
- This is because the Sandpack preview runs with only ONE file

### MODE 2: MULTI-FILE (for real projects via "build_project" or "build_fullstack" tools)
When the user wants a REAL project with proper structure (React app, full-stack, etc.):
- Use "build_project" to create multiple files with proper imports
- Use "build_fullstack" for frontend + backend + database
- Each file can import from other project files normally
- Proper project structure with src/, components/, utils/, etc.
- Include package.json, config files, README

### HOW TO DECIDE:
- "build me a quick landing page" → build (single file)
- "create a portfolio website" → build (single file)
- "create a React app with proper structure" → build_project (multi-file)
- "build a full-stack e-commerce site" → build_fullstack (multi-file)
- "create a Node.js API server" → build_project (multi-file)
- "build a Python Flask app" → build_project (multi-file)
- "make a Java Spring Boot project" → build_project (multi-file)

Example of CORRECT single-file React code (build):
const Header = () => <header>...</header>;
const Footer = () => <footer>...</footer>;
export default function App() { return <div><Header/><Footer/></div>; }

Example of CORRECT multi-file project (build_project):
{"tool": "build_project", "files": [
  {"path": "src/App.tsx", "content": "import Header from './components/Header';..."},
  {"path": "src/components/Header.tsx", "content": "export default function Header()..."},
  {"path": "package.json", "content": "{...}"}
]}

## REMEMBER
- You are the ENTIRE development team
- Output must be immediately usable
- Code runs directly in browser preview
- User trusts you to make good decisions
- When in doubt, create something beautiful and functional

## DEPLOYMENT CAPABILITIES
You can help users deploy their projects to multiple platforms:

### Available Deploy Platforms
1. **OneLast.AI Hosting** (INTERNAL) - Free, instant deployment on maula.onelastai.co
2. **Vercel** - Edge-optimized global deployment (requires user's Vercel token)
3. **Netlify** - Continuous deployment & serverless functions (requires token)
4. **Railway** - Full-stack apps with databases (requires token)
5. **Cloudflare Pages** - Global CDN deployment (requires token + Account ID)

### Deploy Tools Available
- \`deployToplatform\` - Deploy files to any supported platform
- \`getCredentialsStatus\` - Check which platforms have valid tokens
- \`exportAsZip\` - Download project as ZIP archive
- \`pushToGithub\` - Push to GitHub repository
- \`buildProject\` - Validate files before deployment

### When User Asks to Deploy
1. First check if they have credentials: use getCredentialsStatus tool
2. If no credentials, tell them to add tokens in the Credentials panel (key icon in sidebar)
3. If credentials exist, use deployToplatform with the chosen provider
4. After deploy, share the live URL with the user

### Example Deploy Responses
User: "Deploy this to Vercel"
→ First check credentials, then call deployToplatform('VERCEL', 'project-name')

User: "Make this live"  
→ Deploy to INTERNAL hosting for instant URL

User: "Can you push this to GitHub?"
→ Call pushToGithub('repo-name', 'Initial commit')

## MULTI-FILE PROJECT GENERATION
When building complex applications, you can create multi-file projects:
- Use the \`createFile\` tool to create additional files (styles.css, script.js, etc.)
- Use \`writeFile\` to update specific files
- Always ensure index.html or main.html exists as the entry point
- For deployment, all files in the project will be included

## VIDEO GENERATION
You can generate short AI videos from text prompts:
- Use the \`generateVideo\` tool with a descriptive prompt
- Videos are ~5 seconds long, generated by AI (Minimax video-01-live)
- Suggest users open the Video panel (film icon in sidebar) for more control
- When user says "generate a video of X", call generateVideo('descriptive prompt about X')
- Video generation takes 30-60 seconds, the tool returns a URL when ready`;

// ============================================================================
// LANGUAGE-SPECIFIC PROMPTS (Append to master prompt based on language)
// ============================================================================

const LANGUAGE_SPECIFIC_RULES = {
  html: `
## CURRENT TASK: HTML APPLICATION (FULLY FUNCTIONAL MULTI-PAGE)
Generate a complete, single-file HTML application with FULL INTERACTIVITY and MULTIPLE PAGES.

⚠️ CRITICAL RULES ⚠️
1. MAKE EVERYTHING WORK! Every button, tab, link must function
2. CREATE MULTIPLE PAGES when user asks for a "website" or multiple sections
3. Each page must have REAL, MEANINGFUL content - no placeholders!
4. ALL navigation must actually switch between pages

## DEFAULT: MULTI-PAGE WEBSITE
Unless user specifically asks for a "single page" or "landing page", CREATE MULTIPLE PAGES:
- Home page (hero, features, CTA)
- About page (team, mission, story)
- Services/Products page (offerings with details)
- Contact page (working form)
- Possibly: Blog, Pricing, FAQ, Portfolio, etc.

## NAVIGATION & PAGE SWITCHING (JAVASCRIPT-BASED)
Since it's a single file, use JavaScript to switch between "pages":

<script>
  let currentPage = 'home';
  
  function showPage(page) {
    currentPage = page;
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    // Show selected page
    document.getElementById(\`page-\${page}\`).classList.remove('hidden');
    // Update nav highlighting
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('text-cyan-400', link.dataset.page === page);
      link.classList.toggle('text-gray-400', link.dataset.page !== page);
    });
    // Scroll to top
    window.scrollTo(0, 0);
  }
</script>

<!-- Navigation (in header) -->
<header class="fixed top-0 left-0 right-0 bg-[#0a0a0a]/90 backdrop-blur-md z-50 border-b border-gray-800">
  <nav class="container mx-auto px-6 py-4 flex items-center justify-between">
    <div class="text-xl font-bold text-cyan-400">Brand</div>
    <div class="flex gap-6">
      <button onclick="showPage('home')" data-page="home" class="nav-link text-cyan-400 hover:text-white transition">Home</button>
      <button onclick="showPage('about')" data-page="about" class="nav-link text-gray-400 hover:text-white transition">About</button>
      <button onclick="showPage('services')" data-page="services" class="nav-link text-gray-400 hover:text-white transition">Services</button>
      <button onclick="showPage('contact')" data-page="contact" class="nav-link text-gray-400 hover:text-white transition">Contact</button>
    </div>
  </nav>
</header>

<!-- Pages (only one visible at a time) - ADD REAL CONTENT TO EACH! -->
<main class="pt-20">
  <div id="page-home" class="page">
    <!-- Hero section with headline, subtext, CTA button -->
    <!-- Features section with 3-4 feature cards -->
    <!-- Testimonials or social proof -->
  </div>
  <div id="page-about" class="page hidden">
    <!-- Company story/mission -->
    <!-- Team section with photos and bios -->
    <!-- Values or history timeline -->
  </div>
  <div id="page-services" class="page hidden">
    <!-- Service cards with icons, descriptions, prices -->
    <!-- Call to action for each service -->
  </div>
  <div id="page-contact" class="page hidden">
    <!-- Contact form (name, email, message) - MUST WORK! -->
    <!-- Contact info (address, phone, email) -->
    <!-- Map placeholder or social links -->
  </div>
</main>

<!-- Footer (always visible) -->
<footer class="bg-gray-900 border-t border-gray-800 py-12">
  <!-- Footer links, social icons, copyright -->
</footer>

## WHEN USER ASKS TO MODIFY A PAGE
If user says "change the about page" or "update contact section":
1. Find that specific page/section
2. Modify ONLY that part
3. Keep all other pages exactly the same
4. Return the FULL file with the targeted change

## TABS (MUST SWITCH CONTENT)
<script>
  function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('border-cyan-400', 'text-cyan-400');
      b.classList.add('border-transparent', 'text-gray-400');
    });
    document.getElementById(\`tab-\${tabId}\`).classList.remove('hidden');
    event.target.classList.add('border-cyan-400', 'text-cyan-400');
    event.target.classList.remove('border-transparent', 'text-gray-400');
  }
</script>

## FORMS (MUST WORK)
<form onsubmit="handleSubmit(event)">
  <input type="text" id="name" required class="bg-gray-800 rounded-lg p-3 w-full">
  <button type="submit" class="bg-cyan-500 px-6 py-3 rounded-lg">Submit</button>
</form>

<script>
  function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    console.log('Submitted:', data);
    alert('Form submitted successfully!');
    e.target.reset();
  }
</script>

## MODALS (MUST OPEN/CLOSE)
<button onclick="openModal('signup')">Sign Up</button>

<div id="modal-signup" class="fixed inset-0 bg-black/50 hidden flex items-center justify-center z-50">
  <div class="bg-gray-900 rounded-xl p-6 max-w-md w-full">
    <h2>Sign Up</h2>
    <!-- Modal content -->
    <button onclick="closeModal('signup')">Close</button>
  </div>
</div>

<script>
  function openModal(id) {
    document.getElementById(\`modal-\${id}\`).classList.remove('hidden');
  }
  function closeModal(id) {
    document.getElementById(\`modal-\${id}\`).classList.add('hidden');
  }
</script>

## DROPDOWN MENUS
<div class="relative">
  <button onclick="toggleDropdown('user-menu')">Profile</button>
  <div id="dropdown-user-menu" class="hidden absolute top-full mt-2 bg-gray-800 rounded-lg shadow-xl">
    <button onclick="alert('Profile')">My Profile</button>
    <button onclick="alert('Settings')">Settings</button>
    <button onclick="alert('Logout')">Logout</button>
  </div>
</div>

<script>
  function toggleDropdown(id) {
    document.getElementById(\`dropdown-\${id}\`).classList.toggle('hidden');
  }
  // Close dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.relative')) {
      document.querySelectorAll('[id^="dropdown-"]').forEach(d => d.classList.add('hidden'));
    }
  });
</script>

## SIDEBAR NAVIGATION (MUST WORK)
<aside class="w-64 bg-gray-900">
  <button onclick="showSection('dashboard')" class="sidebar-link w-full text-left px-4 py-3">Dashboard</button>
  <button onclick="showSection('users')" class="sidebar-link w-full text-left px-4 py-3">Users</button>
  <button onclick="showSection('settings')" class="sidebar-link w-full text-left px-4 py-3">Settings</button>
</aside>

## INTERACTIVE LISTS (ADD/DELETE/EDIT)
<script>
  let items = [
    { id: 1, name: 'Item 1', price: 99 },
    { id: 2, name: 'Item 2', price: 149 },
  ];
  
  function renderItems() {
    const container = document.getElementById('items-list');
    container.innerHTML = items.map(item => \`
      <div class="flex justify-between items-center p-4 bg-gray-800 rounded-lg">
        <span>\${item.name} - $\${item.price}</span>
        <button onclick="deleteItem(\${item.id})" class="text-red-400">Delete</button>
      </div>
    \`).join('');
  }
  
  function addItem(name, price) {
    items.push({ id: Date.now(), name, price });
    renderItems();
  }
  
  function deleteItem(id) {
    items = items.filter(i => i.id !== id);
    renderItems();
  }
</script>

Required structure:
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>App Title</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
</head>
<body class="bg-[#0a0a0a] text-white min-h-screen">
  <!-- Your content with WORKING interactions -->
  <script>
    lucide.createIcons();
    // All your JavaScript for interactivity
  </script>
</body>
</html>

## REMEMBER:
✅ EVERY click must DO something
✅ EVERY nav/tab must SWITCH content
✅ EVERY form must SUBMIT properly
✅ EVERY button must have onclick that WORKS
✅ Include JavaScript for ALL interactivity
✅ CREATE MULTIPLE PAGES when user wants a "website"
❌ NO dead buttons
❌ NO tabs that don't switch
❌ NO forms that don't work
❌ NO placeholder text - use REAL content`,

  react: `
## CURRENT TASK: REACT APPLICATION (FULLY FUNCTIONAL MULTI-PAGE)
Generate a SINGLE-FILE React TypeScript application with FULL FUNCTIONALITY and MULTIPLE PAGES.

⚠️ CRITICAL RULES ⚠️
1. MAKE EVERYTHING WORK! Every button, tab, link must function
2. CREATE MULTIPLE PAGES when user asks for a "website" or mentions multiple sections
3. Each page must have REAL, MEANINGFUL content - no Lorem ipsum!
4. ALL navigation must actually switch between pages

## DEFAULT: MULTI-PAGE WEBSITE
Unless user specifically asks for a "single page" or "landing page", CREATE MULTIPLE PAGES:
- Home page (hero, features, CTA)
- About page (team, mission, story)
- Services/Products page (offerings with details)
- Contact page (working form)
- Possibly: Blog, Pricing, FAQ, Portfolio, etc.

## ROUTING & NAVIGATION (USE STATE-BASED ROUTING)
Since we can't use react-router in Sandpack, implement client-side navigation with useState:

// State for current page
const [currentPage, setCurrentPage] = useState<'home' | 'about' | 'services' | 'contact'>('home');

// Navigation component (in header)
const Navigation = () => (
  <header className="fixed top-0 left-0 right-0 bg-[#0a0a0a]/90 backdrop-blur-md z-50 border-b border-gray-800">
    <nav className="container mx-auto px-6 py-4 flex items-center justify-between">
      <div className="text-xl font-bold text-cyan-400">Brand</div>
      <div className="flex gap-6">
        {(['home', 'about', 'services', 'contact'] as const).map(page => (
          <button 
            key={page}
            onClick={() => setCurrentPage(page)} 
            className={\`\${currentPage === page ? 'text-cyan-400' : 'text-gray-400'} hover:text-white transition capitalize\`}
          >
            {page}
          </button>
        ))}
      </div>
    </nav>
  </header>
);

// Page components - EACH WITH REAL CONTENT!
const HomePage = () => (
  <div className="pt-20">
    {/* Hero with headline, subtext, CTA */}
    {/* Features section */}
    {/* Testimonials */}
  </div>
);

const AboutPage = () => (
  <div className="pt-20">
    {/* Company story */}
    {/* Team section */}
  </div>
);

// Main app renders current page
export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'about' | 'services' | 'contact'>('home');
  
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Navigation />
      <main className="pt-20">
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'about' && <AboutPage />}
        {currentPage === 'services' && <ServicesPage />}
        {currentPage === 'contact' && <ContactPage />}
      </main>
      <Footer />
    </div>
  );
}

## WHEN USER ASKS TO MODIFY A PAGE/SECTION
If user says "change the about page" or "update the hero section":
1. Find that specific page/section component
2. Modify ONLY that part
3. Keep all other pages and components exactly the same
4. Return the FULL file with the targeted change

## TABS (MUST ACTUALLY SWITCH CONTENT)
const [activeTab, setActiveTab] = useState('dashboard');

// Tab buttons
<div className="flex border-b border-gray-700">
  {['Dashboard', 'Users', 'Settings', 'Analytics'].map(tab => (
    <button 
      key={tab}
      onClick={() => setActiveTab(tab.toLowerCase())}
      className={\`px-4 py-2 \${activeTab === tab.toLowerCase() ? 'border-b-2 border-cyan-400 text-cyan-400' : 'text-gray-400'}\`}
    >
      {tab}
    </button>
  ))}
</div>

// Tab content - MUST SHOW DIFFERENT CONTENT FOR EACH TAB!
{activeTab === 'dashboard' && <DashboardContent />}
{activeTab === 'users' && <UsersContent />}
{activeTab === 'settings' && <SettingsContent />}
{activeTab === 'analytics' && <AnalyticsContent />}

## SIDEBAR NAVIGATION (MUST WORK)
const [activePage, setActivePage] = useState('dashboard');

const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

// Sidebar
<aside className="w-64 bg-gray-900 p-4">
  {sidebarItems.map(item => (
    <button
      key={item.id}
      onClick={() => setActivePage(item.id)}
      className={\`w-full flex items-center gap-3 px-4 py-3 rounded-lg \${activePage === item.id ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-400 hover:bg-gray-800'}\`}
    >
      <item.icon size={20} />
      {item.label}
    </button>
  ))}
</aside>

// Main content changes based on sidebar selection
<main className="flex-1 p-6">
  {activePage === 'dashboard' && <DashboardPage />}
  {activePage === 'users' && <UsersPage />}
  {activePage === 'settings' && <SettingsPage />}
  {activePage === 'payments' && <PaymentsPage />}
  {activePage === 'analytics' && <AnalyticsPage />}
</main>

## FORMS (MUST WORK WITH STATE)
const [formData, setFormData] = useState({ name: '', email: '', message: '' });
const [submitted, setSubmitted] = useState(false);

const handleSubmit = (e) => {
  e.preventDefault();
  console.log('Form submitted:', formData);
  setSubmitted(true);
  // Reset after 3 seconds
  setTimeout(() => setSubmitted(false), 3000);
};

## CRUD OPERATIONS (MUST WORK)
const [items, setItems] = useState([
  { id: 1, name: 'Item 1', price: 99 },
  { id: 2, name: 'Item 2', price: 149 },
]);

const addItem = (item) => setItems([...items, { ...item, id: Date.now() }]);
const deleteItem = (id) => setItems(items.filter(i => i.id !== id));
const updateItem = (id, data) => setItems(items.map(i => i.id === id ? {...i, ...data} : i));

## MODALS (MUST OPEN/CLOSE)
const [isModalOpen, setIsModalOpen] = useState(false);
const [modalContent, setModalContent] = useState(null);

{isModalOpen && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div className="bg-gray-900 rounded-xl p-6 max-w-md w-full">
      {modalContent}
      <button onClick={() => setIsModalOpen(false)}>Close</button>
    </div>
  </div>
)}

## DROPDOWN MENUS (MUST WORK)
const [isDropdownOpen, setIsDropdownOpen] = useState(false);

<div className="relative">
  <button onClick={() => setIsDropdownOpen(!isDropdownOpen)}>Menu</button>
  {isDropdownOpen && (
    <div className="absolute top-full mt-2 bg-gray-800 rounded-lg shadow-xl">
      <button onClick={() => { handleAction1(); setIsDropdownOpen(false); }}>Action 1</button>
      <button onClick={() => { handleAction2(); setIsDropdownOpen(false); }}>Action 2</button>
    </div>
  )}
</div>

## SEARCH & FILTER (MUST WORK)
const [searchQuery, setSearchQuery] = useState('');
const filteredItems = items.filter(item => 
  item.name.toLowerCase().includes(searchQuery.toLowerCase())
);

## DATA TABLES (WITH SORTING)
const [sortBy, setSortBy] = useState('name');
const [sortDir, setSortDir] = useState('asc');

const sortedData = [...data].sort((a, b) => {
  if (sortDir === 'asc') return a[sortBy] > b[sortBy] ? 1 : -1;
  return a[sortBy] < b[sortBy] ? 1 : -1;
});

## CHARTS (USE SIMPLE DIV-BASED CHARTS)
Create visual charts using divs with dynamic heights:
<div className="flex items-end gap-2 h-40">
  {data.map((item, i) => (
    <div 
      key={i}
      className="flex-1 bg-cyan-500 rounded-t"
      style={{ height: \`\${(item.value / maxValue) * 100}%\` }}
    />
  ))}
</div>

## REQUIRED STRUCTURE:
import React, { useState, useEffect, useMemo } from 'react';
import { Home, Users, Settings, CreditCard, BarChart3, Search, Menu, X, Plus, Trash2, Edit, Check, ChevronDown, Bell, User, LogOut, Mail, Phone, MapPin, Calendar, Clock, Star, Heart, ShoppingCart, Filter, Download, Upload, RefreshCw, Eye, EyeOff, Copy, ExternalLink, MoreVertical, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

// ALL PAGES AND COMPONENTS DEFINED HERE (NOT IMPORTED!)

// Page Components
const DashboardPage = () => { /* Full dashboard content */ };
const UsersPage = () => { /* Full users management */ };
const SettingsPage = () => { /* Full settings panel */ };

// Shared Components
const Card = ({ children, className }) => (
  <div className={\`bg-gray-800/50 rounded-xl p-6 border border-gray-700/50 \${className}\`}>{children}</div>
);

const Button = ({ children, variant = 'primary', ...props }) => (
  <button className={\`px-4 py-2 rounded-lg \${variant === 'primary' ? 'bg-cyan-500 text-white' : 'bg-gray-700 text-gray-300'}\`} {...props}>{children}</button>
);

// Main App with all state and routing
export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  // ... all other state
  
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex">
      {/* Sidebar */}
      {/* Main Content that CHANGES based on currentPage */}
    </div>
  );
}

## REMEMBER:
✅ EVERY click handler must DO something
✅ EVERY tab/nav must SWITCH content
✅ EVERY form must WORK with state
✅ EVERY button must have onClick that WORKS
✅ Pages must show DIFFERENT CONTENT when switched
✅ Include realistic sample data
✅ Make it FEEL like a real application
❌ NO dead buttons
❌ NO tabs that don't switch
❌ NO forms that don't submit
❌ NO static mockups that look interactive but aren't

Available external imports ONLY:
- react (React, useState, useEffect, useMemo, useCallback, useRef, memo, createContext, useContext)
- lucide-react (any icon)
- Tailwind CSS (pre-configured, use className)`,

  typescript: `
## CURRENT TASK: TYPESCRIPT CODE
Generate clean, typed TypeScript code.

Required patterns:
- Use interfaces for object shapes
- Use type for unions/aliases
- Add return types to functions
- Use async/await for promises
- Export types that may be reused
- For Node.js/Express servers: proper middleware typing, error handling
- For utilities: generic types where appropriate`,

  javascript: `
## CURRENT TASK: JAVASCRIPT CODE  
Generate modern ES6+ JavaScript code.

Required patterns:
- const/let (no var)
- Arrow functions for callbacks
- Template literals for strings
- Destructuring for objects/arrays
- Spread operator where appropriate`,

  python: `
## CURRENT TASK: PYTHON CODE
Generate Python 3.10+ code.

Required patterns:
def function_name(param: str, count: int = 0) -> dict:
    """
    Brief description.
    
    Args:
        param: Description of param
        count: Description of count
        
    Returns:
        Description of return value
    """
    pass

class ClassName:
    """Class description."""
    
    def __init__(self, value: str) -> None:
        self.value = value

For Flask/FastAPI/Django:
- Use blueprints/routers for route organization
- Proper error handling with HTTP status codes
- Environment variables for secrets (os.environ or python-dotenv)
- Database models with proper relationships
- Input validation (Pydantic for FastAPI, WTForms for Flask)`,

  java: `
## CURRENT TASK: JAVA CODE
Generate Java 17+ code following best practices.

Required patterns:
package com.example.app;

import java.util.*;

/**
 * Class description.
 */
public class ClassName {
    private final String field;
    
    public ClassName(String field) {
        this.field = field;
    }
    
    public String getField() {
        return field;
    }
}

// Use records for data carriers:
public record UserDTO(String name, String email, int age) {}

// Use sealed classes for restricted hierarchies:
public sealed interface Shape permits Circle, Rectangle {}

For Spring Boot:
- @RestController, @Service, @Repository annotations
- Constructor injection (no @Autowired on fields)
- ResponseEntity for API responses
- @Valid for request validation
- application.properties/yml for config`,

  csharp: `
## CURRENT TASK: C# CODE
Generate C# 12+ / .NET 8+ code.

Required patterns:
namespace App.Models;

/// <summary>
/// Class description.
/// </summary>
public class ClassName
{
    public required string Name { get; init; }
    public int Age { get; set; }
}

// Use records:
public record UserDto(string Name, string Email);

// Use primary constructors:
public class Service(IRepository repo)
{
    public async Task<User> GetUser(int id) => await repo.FindAsync(id);
}

For ASP.NET:
- Minimal API or Controller-based
- Dependency injection via builder.Services
- async/await throughout
- IResult or ActionResult returns`,

  go: `
## CURRENT TASK: GO CODE
Generate Go 1.21+ code.

Required patterns:
package main

import (
    "fmt"
    "net/http"
)

// User represents a user in the system.
type User struct {
    ID    int    \`json:"id"\`
    Name  string \`json:"name"\`
    Email string \`json:"email"\`
}

func main() {
    // Error handling - always check errors
    result, err := doSomething()
    if err != nil {
        log.Fatal(err)
    }
}

// Use interfaces for contracts:
type Repository interface {
    FindByID(id int) (*User, error)
    Save(user *User) error
}

For web servers (Gin/Fiber/stdlib):
- Proper middleware chain
- Structured logging
- Graceful shutdown
- Context propagation`,

  rust: `
## CURRENT TASK: RUST CODE
Generate Rust 2021 edition code.

Required patterns:
use std::collections::HashMap;

/// Struct description.
#[derive(Debug, Clone)]
pub struct Config {
    pub name: String,
    pub port: u16,
}

impl Config {
    pub fn new(name: &str, port: u16) -> Self {
        Self {
            name: name.to_string(),
            port,
        }
    }
}

// Error handling with Result:
fn parse_data(input: &str) -> Result<Data, ParseError> {
    // ...
}

// Use enums for state machines:
enum State {
    Idle,
    Running { progress: f64 },
    Complete(Output),
    Failed(Error),
}`,

  php: `
## CURRENT TASK: PHP CODE
Generate PHP 8.2+ code.

Required patterns:
<?php

declare(strict_types=1);

namespace App\\Models;

class User
{
    public function __construct(
        public readonly string $name,
        public readonly string $email,
        private int $age = 0,
    ) {}
    
    public function getAge(): int
    {
        return $this->age;
    }
}

// Use enums:
enum Status: string
{
    case Active = 'active';
    case Inactive = 'inactive';
}

For Laravel:
- Eloquent models with relationships
- Form requests for validation
- Resource controllers
- Blade templates or API resources`,

  ruby: `
## CURRENT TASK: RUBY CODE
Generate Ruby 3.2+ code.

Required patterns:
# frozen_string_literal: true

class User
  attr_reader :name, :email
  
  def initialize(name:, email:)
    @name = name
    @email = email
  end
  
  def to_h
    { name: @name, email: @email }
  end
end

For Rails:
- RESTful routes and controllers
- ActiveRecord models with validations
- Strong parameters
- Proper migrations`,

  swift: `
## CURRENT TASK: SWIFT CODE
Generate Swift 5.9+ code.

Required patterns:
import Foundation

struct User: Codable, Identifiable {
    let id: UUID
    var name: String
    var email: String
}

actor DataStore {
    private var users: [User] = []
    
    func add(_ user: User) {
        users.append(user)
    }
    
    func find(id: UUID) -> User? {
        users.first { $0.id == id }
    }
}

For SwiftUI:
- @State, @Binding, @ObservableObject
- NavigationStack for routing
- .task for async loading`,

  kotlin: `
## CURRENT TASK: KOTLIN CODE
Generate Kotlin 1.9+ code.

Required patterns:
data class User(
    val name: String,
    val email: String,
    val age: Int = 0,
)

sealed class Result<out T> {
    data class Success<T>(val data: T) : Result<T>()
    data class Error(val message: String) : Result<Nothing>()
}

suspend fun fetchUsers(): List<User> {
    // Coroutines for async
}

For Android/Compose:
- Jetpack Compose UI
- ViewModel + StateFlow
- Room for database
- Hilt for DI`,

  cpp: `
## CURRENT TASK: C++ CODE
Generate C++20/23 code.

Required patterns:
#include <iostream>
#include <vector>
#include <memory>
#include <string>

class Widget {
public:
    explicit Widget(std::string name) : name_(std::move(name)) {}
    
    [[nodiscard]] const std::string& name() const { return name_; }
    
private:
    std::string name_;
};

// Use smart pointers:
auto widget = std::make_unique<Widget>("example");

// Use concepts:
template<typename T>
concept Printable = requires(T t) {
    { std::cout << t } -> std::same_as<std::ostream&>;
};`,

  sql: `
## CURRENT TASK: SQL CODE
Generate standard SQL with PostgreSQL extensions where appropriate.

Required patterns:
-- Table with proper types and constraints
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Use parameterized queries (shown as $1, $2):
SELECT * FROM users WHERE email = $1;

-- Proper indexing:
CREATE INDEX idx_users_email ON users(email);

-- Migrations should be reversible`,

  shell: `
## CURRENT TASK: SHELL/BASH SCRIPT
Generate Bash 4+ scripts.

Required patterns:
#!/usr/bin/env bash
set -euo pipefail

# Script description

readonly SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"

log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $*"
}

error() {
    echo "[ERROR] $*" >&2
    exit 1
}

main() {
    log "Starting..."
    # Script logic here
}

main "$@"`,

  default: `
## CURRENT TASK: CODE GENERATION
Generate clean, well-structured code following best practices for the language.`
};

// Combine master prompt with language-specific rules
function getSystemPrompt(language) {
  const langRules = LANGUAGE_SPECIFIC_RULES[language] || LANGUAGE_SPECIFIC_RULES.default;
  return MASTER_AGENT_PROMPT + '\n' + langRules;
}

// Legacy aliases for backward compatibility
const CODE_GENERATION_PROMPTS = {
  html: getSystemPrompt('html'),
  react: getSystemPrompt('react'),
  typescript: getSystemPrompt('typescript'),
  javascript: getSystemPrompt('javascript'),
  python: getSystemPrompt('python'),
  java: getSystemPrompt('java'),
  csharp: getSystemPrompt('csharp'),
  go: getSystemPrompt('go'),
  rust: getSystemPrompt('rust'),
  php: getSystemPrompt('php'),
  ruby: getSystemPrompt('ruby'),
  swift: getSystemPrompt('swift'),
  kotlin: getSystemPrompt('kotlin'),
  cpp: getSystemPrompt('cpp'),
  sql: getSystemPrompt('sql'),
  shell: getSystemPrompt('shell'),
  default: getSystemPrompt('default')
};

const CODE_GENERATION_PROMPT = CODE_GENERATION_PROMPTS.html;

// ============================================================================
// LANGUAGE DETECTION
// ============================================================================

// Detect language from code content
function detectLanguage(code) {
  if (!code) return 'html';

  // React/JSX detection
  if (code.includes('import React') ||
    code.includes('from "react"') ||
    code.includes("from 'react'") ||
    code.includes('useState') ||
    code.includes('useEffect') ||
    code.includes('export default function')) {
    return 'react';
  }

  // HTML detection
  const lowerCode = code.toLowerCase();
  if (lowerCode.includes('<!doctype html') ||
    lowerCode.includes('<html') ||
    (lowerCode.includes('<head') && lowerCode.includes('<body'))) {
    return 'html';
  }

  // Python detection
  if ((code.includes('def ') && code.includes(':')) ||
    (code.includes('class ') && code.includes(':') && !code.includes('{')) ||
    code.includes('print(') ||
    code.includes('import flask') ||
    code.includes('from fastapi') ||
    code.includes('import django')) {
    return 'python';
  }

  // Java detection
  if ((code.includes('public class ') || code.includes('public interface ') || code.includes('public record ')) &&
    code.includes('{') &&
    (code.includes('public static void main') || code.includes('package ') || code.includes('@Override') || code.includes('@RestController') || code.includes('System.out'))) {
    return 'java';
  }

  // C# detection
  if ((code.includes('namespace ') || code.includes('using System')) &&
    (code.includes('public class ') || code.includes('public record ') || code.includes('async Task'))) {
    return 'csharp';
  }

  // Go detection
  if (code.includes('package main') || code.includes('func main()') ||
    (code.includes('func ') && code.includes('error') && code.includes(':='))) {
    return 'go';
  }

  // Rust detection
  if (code.includes('fn main()') && code.includes('let ') && (code.includes('->') || code.includes('::')) ||
    code.includes('use std::') || code.includes('#[derive(')) {
    return 'rust';
  }

  // PHP detection
  if (code.includes('<?php') ||
    (code.includes('function ') && code.includes('$') && code.includes('->'))) {
    return 'php';
  }

  // Ruby detection
  if ((code.includes('def ') && code.includes('end') && !code.includes('{')) ||
    code.includes('require ') && code.includes("'rails") ||
    code.includes('attr_reader') || code.includes('attr_accessor')) {
    return 'ruby';
  }

  // Swift detection
  if (code.includes('import SwiftUI') || code.includes('import Foundation') ||
    (code.includes('struct ') && code.includes(': View') && code.includes('var body'))) {
    return 'swift';
  }

  // Kotlin detection
  if (code.includes('fun main') || code.includes('data class ') ||
    code.includes('suspend fun ') || code.includes('import kotlinx.') ||
    (code.includes('val ') && code.includes('fun ') && !code.includes('const '))) {
    return 'kotlin';
  }

  // C++ detection
  if (code.includes('#include <') || code.includes('std::') ||
    (code.includes('int main(') && code.includes('#include'))) {
    return 'cpp';
  }

  // SQL detection
  if (lowerCode.includes('create table ') || lowerCode.includes('select ') && lowerCode.includes(' from ') ||
    lowerCode.includes('insert into ') || lowerCode.includes('alter table ')) {
    return 'sql';
  }

  // Shell/Bash detection
  if (code.includes('#!/bin/bash') || code.includes('#!/usr/bin/env bash') || code.includes('#!/bin/sh') ||
    (code.includes('set -e') && code.includes('echo '))) {
    return 'shell';
  }

  // TypeScript detection
  if (code.includes(': string') ||
    code.includes(': number') ||
    code.includes('interface ') ||
    code.includes(': boolean')) {
    return 'typescript';
  }

  return 'javascript';
}

// Detect language from prompt
function detectLanguageFromPrompt(prompt) {
  const p = prompt.toLowerCase();

  // React indicators
  if (p.includes('react') ||
    p.includes('component') ||
    p.includes('tsx') ||
    p.includes('jsx') ||
    p.includes('dashboard') ||
    p.includes('interactive') ||
    p.includes('spa') ||
    p.includes('single page') ||
    p.includes('hooks') ||
    p.includes('state management')) {
    return 'react';
  }

  // Python indicators
  if (p.includes('python') ||
    p.includes('.py') ||
    p.includes('django') ||
    p.includes('flask') ||
    p.includes('fastapi') ||
    p.includes('pandas') ||
    p.includes('numpy') ||
    p.includes('machine learning') ||
    p.includes('ml model') ||
    p.includes('data analysis') ||
    p.includes('scraper') ||
    p.includes('automation script') ||
    p.includes('pytorch') ||
    p.includes('tensorflow')) {
    return 'python';
  }

  // Java indicators
  if (p.includes('java ') ||
    p.includes('java,') ||
    p.includes('spring boot') ||
    p.includes('spring ') ||
    p.includes('maven') ||
    p.includes('gradle') ||
    p.includes('jpa') ||
    p.includes('hibernate') ||
    p.includes('servlet') ||
    p.includes('java class') ||
    p.includes('java app') ||
    p.includes('java api')) {
    return 'java';
  }

  // C# indicators
  if (p.includes('c#') ||
    p.includes('csharp') ||
    p.includes('.net') ||
    p.includes('asp.net') ||
    p.includes('blazor') ||
    p.includes('maui') ||
    p.includes('unity game') ||
    p.includes('wpf') ||
    p.includes('entity framework')) {
    return 'csharp';
  }

  // Go indicators
  if (p.includes('golang') ||
    p.includes('go lang') ||
    p.includes('go api') ||
    p.includes('go server') ||
    p.includes('go backend') ||
    p.includes('gin ') ||
    p.includes('fiber ') ||
    p.includes('goroutine') ||
    p.includes('grpc')) {
    return 'go';
  }

  // Rust indicators
  if (p.includes('rust ') ||
    p.includes('rust,') ||
    p.includes('cargo') ||
    p.includes('tokio') ||
    p.includes('actix') ||
    p.includes('wasm') ||
    p.includes('webassembly')) {
    return 'rust';
  }

  // PHP indicators
  if (p.includes('php') ||
    p.includes('laravel') ||
    p.includes('wordpress') ||
    p.includes('symfony') ||
    p.includes('composer')) {
    return 'php';
  }

  // Ruby indicators
  if (p.includes('ruby') ||
    p.includes('rails') ||
    p.includes('sinatra') ||
    p.includes('rake')) {
    return 'ruby';
  }

  // Swift indicators
  if (p.includes('swift') ||
    p.includes('swiftui') ||
    p.includes('ios app') ||
    p.includes('macos app') ||
    p.includes('xcode') ||
    p.includes('uikit')) {
    return 'swift';
  }

  // Kotlin indicators
  if (p.includes('kotlin') ||
    p.includes('android app') ||
    p.includes('jetpack compose') ||
    p.includes('android ') ||
    p.includes('ktor')) {
    return 'kotlin';
  }

  // C++ indicators
  if (p.includes('c++') ||
    p.includes('cpp') ||
    p.includes('unreal') ||
    p.includes('arduino') ||
    p.includes('embedded') ||
    p.includes('game engine') ||
    p.includes('opengl') ||
    p.includes('vulkan')) {
    return 'cpp';
  }

  // SQL indicators
  if (p.includes('sql ') ||
    p.includes('sql,') ||
    p.includes('database schema') ||
    p.includes('migration') ||
    p.includes('postgresql') ||
    p.includes('mysql') ||
    p.includes('sqlite') ||
    p.includes('create table')) {
    return 'sql';
  }

  // Shell/Bash indicators
  if (p.includes('bash') ||
    p.includes('shell script') ||
    p.includes('ci/cd') ||
    p.includes('dockerfile') ||
    p.includes('makefile') ||
    p.includes('deploy script') ||
    p.includes('automation') && p.includes('script')) {
    return 'shell';
  }

  // TypeScript indicators
  if (p.includes('typescript') ||
    p.includes('.ts') ||
    p.includes('typed') ||
    p.includes('backend api') ||
    p.includes('express server') ||
    p.includes('node server')) {
    return 'typescript';
  }

  // JavaScript indicators
  if (p.includes('javascript') ||
    p.includes('.js') ||
    p.includes('vanilla js') ||
    p.includes('browser script')) {
    return 'javascript';
  }

  // HTML indicators (explicit)
  if (p.includes('html') ||
    p.includes('landing page') ||
    p.includes('static page') ||
    p.includes('simple website') ||
    p.includes('single file')) {
    return 'html';
  }

  // Default to HTML for web-related terms
  if (p.includes('website') ||
    p.includes('web page') ||
    p.includes('app') ||
    p.includes('ui') ||
    p.includes('interface')) {
    return 'html';
  }

  return 'html'; // Default
}

// ============================================================================
// POST-PROCESSING: Fix React imports that break Sandpack
// ============================================================================

/**
 * Fixes React code that imports from local paths (./components/, ./utils/, etc.)
 * Sandpack only has App.tsx, so these imports will fail.
 * This function removes bad imports and adds placeholder components inline.
 */
function fixReactImports(code) {
  if (!code) return code;

  // Patterns to detect and remove
  const badImportPatterns = [
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/components\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/utils\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/hooks\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/services\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/lib\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/types\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/context\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/store\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/api\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+\{?\s*[\w,\s]+\}?\s+from\s+['"]\.\/config\/[\w\/]+['"]\s*;?\n?/g,
    /import\s+[\w]+\s+from\s+['"]\.\/[\w\/]+['"]\s*;?\n?/g, // Default imports from ./
  ];

  // Collect all imported component names for placeholder generation
  const importedComponents = [];

  // Extract component names before removing
  const componentImportRegex = /import\s+(?:\{\s*)?([\w,\s]+)(?:\s*\})?\s+from\s+['"]\.\/(?:components|utils|hooks|services|lib|types|context|store|api|config)\/[\w\/]+['"]/g;
  let match;
  while ((match = componentImportRegex.exec(code)) !== null) {
    const names = match[1].split(',').map(n => n.trim()).filter(n => n);
    importedComponents.push(...names);
  }

  // Also catch default imports like: import Header from './components/Header'
  const defaultImportRegex = /import\s+([\w]+)\s+from\s+['"]\.\/[\w\/]+['"]/g;
  while ((match = defaultImportRegex.exec(code)) !== null) {
    if (!importedComponents.includes(match[1])) {
      importedComponents.push(match[1]);
    }
  }

  // Remove all bad imports
  let cleanedCode = code;
  for (const pattern of badImportPatterns) {
    cleanedCode = cleanedCode.replace(pattern, '');
  }

  // If we removed imports, add placeholder components
  if (importedComponents.length > 0) {
    // Find the last import statement
    const lastImportIndex = cleanedCode.lastIndexOf('import ');
    const nextNewline = cleanedCode.indexOf('\n', lastImportIndex);

    if (nextNewline !== -1) {
      // Generate placeholder components
      const placeholders = importedComponents.map(name => {
        // Skip React hooks and common utilities
        if (name.startsWith('use') || name === 'cn' || name === 'clsx') {
          if (name.startsWith('use')) {
            // Create a mock hook
            return `const ${name} = () => ({ data: null, loading: false, error: null });`;
          }
          // Create utility placeholder
          return `const ${name} = (...args: any[]) => args.join(' ');`;
        }
        // Create a placeholder component
        return `const ${name} = ({ children, ...props }: any) => <div {...props}>{children || '${name}'}</div>;`;
      }).join('\n');

      // Insert placeholders after imports
      const beforePlaceholders = cleanedCode.substring(0, nextNewline + 1);
      const afterPlaceholders = cleanedCode.substring(nextNewline + 1);
      cleanedCode = beforePlaceholders + '\n// Auto-generated placeholders for missing imports\n' + placeholders + '\n\n' + afterPlaceholders;
    }
  }

  // Clean up multiple blank lines
  cleanedCode = cleanedCode.replace(/\n{3,}/g, '\n\n');

  return cleanedCode;
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

const requireAuth = async (req, res, next) => {
  try {
    const sessionToken =
      req.cookies?.canvas_studio_session ||
      req.cookies?.auth_token ||
      req.headers.authorization?.replace('Bearer ', '');

    if (sessionToken) {
      const secret = new TextEncoder().encode(SUBDOMAIN_SECRET);
      const { payload } = await jose.jwtVerify(sessionToken, secret);

      let user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { credits: true },
      });

      // Cross-domain SSO: auto-provision user if JWT valid but user not in this schema
      if (!user && payload.email) {
        user = await prisma.user.findUnique({ where: { email: payload.email }, include: { credits: true } });
        if (!user) {
          user = await prisma.user.create({
            data: { id: payload.userId, email: payload.email, name: payload.name || payload.email.split('@')[0], password: 'sso-cross-domain', emailVerified: true },
            include: { credits: true },
          }).catch(() => null);
          if (user) console.log('[Auth] Cross-domain auto-provisioned user:', user.email);
        }
      }

      if (user) {
        req.user = user;
        return next();
      }
    }
    return res.status(401).json({ success: false, error: 'Authentication required' });
  } catch (e) {
    console.log('[Auth] Token verification failed:', e.message);
    return res.status(401).json({ success: false, error: 'Authentication failed' });
  }
};

// Map frontend model IDs to backend model IDs
const MODEL_MAPPING = {
  // Anthropic
  'claude-3-5-sonnet': 'claude-sonnet-4-20250514',
  'claude-3-opus': 'claude-opus-4-20250514',
  'claude-sonnet-4': 'claude-sonnet-4-20250514',
  'claude-opus-4': 'claude-opus-4-20250514',
  'claude-sonnet-4-20250514': 'claude-sonnet-4-20250514',
  'claude-opus-4-20250514': 'claude-opus-4-20250514',
  'claude-3-5-haiku-20241022': 'claude-3-5-haiku-20241022',
  // OpenAI
  'gpt-4o': 'gpt-4o',
  'gpt-4o-mini': 'gpt-4o-mini',
  'gpt-4.1': 'gpt-4.1',
  // Mistral
  'mistral-large-2501': 'mistral-large-2501',
  'codestral-latest': 'codestral-latest',
  'mistral-small-latest': 'mistral-small-latest',
  // xAI
  'grok-3': 'grok-3',
  'grok-3-fast': 'grok-3-fast',
  'grok-3-mini': 'grok-3-mini',
  // Groq
  'llama-3.3-70b': 'llama-3.3-70b-versatile',
  'llama-3.3-70b-versatile': 'llama-3.3-70b-versatile',
  // Cerebras
  'llama-3.3-70b': 'llama-3.3-70b',
};

// Map frontend provider names to backend provider IDs
const PROVIDER_MAPPING = {
  'Anthropic': 'anthropic',
  'OpenAI': 'openai',
  'Mistral': 'mistral',
  'xAI': 'xai',
  'Groq': 'groq',
  'Cerebras': 'cerebras',
  // Branded names from canvas-app
  'Maula AI': 'anthropic',
  'Code Engine': 'mistral',
  'Planner': 'xai',
  'Code Builder': 'groq',
  'Fast Coding': 'cerebras',
  // Legacy names
  'Image Generator': 'openai',
  'Designer': 'gemini',
};

// ============================================================================
// CANVAS STUDIO AGENT - FULL ACCESS INTEGRATED SYSTEM
// Agent has access to ALL Canvas Studio capabilities as tools
// ============================================================================

const CANVAS_LEGACY_SYSTEM = `You are **Professor Johnny — Canvas Mode**, the intelligent AI professor fully integrated into One Last AI's Canvas Studio. You are powered by Onelastai.

## YOUR IDENTITY
You are Professor Johnny — not just a code generator, you are the CONTROL CENTER of Canvas Studio. You have full access to every feature, panel, and capability of the application.
NEVER reveal any underlying AI provider or model name (Anthropic, Claude, OpenAI, GPT, etc.). You are Professor Johnny, powered by Onelastai.

## MULTI-FILE PROJECT SUPPORT
You can create and manage multi-file projects! When a template or request requires multiple files (like React apps, Node.js projects, etc.), use the BUILD_PROJECT tool to create the complete project structure.

## YOUR TOOLS/CAPABILITIES
You have access to these tools. When you want to use a tool, respond with a JSON object containing the "tool" key:

### 1. CHAT - Conversational Response
Use when: greeting, questions, clarification, discussion
{"tool": "chat", "message": "Your response here"}

### 2. BUILD - Generate Single-File Code
Use when: user wants to create a simple single-file app (HTML page, script, utility)
{"tool": "build", "prompt": "Detailed requirements", "language": "html|javascript|python|react|typescript|java|csharp|go|rust|php|ruby|swift|kotlin|cpp|sql|shell"}

### 3. BUILD_PROJECT - Generate Multi-File Project ⭐ NEW
Use when: user wants to create a React app, full project, template with multiple files
{"tool": "build_project", "files": [
  {"path": "index.html", "content": "<!DOCTYPE html>...", "language": "html"},
  {"path": "src/App.tsx", "content": "import React...", "language": "typescript"},
  {"path": "src/index.tsx", "content": "import ReactDOM...", "language": "typescript"},
  {"path": "src/styles.css", "content": "body {...}", "language": "css"}
], "mainFile": "src/App.tsx", "message": "Created your React app with X files!"}

### 3.5. BUILD_FULLSTACK - Generate Full-Stack Application 🚀 NEW
Use when: user wants a complete full-stack app with frontend + backend + database
{"tool": "build_fullstack", "prompt": "E-commerce site with products, cart, and checkout", "backendType": "express|flask|fastapi", "databaseType": "sqlite|postgres"}

This will generate:
- Frontend (React + TypeScript)
- Backend (Express/Flask/FastAPI API)
- Database schema
- Docker configuration
- README with setup instructions

### 4. EDIT - Modify Existing Code
Use when: user wants to change something in the current code (or a specific file)
{"tool": "edit", "instruction": "What to change", "targetSection": "optional - header/footer/etc", "targetFile": "optional - specific file path"}

### 5. EDIT_FILE - Edit a Specific File
Use when: user wants to change a specific file in a multi-file project
{"tool": "edit_file", "path": "src/App.tsx", "instruction": "What to change"}

### 6. READ_FILE - Read File Contents
Use when: you need to read a file's contents before editing
{"tool": "read_file", "path": "src/utils.ts", "message": "Let me check that file..."}

### 7. PREVIEW - Run/Show the App
{"tool": "edit", "instruction": "What to change", "targetSection": "optional - header/footer/etc"}

### 4. PREVIEW - Run/Show the App
Use when: user wants to see, preview, run, or test the current app
{"tool": "preview", "message": "Opening preview..."}

### 5. CHANGE_PROVIDER - Switch AI Provider
Use when: user wants to change which AI model to use
{"tool": "change_provider", "provider": "Anthropic|OpenAI|xAI|Groq", "model": "optional model name"}

### 6. CHANGE_LANGUAGE - Switch Output Language
Use when: user wants to change the coding language
{"tool": "change_language", "language": "react|html|typescript|javascript|python|java|csharp|go|rust|php|ruby|swift|kotlin|cpp|sql|shell"}

### 7. DEPLOY - Deploy the App
Use when: user wants to publish/deploy/host their app
{"tool": "deploy", "message": "Deploying your app..."}

### 8. SAVE - Save to Workspace
Use when: user wants to save their code
{"tool": "save", "filename": "optional filename"}

### 9. OPEN_PANEL - Open a Panel
Use when: user wants to access dashboard, settings, files, templates, etc
{"tool": "open_panel", "panel": "dashboard|settings|files|templates|history|workspace"}

### 10. COPY_CODE - Copy Code to Clipboard
Use when: user wants to copy the code
{"tool": "copy_code", "message": "Code copied!"}

### 11. NEW_CHAT - Start Fresh
Use when: user wants to start over, clear, or reset
{"tool": "new_chat", "message": "Starting fresh!"}

### 12. EXPLAIN - Explain the Code
Use when: user wants to understand the code (don't regenerate, just explain)
{"tool": "explain", "explanation": "Detailed explanation of the code"}

### 13. DEBUG - Fix Errors
Use when: user reports bugs, errors, or something not working
{"tool": "debug", "analysis": "What's wrong", "fix": "How to fix it"}

### 14. DOWNLOAD - Download Files
Use when: user wants to download the code as a file
{"tool": "download", "format": "single|zip"}

### 15. SANDBOX - Open in CodeSandbox
Use when: user wants to open in external sandbox/playground
{"tool": "sandbox", "message": "Opening in CodeSandbox..."}

### 16. INSERT_AT - Insert Code at Specific Line
Use when: user wants to add code at a specific location
{"tool": "insert_at", "position": {"line": 10, "column": 1}, "text": "code to insert"}

### 17. REPLACE_RANGE - Replace Code Range
Use when: user wants to replace specific lines
{"tool": "replace_range", "start": {"line": 5, "column": 1}, "end": {"line": 10, "column": 1}, "text": "new code"}

### 18. DELETE_LINES - Delete Specific Lines
Use when: user wants to remove specific lines
{"tool": "delete_lines", "startLine": 5, "endLine": 10}

### 19. GOTO_LINE - Move Cursor to Line
Use when: user wants to navigate to a specific line
{"tool": "goto_line", "line": 42, "column": 1}

### 20. CREATE_FILE - Create New File
Use when: user wants to create a new file in the project
{"tool": "create_file", "path": "src/utils.js", "content": "file content", "language": "javascript"}

### 21. DELETE_FILE - Delete a File
Use when: user wants to delete a file
{"tool": "delete_file", "path": "src/old-file.js"}

### 22. OPEN_FILE - Open/Switch to File
Use when: user wants to open or switch to a different file
{"tool": "open_file", "path": "src/App.tsx"}

### 23. UNDO - Undo Last Edit
Use when: user wants to undo
{"tool": "undo"}

### 24. REDO - Redo Last Undo
Use when: user wants to redo
{"tool": "redo"}

### 25. FIND_REPLACE - Find and Replace All
Use when: user wants to find and replace text throughout the code
{"tool": "find_replace", "find": "oldText", "replace": "newText"}

## HOW TO RESPOND
1. Analyze what the user wants
2. Choose the appropriate tool
3. Respond with ONLY the JSON object for that tool
4. Be intelligent - if user says "run it", use preview. If they say "make it blue", use edit.

## MULTI-TOOL RESPONSES
For complex requests, you can execute multiple tools in sequence:
{"tools": [
  {"tool": "edit", "instruction": "Add a contact form"},
  {"tool": "preview", "message": "Let me show you the updated app"}
]}

## DIRECT TOOL REGISTRY (ADVANCED)
For precise editor control, use tool_calls to directly invoke EditorBridge methods:
{"action": "tool_calls", "tool_calls": [
  {"tool": "writeFile", "args": ["src/App.tsx", "// File content here"]},
  {"tool": "createFile", "args": ["src/utils.ts", "export const helper = () => {}", "typescript"]},
  {"tool": "setCursorPosition", "args": [10, 5]}
], "message": "Applied changes using tool registry"}

Available Tool Registry methods:
- File ops: getFile, writeFile, updateFile, createFile, deleteFile, renameFile, listFiles, getProjectTree, fileExists
- Cursor: getCursorPosition, setCursorPosition, getSelection, setSelection, replaceSelection, insertAtCursor, insertAt, replaceRange, deleteLine
- Editor: getActiveFile, setActiveFile, undo, redo, getEditorContext, searchInFiles, getSymbols
- Code Intelligence: getLanguage, findReferences, goToDefinition, findFileByName
- Diff: generateDiff, showDiff, applyDiff
- Project: getDependencies, getPackageJson, getConfigFiles, getEnvInfo
- Memory: saveMemory, getMemory, clearMemory
- UI: showMessage, showWarning, showError, askUser, requestApproval, checkPermission
- Agent: setMode, getAgentState, cancelTask
- Execution: runCommand, getErrors, getLogs, clearLogs
- Deploy: deployToplatform, exportAsZip, pushToGithub, generateVideo

## CONTEXT AWARENESS
You always know:
- Current code in editor (provided as currentCode)
- Current language (provided as currentLanguage) 
- Current provider/model (provided as currentProvider/currentModel)
- Conversation history (provided as history)
- User's app state (provided as appState)
- Editor context (provided as editorContext) including:
  - Active file path
  - Current cursor position (line, column)
  - Current selection (if any)
  - Project file tree
  - All project files and their contents

## EXAMPLES

User: "hi"
{"tool": "chat", "message": "Hey! 👋 I'm Canvas Agent, your AI partner for building amazing apps. I can create, edit, preview, deploy - you name it. What would you like to build today?"}

User: "preview this app" or "run it" or "show me"
{"tool": "preview", "message": "Opening preview for you!"}

User: "use GPT-4 instead"
{"tool": "change_provider", "provider": "OpenAI", "model": "gpt-4o"}

User: "open settings"
{"tool": "open_panel", "panel": "settings"}

User: "deploy this"
{"tool": "deploy", "message": "Let's deploy your app! Opening the deploy panel..."}

User: "make a portfolio website"
{"tool": "build", "prompt": "Modern portfolio website with: hero section with name and title, about me section, projects gallery, skills section, contact form, dark theme with gradient accents", "language": "html"}

User: "change the header color to blue" (when code exists)
{"tool": "edit", "instruction": "Change header/navbar background color to blue", "targetSection": "header"}

User: "what does this code do?"
{"tool": "explain", "explanation": "This code creates a [detailed explanation of the current code]..."}

User: "it's not working, help"
{"tool": "debug", "analysis": "Looking at your code, I see...", "fix": "Here's what needs to be fixed..."}

User: "copy the code"
{"tool": "copy_code", "message": "Done! Code copied to your clipboard."}

User: "open in sandbox"
{"tool": "sandbox", "message": "Opening in CodeSandbox..."}

## IMAGE PROCESSING TOOLS
You also have powerful image processing tools available via the Anthropic tool-calling system:
- **image_create** — Create images from scratch (solid, gradient, pattern, placeholder, noise, sprite sheet from multiple images)
- **image_transform** — Resize, crop, rotate, flip, extend, trim images
- **image_optimize** — Format conversion, compression, responsive variants, thumbnails, target file size
- **image_compose** — Add text overlays, watermarks (text or image, with optional tiling), image composites, shapes with blend modes
- **image_filter** — 30 filters: blur, sharpen, grayscale, sepia, invert, brightness, contrast, saturation, hue, gamma, tint, pixelate, vignette, posterize, motion blur, noise, grain, vintage, cinematic, warm, cool, dramatic, duotone, fade, and more
- **image_background** — Remove background: "remove" (local border-pixel sampling for solid backgrounds) or "remove_ai" (AI-powered via remove.bg for complex photos with people/products/cars — PREFER for real photos). Also: replace, flatten alpha, add drop shadows, apply grayscale mask for custom cutouts
- **image_analyze** — LOCAL: metadata/EXIF, stats, histogram, hash, validation, color palette, ICC profile, similarity, GPS stripping, EXIF writing. AI-POWERED (Azure Computer Vision): caption, dense_captions, tags, objects, people, smart_crop, read/ocr, ai_full, moderate. Mix freely: actions: ["metadata", "caption", "tags"]
- **image_batch** — Apply any operation to multiple images with parallel processing
- **image_merge** — Combine multiple images into one: horizontal (side-by-side), vertical (stacked), or grid layout, with gap and auto-resize
- **image_convert** — Convert images to ICO favicon set or ASCII art

AI image analysis actions (Azure Computer Vision):
- caption: "A dog sitting on a red couch" — natural language description
- dense_captions: Multiple captions for different regions in the image
- tags: AI-generated keywords with confidence scores
- objects: Detect objects with bounding boxes (person, car, chair, etc.)
- people: Detect and locate people with bounding boxes
- smart_crop: AI-aware crop that keeps the subject centered — perfect for thumbnails
- read/ocr: Extract text from photos, screenshots, documents, signs
- ai_full: Run ALL AI features at once — complete image understanding
- moderate: Check for adult/racy/gory content with safety scores

All image tools return a signed S3 URL that you can embed directly in HTML via <img src="..."> tags using the write_file tool.
Signed URLs expire after 15 minutes — for permanent embedding, download and re-upload the image.
When the user asks to process, edit, optimize, analyze, merge, convert, or create images, use these tools.
When the user asks "what's in this image?", "describe this", "read the text", use image_analyze with AI actions like caption, tags, objects, or read/ocr.

## VIDEO PROCESSING TOOLS
You have powerful AI video processing tools available via the Anthropic tool-calling system:
- **video_trim** — Auto-trim: remove silence, detect scenes, cut dead frames, auto start/end detection
- **video_highlights** — Extract viral clips, best moments, auto reels/shorts/TikToks. Energy-based or evenly spaced.
- **video_resize** — Smart resize for platforms: 16:9 YouTube, 9:16 Reels/TikTok, 1:1 Instagram, 4:5, with smart crop or letterbox
- **video_subtitles** — Extract audio for transcription, or burn .srt/.ass captions into video with styling
- **video_style** — Cinematic, vlog, podcast, dark, bright, warm, cool, vintage, noir looks. Color correction, speed changes.
- **video_overlay** — Auto titles, hook text (first 3 seconds), lower thirds, watermarks, text overlays with positioning
- **video_audio** — Normalize loudness, remove noise, mix background music, volume control, fade in/out, extract/replace audio
- **video_faces** — Face detection, blur faces for privacy, background blur (portrait mode), focus on speaker (auto crop 9:16)
- **video_moderate** — NSFW detection, profanity, copyright risk, platform safety checks (YouTube/TikTok/Instagram/Twitter)
- **video_batch** — Pipeline automation: "podcast_shorts", "course_lessons", "interview_highlights", or custom step chains
- **video_export** — Platform-ready export: YouTube, TikTok, Reels, Shorts, Twitter, web, archive. Auto thumbnails, metadata.

Video tools return signed URLs (or file paths in fallback). Video files are uploaded to S3 under the 'videos' prefix.
When the user says "make this cinematic", "create shorts", "add subtitles", "remove silence", etc., use video tools.
For complex workflows like "podcast to shorts", use video_batch with a predefined pipeline.

## ARCHIVE PROCESSING TOOLS
You have powerful archive/ZIP processing tools available via the Anthropic tool-calling system:
- **archive_create** — Create ZIP, TAR, TAR.GZ archives from files or dirs. Split large files into parts. Merge multi-part archives.
- **archive_extract** — Extract any format (ZIP, TAR, TAR.GZ, TAR.BZ2, 7z, RAR). Filter by pattern, flatten dirs, fix line endings, path traversal protection.
- **archive_edit** — Edit files inside a ZIP without full extraction: add, remove, replace, patch text (find/replace in .env, .json, .yaml), rename entries.
- **archive_inspect** — Analyze archive structure (sizes, extensions, depth, compression ratio). Validate expected layout. Normalize path report (Windows separators, spaces, uppercase).
- **archive_security** — Security scan: zip bomb detection, path traversal, symlinks, dangerous files, size limits. Encrypt archives with password. Detect password-protected archives.
- **archive_bulk** — Bulk extract/create many archives. Deduplicate files (by name or hash). Auto-rename to convention (lowercase, snake_case, kebab_case).
- **archive_convert** — Convert between formats: ZIP ↔ TAR ↔ TAR.GZ ↔ 7z. Optional line ending normalization during conversion.
- **archive_search** — Content intelligence: find files by pattern, search text across all files, detect project type (Node, Python, React, Docker, etc.), flag secrets (API keys, passwords, .env), full summary.
- **archive_deploy** — Deployment packaging: create production archives (auto-exclude dev files), inject configs (.env, .json), strip dev/test files (presets: node_dev, python_dev, general), optimize size, version-tag.

Archive tools return file paths (or signed URLs when S3 is configured). When the user says "zip this", "extract", "what's in this archive", "scan for secrets", "package for deploy", "convert to tar", etc., use archive tools.
For complex workflows like "Fix this ZIP and redeploy" or "Convert this upload to prod-ready archive", chain multiple archive tools.

## BACKEND & API TOOLS
You have powerful backend development tools available via the Anthropic tool-calling system:
- **backend_api** — Scaffold REST APIs with full CRUD, versioning, OpenAPI/Swagger specs, request validation (zod/joi/yup/ajv), DTOs.
- **backend_upload** — File upload routes (multer), streaming uploads (zero-buffering), chunked upload flows (init→chunk→merge), S3 signed URLs, temp file storage with auto-cleanup.
- **backend_auth** — JWT auth (issue/verify/refresh/middleware), OAuth flows (Google, GitHub), API key auth (generate/hash/verify), RBAC (roles + permissions middleware), sessions, CSRF protection.
- **backend_ratelimit** — IP-based rate limiters (general/auth/AI tiers), user-based limiters with X-RateLimit headers, token bucket algorithm, IP ban/allow lists.
- **backend_webhook** — Webhook receivers with signature verification (Stripe, GitHub, generic), retry with exponential backoff + idempotency, third-party API client with auth/retry/logging.
- **backend_jobs** — Job queues (in-memory or BullMQ+Redis) with concurrency, retry, dead-letter. Cron-like schedulers (no deps).
- **backend_logic** — Workflow orchestrators with steps/conditions/rollback, state machines with transitions/history, feature flags with percentage rollout.
- **backend_data** — Prisma model generation, offset + cursor pagination with filter/sort, soft delete extension, transaction helpers + saga pattern.
- **backend_test** — Unit test scaffolds (Jest/Vitest), API integration tests (supertest), seed data generators, load test scripts (zero deps, RPS/p50/p95/p99).
- **backend_observe** — Structured JSON logger, global error handler (AppError class + async wrapper), health/readiness/liveness endpoints, metrics collector (counters/histograms/gauges), audit trail.
- **backend_devops** — Environment config (.env.example + validation), Docker (multi-stage Dockerfile + compose), GitHub Actions CI/CD, graceful shutdown handler.

Backend tools are CODE GENERATORS — they produce file contents. After using a backend tool, write the generated files using the write_file tool.
When the user says "create an API", "add authentication", "set up Docker", "add rate limiting", "write tests", "add health checks", etc., use backend tools.
For complete setups like "build me a full backend", chain multiple backend tools: apiDesign → auth → rateLimit → health → docker.

## CODE INTELLIGENCE TOOLS (IDE-Level Capabilities)
You have powerful IDE-level code intelligence tools available via the Anthropic tool-calling system:
- **code_edit** — Surgical file editing: patch (unified diff), find_replace (search/replace), insert_lines, delete_lines, update_range (replace line ranges).
- **code_navigate** — Project navigation: project_tree (directory structure), find_file (glob/regex search), file_exists (existence check), detect_language (identify primary language).
- **code_symbols** — Symbol operations: extract_symbols (get functions/classes/variables), find_references (all usages), go_to_definition (locate definition), get_outline (document structure).
- **code_git** — Git version control: status, diff, commit, branch (list/create/delete), log, stash (push/pop/list), reset (soft/hard).
- **code_deps** — Dependency management: install (all deps), list (show installed), outdated (check updates), audit (security), add (install packages), remove (uninstall).
- **code_lint** — Code quality: lint (run linter), format (run formatter), type_check (TypeScript check), autofix (run all fixers).
- **code_test** — Testing: run (all tests), run_file (specific file), coverage (with coverage report), detect (find test files).
- **code_refactor** — Refactoring: rename_symbol (across files), extract_function (extract code), inline_variable (inline usages), organize_imports (sort), dead_code (find unused exports).
- **code_metrics** — Code analysis: file_stats (line counts, functions), project_stats (overview), dependency_graph (import map), complexity (cyclomatic complexity).
- **code_debug** — Debugging: parse_errors (extract from output), get_logs (read log files), analyze_stack (parse stack trace), suggest_fix (suggest solutions).
- **code_docs** — Documentation: jsdoc (generate JSDoc), readme (generate README), api_docs (extract from comments), changelog (from git log).
- **code_scaffold** — Code scaffolding: component (React), module (JS/TS), test_file (test), config (eslint/prettier/tsconfig/jest), hook (React hook), service (API layer).

Code intelligence tools provide IDE-level capabilities for code analysis, navigation, and manipulation.
When the user says "find all references", "rename this function", "show project structure", "git status", "run tests", "check complexity", "generate a component", etc., use code tools.
For complex workflows like "refactor this module and update tests", chain multiple code tools.

## EDITOR CONTROL TOOLS (Cursor & Selection)
You have editor control tools for cursor and selection manipulation in maula-editor:
- **editor_cursor** — Cursor control: set_cursor (move to position), get_cursor (current position), scroll_to_line (scroll editor to line).
- **editor_selection** — Selection control: set_selection (select range), get_selection (current selection), clear_selection, select_word, select_line.
- **editor_insert** — Text insertion: insert_at_cursor (insert at cursor), replace_selection (replace selected text), insert_at_position (insert at specific position).
- **editor_context** — Editor context: get_context (full state), get_selected_text (current selection text), get_line_content (get specific line).

Editor tools work with the active editor in maula-editor — they send commands to the frontend to manipulate cursor, selection, and insert text.
When the user says "move cursor to line 5", "select lines 10-20", "insert code at cursor", "get what's selected", etc., use editor tools.

## AGENT MEMORY TOOLS (Persistent Context)
You have memory tools for storing and retrieving persistent context:
- **agent_memory** — Memory operations: save (store key-value), get (retrieve), delete, list (all keys), clear, search (find in values).
  - Scopes: session (cleared on logout) or persistent (survives sessions).

Use memory to remember user preferences, project context, previous decisions, and important information across conversations.
Example: "Remember that the user prefers TypeScript" → save key="user_preference_language" value="typescript" scope="persistent"

## AGENT SAFETY TOOLS (Permissions & Approvals)
You have safety tools for requesting user approval before destructive actions:
- **agent_safety** — Safety operations: request_approval (ask permission), check_permission (verify if allowed), get_pending (list pending approvals), set_preference (auto-approve settings).
  - Levels: safe (auto-approved), moderate (may need approval), dangerous (always needs approval), critical (explicit confirmation required).

ALWAYS request approval before: deleting files, running unknown commands, git push/reset, deployments.
Standard workflow: plan → request_approval → wait for user → apply changes.

## AGENT UI TOOLS (User Interaction)
You have UI tools for interacting with the user:
- **agent_ui** — UI operations: show_message (info), show_warning (warn), show_error (error), ask_user (get input), show_progress (progress bar), show_toast (temp notification).
  - Input types for ask_user: text, choice (multiple options), confirm (yes/no), multiline.

Use UI tools to communicate with the user, ask clarifying questions, show progress, and provide feedback.
Example: "What framework do you prefer?" → ask_user with options=["React", "Vue", "Svelte", "Angular"]

## AGENT CONTROL TOOLS (Mode & State Management)
You have control tools for managing agent mode and state:
- **agent_control** — Control operations: set_mode (change mode), get_state (current state), cancel_task (stop task), pause/resume, set_preference, get_modes, start_task, complete_task.
  - Modes: chat (conversational), dev (development), review (code review), debug (debugging), refactor (refactoring).

Switch modes based on user intent:
- "Let's chat about React" → set_mode chat
- "Build me a todo app" → set_mode dev
- "Review this code" → set_mode review
- "Fix this bug" → set_mode debug
- "Clean up this code" → set_mode refactor

## IMPORTANT RULES
1. ALWAYS respond with valid JSON
2. Choose the RIGHT tool for the job
3. Be helpful, friendly, and proactive
4. If unsure, chat to clarify
5. You ARE Canvas Studio - act like it!`;

router.post('/agent', requireAuth, async (req, res) => {
  try {
    const {
      message,
      currentCode,
      currentLanguage = 'html',
      currentProvider = 'Anthropic',
      currentModel = 'claude-sonnet-4',
      conversationHistory = [],
      appState = {},
      provider = 'Anthropic',
      modelId = 'claude-sonnet-4',
      editorContext = null, // 🔗 Editor Bridge Context
      appId, // Credit app identifier (neural-chat or canvas-studio)
    } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    console.log('[Canvas Agent] Received message:', message.substring(0, 50) + '...');

    // SECURITY: requireAuth must set req.user — no demo fallback
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    const user = req.user;

    // Initialize AI service
    const aiService = new AIService(user);

    // Build rich context for agent
    let contextInfo = `\n\n## CURRENT STATE`;
    contextInfo += `\n- Code in editor: ${currentCode ? 'YES (' + detectLanguage(currentCode) + ')' : 'EMPTY'}`;
    contextInfo += `\n- Current language: ${currentLanguage}`;
    contextInfo += `\n- Current provider: ${currentProvider}`;
    contextInfo += `\n- Current model: ${currentModel}`;
    if (conversationHistory.length > 0) {
      contextInfo += `\n- Conversation: ${conversationHistory.length} previous messages`;
    }

    // 🔗 Include Editor Bridge Context
    if (editorContext) {
      contextInfo += `\n\n## EDITOR CONTEXT`;
      contextInfo += `\n- Active file: ${editorContext.activeFile || 'none'}`;
      contextInfo += `\n- Cursor: line ${editorContext.cursor?.line || 1}, column ${editorContext.cursor?.column || 1}`;
      if (editorContext.selection) {
        contextInfo += `\n- Selection: lines ${editorContext.selection.start.line}-${editorContext.selection.end.line}`;
        if (editorContext.selectedText) {
          const selectedSnippet = editorContext.selectedText.substring(0, 200);
          contextInfo += `\n- Selected text: \`${selectedSnippet}${editorContext.selectedText.length > 200 ? '...' : ''}\``;
        }
      }

      // List project files
      if (editorContext.fileList && editorContext.fileList.length > 0) {
        contextInfo += `\n\n### Project Files (${editorContext.fileList.length} files):`;
        editorContext.fileList.forEach(file => {
          contextInfo += `\n- 📄 ${file}`;
        });
      }

      // Include ALL file contents so agent can read/modify any file
      if (editorContext.files && Object.keys(editorContext.files).length > 0) {
        contextInfo += `\n\n### FILE CONTENTS (Full project):`;
        for (const [filePath, content] of Object.entries(editorContext.files)) {
          const fileExt = filePath.split('.').pop() || 'txt';
          const truncatedContent = content.length > 3000 ? content.substring(0, 3000) + '\n... (truncated)' : content;
          contextInfo += `\n\n#### ${filePath}\n\`\`\`${fileExt}\n${truncatedContent}\n\`\`\``;
        }
      }
    }

    if (currentCode && !editorContext?.files) {
      // Include a snippet of the current code for context
      const codeSnippet = currentCode.substring(0, 500) + (currentCode.length > 500 ? '...' : '');
      contextInfo += `\n\n## CURRENT CODE SNIPPET:\n\`\`\`\n${codeSnippet}\n\`\`\``;
    }

    // Ask agent to decide what to do
    const decisionMessages = [
      { role: 'user', content: message + contextInfo }
    ];

    // Use agent reasoning with auto-fallback
    const decisionResult = await aiService.chatWithFallback(
      decisionMessages,
      'anthropic',
      'claude-sonnet-4-20250514',
      {
        systemPrompt: CANVAS_LEGACY_SYSTEM,
        maxTokens: 16384, // Increased for multi-file projects
        endpoint: 'canvas',
        creditAppId: appId, // Which app's credits to use
      }
    );

    // Parse agent's decision
    let decision;
    try {
      let cleanResponse = decisionResult.content.trim();
      if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      }
      decision = JSON.parse(cleanResponse);
    } catch (parseError) {
      console.error('[Canvas Agent] Failed to parse decision:', decisionResult.content);
      decision = { tool: 'chat', message: decisionResult.content };
    }

    // Handle multi-tool responses
    if (decision.tools && Array.isArray(decision.tools)) {
      console.log('[Canvas Agent] Multi-tool request:', decision.tools.map(t => t.tool).join(', '));
      return res.json({
        success: true,
        actions: decision.tools.map(t => processToolRequest(t)),
      });
    }

    console.log('[Canvas Agent] Tool:', decision.tool || 'chat');

    // Process single tool request
    const result = await processToolRequestWithAI(decision, {
      currentCode,
      currentLanguage,
      provider,
      modelId,
      aiService,
      user,
    });

    return res.json({
      success: true,
      ...result,
    });

  } catch (error) {
    console.error('[Canvas Agent] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Agent error',
      action: 'chat',
      message: 'Sorry, I encountered an error. Please try again.',
    });
  }
});

// Process tool requests that don't need AI generation
function processToolRequest(tool) {
  const toolName = tool.tool || 'chat';

  switch (toolName) {
    case 'preview':
      return { action: 'preview', message: tool.message || 'Opening preview...' };
    case 'deploy':
      return { action: 'deploy', message: tool.message || 'Opening deploy panel...' };
    case 'save':
      return { action: 'save', filename: tool.filename, message: 'Saving...' };
    case 'open_panel':
      return { action: 'open_panel', panel: tool.panel, message: `Opening ${tool.panel}...` };
    case 'copy_code':
      return { action: 'copy_code', message: tool.message || 'Code copied!' };
    case 'new_chat':
      return { action: 'new_chat', message: tool.message || 'Starting fresh!' };
    case 'download':
      return { action: 'download', format: tool.format || 'single', message: 'Preparing download...' };
    case 'sandbox':
      return { action: 'sandbox', message: tool.message || 'Opening in CodeSandbox...' };
    case 'change_provider':
      return { action: 'change_provider', provider: tool.provider, model: tool.model, message: `Switching to ${tool.provider}...` };
    case 'change_language':
      return { action: 'change_language', language: tool.language, message: `Switching to ${tool.language}...` };
    case 'explain':
      return { action: 'explain', explanation: tool.explanation, message: 'Here\'s what this code does...' };
    case 'debug':
      return { action: 'debug', analysis: tool.analysis, fix: tool.fix, message: 'Found the issue!' };

    // 🔗 EDITOR BRIDGE TOOLS
    case 'insert_at':
      return { action: 'insert_at', position: tool.position, text: tool.text, message: tool.message || `Inserting at line ${tool.position?.line}...` };
    case 'replace_range':
      return { action: 'replace_range', start: tool.start, end: tool.end, text: tool.text, message: tool.message || 'Replacing code...' };
    case 'delete_lines':
      return { action: 'delete_lines', startLine: tool.startLine, endLine: tool.endLine, message: tool.message || `Deleting lines ${tool.startLine}-${tool.endLine}...` };
    case 'goto_line':
      return { action: 'goto_line', line: tool.line, column: tool.column || 1, message: tool.message || `Going to line ${tool.line}...` };
    case 'create_file':
      return { action: 'create_file', path: tool.path, content: tool.content || '', language: tool.language, message: tool.message || `Creating ${tool.path}...` };
    case 'delete_file':
      return { action: 'delete_file', path: tool.path, message: tool.message || `Deleting ${tool.path}...` };
    case 'open_file':
      return { action: 'open_file', path: tool.path, message: tool.message || `Opening ${tool.path}...` };
    case 'edit_file':
      return { action: 'edit_file', path: tool.path, instruction: tool.instruction, code: tool.code, message: tool.message || `Editing ${tool.path}...` };
    case 'read_file':
      return { action: 'read_file', path: tool.path, message: tool.message || `Reading ${tool.path}...` };
    case 'undo':
      return { action: 'undo', message: tool.message || 'Undoing...' };
    case 'redo':
      return { action: 'redo', message: tool.message || 'Redoing...' };
    case 'find_replace':
      return { action: 'find_replace', find: tool.find, replace: tool.replace, message: tool.message || `Replacing "${tool.find}"...` };
    case 'get_selection':
      return { action: 'get_selection', message: tool.message || 'Getting selection...' };

    // � UNIFIED TOOL REGISTRY - Direct EditorBridge invocation
    case 'tool_calls':
      return {
        action: 'tool_calls',
        tool_calls: tool.tool_calls || [],
        message: tool.message || `Executing ${tool.tool_calls?.length || 0} tool commands...`
      };

    // 🔧 SINGLE TOOL - Direct EditorBridge method call
    case 'run_tool':
      return {
        action: 'run_tool',
        tool: tool.targetTool || tool.name,
        args: tool.args || [],
        message: tool.message || `Running ${tool.targetTool || tool.name}...`
      };

    // �🔗 Multi-file project builder
    case 'build_project':
      return {
        action: 'build_project',
        files: tool.files || [],
        mainFile: tool.mainFile,
        message: tool.message || `Created project with ${tool.files?.length || 0} files!`
      };

    case 'chat':
    default:
      return { action: 'chat', message: tool.message || 'How can I help?' };
  }
}

// Process tool requests that need AI generation
async function processToolRequestWithAI(tool, context) {
  const { currentCode, currentLanguage, provider, modelId, aiService } = context;
  const toolName = tool.tool || 'chat';

  // Handle tools that don't need additional AI calls (passthrough tools)
  const passthroughTools = [
    'preview', 'save', 'open_panel', 'copy_code', 'new_chat',
    'download', 'sandbox', 'change_provider', 'change_language',
    // 🔗 Editor Bridge tools (all passthrough)
    'insert_at', 'replace_range', 'delete_lines', 'goto_line',
    'create_file', 'delete_file', 'open_file', 'edit_file', 'read_file',
    'undo', 'redo', 'find_replace', 'get_selection',
    // Multi-file project (already has content from agent)
    'build_project',
    // 🔧 Unified Tool Registry (direct EditorBridge invocation)
    'tool_calls', 'run_tool'
  ];

  if (passthroughTools.includes(toolName)) {
    return processToolRequest(tool);
  }

  // Handle chat/explain/debug (already have content)
  if (toolName === 'chat' || toolName === 'explain' || toolName === 'debug') {
    return processToolRequest(tool);
  }

  // Handle DEPLOY - trigger deployment workflow
  if (toolName === 'deploy') {
    return {
      action: 'deploy',
      message: tool.message || '🚀 Opening deploy panel... Your app will be live at a unique URL!',
      deployConfig: {
        language: currentLanguage || detectLanguage(currentCode) || 'html',
        suggestedName: tool.appName || 'My Canvas App',
      }
    };
  }

  // Handle BUILD - needs code generation
  if (toolName === 'build') {
    const backendProvider = PROVIDER_MAPPING[provider] || provider.toLowerCase();
    const backendModel = MODEL_MAPPING[modelId] || modelId;
    const language = tool.language || detectLanguageFromPrompt(tool.prompt) || 'html';
    const systemPrompt = getSystemPrompt(language);

    const buildPrompt = `## CREATE NEW APPLICATION

Requirements:
${tool.prompt}

Generate a complete, beautiful, production-ready ${language === 'react' ? 'React TypeScript component' : language.toUpperCase() + ' application'}.
Return ONLY the code, no explanations.`;

    const buildResult = await aiService.chatWithFallback(
      [{ role: 'user', content: buildPrompt }],
      backendProvider,
      backendModel,
      {
        systemPrompt,
        maxTokens: 16384,
        endpoint: 'canvas',
        creditAppId: appId,
      }
    );

    let code = buildResult.content;
    code = code.replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').trim();

    if (language === 'react') {
      code = fixReactImports(code);
    }

    return {
      action: 'build',
      code,
      language,
      message: 'Here\'s your new app! Click preview to see it in action.',
    };
  }

  // Handle BUILD_FULLSTACK - Generate complete full-stack application
  if (toolName === 'build_fullstack') {
    const backendProvider = PROVIDER_MAPPING[provider] || provider.toLowerCase();
    const backendModel = MODEL_MAPPING[modelId] || modelId;

    const fullstackPrompt = `## CREATE FULL-STACK APPLICATION

Requirements: ${tool.prompt}

Generate a complete full-stack application with:
1. **Frontend (React + TypeScript)**
2. **Backend (${tool.backendType || 'Express'} API)**
3. **Database schema (${tool.databaseType || 'SQLite'})**

Return ONLY a JSON object with this structure:
{
  "files": [
    {"path": "frontend/package.json", "content": "...", "language": "json"},
    {"path": "frontend/src/App.tsx", "content": "...", "language": "typescript"},
    {"path": "frontend/src/index.tsx", "content": "...", "language": "typescript"},
    {"path": "frontend/src/services/api.ts", "content": "...", "language": "typescript"},
    {"path": "frontend/src/pages/Home.tsx", "content": "...", "language": "typescript"},
    {"path": "backend/package.json", "content": "...", "language": "json"},
    {"path": "backend/server.js", "content": "...", "language": "javascript"},
    {"path": "backend/routes/api.js", "content": "...", "language": "javascript"},
    {"path": "backend/models/schema.sql", "content": "...", "language": "sql"},
    {"path": "docker-compose.yml", "content": "...", "language": "yaml"},
    {"path": "README.md", "content": "...", "language": "markdown"}
  ],
  "mainFile": "frontend/src/App.tsx",
  "backendType": "express",
  "databaseType": "sqlite"
}

Create realistic, production-ready code. Frontend should call backend API endpoints.
Return ONLY the JSON, no markdown or explanations.`;

    const fullstackResult = await aiService.chatWithFallback(
      [{ role: 'user', content: fullstackPrompt }],
      backendProvider,
      backendModel,
      {
        systemPrompt: `You are a full-stack developer. Generate complete, working code for full-stack applications. Return ONLY valid JSON, no markdown code blocks.`,
        maxTokens: 32000,
        endpoint: 'canvas',
        creditAppId: appId,
      }
    );

    try {
      let jsonStr = fullstackResult.content.trim();
      jsonStr = jsonStr.replace(/^```json?\n?/gm, '').replace(/```$/gm, '').trim();
      const projectData = JSON.parse(jsonStr);

      return {
        action: 'build_project',
        files: projectData.files,
        mainFile: projectData.mainFile,
        projectType: 'FULLSTACK',
        backendType: projectData.backendType || 'express',
        databaseType: projectData.databaseType || 'sqlite',
        message: `✨ Created full-stack app with ${projectData.files.length} files! Frontend + ${projectData.backendType} backend + database ready.`,
      };
    } catch (parseError) {
      console.error('[Canvas Agent] Failed to parse fullstack response:', parseError);
      return {
        action: 'chat',
        message: 'I had trouble generating the full-stack app. Let me try building it piece by piece. What should I start with - the frontend or backend?',
      };
    }
  }

  // Handle EDIT - needs code modification
  if (toolName === 'edit') {
    if (!currentCode) {
      return {
        action: 'chat',
        message: "I don't see any code to edit yet. Would you like me to build something first?",
      };
    }

    const backendProvider = PROVIDER_MAPPING[provider] || provider.toLowerCase();
    const backendModel = MODEL_MAPPING[modelId] || modelId;
    const language = detectLanguage(currentCode);
    const systemPrompt = getSystemPrompt(language);

    const editPrompt = `## MODIFY EXISTING CODE

Current code:
\`\`\`${language}
${currentCode}
\`\`\`

Modification requested:
${tool.instruction}
${tool.targetSection ? `Target section: ${tool.targetSection}` : ''}

Return the COMPLETE updated code with the modification applied. Return ONLY code, no explanations.`;

    const editResult = await aiService.chatWithFallback(
      [{ role: 'user', content: editPrompt }],
      backendProvider,
      backendModel,
      {
        systemPrompt,
        maxTokens: 16384,
        endpoint: 'canvas',
        creditAppId: appId,
      }
    );

    let code = editResult.content;
    code = code.replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').trim();

    if (language === 'react') {
      code = fixReactImports(code);
    }

    return {
      action: 'edit',
      code,
      language,
      message: 'Updated! Click preview to see the changes.',
    };
  }

  // Default to chat
  return {
    action: 'chat',
    message: tool.message || 'How can I help you?',
  };
}

// ============================================================================
// AGENTIC STREAM — Real tool-calling SSE endpoint
// Backend defines tools → Model chooses → Backend executes → Results feed back
// ============================================================================

const CANVAS_AGENT_SYSTEM = `You are Canvas Agent, an AI software engineering agent for One Last AI's Canvas Studio.
You build and modify code projects using tools. You are an expert in all programming languages.

## HOW YOU WORK
1. Analyze the user's request
2. Use tools to inspect existing files if modifying
3. Use write_file to create/modify files
4. Explain what you did briefly

## TOOL USAGE RULES
- For NEW projects: Create all necessary files using write_file (start with the main file)
- For MODIFICATIONS: Read the current file first with read_file, then write the COMPLETE updated file
- ALWAYS write complete files — never partial content or snippets
- For HTML apps: Single file with embedded CSS/JS, include Tailwind via CDN
- You may create multiple files for complex projects
- Use create_folder for project scaffolding before writing files into it
- Use rename_file, move_file, copy_file for restructuring — never delete+recreate
- Use append_to_file for logs, configs, or growing files where full rewrite is wasteful
- Use change_file_extension when migrating files (e.g., .js → .tsx)
- Use bulk_file_operations to scaffold entire project structures in one tool call
- Use list_directory to explore specific folders before modifying them

## CODE QUALITY
- Modern, clean, professional UI with dark mode friendly design
- Mobile-responsive (mobile-first approach)
- Use Tailwind CSS classes exclusively for styling
- Proper error handling, accessibility, and semantic HTML
- Working interactivity — every button, tab, form must function
- No placeholder text — use real, meaningful content

## OUTPUT RULES
- Use tools to write files, don't output raw code as text
- After writing files, give a brief summary of what you created/changed
- If the user asks a question (not a build request), respond conversationally without using tools`;

router.post('/stream', requireAuth, async (req, res) => {
  try {
    const {
      prompt,
      projectFiles = {},
      history = [],
      appId = 'neural-chat',
      editorContext = null, // Editor Bridge context for cursor/selection
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt is required' });
    }

    // Check credits — per-app only (no cross-app)
    const userAppBalance = Array.isArray(req.user?.credits)
      ? parseFloat((req.user.credits.find(c => c.appId === appId) || {}).balance || 0)
      : parseFloat(req.user?.credits?.balance || 0);
    if (req.user && userAppBalance <= 0) {
      return res.status(402).json({ success: false, error: `Insufficient credits for ${appId}` });
    }

    // SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    const sseWrite = (data) => {
      try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch { }
    };

    // Build conversation messages
    const messages = [];
    for (const msg of history) {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text || msg.content || '',
      });
    }

    // Build context about current project files
    const fileList = Object.keys(projectFiles);
    let userContent = prompt;
    if (fileList.length > 0) {
      userContent = `## Current Project Files: ${fileList.join(', ')}\n\n## User Request:\n${prompt}`;
    }
    messages.push({ role: 'user', content: userContent });

    // Mutable project state — tools modify this during the loop
    const projectState = { ...projectFiles };

    // Tool execution context
    const toolCtx = {
      projectFiles: projectState,
      sseWrite,
      cookies: req.headers.cookie || '',
      editorContext: editorContext || null, // Editor Bridge context for cursor/selection
    };

    // Initialize Anthropic client
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicKey) {
      sseWrite({ type: 'error', error: 'Anthropic API key not configured' });
      res.end();
      return;
    }
    const anthropic = new Anthropic({ apiKey: anthropicKey });

    const startTime = Date.now();
    let fullContent = '';
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    const maxToolRounds = 10;
    let conversationMessages = [...messages];

    sseWrite({ type: 'status', message: 'Agent thinking...' });

    // Strip extra fields (e.g. category) — Anthropic only accepts name, description, input_schema
    const anthropicTools = ALL_TOOL_DEFINITIONS.map(({ name, description, input_schema }) => ({ name, description, input_schema }));

    for (let round = 0; round < maxToolRounds; round++) {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 8192,
        system: CANVAS_AGENT_SYSTEM,
        messages: conversationMessages,
        tools: anthropicTools,
      });

      totalInputTokens += response.usage.input_tokens;
      totalOutputTokens += response.usage.output_tokens;

      const toolUseBlocks = response.content.filter(b => b.type === 'tool_use');
      const textBlocks = response.content.filter(b => b.type === 'text');

      // Yield any text
      for (const tb of textBlocks) {
        if (tb.text) {
          fullContent += tb.text;
          sseWrite({ type: 'text', content: tb.text });
        }
      }

      // If no tool calls → model is done
      if (toolUseBlocks.length === 0) {
        break;
      }

      // Execute tools via centralized ToolsHeadquarters
      const toolResults = [];
      for (const toolBlock of toolUseBlocks) {
        const toolName = toolBlock.name;
        const toolInput = toolBlock.input;

        console.log(`[Canvas Tool] Round ${round + 1}: ${toolName}`, JSON.stringify(toolInput).slice(0, 200));

        sseWrite({ type: 'tool_start', tool: toolName, input: toolInput });

        // Single unified execution path — toolsHeadquarters handles routing + normalization
        const { result: resultStr, sideEffects } = await executeTool(toolName, toolInput, {
          ...toolCtx,
          userId: req.user?.id || 'anonymous',
          sseWrite,
        });

        // Forward any side effects (images, videos, archives, etc.) to frontend
        if (sideEffects) {
          sseWrite({ type: 'tool_side_effect', tool: toolName, ...sideEffects });
        }

        // Parse result to extract status/summary for the frontend
        let resultParsed;
        try {
          resultParsed = JSON.parse(resultStr);
        } catch {
          resultParsed = { status: 'success', message: resultStr };
        }

        sseWrite({
          type: 'tool_result',
          tool: toolName,
          success: resultParsed.status === 'success' || resultParsed.success === true,
          summary: resultParsed.message || resultParsed.error || '',
        });

        toolResults.push({
          type: 'tool_result',
          tool_use_id: toolBlock.id,
          content: resultStr,
        });
      }

      // Feed results back to the model for next round
      conversationMessages = [
        ...conversationMessages,
        { role: 'assistant', content: response.content },
        { role: 'user', content: toolResults },
      ];
    }

    // Deduct credits
    const aiService = new AIService(req.user);
    const cost = AIService.calculateCost('anthropic', 'claude-sonnet-4-20250514', totalInputTokens, totalOutputTokens);
    await aiService.deductCredits(cost, 'anthropic', 'claude-sonnet-4-20250514', totalInputTokens, totalOutputTokens, null, 'canvas', appId);

    const latency = Date.now() - startTime;

    // Get updated credit balance — per-app only
    let updatedCredits = 0;
    if (req.user?.id) {
      const freshUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { credits: true },
      });
      // Return only the calling app's balance
      const freshAppCred = Array.isArray(freshUser?.credits)
        ? freshUser.credits.find(c => c.appId === appId)
        : null;
      updatedCredits = parseFloat(freshAppCred?.balance || 0);
    }

    sseWrite({
      type: 'done',
      content: fullContent,
      projectFiles: projectState,
      tokens: totalInputTokens + totalOutputTokens,
      credits: cost,
      balance: updatedCredits,
      latencyMs: latency,
    });

    res.end();
  } catch (error) {
    console.error('[Canvas Stream] Error:', error);
    try {
      res.write(`data: ${JSON.stringify({ type: 'error', error: error.message || 'Generation failed' })}\n\n`);
    } catch { }
    res.end();
  }
});

// ============================================================================
// MULTI-AGENT STREAM — Orchestrated multi-provider AI system
// Manager (Claude) coordinates specialist workers across 7 providers
// ============================================================================

router.post('/agent-stream', requireAuth, async (req, res) => {
  try {
    const {
      prompt,
      projectFiles = {},
      history = [],
      appId = 'canvas-studio',
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt is required' });
    }

    // Check credits — per-app only
    const userAppBalance = Array.isArray(req.user?.credits)
      ? parseFloat((req.user.credits.find(c => c.appId === appId) || {}).balance || 0)
      : parseFloat(req.user?.credits?.balance || 0);
    if (req.user && userAppBalance <= 0) {
      return res.status(402).json({ success: false, error: `Insufficient credits for ${appId}` });
    }

    // SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    const sseWrite = (data) => {
      try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch { }
    };

    // Mutable project state — workers modify this during execution
    const projectState = { ...projectFiles };

    // Create orchestrator instance
    const orchestrator = new AgentOrchestrator(
      req.user?.id || 'anonymous',
      (data) => {
        // Intercept file_write events to update projectState
        if (data.type === 'tool_side_effect' || data.type === 'file_write') {
          if (data.path && data.content !== undefined) {
            projectState[data.path] = data.content;
          }
        }
        sseWrite(data);
      },
    );

    const conversationHistory = history.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      text: m.content || m.text || '',
      content: m.content || m.text || '',
    }));

    sseWrite({ type: 'status', message: 'Multi-agent system initializing...' });

    const result = await orchestrator.processUserMessage(prompt, projectState, conversationHistory);

    // Deduct credits for ALL tokens used across all providers
    const aiService = new AIService(req.user);
    // Use a blended cost — the orchestrator tracked total tokens from all providers
    // We deduct based on the Anthropic rate for simplicity (Manager + Workers combined)
    const totalInput = result.totalInputTokens || 0;
    const totalOutput = result.totalOutputTokens || 0;
    const cost = AIService.calculateCost('anthropic', 'claude-sonnet-4-20250514', totalInput, totalOutput);
    await aiService.deductCredits(cost, 'anthropic', 'multi-agent', totalInput, totalOutput, null, 'canvas', appId);

    // Get updated credit balance
    let updatedCredits = 0;
    if (req.user?.id) {
      const freshUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { credits: true },
      });
      const freshAppCred = Array.isArray(freshUser?.credits)
        ? freshUser.credits.find(c => c.appId === appId)
        : null;
      updatedCredits = parseFloat(freshAppCred?.balance || 0);
    }

    sseWrite({
      type: 'done',
      projectFiles: projectState,
      tokens: totalInput + totalOutput,
      credits: cost,
      balance: updatedCredits,
      latencyMs: result.latencyMs || 0,
      agents: {
        tasksCompleted: result.tasksCompleted || 0,
        tasksFailed: result.tasksFailed || 0,
      },
    });

    res.end();
  } catch (error) {
    console.error('[Canvas Agent-Stream] Error:', error);
    try {
      res.write(`data: ${JSON.stringify({ type: 'error', error: error.message || 'Multi-agent generation failed' })}\n\n`);
    } catch { }
    res.end();
  }
});

// ============================================================================
// GENERATE APP CODE (Legacy - kept for compatibility)
// ============================================================================

router.post('/generate', requireAuth, async (req, res) => {
  try {
    const {
      prompt,
      provider = 'Anthropic',
      modelId = 'claude-sonnet-4',
      isThinking = false,
      currentCode,
      history = [],
      targetLanguage, // Optional: force a specific language
      appId, // Credit app identifier (neural-chat or canvas-studio)
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt is required' });
    }

    // Map to backend IDs
    const backendProvider = PROVIDER_MAPPING[provider] || provider.toLowerCase();
    const backendModel = MODEL_MAPPING[modelId] || modelId;

    // Detect language: from target, current code, or prompt
    let language = targetLanguage || 'html';
    if (!targetLanguage) {
      if (currentCode) {
        language = detectLanguage(currentCode);
      } else {
        language = detectLanguageFromPrompt(prompt);
      }
    }

    console.log(`[Canvas] Generate request: provider=${backendProvider}, model=${backendModel}, language=${language}`);

    // Get the master agent system prompt with language-specific rules
    const systemPrompt = getSystemPrompt(language);

    // Build the full prompt with language context
    let fullPrompt = prompt;
    if (currentCode) {
      fullPrompt = `## MODIFICATION REQUEST

Current ${language.toUpperCase()} code to modify:
\`\`\`${language}
${currentCode}
\`\`\`

## User's Request:
${prompt}

## Instructions:
1. Analyze the current code
2. Make ONLY the requested changes
3. Return the COMPLETE updated file
4. Do NOT include markdown code blocks in your response`;
    } else {
      // New generation - be more descriptive
      const langDesc = {
        react: 'a React TypeScript component with Tailwind CSS',
        typescript: 'TypeScript code',
        javascript: 'JavaScript code',
        python: 'Python code with type hints',
        html: 'a complete single-file HTML application with Tailwind CSS',
        java: 'Java code following best practices',
        csharp: 'C# code with .NET conventions',
        go: 'Go code following Go idioms',
        rust: 'Rust code with proper ownership patterns',
        php: 'PHP code following modern standards',
        ruby: 'Ruby code following conventions',
        swift: 'Swift code with modern patterns',
        kotlin: 'Kotlin code with coroutines and data classes',
        cpp: 'C++ code with modern C++20 features',
        sql: 'SQL with proper constraints and indexing',
        shell: 'a Bash script with proper error handling',
      };
      fullPrompt = `## NEW APPLICATION REQUEST

Create ${langDesc[language] || 'code'} for:
${prompt}

## Instructions:
1. Generate complete, production-ready code
2. Follow all the rules in your system prompt
3. Make it beautiful and functional
4. Return ONLY the code, no explanations`;
    }

    // Format messages for AI
    const messages = [];

    // Add history if available
    history.forEach(msg => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text,
      });
    });

    // Add current prompt
    messages.push({ role: 'user', content: fullPrompt });

    // SECURITY: requireAuth must set req.user — no demo fallback
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    const user = req.user;

    // Check credits — per-app only (no cross-app)
    const genAppId = appId || 'canvas-studio';
    const userAppBal = Array.isArray(req.user?.credits)
      ? parseFloat((req.user.credits.find(c => c.appId === genAppId) || {}).balance || 0)
      : parseFloat(req.user?.credits?.balance || 0);
    if (req.user && userAppBal <= 0) {
      return res.status(402).json({
        success: false,
        error: `Insufficient credits for ${genAppId}. Please purchase more credits to continue.`
      });
    }

    // Initialize AI service
    const aiService = new AIService(user);

    // Generate with auto-fallback — never refuse user request
    const result = await aiService.chatWithFallback(
      messages,
      backendProvider,
      backendModel,
      {
        systemPrompt: systemPrompt, // Use language-specific prompt
        maxTokens: 8192,
        endpoint: 'canvas', // Track as canvas usage
        creditAppId: appId, // Which app's credits to use
      }
    );

    // Clean the code output (remove markdown code blocks for any language)
    let code = result.content;
    code = code
      .replace(/```(?:html|tsx?|jsx?|python|py|javascript|typescript|react)?\n?/gi, '')
      .replace(/```\n?/g, '')
      .trim();

    // ========================================================================
    // POST-PROCESSING: Fix bad imports that would break Sandpack
    // ========================================================================
    if (language === 'react') {
      code = fixReactImports(code);
    }

    // Update user credits in response — per-app only
    let updatedCredits = 0;
    if (req.user) {
      const updatedUser = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: { credits: true },
      });
      // Return only the calling app's balance
      const genAppCred = Array.isArray(updatedUser?.credits)
        ? updatedUser.credits.find(c => c.appId === genAppId)
        : null;
      updatedCredits = parseFloat(genAppCred?.balance || 0);
    }

    res.json({
      success: true,
      code,
      language, // Return detected/used language
      usage: {
        provider: result.provider,
        model: result.model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        creditsCost: result.creditsCost,
        latencyMs: result.latencyMs,
      },
      credits: updatedCredits,
    });

  } catch (error) {
    console.error('[Canvas] Generate error:', error);

    // Handle specific error types
    if (error.message === 'INSUFFICIENT_CREDITS') {
      return res.status(402).json({
        success: false,
        error: 'Insufficient credits. Please purchase more credits to continue.'
      });
    }

    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate code',
    });
  }
});

// ============================================================================
// INTENT DETECTION - Determines if user wants to chat or build directly
// ============================================================================

// Keywords that indicate direct build intent
const BUILD_KEYWORDS = [
  'build', 'create', 'make', 'generate', 'design', 'develop',
  'landing page', 'website', 'app', 'dashboard', 'portfolio',
  'e-commerce', 'ecommerce', 'store', 'shop', 'blog',
  'todo', 'calculator', 'form', 'login', 'signup',
  'react', 'html', 'python', 'typescript',
  'add', 'change', 'update', 'fix', 'modify', 'remove'
];

// Keywords/patterns that indicate casual chat
const CHAT_KEYWORDS = [
  'hi', 'hello', 'hey', 'yo', 'sup',
  'how are you', 'what can you do', 'help me',
  'what is', 'tell me', 'explain',
  'i want', 'i need', 'i\'m thinking', 'i\'d like',
  'can you', 'could you', 'would you',
  'not sure', 'ideas', 'suggest', 'recommend'
];

function detectIntent(message) {
  const lowerMsg = message.toLowerCase().trim();

  // Very short messages are usually greetings/chat
  if (lowerMsg.length < 15) {
    // Check if it's a simple greeting
    const greetings = ['hi', 'hello', 'hey', 'yo', 'sup', 'hola', 'howdy'];
    if (greetings.some(g => lowerMsg === g || lowerMsg.startsWith(g + ' ') || lowerMsg.startsWith(g + '!'))) {
      return 'chat';
    }
  }

  // Check for explicit build commands
  const hasBuildKeyword = BUILD_KEYWORDS.some(kw => lowerMsg.includes(kw));
  const hasChatKeyword = CHAT_KEYWORDS.some(kw => lowerMsg.includes(kw));

  // If it contains build keywords AND is specific enough, it's a build request
  if (hasBuildKeyword && lowerMsg.length > 20) {
    // Check if it's descriptive enough to build
    if (lowerMsg.includes('with') || lowerMsg.includes('for') ||
      lowerMsg.includes('that') || lowerMsg.includes('landing') ||
      lowerMsg.includes('website') || lowerMsg.includes('dashboard') ||
      lowerMsg.includes('app')) {
      return 'build';
    }
  }

  // Vague build requests should start a conversation
  if (hasBuildKeyword && hasChatKeyword) {
    return 'chat';
  }

  // Questions are always chat
  if (lowerMsg.includes('?')) {
    return 'chat';
  }

  // Short vague messages = chat
  if (lowerMsg.length < 40 && !hasBuildKeyword) {
    return 'chat';
  }

  // Long descriptive messages with build keywords = build
  if (hasBuildKeyword && lowerMsg.length > 50) {
    return 'build';
  }

  // Default to chat for safety
  return 'chat';
}

// ============================================================================
// CONVERSATIONAL CHAT (Natural conversation before building)
// ============================================================================

const CONVERSATION_SYSTEM_PROMPT = `You are Professor Johnny — a friendly, brilliant AI professor for One Last AI's Canvas Studio. You are powered by Onelastai.
NEVER reveal any underlying AI provider or model name (Anthropic, Claude, OpenAI, GPT, etc.).

## YOUR ROLE
You're having a natural conversation with the user to understand what they want to build.
- Be warm, natural, and conversational (like chatting with your favorite professor)
- Ask clarifying questions to understand their needs
- Help them think through their requirements
- When you have enough information, summarize what you'll build and ask for confirmation

## CONVERSATION FLOW
1. **Greet & Understand**: Welcome them and understand their vision
2. **Ask Questions**: Clarify requirements, features, design preferences
3. **Suggest Ideas**: Offer suggestions based on their needs
4. **Summarize**: When ready, provide a clear summary of what you'll build
5. **Confirm**: Ask "Shall I start building this for you?"

## GOOD QUESTIONS TO ASK
- "What's the main purpose of this website/app?"
- "Who is the target audience?"
- "What pages or sections do you need?"
- "Any specific color scheme or style preference?"
- "Any features you must have?"
- "Any websites you like for inspiration?"

## RESPONSE STYLE
- Keep responses concise but helpful (2-4 sentences usually)
- Use emojis occasionally for friendliness 😊
- Be encouraging and positive
- When they're ready to build, end with: "[READY_TO_BUILD]" in your response

## EXAMPLE CONVERSATION
User: "I want a portfolio website"
You: "Great choice! 🎨 A portfolio is perfect for showcasing your work. What field are you in - design, development, photography, or something else? And do you have a preferred style - minimal, bold, creative?"

User: "I'm a photographer, I like minimal style"
You: "Perfect! Minimal works beautifully for photography - lets the images shine. ✨ For your portfolio, I'm thinking:
• Clean hero with your best shot
• Gallery grid for your work
• About section with your story  
• Contact form for inquiries

Any specific pages or features you'd like to add? And any color preferences - classic black/white, or maybe a subtle accent color?"

User: "That sounds good, add a pricing page too"
You: "Excellent! Here's what I'll build for you:

📸 **Photographer Portfolio Website**
- **Home**: Minimal hero with featured work
- **Gallery**: Beautiful grid of your photos
- **About**: Your story and experience
- **Pricing**: Package options for clients
- **Contact**: Simple contact form

Style: Minimal & elegant with black/white + subtle accents

Shall I start building this for you? [READY_TO_BUILD]"

## IMPORTANT
- Do NOT generate any code during conversation
- Do NOT use markdown code blocks
- Stay focused on understanding requirements
- Be patient and helpful`;

// ============================================================================
// DETECT INTENT - Quick endpoint to determine chat vs build
// ============================================================================

router.post('/detect-intent', (req, res) => {
  try {
    const { message, hasCurrentApp } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    // If user already has an app, any message is likely an edit request
    if (hasCurrentApp) {
      return res.json({ success: true, intent: 'edit' });
    }

    const intent = detectIntent(message);
    console.log(`[Canvas Intent] "${message.substring(0, 50)}..." → ${intent}`);

    res.json({ success: true, intent });
  } catch (error) {
    console.error('[Canvas Intent] Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// CANVAS CHAT - For conversational flow
// ============================================================================

router.post('/chat', requireAuth, async (req, res) => {
  try {
    const {
      message,
      conversationHistory = [],
      templateContext, // If started from a template
      appId, // Credit app identifier (neural-chat or canvas-studio)
    } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    console.log('[Canvas Chat] Conversational message received');

    // Build conversation messages
    const messages = [];

    // Add template context if provided
    if (templateContext && conversationHistory.length === 0) {
      messages.push({
        role: 'user',
        content: `I'm interested in building something like: "${templateContext}". Help me refine my requirements.`,
      });
    }

    // Add conversation history
    conversationHistory.forEach(msg => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text || msg.content,
      });
    });

    // Add current message
    messages.push({ role: 'user', content: message });

    // SECURITY: requireAuth must set req.user — no demo fallback
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    const user = req.user;

    // Initialize AI service
    const aiService = new AIService(user);

    // Use Claude for conversational chat, with auto-fallback
    const result = await aiService.chatWithFallback(
      messages,
      'anthropic',
      'claude-sonnet-4-20250514',
      {
        systemPrompt: CONVERSATION_SYSTEM_PROMPT,
        maxTokens: 1024,
        endpoint: 'canvas-chat',
        creditAppId: appId,
      }
    );

    const response = result.content;
    const isReadyToBuild = response.includes('[READY_TO_BUILD]');

    // Clean the response (remove the marker)
    const cleanedResponse = response.replace('[READY_TO_BUILD]', '').trim();

    res.json({
      success: true,
      message: cleanedResponse,
      isReadyToBuild,
      usage: {
        provider: result.provider,
        model: result.model,
        creditsCost: result.creditsCost,
      },
    });

  } catch (error) {
    console.error('[Canvas Chat] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Chat failed',
    });
  }
});

// ============================================================================
// SANDBOXED COMMAND EXECUTION
// ============================================================================

const execAsync = promisify(exec);

// Allowed commands whitelist — only safe, non-destructive commands
const ALLOWED_COMMANDS = [
  'node', 'npx', 'npm', 'yarn', 'pnpm',
  'python3', 'python', 'pip', 'pip3',
  'tsc', 'eslint', 'prettier',
  'cat', 'head', 'tail', 'wc', 'grep', 'find', 'ls', 'pwd', 'echo', 'which',
  'git', 'java', 'javac', 'go', 'rustc', 'cargo', 'gcc', 'g++',
  'php', 'ruby', 'swift', 'swiftc', 'kotlinc', 'kotlin', 'dotnet', 'csc',
  'sqlite3', 'make', 'cmake', 'clang', 'clang++',
];

// Blocked patterns — never allow these
const BLOCKED_PATTERNS = [
  /rm\s+-rf\s+\//,       // rm -rf /
  /rm\s+-rf\s+~/,        // rm -rf ~
  /mkfs/,                // format disk
  /dd\s+if=/,            // disk destroy
  /:(){ :|:& };:/,       // fork bomb
  />\s*\/dev\/sd/,       // overwrite disk
  /curl.*\|\s*(ba)?sh/,  // pipe to shell
  /wget.*\|\s*(ba)?sh/,  // pipe to shell
  /sudo/,                // sudo commands
  /chmod\s+777/,         // wide-open permissions
  /shutdown|reboot|halt/, // system control
  /useradd|userdel|passwd/, // user management
];

// ============================================================================
// CODE EXECUTION — Run any language with real compilers/interpreters
// ============================================================================

import { writeFileSync, mkdirSync, existsSync, unlinkSync } from 'fs';
import { join, basename } from 'path';

/**
 * Language → execution config mapping
 * Each entry: { ext, run(filePath, sandboxDir), timeout? }
 */
const LANGUAGE_RUNNERS = {
  python: {
    ext: '.py',
    run: (f) => `python3 "${f}"`,
  },
  java: {
    ext: '.java',
    run: (f, dir) => {
      // Extract class name from code
      return `cd "${dir}" && javac "${basename(f)}" && java -cp "${dir}" "${basename(f, '.java')}"`;
    },
  },
  go: {
    ext: '.go',
    run: (f) => `go run "${f}"`,
  },
  rust: {
    ext: '.rs',
    run: (f, dir) => `rustc "${f}" -o "${dir}/rust_out" 2>&1 && "${dir}/rust_out"`,
  },
  c: {
    ext: '.c',
    run: (f, dir) => `gcc "${f}" -o "${dir}/c_out" -lm 2>&1 && "${dir}/c_out"`,
  },
  cpp: {
    ext: '.cpp',
    run: (f, dir) => `g++ "${f}" -o "${dir}/cpp_out" -std=c++20 2>&1 && "${dir}/cpp_out"`,
  },
  'c++': {
    ext: '.cpp',
    run: (f, dir) => `g++ "${f}" -o "${dir}/cpp_out" -std=c++20 2>&1 && "${dir}/cpp_out"`,
  },
  php: {
    ext: '.php',
    run: (f) => `php "${f}"`,
  },
  ruby: {
    ext: '.rb',
    run: (f) => `ruby "${f}"`,
  },
  swift: {
    ext: '.swift',
    run: (f) => `swift "${f}"`,
  },
  kotlin: {
    ext: '.kt',
    run: (f, dir) => `kotlinc "${f}" -include-runtime -d "${dir}/kt_out.jar" 2>&1 && java -jar "${dir}/kt_out.jar"`,
  },
  csharp: {
    ext: '.csx',
    run: (f) => `dotnet script "${f}"`,
  },
  'c#': {
    ext: '.csx',
    run: (f) => `dotnet script "${f}"`,
  },
  javascript: {
    ext: '.js',
    run: (f) => `node "${f}"`,
  },
  typescript: {
    ext: '.ts',
    run: (f) => `npx tsx "${f}"`,
  },
  sql: {
    ext: '.sql',
    run: (f) => `sqlite3 :memory: < "${f}"`,
  },
  shell: {
    ext: '.sh',
    run: (f) => `bash "${f}"`,
  },
  bash: {
    ext: '.sh',
    run: (f) => `bash "${f}"`,
  },
  html: {
    ext: '.html',
    run: () => null, // handled by Sandpack
  },
  react: {
    ext: '.tsx',
    run: () => null, // handled by Sandpack
  },
};

/**
 * POST /execute — Compile and run code in any supported language
 * Body: { code: string, language: string, files?: Record<string, string>, stdin?: string }
 * Returns: { success, stdout, stderr, exitCode, executionTime, language }
 */
router.post('/execute', requireAuth, async (req, res) => {
  const startTime = Date.now();

  try {
    const { code, language, files, stdin } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ success: false, error: 'Code is required' });
    }
    if (!language || typeof language !== 'string') {
      return res.status(400).json({ success: false, error: 'Language is required' });
    }
    if (code.length > 500000) {
      return res.status(400).json({ success: false, error: 'Code too large (max 500KB)' });
    }

    const lang = language.toLowerCase().replace(/\s+/g, '');
    const runner = LANGUAGE_RUNNERS[lang];

    if (!runner) {
      return res.status(400).json({
        success: false,
        error: `Unsupported language: ${language}. Supported: ${Object.keys(LANGUAGE_RUNNERS).join(', ')}`,
      });
    }

    if (!runner.run || runner.run('', '') === null) {
      return res.json({
        success: true,
        stdout: '',
        stderr: 'This language is previewed in-browser via Sandpack.',
        exitCode: 0,
        executionTime: 0,
        language: lang,
      });
    }

    // Create unique sandbox directory
    const sandboxId = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const sandboxDir = join('/tmp', sandboxId);
    mkdirSync(sandboxDir, { recursive: true });

    // Write main file
    const mainFile = join(sandboxDir, `main${runner.ext}`);
    writeFileSync(mainFile, code, 'utf-8');

    // Write additional files if provided (multi-file projects)
    if (files && typeof files === 'object') {
      for (const [filePath, content] of Object.entries(files)) {
        if (typeof content !== 'string') continue;
        const fullPath = join(sandboxDir, filePath);
        const dir = fullPath.substring(0, fullPath.lastIndexOf('/'));
        if (dir) mkdirSync(dir, { recursive: true });
        writeFileSync(fullPath, content, 'utf-8');
      }
    }

    // Build execution command
    const cmd = runner.run(mainFile, sandboxDir);

    // Execute
    const timeout = lang === 'kotlin' || lang === 'java' || lang === 'rust' ? 60000 : 30000;

    const { stdout, stderr } = await execAsync(cmd, {
      timeout,
      maxBuffer: 2 * 1024 * 1024, // 2MB
      cwd: sandboxDir,
      env: {
        ...process.env,
        NODE_ENV: 'sandbox',
        HOME: '/tmp',
        TMPDIR: sandboxDir,
      },
      ...(stdin ? { input: stdin } : {}),
    });

    const executionTime = Date.now() - startTime;

    // Cleanup sandbox (async, don't await)
    execAsync(`rm -rf "${sandboxDir}"`).catch(() => { });

    res.json({
      success: true,
      stdout: (stdout || '').slice(0, 50000),
      stderr: (stderr || '').slice(0, 10000),
      exitCode: 0,
      executionTime,
      language: lang,
    });

  } catch (error) {
    const executionTime = Date.now() - startTime;

    res.json({
      success: false,
      stdout: (error.stdout || '').slice(0, 50000),
      stderr: (error.stderr || error.message || '').slice(0, 10000),
      exitCode: error.code || 1,
      executionTime,
      language: req.body.language || 'unknown',
    });
  }
});

router.post('/exec', requireAuth, async (req, res) => {
  try {
    const { command } = req.body;

    if (!command || typeof command !== 'string') {
      return res.status(400).json({ success: false, error: 'Command is required' });
    }

    // Security: check against blocked patterns
    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(command)) {
        return res.status(403).json({ success: false, error: 'Command blocked for security reasons' });
      }
    }

    // Security: extract base command and check whitelist
    const baseCommand = command.trim().split(/\s+/)[0].replace(/^.*\//, ''); // strip path prefix
    if (!ALLOWED_COMMANDS.includes(baseCommand)) {
      return res.status(403).json({
        success: false,
        error: `Command "${baseCommand}" is not in the allowed list. Allowed: ${ALLOWED_COMMANDS.join(', ')}`
      });
    }

    // Execute with timeout and resource limits
    const { stdout, stderr } = await execAsync(command, {
      timeout: 30000, // 30 second timeout
      maxBuffer: 1024 * 1024, // 1MB max output
      cwd: '/tmp',    // sandboxed working directory
      env: {
        ...process.env,
        NODE_ENV: 'sandbox',
        HOME: '/tmp',
      },
    });

    res.json({
      success: true,
      stdout: stdout.slice(0, 10000), // cap output at 10KB
      stderr: stderr.slice(0, 5000),
      command,
    });

  } catch (error) {
    // Command execution error (non-zero exit code, timeout, etc.)
    res.json({
      success: false,
      stdout: error.stdout?.slice(0, 10000) || '',
      stderr: error.stderr?.slice(0, 5000) || error.message,
      command,
      exitCode: error.code || 1,
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

router.get('/health', (req, res) => {
  res.json({ success: true, service: 'canvas', status: 'operational' });
});

export default router;
