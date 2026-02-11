/**
 * Canvas Templates — AI prompt templates and built-in HTML templates
 * Extracted from CanvasPage.tsx monolith for maintainability
 */

// =============================================================================
// AI PROMPT TEMPLATES (user picks one, AI generates code)
// =============================================================================

export interface AITemplate {
  id: string;
  name: string;
  category: string;
  icon: string;
  prompt: string;
}

export const AI_TEMPLATES: AITemplate[] = [
  {
    id: 't1',
    name: 'SaaS Landing',
    category: 'Landing',
    icon: '🚀',
    prompt:
      'Create a modern SaaS landing page with hero section, features grid, pricing cards, testimonials, and CTA. Use gradient backgrounds and smooth animations.',
  },
  {
    id: 't2',
    name: 'Portfolio',
    category: 'Landing',
    icon: '👨‍💼',
    prompt:
      'Build a creative portfolio website with about section, project gallery with hover effects, skills section, and contact form. Modern dark theme.',
  },
  {
    id: 't3',
    name: 'Analytics Dashboard',
    category: 'Dashboard',
    icon: '📊',
    prompt:
      'Create an analytics dashboard with stats cards, line chart placeholder, bar chart, recent activity list, and sidebar navigation. Dark theme.',
  },
  {
    id: 't4',
    name: 'Admin Panel',
    category: 'Dashboard',
    icon: '⚙️',
    prompt:
      'Build an admin panel with user management table, search/filter, pagination, sidebar menu, and top navbar with notifications.',
  },
  {
    id: 't5',
    name: 'E-commerce Store',
    category: 'E-commerce',
    icon: '🛒',
    prompt:
      'Create an e-commerce product grid with filter sidebar, product cards with hover effects, cart icon, and sorting dropdown.',
  },
  {
    id: 't6',
    name: 'Product Page',
    category: 'E-commerce',
    icon: '📦',
    prompt:
      'Build a product detail page with image gallery, size/color selectors, add to cart button, reviews section, and related products.',
  },
  {
    id: 't7',
    name: 'Login Form',
    category: 'Components',
    icon: '🔐',
    prompt:
      'Create a beautiful login/signup form with social login buttons, input validation styling, and forgot password link. Glassmorphism style.',
  },
  {
    id: 't8',
    name: 'Pricing Table',
    category: 'Components',
    icon: '💎',
    prompt:
      'Build a 3-tier pricing table with feature comparison, popular badge, monthly/yearly toggle, and CTA buttons.',
  },
  {
    id: 't9',
    name: 'Contact Form',
    category: 'Components',
    icon: '✉️',
    prompt:
      'Design a contact form with name, email, subject, message fields, and submit button. Include form validation styling.',
  },
  {
    id: 't10',
    name: 'Blog Layout',
    category: 'Creative',
    icon: '📝',
    prompt:
      'Create a blog homepage with featured post hero, recent articles grid, categories sidebar, and newsletter signup.',
  },
  {
    id: 't11',
    name: 'Event Page',
    category: 'Creative',
    icon: '🎉',
    prompt:
      'Design an event landing page with countdown timer, speaker profiles, schedule timeline, and ticket purchase section.',
  },
  {
    id: 't12',
    name: 'Restaurant',
    category: 'Creative',
    icon: '🍽️',
    prompt:
      'Create a restaurant website with hero image, menu sections, reservation form, gallery, and location map placeholder.',
  },

  // ─────────────────────────────────────────────────────────────
  // PROGRAMMING LANGUAGE TEMPLATES
  // ─────────────────────────────────────────────────────────────
  {
    id: 't13',
    name: 'Python CLI Tool',
    category: 'Python',
    icon: '🐍',
    prompt:
      'Create a Python CLI tool with argparse for argument parsing, colorful terminal output, file I/O operations, and error handling. Include a main.py entry point and a utils.py helper module.',
  },
  {
    id: 't14',
    name: 'Python REST API',
    category: 'Python',
    icon: '🐍',
    prompt:
      'Build a Python REST API using Flask with CRUD endpoints, JSON request/response handling, input validation, error handlers, and a requirements.txt. Include example routes for a resources collection.',
  },
  {
    id: 't15',
    name: 'Go HTTP Server',
    category: 'Go',
    icon: '🐹',
    prompt:
      'Create a Go HTTP server using net/http with route handlers, middleware (logging, CORS), JSON encoding/decoding, and graceful shutdown. Include go.mod and a clean project structure.',
  },
  {
    id: 't16',
    name: 'Go CLI App',
    category: 'Go',
    icon: '🐹',
    prompt:
      'Build a Go command-line application with flag parsing, subcommands, formatted output, file operations, and error handling. Include go.mod and main.go.',
  },
  {
    id: 't17',
    name: 'Java Console App',
    category: 'Java',
    icon: '☕',
    prompt:
      'Create a Java console application with a Main class, user input handling via Scanner, data structures (ArrayList, HashMap), file I/O, and exception handling. Include proper package structure.',
  },
  {
    id: 't18',
    name: 'Java Spring API',
    category: 'Java',
    icon: '☕',
    prompt:
      'Build a Java Spring Boot REST controller with GET/POST/PUT/DELETE endpoints, a service layer, a model class, input validation, and exception handling. Include pom.xml and application.properties.',
  },
  {
    id: 't19',
    name: 'PHP Web App',
    category: 'PHP',
    icon: '🐘',
    prompt:
      'Create a PHP web application with routing, database connection (PDO), CRUD operations, input sanitization, and HTML templates. Include index.php, config.php, and a Database class.',
  },
  {
    id: 't20',
    name: 'Bash Script Suite',
    category: 'Bash',
    icon: '🖥️',
    prompt:
      'Create a bash script suite with a main deploy.sh script, helper functions library (utils.sh), argument parsing with getopts, colored output, error handling, and logging. Include proper shebang lines and make them executable.',
  },
  {
    id: 't21',
    name: 'C Data Structures',
    category: 'C/C++',
    icon: '⚙️',
    prompt:
      'Create a C project implementing linked list and hash map data structures with proper header files, memory management (malloc/free), a Makefile, and a main.c that demonstrates usage with test cases.',
  },
  {
    id: 't22',
    name: 'C++ OOP Project',
    category: 'C/C++',
    icon: '⚙️',
    prompt:
      'Build a C++ project demonstrating OOP: classes with inheritance, polymorphism, templates, smart pointers, and operator overloading. Include header/source file separation, a Makefile, and a main.cpp driver.',
  },
  {
    id: 't23',
    name: 'SQL Database Schema',
    category: 'SQL',
    icon: '🗃️',
    prompt:
      'Design a SQL database schema for an e-commerce system with tables for users, products, orders, order_items, and reviews. Include CREATE TABLE statements, indexes, foreign keys, sample INSERT data, and useful SELECT queries with JOINs.',
  },
  {
    id: 't24',
    name: 'TypeScript Node API',
    category: 'TypeScript',
    icon: '🔷',
    prompt:
      'Create a TypeScript Node.js Express API with typed request/response handlers, interfaces for data models, middleware, error handling, and tsconfig.json. Include package.json with build scripts.',
  },
];

