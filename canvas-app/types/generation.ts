/**
 * Generation Types
 * Types for AI code generation, prompts, and responses
 */

import { 
  Framework, 
  ProjectFile, 
  PageDefinition, 
  APIRoute, 
  TranslationMap,
  GenerationMode 
} from './project';

// ============================================
// MODEL CONFIGURATION
// ============================================

export type AIProvider = 'anthropic' | 'openai' | 'groq' | 'mistral' | 'xai' | 'gemini' | 'cerebras';

export interface AIModel {
  id: string;
  name: string;
  provider: AIProvider;
  description: string;
  maxTokens: number;
  supportsStreaming: boolean;
  supportsThinking?: boolean;
  costPer1kTokens: number;
  recommended?: boolean;
}

export const AI_MODELS: AIModel[] = [
  {
    id: 'claude-sonnet-4',
    name: 'Code Expert Pro',
    provider: 'anthropic',
    description: 'Best for coding - highly recommended',
    maxTokens: 8192,
    supportsStreaming: true,
    costPer1kTokens: 0.003,
    recommended: true,
  },
  {
    id: 'gpt-4o',
    name: 'Vision Master',
    provider: 'openai',
    description: 'Most capable multimodal model',
    maxTokens: 8192,
    supportsStreaming: true,
    costPer1kTokens: 0.005,
  },
  {
    id: 'grok-2-latest',
    name: 'Creative Studio',
    provider: 'xai',
    description: 'Strong reasoning and coding',
    maxTokens: 8192,
    supportsStreaming: true,
    costPer1kTokens: 0.002,
  },
  {
    id: 'codestral-2501',
    name: 'Master Coder',
    provider: 'mistral',
    description: 'Specialized for code generation',
    maxTokens: 8192,
    supportsStreaming: true,
    costPer1kTokens: 0.001,
  },
  {
    id: 'llama-3.3-70b',
    name: 'Ultra Fast',
    provider: 'groq',
    description: 'Ultra-fast inference',
    maxTokens: 8192,
    supportsStreaming: true,
    costPer1kTokens: 0.0005,
  },
];

// ============================================
// GENERATION REQUEST/RESPONSE
// ============================================

export interface GenerationRequest {
  projectId?: string;
  prompt: string;
  mode: GenerationMode;
  model: string;
  context: GenerationContext;
  options?: GenerationOptions;
}

export interface GenerationContext {
  framework: Framework;
  existingFiles: ProjectFile[];
  currentFile?: ProjectFile;
  selectedCode?: string;
  pages?: PageDefinition[];
  languages?: string[];
  apiRoutes?: APIRoute[];
}

export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  includeTests?: boolean;
  includeComments?: boolean;
  style?: 'minimal' | 'detailed' | 'verbose';
}

export interface GenerationResponse {
  success: boolean;
  files?: ProjectFile[];
  pages?: PageDefinition[];
  apiRoutes?: APIRoute[];
  translations?: TranslationMap;
  message?: string;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// ============================================
// STREAMING TYPES
// ============================================

export interface StreamChunk {
  type: 'content' | 'file' | 'page' | 'error' | 'done';
  content?: string;
  file?: ProjectFile;
  page?: PageDefinition;
  error?: string;
}

export interface StreamProgress {
  stage: 'analyzing' | 'generating' | 'writing' | 'complete';
  message: string;
  progress: number; // 0-100
  currentFile?: string;
}

// ============================================
// PROMPT TEMPLATES
// ============================================

export interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  mode: GenerationMode;
  template: string;
  variables: string[];
}

export const SYSTEM_PROMPTS = {
  base: `You are Nova, an expert full-stack developer and UI/UX designer at One Last AI.
You create production-ready web applications with modern best practices.

## Your Capabilities
- Build complete multi-page web applications
- Generate responsive, accessible UI with Tailwind CSS
- Create RESTful APIs and database schemas
- Implement internationalization (i18n) for multiple languages
- Write clean, typed TypeScript code

## Code Quality Standards
- Use TypeScript with proper types
- Follow React best practices and hooks patterns
- Implement proper error handling
- Write semantic, accessible HTML
- Use modern ES6+ syntax
- Add helpful code comments`,

  singlePage: `## Task: Generate Single Page
Create a complete, functional page component with:
- Responsive design using Tailwind CSS
- Proper TypeScript types
- Smooth animations with CSS transitions
- Accessibility features (ARIA labels, semantic HTML)
- Translation keys for i18n support`,

  multiPage: `## Task: Generate Multi-Page Application
Create a complete application structure with:
- Multiple page components with routing
- Shared layout and navigation
- Consistent design system
- Proper file organization
- Translation support for all text content`,

  addPage: `## Task: Add New Page
Add a new page to the existing project:
- Match the existing design system and styling
- Integrate with existing navigation
- Use existing components where appropriate
- Add proper route configuration
- Include translation keys`,

  modifyCode: `## Task: Modify Existing Code
Update the provided code based on the user's request:
- Preserve existing functionality unless told to change it
- Maintain consistent coding style
- Keep the same file structure
- Update related files if necessary`,

  addFeature: `## Task: Add Feature
Implement the requested feature:
- Integrate seamlessly with existing code
- Add necessary components, hooks, or utilities
- Update types if needed
- Include any required API routes`,

  translate: `## Task: Generate Translations
Create translations for the specified languages:
- Extract all user-facing text
- Generate accurate translations
- Maintain consistent translation keys
- Handle pluralization correctly
- Support RTL languages properly`,

  addApi: `## Task: Generate API Route
Create a RESTful API endpoint:
- Proper HTTP method handling
- Input validation
- Error handling
- TypeScript types for request/response
- Database integration if needed`,

  fullStack: `## Task: Generate Full-Stack Application
Create a complete application with:
- Frontend pages and components
- Backend API routes
- Database schema (Prisma)
- Authentication if needed
- Full i18n support`,
};

