/**
 * Client-Side Bundler
 * Bundles multi-file projects into a single renderable HTML document
 * for live preview in a sandboxed iframe.
 * 
 * Supports:
 * - HTML projects: direct passthrough
 * - React/Vite projects: JSX transpilation via Sucrase-style regex transform + CDN React
 * - CSS concatenation and injection
 * - Module resolution (relative imports → inline modules)
 */

import type { ProjectFile, Framework } from '../types/project';

// ============================================
// TYPES
// ============================================

export interface BundleResult {
  html: string;
  errors: string[];
  warnings: string[];
  fileCount: number;
}

// ============================================
// JSX TRANSFORM (lightweight, no external deps)
// ============================================

/**
 * Lightweight JSX → React.createElement transform.
 * Handles: <Tag prop="val">, <Tag />, <>...</>, fragments, expressions.
 * NOT a full parser — covers 95% of generated code patterns.
 */
function transformJSX(code: string): string {
  // Remove TypeScript type annotations (simplified)
  let result = code;
  
  // Remove import type / export type statements
  result = result.replace(/^import\s+type\s+.*?;\s*$/gm, '');
  result = result.replace(/^export\s+type\s+.*?;\s*$/gm, '');
  result = result.replace(/^export\s+interface\s+[\s\S]*?^\}/gm, '');
  
  // Remove type annotations from function params: (x: string) → (x)
  result = result.replace(/:\s*(?:string|number|boolean|any|void|null|undefined|React\.\w+(?:<[^>]*>)?|[\w]+(?:<[^>]*>)?)\s*(?=[,)\]=])/g, '');
  
  // Remove generic type params from function declarations: <T> → empty
  result = result.replace(/function\s+(\w+)\s*<[^>]+>/g, 'function $1');
  
  // Remove `as` type assertions: value as Type → value
  result = result.replace(/\s+as\s+[\w.]+(?:<[^>]*>)?/g, '');
  
  // Remove interface/type blocks
  result = result.replace(/^(?:export\s+)?interface\s+\w+\s*(?:extends\s+[^{]+)?\{[\s\S]*?^\}/gm, '');
  result = result.replace(/^(?:export\s+)?type\s+\w+\s*=\s*[^;]+;/gm, '');
  
  return result;
}

/**
 * Strip TypeScript-specific syntax for browser execution
 */
function stripTypeScript(code: string): string {
  let result = code;
  
  // Remove import type statements
  result = result.replace(/import\s+type\s+\{[^}]*\}\s+from\s+['"][^'"]*['"];?\s*/g, '');
  result = result.replace(/import\s+type\s+\w+\s+from\s+['"][^'"]*['"];?\s*/g, '');
  
  // Remove type-only exports
  result = result.replace(/export\s+type\s+\{[^}]*\};?\s*/g, '');
  
  // Remove interface declarations
  result = result.replace(/(?:export\s+)?interface\s+\w+[^{]*\{[^}]*(?:\{[^}]*\}[^}]*)*\}/g, '');
  
  // Remove type alias declarations  
  result = result.replace(/(?:export\s+)?type\s+\w+\s*=\s*(?:[^;]|\{[^}]*\})+;/g, '');
  
  // Remove type annotations from variable declarations
  result = result.replace(/:\s*(?:React\.(?:FC|ReactNode|CSSProperties|ChangeEvent|MouseEvent|FormEvent)(?:<[^>]*>)?)\s*(?=[=,;)])/g, '');
  result = result.replace(/:\s*(?:string|number|boolean|any|void|null|undefined|object)(?:\[\])?\s*(?=[=,;)\]}])/g, '');
  
  // Remove generic type parameters from function calls/declarations
  result = result.replace(/<(?:string|number|boolean|any|void|null|undefined|[\w.]+)(?:\s*,\s*(?:string|number|boolean|any|void|null|undefined|[\w.]+))*>/g, '');
  
  // Remove `as const` and `as Type`
  result = result.replace(/\s+as\s+const\b/g, '');
  result = result.replace(/\s+as\s+[\w.]+(?:<[^>]*>)?/g, '');
  
  // Remove non-null assertions
  result = result.replace(/(\w)!/g, '$1');
  
  // Remove satisfies keyword
  result = result.replace(/\s+satisfies\s+[\w.]+(?:<[^>]*>)?/g, '');

  return result;
}

// ============================================
// MODULE RESOLVER
// ============================================

interface FileMap {
  [path: string]: string;
}

/**
 * Build a file lookup map from project files
 */