export const AI_TEMPLATE_CATEGORIES = [
  'All',
  ...Array.from(new Set(AI_TEMPLATES.map((t) => t.category))),
];

// =============================================================================
// BUILT-IN HTML TEMPLATES (load instantly, no AI needed)
// =============================================================================

export interface BuiltinTemplate {
  id: string;
  name: string;
  category: string;
  icon: string;
  description: string;
  thumbnail: string;
  code: string;
}

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: 'bt1',
    name: 'Modern Landing Page',
    category: 'Landing',
    icon: '🚀',
    description:
      'A clean, modern landing page with hero, features, and CTA sections.',
    thumbnail: '🌐',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Modern Landing Page</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
    .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .glass { background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); }
  </style>
</head>
<body class="bg-gray-900 text-white">
  <nav class="fixed w-full z-50 glass border-b border-white/10">
    <div class="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
      <div class="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Brand</div>
      <div class="hidden md:flex gap-8">
        <a href="#features" class="hover:text-purple-400 transition">Features</a>
        <a href="#pricing" class="hover:text-purple-400 transition">Pricing</a>
        <a href="#about" class="hover:text-purple-400 transition">About</a>
      </div>
      <button class="gradient-bg px-6 py-2 rounded-full font-medium hover:opacity-90 transition">Get Started</button>
    </div>
  </nav>
  <section class="min-h-screen flex items-center justify-center pt-20 px-6">
    <div class="max-w-4xl text-center">
      <span class="inline-block px-4 py-2 rounded-full bg-purple-500/20 text-purple-300 text-sm font-medium mb-6">New Feature Released</span>
      <h1 class="text-5xl md:text-7xl font-bold mb-6 leading-tight">
        Build Amazing <span class="bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">Products</span> Faster
      </h1>
      <p class="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">The all-in-one platform to design, develop, and deploy your next big idea.</p>
      <div class="flex flex-col sm:flex-row gap-4 justify-center">
        <button class="gradient-bg px-8 py-4 rounded-full font-semibold text-lg hover:opacity-90 transition shadow-lg shadow-purple-500/25">Start Free Trial</button>
        <button class="px-8 py-4 rounded-full font-semibold text-lg border border-white/20 hover:bg-white/5 transition">Watch Demo</button>
      </div>
    </div>
  </section>
  <section id="features" class="py-24 px-6">
    <div class="max-w-7xl mx-auto">
      <div class="text-center mb-16">
        <h2 class="text-4xl font-bold mb-4">Powerful Features</h2>
        <p class="text-gray-400 text-lg">Everything you need to succeed</p>
      </div>
      <div class="grid md:grid-cols-3 gap-8">
        <div class="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/50 transition">
          <div class="w-14 h-14 rounded-xl gradient-bg flex items-center justify-center mb-6 text-2xl">⚡</div>
          <h3 class="text-xl font-semibold mb-3">Lightning Fast</h3>
          <p class="text-gray-400">Optimized performance. Load times under 100ms.</p>
        </div>
        <div class="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/50 transition">
          <div class="w-14 h-14 rounded-xl gradient-bg flex items-center justify-center mb-6 text-2xl">🔒</div>
          <h3 class="text-xl font-semibold mb-3">Secure by Default</h3>
          <p class="text-gray-400">Enterprise-grade security with E2E encryption.</p>
        </div>
        <div class="p-8 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/50 transition">
          <div class="w-14 h-14 rounded-xl gradient-bg flex items-center justify-center mb-6 text-2xl">🎨</div>
          <h3 class="text-xl font-semibold mb-3">Beautiful Design</h3>
          <p class="text-gray-400">Modern, responsive designs on any device.</p>
        </div>
      </div>
    </div>
  </section>
  <section class="py-24 px-6">
    <div class="max-w-4xl mx-auto text-center gradient-bg rounded-3xl p-12">
      <h2 class="text-4xl font-bold mb-4">Ready to Get Started?</h2>
      <p class="text-white/80 text-lg mb-8">Join thousands already building amazing things.</p>
      <button class="bg-white text-purple-600 px-8 py-4 rounded-full font-semibold text-lg hover:bg-gray-100 transition">Start Your Free Trial</button>
    </div>
  </section>
  <footer class="border-t border-white/10 py-12 px-6">
    <div class="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
      <div class="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Brand</div>
      <p class="text-gray-500">© 2024 Brand. All rights reserved.</p>
    </div>
  </footer>
