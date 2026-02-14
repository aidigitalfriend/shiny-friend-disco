/**
 * Backend Services Index – Centralized exports for all services
 * 
 * Used by:
 *   - Canvas-app (UI layer)
 *   - API routes (backend/routes/*.js)
 *   - Other services (cross-service communication)
 * 
 * Usage:
 *   import { buildService, videoEditorService, orchestrator } from '../../backend/services/index.js'
 *   OR
 *   import buildService from '../../backend/services/buildService.js' (direct import)
 */

// ──────────────────────────────────────────────────────────────
// CORE ORCHESTRATION
// ──────────────────────────────────────────────────────────────
export { default as orchestrator } from './orchestrator.js';
export { default as agentCollectionHub } from './agentCollectionHub.js';

// ──────────────────────────────────────────────────────────────
// CANVAS IDE SERVICES
// ──────────────────────────────────────────────────────────────
export { default as buildService } from './buildService.js';
export { default as terminalService } from './terminalService.js';
export { default as editorBridge } from './editorBridge.js';
export { default as deploymentService } from './deploymentService.js';
export { default as projectBundler } from './projectBundler.js';
export { default as gitService } from './gitService.js';

// ──────────────────────────────────────────────────────────────
// VIDEO & MEDIA
// ──────────────────────────────────────────────────────────────
export { default as videoEditorService } from './videoEditorService.js';
export { default as videoGenerationService } from './video-generation-service.js';
export { default as mediaService } from './media-service.js';
export { default as speechService } from './speechService.js';

// ──────────────────────────────────────────────────────────────
// DATABASE & STORAGE
// ──────────────────────────────────────────────────────────────
export { default as databaseService } from './databaseService.js';
export { default as canvasFileManager } from './canvas-file-manager.js';
export { default as canvasS3FilesService } from './canvasS3FilesService.js';
export { default as assetService } from './assetService.js';
export { default as sandboxService } from './sandboxService.js';

// ──────────────────────────────────────────────────────────────
// AI & LLM SERVICES
// ──────────────────────────────────────────────────────────────
export { default as aiProviderService } from './aiProviderService.js';
export { default as aiServices } from './aiServices.js';
export { default as langgraphService } from './langgraph-service.js';
export { default as langchainService } from './langchain-service.js';
export { default as ragEngine } from './rag-engine.js';

// ──────────────────────────────────────────────────────────────
// CANVAS APPS & MONITORING
// ──────────────────────────────────────────────────────────────
export { default as canvasAppsService } from './canvasAppsService.js';
export { default as monitoringService } from './monitoringService.js';

// ──────────────────────────────────────────────────────────────
// AGENTS (SPECIALIZED AI WORKERS)
// ──────────────────────────────────────────────────────────────
export { default as codeGenerationAgent } from './code-generation-agent.js';
export { default as refactorAgent } from './refactor-agent.js';
export { default as debugAgent } from './debug-agent.js';
export { default as testAgent } from './test-agent.js';
export { default as buildAgent } from './build-agent.js';
export { default as deployAgent } from './deploy-agent.js';
export { default as documentationAgent } from './documentation-agent.js';
export { default as filesystemAgent } from './filesystem-agent.js';
export { default as uiAgent } from './ui-agent.js';

// ──────────────────────────────────────────────────────────────
// UTILITIES & INFRASTRUCTURE
// ──────────────────────────────────────────────────────────────
export { default as codeExecutionService } from './code-execution-service.js';
export { default as sandboxLoader } from './sandbox-loader.js';
export { default as agentService } from './agentService.js';
export { default as permissionSystem } from './permission-system.js';
export { default as pluginSdk } from './plugin-sdk.js';
export { default as emailService } from './email.js';
export { default as subscriptionCron } from './subscription-cron.js';
