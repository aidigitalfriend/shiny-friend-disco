/**
 * Canvas App - Type Exports
 * Central export point for all type definitions
 */

// Re-export existing types
export * from './types';

// Export new project types (types/project.ts is the main source)
export * from './types/project';
export * from './types/file';
// Note: types/generation.ts exports are included via project.ts re-exports
// Only export unique items from generation.ts to avoid conflicts
export type { AIProvider, AIModel } from './types/generation';
export { AI_MODELS } from './types/generation';
