/**
 * File System Types
 * Types for file tree, file operations, and editor state
 */

import { FileLanguage, ProjectFile } from './project';

// ============================================
// FILE TREE TYPES
// ============================================

export type FileNodeType = 'file' | 'folder';

export interface FileTreeNode {
  id: string;
  name: string;
  path: string;
  type: FileNodeType;
  language?: FileLanguage;
  children?: FileTreeNode[];
  isExpanded?: boolean;
  isSelected?: boolean;
  isRenaming?: boolean;
  depth: number;
}

export interface FileTreeState {
  nodes: FileTreeNode[];
  selectedId: string | null;
  expandedIds: Set<string>;
  searchQuery: string;
  filteredNodes: FileTreeNode[];
}

// ============================================
// FILE OPERATIONS
// ============================================

export type FileOperation = 
  | { type: 'create'; path: string; content?: string; isFolder?: boolean }
  | { type: 'update'; id: string; content: string }
  | { type: 'rename'; id: string; newName: string }
  | { type: 'move'; id: string; newPath: string }
  | { type: 'delete'; id: string }
  | { type: 'duplicate'; id: string };

export interface FileOperationResult {
  success: boolean;
  file?: ProjectFile;
  error?: string;
}

// ============================================
// EDITOR TYPES
// ============================================

export interface EditorTab {
  id: string;
  fileId: string;
  fileName: string;
  filePath: string;
  language: FileLanguage;
  isDirty: boolean;
  isPinned: boolean;
}

export interface EditorCursor {
  line: number;
  column: number;
}

export interface EditorSelection {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

export interface EditorViewState {
  scrollTop: number;
  scrollLeft: number;
  cursor: EditorCursor;
  selection?: EditorSelection;
}

export interface EditorConfig {
  theme: 'vs-dark' | 'vs-light' | 'hc-black';
  fontSize: number;
  tabSize: number;
  wordWrap: 'on' | 'off' | 'wordWrapColumn';
  minimap: boolean;
  lineNumbers: boolean;
  formatOnSave: boolean;
  autoSave: boolean;
  autoSaveDelay: number;
}

// ============================================
// FILE ICONS
// ============================================

export const FILE_ICONS: Record<string, string> = {
  // TypeScript/JavaScript
  ts: '📘',
  tsx: '⚛️',
  js: '📒',
  jsx: '⚛️',
  
  // Styles
  css: '🎨',
  scss: '🎨',
  less: '🎨',
  
  // Data/Config
  json: '📋',
  yaml: '📋',
  yml: '📋',
  toml: '📋',
  
  // Markup
  html: '🌐',
  md: '📝',
  mdx: '📝',
  
  // Images
  png: '🖼️',
  jpg: '🖼️',
  jpeg: '🖼️',
  gif: '🖼️',
  svg: '🎨',
  ico: '🖼️',
  
  // Python
  py: '🐍',
  
  // Database
  prisma: '💾',
  sql: '💾',
  
  // Config files
  env: '🔒',
  gitignore: '📁',
  dockerignore: '🐳',
  dockerfile: '🐳',
  
  // Default
  default: '📄',
};

export const FOLDER_ICONS: Record<string, string> = {
  src: '📦',
  pages: '📑',
  components: '🧩',
  hooks: '🪝',
  utils: '🔧',
  lib: '📚',
  api: '🔌',
  styles: '🎨',
  assets: '🖼️',
  public: '🌍',
  locales: '🌐',
  types: '📘',
  tests: '🧪',
  node_modules: '📦',
  prisma: '💾',
  default: '📁',
};

// ============================================
// FILE LANGUAGE DETECTION
// ============================================

export const FILE_EXTENSIONS: Record<string, FileLanguage> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  css: 'css',
  scss: 'css',
  less: 'css',
  html: 'html',
  htm: 'html',
  json: 'json',
  py: 'python',
  md: 'markdown',
  mdx: 'markdown',
  prisma: 'prisma',
};

