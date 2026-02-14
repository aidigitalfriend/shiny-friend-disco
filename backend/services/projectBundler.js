/**
 * Canvas Studio Project Bundler
 * 
 * Transforms canvas projects into deployable multi-page project structures.
 * Handles HTML extraction, CSS/JS separation, multi-page routing,
 * and generates proper package.json, config files for various frameworks.
 */

import {
  ProjectPage,
  ProjectAsset,
  MultiPageProject,
  BuildError,
} from '../types';

// ==================== HTML PARSING UTILITIES ====================

/**
 * Extract pages from a multi-page HTML structure
 */
export function extractPages(files: Record): ProjectPage[] {
  const pages: ProjectPage[] = [];
  
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith('.html') || path.endsWith('.htm')) {
      const title = extractTitle(content) || pathToTitle(path);
      const pagePath = htmlFileToRoute(path);
      
      pages.push({
        path,
        title,
        fileName: path.startsWith('/') ? path.slice(1) ,
        content,
      });
    }
  }
  
  if (pages.length === 0) {
    pages.push({
      path: '/',
      title: 'Home',
      fileName: 'index.html',
      content: files['/index.html'] || files[Object.keys(files)[0]] || '',
    });
  }
  
  return pages;
}

/**
 * Extract CSS and JS assets from files
 */
export function extractAssets(files: Record): ProjectAsset[] {
  const assets: ProjectAsset[] = [];
  
  for (const [path, content] of Object.entries(files)) {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    
    if (path.endsWith('.css') || path.endsWith('.scss') || path.endsWith('.sass')) {
      assets.push({ path, content, type: 'css' });
    } else if (path.endsWith('.js') || path.endsWith('.jsx') || path.endsWith('.ts') || path.endsWith('.tsx')) {
      assets.push({ path, content, type: 'js' });
    } else if (path.endsWith('.json') && !path.includes('package.json')) {
      assets.push({ path, content, type: 'json' });
    } else if (!path.endsWith('.html') && !path.endsWith('.htm')) {
      assets.push({ path, content, type: 'other' });
    }
  }
  
  return assets;
}

function extractTitle(html): string | null {
  const match = html.match(/]*>(.*?)/i);
  return match ? match[1].trim() : null;
}

function pathToTitle(path) {
  const name = path.split('/').pop()?.replace(/\.(html|htm)$/i, '') || 'Page';
  return name.charAt(0).toUpperCase() + name.slice(1).replace(/[-_]/g, ' ');
}

function htmlFileToRoute(filePath) {
  let route = filePath
    .replace(/^\//, '')
    .replace(/\.(html|htm)$/i, '')
    .replace(/index$/, '');
  
  if (!route || route === '') return '/';
  return '/' + route;
}

// ==================== PROJECT BUNDLING ====================

/**
 * Bundle project files into a deployable multi-page project
 */
export function bundleProject(
  files: Record,
  projectName,
  framework: MultiPageProject['framework'] = 'static',
): MultiPageProject {
  const pages = extractPages(files);
  const assets = extractAssets(files);
  
  const project: MultiPageProject = {
    name,
    framework,
    pages,
    assets,
    entryFile: 'index.html',
  };
  
  project.packageJson = generatePackageJson(projectName, framework, files);
  project.configFiles = generateConfigFiles(framework, pages);
  
  return project;
}

/**
 * Convert a bundled project back to a flat file map for deployment
 */
export function projectToFiles(project): Record {
  const files: Record = {};
  
  for (const page of project.pages) {
    files[page.fileName] = page.content;
  }
  
  for (const asset of project.assets) {
    files[asset.path] = asset.content;
  }
  
  if (project.packageJson) {
    files['package.json'] = JSON.stringify(project.packageJson, null, 2);
  }
  
  if (project.configFiles) {
    for (const [path, content] of Object.entries(project.configFiles)) {
      files[path] = content;
    }
  }
  
  return files;
}

// ==================== MULTI-PAGE NAVIGATION ====================

/**
 * Inject navigation between pages into HTML files
 */
export function injectNavigation(
  pages,
  activePagePath,
) {
  if (pages.length  {
    const isActive = p.path === activePagePath;
    return `${p.title}`;
  }).join('\n          ');
  
  return `
    
      📄 Pages
      ${links}
    `;
}

/**
 * Add navigation bar to all pages in the project
 */
export function addNavigationToPages(pages): ProjectPage[] {
  if (pages.length  {
    const nav = injectNavigation(pages, page.path);
    let content = page.content;
    
    const bodyMatch = content.match(/]*>/i);
    if (bodyMatch) {
      const insertPos = content.indexOf(bodyMatch[0]) + bodyMatch[0].length;
      content = content.slice(0, insertPos) + '\n' + nav + '\n' + content.slice(insertPos);
    }
    
    return { ...page, content };
  });
}

// ==================== PACKAGE.JSON GENERATION ====================