</body>
</html>`,
  },
  {
    id: 'bt2',
    name: 'Dashboard UI',
    category: 'Dashboard',
    icon: '📊',
    description:
      'Analytics dashboard with stats cards, charts placeholder, and sidebar.',
    thumbnail: '📈',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Analytics Dashboard</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>body { font-family: 'Inter', system-ui, sans-serif; }</style>
</head>
<body class="bg-gray-950 text-white min-h-screen">
  <div class="flex">
    <aside class="w-64 min-h-screen bg-gray-900 border-r border-gray-800 p-6 fixed">
      <div class="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent mb-8">Dashboard</div>
      <nav class="space-y-2">
        <a href="#" class="flex items-center gap-3 px-4 py-3 rounded-lg bg-indigo-500/20 text-indigo-400"><span>📊</span> Overview</a>
        <a href="#" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-gray-400"><span>📈</span> Analytics</a>
        <a href="#" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-gray-400"><span>👥</span> Users</a>
        <a href="#" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-gray-400"><span>⚙️</span> Settings</a>
      </nav>
    </aside>
    <main class="ml-64 flex-1 p-8">
      <div class="flex justify-between items-center mb-8">
        <div><h1 class="text-3xl font-bold">Welcome back!</h1><p class="text-gray-500 mt-1">Here is your project overview.</p></div>
      </div>
      <div class="grid grid-cols-4 gap-6 mb-8">
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <span class="text-gray-500">Revenue</span><div class="text-3xl font-bold mt-2">$45,231</div><span class="text-green-400 text-sm">+12.5%</span>
        </div>
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <span class="text-gray-500">Users</span><div class="text-3xl font-bold mt-2">2,345</div><span class="text-green-400 text-sm">+8.2%</span>
        </div>
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <span class="text-gray-500">Conversion</span><div class="text-3xl font-bold mt-2">3.42%</div><span class="text-red-400 text-sm">-2.1%</span>
        </div>
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <span class="text-gray-500">Avg. Session</span><div class="text-3xl font-bold mt-2">4m 32s</div><span class="text-green-400 text-sm">+5.8%</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-6">
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <h3 class="text-lg font-semibold mb-4">Revenue Overview</h3>
          <div class="h-64 flex items-end justify-around gap-2">
            <div class="w-12 bg-indigo-500/50 rounded-t" style="height:40%"></div>
            <div class="w-12 bg-indigo-500/50 rounded-t" style="height:65%"></div>
            <div class="w-12 bg-indigo-500/50 rounded-t" style="height:45%"></div>
            <div class="w-12 bg-indigo-500 rounded-t" style="height:90%"></div>
            <div class="w-12 bg-indigo-500/50 rounded-t" style="height:70%"></div>
          </div>
        </div>
        <div class="p-6 rounded-2xl bg-gray-900 border border-gray-800">
          <h3 class="text-lg font-semibold mb-4">Traffic Sources</h3>
          <div class="space-y-4">
            <div><div class="flex justify-between text-sm mb-2"><span>Direct</span><span class="text-gray-500">45%</span></div><div class="h-2 bg-gray-800 rounded-full"><div class="h-full w-[45%] bg-indigo-500 rounded-full"></div></div></div>
            <div><div class="flex justify-between text-sm mb-2"><span>Organic</span><span class="text-gray-500">32%</span></div><div class="h-2 bg-gray-800 rounded-full"><div class="h-full w-[32%] bg-purple-500 rounded-full"></div></div></div>
            <div><div class="flex justify-between text-sm mb-2"><span>Social</span><span class="text-gray-500">18%</span></div><div class="h-2 bg-gray-800 rounded-full"><div class="h-full w-[18%] bg-pink-500 rounded-full"></div></div></div>
          </div>
        </div>
      </div>
    </main>
  </div>
</body>
</html>`,
  },
  {
    id: 'bt3',
    name: 'E-commerce Product Grid',
    category: 'E-commerce',
    icon: '🛒',
    description: 'Product listing grid with filter sidebar and cart.',
    thumbnail: '🏪',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Product Grid</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>body { font-family: 'Inter', system-ui, sans-serif; }</style>
</head>
<body class="bg-gray-950 text-white min-h-screen">
  <nav class="border-b border-gray-800 px-6 py-4 flex justify-between items-center">
    <span class="text-xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">Shop</span>
    <div class="flex gap-4 items-center">
      <input class="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm placeholder:text-gray-500" placeholder="Search products...">
      <button class="relative p-2 rounded-lg bg-gray-800 hover:bg-gray-700">🛒<span class="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-cyan-500 text-xs flex items-center justify-center">3</span></button>
    </div>
  </nav>
  <div class="max-w-7xl mx-auto px-6 py-8 flex gap-8">
    <aside class="w-56 flex-shrink-0 space-y-6">
      <div><h3 class="font-semibold mb-3">Category</h3>
        <div class="space-y-2 text-sm text-gray-400">
          <label class="flex items-center gap-2"><input type="checkbox" class="rounded"> Electronics</label>
          <label class="flex items-center gap-2"><input type="checkbox" class="rounded"> Clothing</label>
          <label class="flex items-center gap-2"><input type="checkbox" class="rounded"> Accessories</label>
        </div>
      </div>
      <div><h3 class="font-semibold mb-3">Price Range</h3>
        <input type="range" class="w-full" min="0" max="500">
        <div class="flex justify-between text-xs text-gray-500"><span>$0</span><span>$500</span></div>
      </div>
    </aside>
    <div class="flex-1 grid grid-cols-3 gap-6">
      <div class="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden hover:border-cyan-500/50 transition group">
        <div class="aspect-square bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center text-5xl group-hover:scale-105 transition">📱</div>
        <div class="p-4"><h3 class="font-medium">Wireless Earbuds</h3><p class="text-cyan-400 font-bold mt-1">$79.99</p><button class="mt-3 w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 transition text-sm font-medium">Add to Cart</button></div>
      </div>
      <div class="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden hover:border-cyan-500/50 transition group">
        <div class="aspect-square bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center text-5xl group-hover:scale-105 transition">⌚</div>
        <div class="p-4"><h3 class="font-medium">Smart Watch</h3><p class="text-cyan-400 font-bold mt-1">$199.99</p><button class="mt-3 w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 transition text-sm font-medium">Add to Cart</button></div>
      </div>
      <div class="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden hover:border-cyan-500/50 transition group">
        <div class="aspect-square bg-gradient-to-br from-pink-500/20 to-orange-500/20 flex items-center justify-center text-5xl group-hover:scale-105 transition">🎧</div>
        <div class="p-4"><h3 class="font-medium">Headphones</h3><p class="text-cyan-400 font-bold mt-1">$149.99</p><button class="mt-3 w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 transition text-sm font-medium">Add to Cart</button></div>
      </div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: 'bt4',
    name: 'Login / Signup Form',
    category: 'Components',
    icon: '🔐',
    description: 'Glassmorphism auth form with social login.',
    thumbnail: '🔑',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>body { font-family: 'Inter', system-ui, sans-serif; } .glass { background: rgba(255,255,255,0.05); backdrop-filter: blur(20px); }</style>
</head>
<body class="bg-gray-950 text-white min-h-screen flex items-center justify-center">
  <div class="absolute inset-0 overflow-hidden"><div class="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl"></div><div class="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500/20 rounded-full blur-3xl"></div></div>
  <div class="relative glass border border-white/10 rounded-2xl p-8 w-full max-w-md">
    <div class="text-center mb-8">
      <h1 class="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">Welcome Back</h1>
      <p class="text-gray-400 mt-2">Sign in to your account</p>
    </div>
    <div class="space-y-4">
      <div><label class="text-sm text-gray-400 mb-1 block">Email</label><input type="email" class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-cyan-500/50 outline-none transition" placeholder="you@example.com"></div>
      <div><label class="text-sm text-gray-400 mb-1 block">Password</label><input type="password" class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-cyan-500/50 outline-none transition" placeholder="••••••••"></div>
      <div class="flex justify-between items-center text-sm"><label class="flex items-center gap-2 text-gray-400"><input type="checkbox" class="rounded"> Remember me</label><a href="#" class="text-cyan-400 hover:underline">Forgot?</a></div>
      <button class="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 font-semibold hover:opacity-90 transition">Sign In</button>
    </div>
    <div class="my-6 flex items-center gap-4"><div class="flex-1 h-px bg-white/10"></div><span class="text-gray-500 text-sm">or</span><div class="flex-1 h-px bg-white/10"></div></div>
    <div class="grid grid-cols-2 gap-3">
      <button class="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm">Google</button>
      <button class="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm">GitHub</button>
    </div>
    <p class="text-center text-sm text-gray-500 mt-6">No account? <a href="#" class="text-cyan-400 hover:underline">Sign up</a></p>
  </div>
</body>
</html>`,
  },
];

export const BUILTIN_TEMPLATE_CATEGORIES = [
  'All',
  ...Array.from(new Set(BUILTIN_TEMPLATES.map((t) => t.category))),
];
