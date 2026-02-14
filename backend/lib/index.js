/**
 * Backend Lib Index – Exports shared utilities for both routes and canvas-app
 * 
 * Usage from canvas-app:
 *   import { prisma, validateInput, canvasTools } from '../../backend/lib/index.js'
 */

// Core utilities
export { default as prisma, prisma as db } from './prisma.js';
export { default as cache, rateLimiters } from './cache.js';
export * from './validation-utils.js';
export { validators } from './validation.js';

// Authentication
export { requireAuth, optionalAuth, requireAdmin, verifyRequestAsync } from './auth-middleware.js';

// Analytics & Tracking  
export { default as analyticsTracker } from './analytics-tracker.js';
export { default as trackingMiddleware } from './tracking-middleware.js';

// Canvas-specific tools
export { default as canvasToolDefinitions } from './canvas-tool-definitions.js';
export { default as canvasToolExecutor } from './canvas-tool-executor.js';

// Tool execution services
export { default as toolDefinitions } from './tool-definitions.js';
export { default as agentToolsService } from './agent-tools-service.js';

// Agent services
export { default as agentMemoryService } from './agent-memory-service.js';
export { default as aiCanvasProvider } from './ai-canvas-provider.js';

// Processing services
export { default as imageProcessingService } from './image-processing-service.js';
export { default as videoProcessingService } from './video-processing-service.js';
export { default as archiveProcessingService } from './archive-processing-service.js';

// Database helper
export { default as dbHelper } from './db.js';