function generatePackageJson(
  name,
  framework: MultiPageProject['framework'],
  files: Record,
): Record {
  const safeName = name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
  
  const base: Record = {
    name,
    version: '1.0.0',
    description: `${name} - Built with Maula.AI Canvas Studio`,
    private,
  };
  
  switch (framework) {
    case 'static':
      base.scripts = { start: 'npx serve .' };
      break;
    case 'vite':
      base.scripts = { dev: 'vite', build: 'vite build', preview: 'vite preview' };
      base.devDependencies = { vite: '^5.4.0' };
      if (Object.keys(files).some(f => f.endsWith('.ts') || f.endsWith('.tsx'))) {
        (base.devDependencies).typescript = '~5.6.0';
      }
      break;
    case 'react':
      base.scripts = { dev: 'vite', build: 'vite build', preview: 'vite preview' };
      base.dependencies = { react: '^18.3.0', 'react-dom': '^18.3.0' };
      base.devDependencies = { vite: '^5.4.0', '@vitejs/plugin-react': '^4.3.0' };
      break;
    case 'vue':
      base.scripts = { dev: 'vite', build: 'vite build', preview: 'vite preview' };
      base.dependencies = { vue: '^3.5.0' };
      base.devDependencies = { vite: '^5.4.0', '@vitejs/plugin-vue': '^5.1.0' };
      break;
    case 'nextjs':
      base.scripts = { dev: 'next dev', build: 'next build', start: 'next start' };
      base.dependencies = { next: '^14.2.0', react: '^18.3.0', 'react-dom': '^18.3.0' };
      break;
    case 'astro':
      base.scripts = { dev: 'astro dev', build: 'astro build', preview: 'astro preview' };
      base.dependencies = { astro: '^4.0.0' };
      break;
  }
  
  return base;
}

// ==================== CONFIG FILE GENERATION ====================

function generateConfigFiles(
  framework: MultiPageProject['framework'],
  pages,
): Record {
  const configs: Record = {};
  
  switch (framework) {
    case 'vite': {
      const inputs = pages.map(p => `    '${p.path === '/' ? 'main' : p.path.slice(1)}': '${p.fileName}'`).join(',\n');
      configs['vite.config.js'] = `import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
${inputs}
      }
    }
  }
});`;
      break;
    }
    case 'react': {
      configs['vite.config.js'] = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});`;
      break;
    }
  }
  
  return configs;
}

// ==================== BUILD VALIDATION ====================

/**
 * Validate project files for common build errors
 */
export function validateProject(files: Record): BuildError[] {
  const errors: BuildError[] = [];
  
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith('.html')) {
      if (!content.includes(' 50) {
        errors.push({
          file,
          message: 'HTML file missing  or  tag',
          severity: 'warning',
          fixable,
          suggestedFix: `${content}`,
        });
      }
      
      const openTags = (content.match(/]*(?/gi) || []).length;
      const closeTags = (content.match(//gi) || []).length;
      if (Math.abs(openTags - closeTags) > 5) {
        errors.push({
          file,
          message: `Potentially unclosed HTML tags (${openTags} open, ${closeTags} close)`,
          severity: 'warning',
          fixable,
        });
      }
    }
    
    if (path.endsWith('.js') || path.endsWith('.ts')) {
      const imports = content.match(/import\s+.*?\s+from\s+['"](.+?)['"]/g) || [];
      for (const imp of imports) {
        const moduleMatch = imp.match(/from\s+['"](.+?)['"]/);
        if (moduleMatch) {
          const modulePath = moduleMatch[1];
          if (modulePath.startsWith('./') || modulePath.startsWith('../')) {
            const resolvedPath = resolvePath(path, modulePath);
            if (!files[resolvedPath] && !files[resolvedPath + '.js'] && !files[resolvedPath + '.ts']) {
              errors.push({
                file,
                message: `Import not found: ${modulePath}`,
                severity: 'error',
                fixable,
              });
            }
          }
        }
      }
    }
  }
  
  return errors;
}

function resolvePath(from, relativePath) {
  const fromDir = from.split('/').slice(0, -1).join('/');
  const parts = [...fromDir.split('/'), ...relativePath.split('/')];
  const resolved: string[] = [];
  
  for (const part of parts) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  
  return '/' + resolved.join('/');
}

// ==================== FRAMEWORK DETECTION ====================

export function detectFramework(files: Record): MultiPageProject['framework'] {
  const fileNames = Object.keys(files);
  const allContent = Object.values(files).join('\n');
  
  if (allContent.includes('import React') || allContent.includes('from "react"') || allContent.includes("from 'react'") ||
      fileNames.some(f => f.endsWith('.jsx') || f.endsWith('.tsx'))) {
    if (allContent.includes('next/') || fileNames.some(f => f.includes('next.config'))) {
      return 'nextjs';
    }
    return 'react';
  }
  
  if (allContent.includes('from "vue"') || allContent.includes("from 'vue'") ||
      fileNames.some(f => f.endsWith('.vue'))) {
    return 'vue';
  }
  
  if (fileNames.some(f => f.endsWith('.astro')) || allContent.includes('from "astro"')) {
    return 'astro';
  }
  
  if (fileNames.some(f => f.includes('vite.config'))) {
    return 'vite';
  }
  
  return 'static';
}

// ==================== EXPORTS ====================

const projectBundler = {
  extractPages,
  extractAssets,
  bundleProject,
  projectToFiles,
  injectNavigation,
  addNavigationToPages,
  validateProject,
  detectFramework,
};

export default projectBundler;