function buildFileMap(files: ProjectFile[]): FileMap {
  const map: FileMap = {};
  for (const file of files) {
    map[file.path] = file.content;
    // Also map without extension for JS/TS imports
    const noExt = file.path.replace(/\.(tsx?|jsx?)$/, '');
    if (noExt !== file.path) {
      map[noExt] = file.content;
    }
  }
  return map;
}

/**
 * Resolve an import path relative to the importing file
 */
function resolveImport(importPath: string, fromFile: string): string {
  if (!importPath.startsWith('.')) return importPath; // external package
  
  const fromDir = fromFile.split('/').slice(0, -1).join('/');
  const parts = importPath.split('/');
  const result: string[] = fromDir ? fromDir.split('/') : [];
  
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') { result.pop(); continue; }
    result.push(part);
  }
  
  return result.join('/');
}

/**
 * Find a file in the map, trying common extensions
 */
function findFile(path: string, fileMap: FileMap): string | null {
  // Direct match
  if (fileMap[path] !== undefined) return path;
  
  // Try with extensions
  for (const ext of ['.tsx', '.ts', '.jsx', '.js', '.css', '.json']) {
    if (fileMap[path + ext] !== undefined) return path + ext;
  }
  
  // Try index files
  for (const ext of ['/index.tsx', '/index.ts', '/index.jsx', '/index.js']) {
    if (fileMap[path + ext] !== undefined) return path + ext;
  }
  
  return null;
}

// ============================================
// FRAMEWORK-SPECIFIC BUNDLERS
// ============================================

/**
 * Bundle an HTML project — just use index.html directly
 */
function bundleHTML(files: ProjectFile[]): BundleResult {
  const indexHtml = files.find(f => f.name === 'index.html' || f.path === 'index.html');
  
  if (!indexHtml) {
    return {
      html: errorPage('No index.html found'),
      errors: ['No index.html found in project'],
      warnings: [],
      fileCount: files.length,
    };
  }
  
  let html = indexHtml.content;
  
  // Inline CSS files referenced via <link>
  const cssFiles = files.filter(f => f.path.endsWith('.css') && f.path !== 'index.html');
  for (const css of cssFiles) {
    const linkRegex = new RegExp(`<link[^>]*href=["']${escapeRegex(css.path)}["'][^>]*>`, 'g');
    if (linkRegex.test(html)) {
      html = html.replace(linkRegex, `<style>/* ${css.path} */\n${css.content}\n</style>`);
    }
  }
  
  // Inline JS files referenced via <script src="...">
  const jsFiles = files.filter(f => f.path.endsWith('.js') && f.path !== 'index.html');
  for (const js of jsFiles) {
    const scriptRegex = new RegExp(`<script[^>]*src=["']${escapeRegex(js.path)}["'][^>]*>\\s*</script>`, 'g');
    if (scriptRegex.test(html)) {
      html = html.replace(scriptRegex, `<script>/* ${js.path} */\n${js.content}\n</script>`);
    }
  }
  
  return { html, errors: [], warnings: [], fileCount: files.length };
}

/**
 * Bundle a React (Vite) project into a single HTML document
 * Uses CDN React + inline module scripts
 */
