/**
 * Canvas Project Types
 * Core type definitions for the AI App Builder
 */

// ============================================
// PROJECT TYPES
// ============================================

export type Framework = 'vite-react' | 'nextjs' | 'html' | 'express' | 'fastapi';
export type ProjectStatus = 'draft' | 'building' | 'deployed' | 'error';
export type FileLanguage = 'typescript' | 'javascript' | 'css' | 'html' | 'json' | 'python' | 'markdown' | 'prisma';

export interface CanvasProject {
  id: string;
  userId: string;
  name: string;
  description: string;
  
  // Framework & Structure
  framework: Framework;
  files: ProjectFile[];
  
  // Multi-page
  pages: PageDefinition[];
  routes: RouteConfig[];
  
  // i18n
  languages: string[];
  defaultLanguage: string;
  translations: Record<string, Record<string, string>>;
  
  // Backend
  hasBackend: boolean;
  apiRoutes: APIRoute[];
  database?: DatabaseConfig;
  
  // Deployment
  deployment?: DeploymentConfig;
  subdomain?: string;
  deploymentUrl?: string;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  
  // Build info
  lastBuildId?: string;
  lastBuildStatus?: 'pending' | 'building' | 'success' | 'failed';
}

export interface ProjectFile {
  id: string;
  path: string;                 // 'src/pages/index.tsx'
  name: string;                 // 'index.tsx'
  content: string;
  language: FileLanguage;
  isGenerated: boolean;
  isModified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PageDefinition {
  id: string;
  name: string;                 // 'Home', 'About', 'Contact'
  route: string;                // '/', '/about', '/contact'
  filePath: string;             // 'src/pages/index.tsx'
  title: string;                // Page title for SEO
  description?: string;         // Meta description
  components: string[];         // Component file paths used
  hasI18n: boolean;
  isDynamic: boolean;           // Has [id] or [slug]
  dynamicParam?: string;        // 'id', 'slug'
}

export interface RouteConfig {
  path: string;
  pageId: string;
  layout?: string;              // Layout component to use
  middleware?: string[];        // Middleware functions
  isProtected: boolean;         // Requires auth
}

// ============================================
// API & BACKEND TYPES
// ============================================

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface APIRoute {
  id: string;
  method: HTTPMethod;
  path: string;                 // '/api/products'
  handler: string;              // Generated handler code
  description: string;
  requestBody?: SchemaDefinition;
  responseBody?: SchemaDefinition;
  auth: boolean;
  rateLimit?: number;           // Requests per minute
}

export interface DatabaseConfig {
  provider: 'postgresql' | 'mysql' | 'sqlite' | 'mongodb';
  schema: string;               // Prisma schema content
  models: ModelDefinition[];
}

export interface ModelDefinition {
  name: string;
  fields: FieldDefinition[];
  relations: RelationDefinition[];
}

export interface FieldDefinition {
  name: string;
  type: string;
  isRequired: boolean;
  isUnique: boolean;
  isId: boolean;
  default?: string;
}

export interface RelationDefinition {
  name: string;
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  model: string;
  foreignKey?: string;
}

export interface SchemaDefinition {
  type: 'object' | 'array' | 'string' | 'number' | 'boolean';
  properties?: Record<string, SchemaDefinition>;
  items?: SchemaDefinition;
  required?: string[];
}

// ============================================
// DEPLOYMENT TYPES
// ============================================

export type DeploymentType = 'static' | 'container' | 'serverless';
export type DeploymentStatus = 'pending' | 'deploying' | 'live' | 'failed' | 'stopped';

export interface DeploymentConfig {
  type: DeploymentType;
  subdomain: string;
  url: string;
  status: DeploymentStatus;
  createdAt: string;
  updatedAt: string;
  
  // Container specific
  containerImage?: string;
  containerPort?: number;
  
  // Environment
  envVars?: Record<string, string>;
  
  // SSL
  sslEnabled: boolean;
  sslExpiresAt?: string;
}

export interface BuildConfig {
  id: string;
  projectId: string;
  version: number;
  status: 'pending' | 'building' | 'success' | 'failed';
  logs: string[];
  duration?: number;            // seconds
  artifactUrl?: string;
  containerImage?: string;
  createdAt: string;
  completedAt?: string;
}

// ============================================
// i18n TYPES
// ============================================

export interface I18nConfig {
  defaultLocale: string;
  locales: string[];
  fallbackLocale: string;
  translations: TranslationMap;
}

export type TranslationMap = Record<string, Record<string, string>>;

export interface TranslationKey {
  key: string;                  // 'nav.home'
  defaultValue: string;         // 'Home'
  description?: string;         // Context for translators
  translations: Record<string, string>;
}

// ============================================
// UI STATE TYPES
// ============================================

export interface EditorState {
  openFiles: string[];          // File IDs currently open
  activeFileId: string | null;
  unsavedChanges: Set<string>;  // File IDs with unsaved changes
  cursorPositions: Record<string, { line: number; column: number }>;
}

export interface PreviewState {
  mode: 'desktop' | 'tablet' | 'mobile';
  currentRoute: string;
  currentLocale: string;
  isLoading: boolean;
  error?: string;
}

export interface BuilderState {
  project: CanvasProject | null;
  editor: EditorState;
  preview: PreviewState;
  isGenerating: boolean;
  isSaving: boolean;
  isBuilding: boolean;
  isDeploying: boolean;
}

// ============================================
// TEMPLATE TYPES
// ============================================

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  category: 'landing' | 'ecommerce' | 'dashboard' | 'blog' | 'portfolio' | 'saas';
  framework: Framework;
  thumbnail: string;
  files: Omit<ProjectFile, 'id' | 'createdAt' | 'updatedAt'>[];
  pages: Omit<PageDefinition, 'id'>[];
  features: string[];
}

export interface PageTemplate {
  id: string;
  name: string;
  description: string;
  category: 'home' | 'about' | 'contact' | 'products' | 'pricing' | 'blog' | 'auth';
  code: string;
  components: string[];
  hasI18n: boolean;
}

// ============================================
// GENERATION TYPES
// ============================================

export type GenerationMode = 'create' | 'modify' | 'add-page' | 'add-feature' | 'translate' | 'add-api';

export interface GenerationRequest {
  projectId: string;
  prompt: string;
  mode: GenerationMode;
  context: GenerationContext;
  options?: GenerationOptions;
}

export interface GenerationContext {
  existingFiles: ProjectFile[];
  framework: Framework;
  languages: string[];
  currentPage?: string;
  selectedCode?: string;
}

export interface GenerationOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  includeTests?: boolean;
  includeComments?: boolean;
}

export interface GenerationResponse {
  success: boolean;
  files: ProjectFile[];
  pages?: PageDefinition[];
  apiRoutes?: APIRoute[];
  translations?: TranslationMap;
  message?: string;
  error?: string;
}