// ============================================
// GENERATION UTILITIES
// ============================================

export function buildPrompt(
  mode: GenerationMode,
  userPrompt: string,
  context: GenerationContext
): string {
  let systemPrompt = SYSTEM_PROMPTS.base + '\n\n';
  
  switch (mode) {
    case 'create':
      systemPrompt += context.apiRoutes?.length 
        ? SYSTEM_PROMPTS.fullStack 
        : SYSTEM_PROMPTS.multiPage;
      break;
    case 'add-page':
      systemPrompt += SYSTEM_PROMPTS.addPage;
      break;
    case 'modify':
      systemPrompt += SYSTEM_PROMPTS.modifyCode;
      break;
    case 'add-feature':
      systemPrompt += SYSTEM_PROMPTS.addFeature;
      break;
    case 'translate':
      systemPrompt += SYSTEM_PROMPTS.translate;
      break;
    case 'add-api':
      systemPrompt += SYSTEM_PROMPTS.addApi;
      break;
  }
  
  // Add context
  systemPrompt += `\n\n## Project Context
- Framework: ${context.framework}
- Languages: ${context.languages?.join(', ') || 'en'}
- Existing pages: ${context.pages?.map(p => p.name).join(', ') || 'None'}
- Has API: ${context.apiRoutes?.length ? 'Yes' : 'No'}`;

  if (context.existingFiles.length > 0) {
    systemPrompt += `\n\n## Existing Files (${context.existingFiles.length})`;
    context.existingFiles.slice(0, 10).forEach(f => {
      systemPrompt += `\n- ${f.path}`;
    });
  }

  if (context.currentFile) {
    systemPrompt += `\n\n## Current File: ${context.currentFile.path}
\`\`\`${context.currentFile.language}
${context.currentFile.content}
\`\`\``;
  }

  if (context.selectedCode) {
    systemPrompt += `\n\n## Selected Code
\`\`\`
${context.selectedCode}
\`\`\``;
  }

  return systemPrompt + `\n\n## User Request\n${userPrompt}`;
}

export function parseGeneratedCode(response: string): {
  files: Partial<ProjectFile>[];
  error?: string;
} {
  const files: Partial<ProjectFile>[] = [];
  
  // Match file blocks: ```filepath:src/pages/index.tsx ... ```
  const filePattern = /```(?:filepath:)?([^\n]+)\n([\s\S]*?)```/g;
  let match;
  
  while ((match = filePattern.exec(response)) !== null) {
    const [, pathOrLang, content] = match;
    
    // Check if it's a file path or just a language
    if (pathOrLang.includes('/') || pathOrLang.includes('.')) {
      const path = pathOrLang.trim();
      const name = path.split('/').pop() || path;
      
      files.push({
        path,
        name,
        content: content.trim(),
        isGenerated: true,
        isModified: false,
      });
    }
  }
  
  // If no files found with paths, try to extract single code block
  if (files.length === 0) {
    const singleBlock = /```(?:\w+)?\n([\s\S]*?)```/.exec(response);
    if (singleBlock) {
      files.push({
        content: singleBlock[1].trim(),
        isGenerated: true,
        isModified: false,
      });
    }
  }
  
  return { files };
}

// ============================================
// TEMPLATE PRESETS
// ============================================

export interface AppPreset {
  id: string;
  name: string;
  description: string;
  prompt: string;
  framework: Framework;
  pages: string[];
  features: string[];
  thumbnail?: string;
}

export const APP_PRESETS: AppPreset[] = [
  {
    id: 'saas-landing',
    name: 'SaaS Landing Page',
    description: 'Modern SaaS product landing page with features, pricing, and CTA sections',
    prompt: 'Build a modern SaaS landing page with hero section, features grid, pricing table, testimonials, and footer. Use a professional color scheme with gradients.',
    framework: 'vite-react',
    pages: ['Home', 'Pricing', 'About'],
    features: ['Responsive', 'Animations', 'Dark mode'],
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce Store',
    description: 'Complete online store with product listings, cart, and checkout',
    prompt: 'Create an e-commerce store with product grid, product detail pages, shopping cart, and checkout flow. Include search and filters.',
    framework: 'nextjs',
    pages: ['Home', 'Products', 'Product Detail', 'Cart', 'Checkout'],
    features: ['API Routes', 'Database', 'Auth'],
  },
  {
    id: 'dashboard',
    name: 'Analytics Dashboard',
    description: 'Data visualization dashboard with charts and metrics',
    prompt: 'Build an analytics dashboard with sidebar navigation, stat cards, line/bar/pie charts, and data tables. Dark theme preferred.',
    framework: 'vite-react',
    pages: ['Dashboard', 'Analytics', 'Reports', 'Settings'],
    features: ['Charts', 'Data Tables', 'Responsive'],
  },
  {
    id: 'portfolio',
    name: 'Portfolio Website',
    description: 'Personal portfolio with projects showcase and contact form',
    prompt: 'Create a creative portfolio website with hero, about section, projects gallery with filters, skills, and contact form. Add subtle animations.',
    framework: 'vite-react',
    pages: ['Home', 'Projects', 'About', 'Contact'],
    features: ['Animations', 'Gallery', 'Contact Form'],
  },
  {
    id: 'blog',
    name: 'Blog Platform',
    description: 'Full-featured blog with posts, categories, and comments',
    prompt: 'Build a blog platform with post listings, post detail with markdown support, categories, tags, search, and comments section.',
    framework: 'nextjs',
    pages: ['Home', 'Posts', 'Post Detail', 'Categories', 'About'],
    features: ['Markdown', 'API', 'Search'],
  },
];