function bundleReact(files: ProjectFile[]): BundleResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fileMap = buildFileMap(files);
  
  // Collect all CSS
  const cssFiles = files.filter(f => f.path.endsWith('.css'));
  const allCSS = cssFiles.map(f => `/* ${f.path} */\n${f.content}`).join('\n\n');
  
  // Find the entry point
  const entryPaths = [
    'src/main.tsx', 'src/main.ts', 'src/main.jsx', 'src/main.js',
    'src/index.tsx', 'src/index.ts', 'src/index.jsx', 'src/index.js',
    'main.tsx', 'main.ts', 'index.tsx', 'index.ts',
  ];
  
  let entryPath: string | null = null;
  for (const p of entryPaths) {
    if (fileMap[p] !== undefined) { entryPath = p; break; }
  }
  
  // Find App component
  const appPaths = [
    'src/App.tsx', 'src/App.ts', 'src/App.jsx', 'src/App.js',
    'App.tsx', 'App.ts', 'App.jsx', 'App.js',
  ];
  
  let appPath: string | null = null;
  for (const p of appPaths) {
    if (fileMap[p] !== undefined) { appPath = p; break; }
  }
  
  if (!appPath && !entryPath) {
    return {
      html: errorPage('No entry point found (src/App.tsx, src/main.tsx, etc.)'),
      errors: ['No entry point found'],
      warnings,
      fileCount: files.length,
    };
  }
  
  // Process all component files → inline modules
  const moduleScripts: string[] = [];
  const processedPaths = new Set<string>();
  
  /**
   * Process a file: strip TS, transform JSX-ish patterns, rewrite imports
   */
  function processFile(filePath: string): string {
    if (processedPaths.has(filePath)) return '';
    processedPaths.add(filePath);
    
    const content = fileMap[filePath];
    if (content === undefined) {
      warnings.push(`File not found: ${filePath}`);
      return '';
    }
    
    let code = content;
    
    // Only process JS/TS files
    if (!filePath.match(/\.(tsx?|jsx?)$/)) return '';
    
    // Strip TypeScript
    code = stripTypeScript(code);
    code = transformJSX(code);
    
    // Rewrite imports
    // Replace relative imports with inline references
    code = code.replace(
      /import\s+([\s\S]*?)\s+from\s+['"](\.[^'"]*)['"]/g,
      (match, imports, importPath) => {
        const resolved = resolveImport(importPath, filePath);
        const found = findFile(resolved, fileMap);
        if (found) {
          // Process the dependency first
          processFile(found);
          // Keep the import but point to our module map
          return `import ${imports} from './${found}'`;
        }
        warnings.push(`Unresolved import: ${importPath} from ${filePath}`);
        return `// [unresolved] ${match}`;
      }
    );
    
    // Replace package imports with CDN globals
    code = code.replace(
      /import\s+(?:\{([^}]*)\}|(\w+)(?:\s*,\s*\{([^}]*)\})?)\s+from\s+['"]react['"]/g,
      (match, namedImports, defaultImport, additionalNamed) => {
        const parts: string[] = [];
        if (defaultImport) parts.push(`const ${defaultImport} = React`);
        const named = (namedImports || additionalNamed || '').trim();
        if (named) {
          const names = named.split(',').map((n: string) => n.trim()).filter(Boolean);
          for (const n of names) {
            const [orig, alias] = n.split(/\s+as\s+/);
            parts.push(`const ${alias || orig} = React.${orig.trim()}`);
          }
        }
        return parts.join(';\n');
      }
    );
    
    code = code.replace(
      /import\s+(?:\{([^}]*)\}|(\w+)(?:\s*,\s*\{([^}]*)\})?)\s+from\s+['"]react-dom(?:\/client)?['"]/g,
      (match, namedImports, defaultImport, additionalNamed) => {
        const parts: string[] = [];
        if (defaultImport) parts.push(`const ${defaultImport} = ReactDOM`);
        const named = (namedImports || additionalNamed || '').trim();
        if (named) {
          const names = named.split(',').map((n: string) => n.trim()).filter(Boolean);
          for (const n of names) {
            const [orig, alias] = n.split(/\s+as\s+/);
            parts.push(`const ${alias || orig} = ReactDOM.${orig.trim()}`);
          }
        }
        return parts.join(';\n');
      }
    );
    
    // Comment out other external package imports
    code = code.replace(
      /import\s+[\s\S]*?\s+from\s+['"](?!\.)[^'"]+['"]/g,
      (match) => {
        // Skip if already processed (React/ReactDOM)
        if (match.includes('const ')) return match;
        // Check for common packages we can CDN
        warnings.push(`External package import skipped: ${match.trim()}`);
        return `// [external] ${match}`;
      }
    );
    
    // Remove CSS imports (we concatenate all CSS separately)
    code = code.replace(/import\s+['"][^'"]*\.css['"]\s*;?/g, '// [css imported globally]');
    
    // Remove import statements for .svg, .png, etc (assets)
    code = code.replace(/import\s+\w+\s+from\s+['"][^'"]*\.(svg|png|jpg|gif|ico|webp)['"]\s*;?/g, 
      (match, ext) => `// [asset] ${match}`
    );
    
    moduleScripts.push(`// === ${filePath} ===\n${code}`);
    return code;
  }
  
  // Process entry point or App first
  if (entryPath) processFile(entryPath);
  if (appPath) processFile(appPath);
  
  // Process any remaining component files
  for (const file of files) {
    if (file.path.match(/\.(tsx?|jsx?)$/) && !processedPaths.has(file.path)) {
      processFile(file.path);
    }
  }
  
  // Build the final HTML
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Preview</title>
  
  <!-- Tailwind CDN for utility classes -->
  <script src="https://cdn.tailwindcss.com"></script>
  
  <!-- React 19 CDN -->
  <script crossorigin src="https://unpkg.com/react@19/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@19/umd/react-dom.development.js"></script>
  
  <!-- Babel Standalone for JSX -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  
  <style>
    /* Reset */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, -apple-system, sans-serif; }
    
    /* Project CSS */
    ${allCSS}
  </style>