export function getFileLanguage(filename: string): FileLanguage {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return FILE_EXTENSIONS[ext] || 'typescript';
}

export function getFileIcon(filename: string, isFolder: boolean = false): string {
  if (isFolder) {
    const folderName = filename.toLowerCase();
    return FOLDER_ICONS[folderName] || FOLDER_ICONS.default;
  }
  
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return FILE_ICONS[ext] || FILE_ICONS.default;
}

// ============================================
// FILE TEMPLATES
// ============================================

export interface FileTemplate {
  name: string;
  extension: string;
  language: FileLanguage;
  defaultContent: string;
}

export const FILE_TEMPLATES: Record<string, FileTemplate> = {
  component: {
    name: 'React Component',
    extension: '.tsx',
    language: 'typescript',
    defaultContent: `import React from 'react';

interface Props {
  // Add props here
}

export default function ComponentName({ }: Props) {
  return (
    <div>
      {/* Component content */}
    </div>
  );
}
`,
  },
  page: {
    name: 'Page Component',
    extension: '.tsx',
    language: 'typescript',
    defaultContent: `import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

export default function PageName() {
  const { t } = useTranslation();
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold">{t('page.title')}</h1>
      {/* Page content */}
    </div>
  );
}
`,
  },
  hook: {
    name: 'React Hook',
    extension: '.ts',
    language: 'typescript',
    defaultContent: `import { useState, useEffect } from 'react';

export function useHookName() {
  const [state, setState] = useState(null);
  
  useEffect(() => {
    // Effect logic
  }, []);
  
  return { state };
}
`,
  },
  api: {
    name: 'API Route',
    extension: '.ts',
    language: 'typescript',
    defaultContent: `import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === 'GET') {
    // Handle GET
    res.status(200).json({ success: true });
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}
`,
  },
  translation: {
    name: 'Translation File',
    extension: '.json',
    language: 'json',
    defaultContent: `{
  "nav": {
    "home": "Home",
    "about": "About",
    "contact": "Contact"
  },
  "common": {
    "submit": "Submit",
    "cancel": "Cancel",
    "save": "Save"
  }
}
`,
  },
  css: {
    name: 'CSS Styles',
    extension: '.css',
    language: 'css',
    defaultContent: `/* Styles */
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}
`,
  },
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Convert flat file list to tree structure
 */
export function filesToTree(files: ProjectFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  const pathMap = new Map<string, FileTreeNode>();
  
  // Sort files by path to ensure parents are created first
  const sortedFiles = [...files].sort((a, b) => a.path.localeCompare(b.path));
  
  for (const file of sortedFiles) {
    const parts = file.path.split('/');
    let currentPath = '';
    let currentLevel = root;
    
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      
      let node = pathMap.get(currentPath);
      
      if (!node) {
        node = {
          id: isLast ? file.id : `folder-${currentPath}`,
          name: part,
          path: currentPath,
          type: isLast ? 'file' : 'folder',
          language: isLast ? file.language : undefined,
          children: isLast ? undefined : [],
          depth: i,
        };
        
        pathMap.set(currentPath, node);
        currentLevel.push(node);
      }
      
      if (!isLast && node.children) {
        currentLevel = node.children;
      }
    }
  }
  
  return root;
}

/**
 * Find a node in the tree by ID
 */
export function findNodeById(nodes: FileTreeNode[], id: string): FileTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Get all file paths in a folder
 */
export function getFilesInFolder(nodes: FileTreeNode[], folderPath: string): string[] {
  const files: string[] = [];
  
  function traverse(nodeList: FileTreeNode[]) {
    for (const node of nodeList) {
      if (node.path.startsWith(folderPath)) {
        if (node.type === 'file') {
          files.push(node.path);
        }
        if (node.children) {
          traverse(node.children);
        }
      }
    }
  }
  
  traverse(nodes);
  return files;
}