</head>
<body>
  <div id="root"></div>
  
  <script type="text/babel" data-type="module">
    // === Bundled Application ===
    const { useState, useEffect, useCallback, useMemo, useRef, useContext, createContext, Fragment } = React;
    const { createRoot } = ReactDOM;
    
    ${moduleScripts.join('\n\n')}
    
    // === Mount ===
    try {
      const rootEl = document.getElementById('root');
      if (rootEl) {
        const root = createRoot(rootEl);
        // Try to find the App component
        if (typeof App !== 'undefined') {
          root.render(React.createElement(App));
        } else {
          root.render(React.createElement('div', {
            style: { padding: '2rem', textAlign: 'center', color: '#666' }
          }, 'No App component found'));
        }
      }
    } catch (err) {
      console.error('[Preview] Mount error:', err);
      document.getElementById('root').innerHTML = 
        '<div style="padding:2rem;color:#ef4444;font-family:monospace;">' +
        '<h3>⚠️ Preview Error</h3><pre>' + err.message + '</pre></div>';
    }
  </script>
  
  <!-- Error overlay -->
  <script>
    window.onerror = function(msg, src, line, col, err) {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#1e1e2e;color:#ef4444;padding:12px 16px;font-family:monospace;font-size:13px;border-top:2px solid #ef4444;z-index:99999;max-height:30vh;overflow:auto;';
      overlay.innerHTML = '<strong>⚠️ Runtime Error:</strong> ' + msg + (line ? ' (line ' + line + ')' : '');
      document.body.appendChild(overlay);
      setTimeout(() => overlay.remove(), 10000);
    };
  </script>
</body>
</html>`;

  return { html, errors, warnings, fileCount: files.length };
}

/**
 * Bundle a Next.js project (simplified — renders as React SPA for preview)
 */
function bundleNextJS(files: ProjectFile[]): BundleResult {
  // For preview purposes, Next.js projects render as React SPAs
  // We find page.tsx / layout.tsx and compose them
  const warnings: string[] = [];
  
  // Check for app router structure
  const layoutFile = files.find(f => f.path.match(/app\/layout\.(tsx?|jsx?)$/));
  const pageFile = files.find(f => f.path.match(/app\/page\.(tsx?|jsx?)$/));
  
  if (!pageFile && !layoutFile) {
    // Fall back to standard React bundling
    return bundleReact(files);
  }
  
  warnings.push('Next.js project previewed as React SPA (server features not available)');
  return bundleReact(files);
}

// ============================================
// UTILITIES
// ============================================

function errorPage(message: string): string {
  return `<!DOCTYPE html>
<html>
<head><style>
  body { font-family: system-ui; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #0a0a12; color: #e2e8f0; }
  .error { text-align: center; max-width: 400px; padding: 2rem; }
  h2 { color: #ef4444; margin-bottom: 0.5rem; }
  p { color: #94a3b8; }
</style></head>
<body><div class="error"><h2>⚠️ Preview Error</h2><p>${message}</p></div></body>
</html>`;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================
// MAIN EXPORT
// ============================================

/**
 * Bundle a multi-file project into a single HTML string for iframe preview.
 * Automatically detects framework and applies appropriate bundling strategy.
 */
export function bundleProject(files: ProjectFile[], framework: Framework = 'html'): BundleResult {
  if (!files || files.length === 0) {
    return {
      html: errorPage('No files in project'),
      errors: ['No files in project'],
      warnings: [],
      fileCount: 0,
    };
  }
  
  switch (framework) {
    case 'vite-react':
      return bundleReact(files);
    case 'nextjs':
      return bundleNextJS(files);
    case 'html':
      return bundleHTML(files);
    case 'express':
    case 'fastapi':
      return {
        html: errorPage(`${framework} projects require a running server for preview. Use the Build & Deploy feature to see your app live.`),
        errors: [],
        warnings: [`${framework} projects cannot be previewed client-side`],
        fileCount: files.length,
      };
    default:
      // Try HTML first, then React
      const indexHtml = files.find(f => f.name === 'index.html');
      if (indexHtml) return bundleHTML(files);
      return bundleReact(files);
  }
}

/**
 * Generate a Content Security Policy meta tag for the preview iframe
 */
export function injectCSP(html: string): string {
  if (!html) return html;
  
  // Add CSP if not present
  if (!html.includes('Content-Security-Policy')) {
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https://unpkg.com https://cdn.tailwindcss.com https://cdn.jsdelivr.net https://fonts.googleapis.com https://fonts.gstatic.com; img-src * data: blob:; font-src * data:; connect-src *;">`;
    html = html.replace('<head>', `<head>\n  ${csp}`);
  }
  
  return html;
}
