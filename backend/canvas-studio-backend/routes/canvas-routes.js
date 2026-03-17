/**
 * CANVAS GENERATION API ROUTES
 * Endpoints for AI-powered canvas content generation
 * Supports: OpenAI, Anthropic, Groq, Cerebras, Mistral, xAI, Gemini
 *
 * NEW: /agent-stream endpoint uses real LLM tool calling (no regex parsing)
 *   Backend defines tools → LLM decides → Backend executes → results sent back
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';
import {
  CANVAS_TOOLS,
  CANVAS_SYSTEM_PROMPT,
  getCanvasToolsForOpenAI,
  getCanvasToolsForAnthropic,
  getCanvasToolsForPanel,
  getCanvasToolsForPanelOpenAI,
} from '../lib/canvas-tool-definitions.js';
import {
  executeCanvasTool,
  cleanupSandbox,
  isBlockedCommand,
  execCommand,
  writeFilesToSandbox,
  readFilesFromSandbox,
  truncateOutput,
} from '../lib/canvas-tool-executor.js';
import { requireAuth, optionalAuth } from '../lib/auth-middleware.js';
import { requireAnyCanvasPlan } from '../lib/plan-middleware.js';
import { getSource } from '../lib/source-utils.js';
import { orchestrateMultiAgent, getAvailableWorkers } from '../lib/canvas-orchestrator.js';
import prisma from '../lib/prisma.js';
import { jobQueue, JOB_TYPES } from '../lib/job-queue.js';
import { randomUUID } from 'crypto';
import os from 'os';
import path from 'path';
import { promises as fs } from 'fs';

const router = express.Router();

// Lazy initialization of AI clients
let openaiClient = null;
let anthropicClient = null;
let groqClient = null;
let cerebrasClient = null;
let mistralClient = null;
let xaiClient = null;
let geminiClient = null;

function getOpenAIClient() {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

function getAnthropicClient() {
  if (!anthropicClient && process.env.ANTHROPIC_API_KEY) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

function getGroqClient() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

function getCerebrasClient() {
  if (!cerebrasClient && process.env.CEREBRAS_API_KEY) {
    cerebrasClient = new OpenAI({
      apiKey: process.env.CEREBRAS_API_KEY,
      baseURL: 'https://api.cerebras.ai/v1',
    });
  }
  return cerebrasClient;
}

function getMistralClient() {
  if (!mistralClient && process.env.MISTRAL_API_KEY) {
    mistralClient = new OpenAI({
      apiKey: process.env.MISTRAL_API_KEY,
      baseURL: 'https://api.mistral.ai/v1',
    });
  }
  return mistralClient;
}

function getXAIClient() {
  if (!xaiClient && process.env.XAI_API_KEY) {
    xaiClient = new OpenAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: 'https://api.x.ai/v1',
    });
  }
  return xaiClient;
}

function getGeminiClient() {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return geminiClient;
}

/**
 * POST /api/canvas/agent-stream
 * ═══════════════════════════════════════════════════════════════════
 * NEW: Canvas agent with real LLM tool calling.
 *
 * Flow:
 *   1. Frontend sends user message + current project files
 *   2. Backend sends to LLM with CANVAS_TOOLS (Anthropic tool_use / OpenAI functions)
 *   3. LLM decides which tools to call
 *   4. Backend executes tools via canvas-tool-executor
 *   5. Results fed back to LLM for next round (tool calling loop)
 *   6. All events streamed to frontend via SSE
 *
 * SSE Event Types:
 *   { token: string }           — streaming text chunk
 *   { tool_start: { name, input } }  — tool execution starting
 *   { tool_result: { name, result } } — tool execution completed
 *   { files: [...] }            — updated project files after tool execution
 *   { framework: string }      — framework changed
 *   { done: true, files: [...] } — stream complete with final file state
 *   { error: string }          — error occurred
 * ═══════════════════════════════════════════════════════════════════
 */
router.post(
  '/agent-stream',
  requireAuth,
  requireAnyCanvasPlan,
  // Normalize provider to lowercase before validation
  (req, _res, next) => {
    if (req.body?.provider) req.body.provider = req.body.provider.toLowerCase();
    next();
  },
  [
    body('prompt')
      .isLength({ min: 1, max: 10000 })
      .withMessage('Prompt must be 1-10000 characters'),
    body('provider')
      .isIn([
        'openai',
        'anthropic',
        'groq',
        'cerebras',
        'mistral',
        'xai',
        'gemini',
      ])
      .withMessage('Invalid provider'),
    body('modelId').exists().withMessage('Model ID is required'),
    body('files').optional().isArray(),
    body('framework').optional().isString(),
  ],
  async (req, res) => {
    let sandboxDir = null;

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res
          .status(400)
          .json({
            success: false,
            error: 'Validation failed',
            details: errors.array(),
          });
      }

      const {
        prompt,
        provider,
        modelId,
        files: projectFiles = [],
        framework = 'html',
        editorContext,
        history = [],
        agentMode,
        panel = null,
      } = req.body;

      // Resolve panel-scoped tools once; falls back to full set if panel unknown
      const panelAnthropicTools = getCanvasToolsForPanel(panel || 'workspace');
      const panelOpenAITools    = getCanvasToolsForPanelOpenAI(panel || 'workspace');

      const userId = req.userId;
      const projectId = req.body.projectId || null;
      const source = getSource(req) || req.body.source || null;

      console.log(
        `[CanvasAgent] Streaming with ${provider}/${modelId}: "${prompt.substring(0, 80)}..."`
      );
      console.log(
        `[CanvasAgent] Project: ${projectFiles.length} files, framework: ${framework}`
      );

      // ── SSE setup ──
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

      // ── Build system prompt with project context ──
      let systemPrompt = CANVAS_SYSTEM_PROMPT;

      if (editorContext) {
        systemPrompt += '\n\n## Current Editor Context';
        if (editorContext.activeFile) {
          systemPrompt += `\nActive file: ${editorContext.activeFile.path} (${editorContext.activeFile.language})`;
        }
        if (editorContext.cursor) {
          systemPrompt += `\nCursor at line ${editorContext.cursor.line}`;
        }
        if (editorContext.selection?.text) {
          systemPrompt += `\nSelected text: "${editorContext.selection.text.substring(0, 300)}"`;
        }
        if (editorContext.errors?.length > 0) {
          systemPrompt += `\nBuild errors:\n${editorContext.errors.map((e) => `  - ${e.file}: ${e.message}`).join('\n')}`;
        }
      }

      if (agentMode) {
        const MODES = {
          plan: '\n\n## Mode: Planning\nFocus on architecture. Break down tasks into steps before coding.',
          code: '\n\n## Mode: Coding\nProduce complete, working code. Separate HTML/CSS/JS when appropriate.',
          review:
            '\n\n## Mode: Review\nReview existing code for bugs, accessibility, and best practices. Use canvas_file_read first.',
          debug:
            '\n\n## Mode: Debug\nFind and fix bugs. Use canvas_file_read and canvas_search_files to diagnose, then canvas_file_edit to fix.',
        };
        systemPrompt += MODES[agentMode] || '';
      }

      // Include current file listing so LLM knows what exists
      if (projectFiles.length > 0) {
        systemPrompt += `\n\n## Current Project Files (${projectFiles.length} files)`;
        for (const f of projectFiles) {
          systemPrompt += `\n- ${f.path} (${(f.content || '').length} bytes, ${f.language || 'unknown'})`;
        }
      }

      // ── Build conversation messages ──
      const conversationMessages = [];

      // Add recent history
      if (history.length > 0) {
        const recent = history.slice(-6); // Last 6 messages
        for (const msg of recent) {
          if (msg.role === 'user' || msg.role === 'assistant') {
            conversationMessages.push({
              role: msg.role,
              content: msg.content || msg.text || '',
            });
          }
        }
      }

      // Add current prompt
      conversationMessages.push({ role: 'user', content: prompt });

      // ── Provider Cascade — same as agent chat ──
      // If one provider fails, try the next one automatically
      const PROVIDER_CASCADE = [
        { name: 'mistral', model: 'mistral-large-latest' },   // #1
        { name: 'xai', model: 'grok-3-mini' },               // #2
        { name: 'openai', model: 'gpt-4o' },                  // #3
        { name: 'gemini', model: 'gemini-2.0-flash' },        // #4
        { name: 'cerebras', model: 'llama3.1-8b' },           // #5
        { name: 'groq', model: 'llama-3.3-70b-versatile' },   // #6
      ];

      // Start with requested provider, then cascade
      let cascadeOrder = [...PROVIDER_CASCADE];
      const requestedIndex = cascadeOrder.findIndex(p => p.name === provider);
      if (requestedIndex > 0) {
        // Move requested provider to front
        const [requested] = cascadeOrder.splice(requestedIndex, 1);
        cascadeOrder.unshift(requested);
      }

      // ── Run the tool calling loop ──
      let currentFiles = [...projectFiles];
      let currentFramework = framework;
      const MAX_TOOL_ROUNDS = 10;
      let totalToolCalls = 0;
      let activeProvider = provider;
      let activeModel = modelId === 'auto' ? cascadeOrder[0].model : modelId;

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        let streamResult;
        let lastError = null;

        // Try each provider in cascade until one succeeds
        for (const providerConfig of cascadeOrder) {
          const currentProvider = providerConfig.name;
          const currentModel = providerConfig.model;
          const isAnthropic = currentProvider === 'anthropic';
          const isGemini = currentProvider === 'gemini';

          try {
            if (isAnthropic) {
              streamResult = await streamAnthropicWithTools(
                currentModel,
                systemPrompt,
                conversationMessages,
                send,
                panelAnthropicTools
              );
            } else if (isGemini) {
              streamResult = await streamGeminiFallback(
                currentModel,
                systemPrompt,
                conversationMessages,
                send
              );
            } else {
              // OpenAI-compatible providers (openai, groq, cerebras, mistral, xai)
              streamResult = await streamOpenAIWithTools(
                currentProvider,
                currentModel,
                systemPrompt,
                conversationMessages,
                send,
                panelOpenAITools
              );
            }
            // Success! Update active provider and break cascade
            activeProvider = currentProvider;
            activeModel = currentModel;
            lastError = null;
            break;
          } catch (streamErr) {
            console.warn(
              `[CanvasAgent] ${currentProvider} failed, trying next:`,
              streamErr.message
            );
            lastError = streamErr;
            // Continue to next provider in cascade
          }
        }

        // If ALL providers failed, report error
        if (lastError) {
          console.error(
            `[CanvasAgent] All providers failed on round ${round}:`,
            lastError
          );
          send({ error: `All providers failed: ${lastError.message}` });
          break;
        }

        // No tool calls → response is complete
        if (!streamResult.toolCalls || streamResult.toolCalls.length === 0) {
          break;
        }

        // ═══════════════════════════════════════════════════════════
        // EXECUTE TOOL CALLS — Backend handles actual execution
        // ═══════════════════════════════════════════════════════════
        console.log(
          `[CanvasAgent] Round ${round}: ${streamResult.toolCalls.length} tool call(s)`
        );

        const executionContext = {
          files: currentFiles,
          framework: currentFramework,
          projectId: projectId || 'temp',
          userId: userId || 'anonymous',
          sandboxDir,
        };

        if (activeProvider === 'anthropic') {
          // Anthropic format: assistant content blocks + user tool_result
          const assistantContent = [];
          if (streamResult.text) {
            assistantContent.push({ type: 'text', text: streamResult.text });
          }
          for (const tc of streamResult.toolCalls) {
            assistantContent.push({
              type: 'tool_use',
              id: tc.id,
              name: tc.name,
              input: tc.input,
            });
          }
          conversationMessages.push({
            role: 'assistant',
            content: assistantContent,
          });

          const toolResults = [];
          for (const tc of streamResult.toolCalls) {
            send({ tool_start: { name: tc.name, input: tc.input } });
            console.log(
              `[CanvasAgent] Executing ${tc.name}:`,
              JSON.stringify(tc.input).substring(0, 200)
            );

            const execResult = await executeCanvasTool(
              tc.name,
              tc.input,
              executionContext
            );
            totalToolCalls++;

            // Update state from execution
            currentFiles = execResult.files || currentFiles;
            if (execResult.sandboxDir) sandboxDir = execResult.sandboxDir;
            if (execResult.frameworkChanged)
              currentFramework = execResult.frameworkChanged;

            const resultContent = JSON.stringify(execResult.result, null, 2);
            toolResults.push({
              type: 'tool_result',
              tool_use_id: tc.id,
              content:
                resultContent.length > 10000
                  ? resultContent.substring(0, 10000) + '\n... [truncated]'
                  : resultContent,
            });

            send({ tool_result: { name: tc.name, result: execResult.result } });

            // Send updated files after file-modifying tool calls
            if (
              tc.name.startsWith('canvas_file_') ||
              tc.name === 'canvas_terminal_run' ||
              tc.name === 'canvas_project_add_dependency' ||
              tc.name === 'canvas_project_set_env'
            ) {
              send({ files: currentFiles });
            }
            if (execResult.frameworkChanged) {
              send({ framework: currentFramework });
            }
          }
          conversationMessages.push({ role: 'user', content: toolResults });
        } else {
          // OpenAI format: assistant with tool_calls + tool role messages
          const assistantMsg = {
            role: 'assistant',
            content: streamResult.text || null,
            tool_calls: streamResult.toolCalls.map((tc) => ({
              id: tc.id,
              type: 'function',
              function: { name: tc.name, arguments: JSON.stringify(tc.input) },
            })),
          };
          conversationMessages.push(assistantMsg);

          for (const tc of streamResult.toolCalls) {
            send({ tool_start: { name: tc.name, input: tc.input } });
            console.log(
              `[CanvasAgent] Executing ${tc.name}:`,
              JSON.stringify(tc.input).substring(0, 200)
            );

            const execResult = await executeCanvasTool(
              tc.name,
              tc.input,
              executionContext
            );
            totalToolCalls++;

            currentFiles = execResult.files || currentFiles;
            if (execResult.sandboxDir) sandboxDir = execResult.sandboxDir;
            if (execResult.frameworkChanged)
              currentFramework = execResult.frameworkChanged;

            const resultContent = JSON.stringify(execResult.result, null, 2);
            conversationMessages.push({
              role: 'tool',
              tool_call_id: tc.id,
              content:
                resultContent.length > 10000
                  ? resultContent.substring(0, 10000) + '\n... [truncated]'
                  : resultContent,
            });

            send({ tool_result: { name: tc.name, result: execResult.result } });

            if (
              tc.name.startsWith('canvas_file_') ||
              tc.name === 'canvas_terminal_run' ||
              tc.name === 'canvas_project_add_dependency' ||
              tc.name === 'canvas_project_set_env'
            ) {
              send({ files: currentFiles });
            }
            if (execResult.frameworkChanged) {
              send({ framework: currentFramework });
            }
          }
        }
      }

      // ── Done ──
      send({
        done: true,
        files: currentFiles,
        framework: currentFramework,
        totalToolCalls,
      });
      res.end();

      // ── Persist agent stream results to DB (table-level isolation) ──
      // canvas-build → canvasBuildProject table (simple: files + chatHistory + metadata)
      // canvas-app   → canvasProject table      (full: files + pages + framework + builds etc.)
      try {
        if (userId && source) {
          const isBuild = source === 'canvas-build';
          const chatEntry = [
            { role: 'user', content: prompt, timestamp: new Date().toISOString() },
            { role: 'assistant', content: `[${totalToolCalls} tool calls completed]`, timestamp: new Date().toISOString() },
          ];

          if (projectId) {
            if (isBuild) {
              // canvas-build: update in canvas_build_projects
              const existing = await prisma.canvasBuildProject.findUnique({ where: { id: projectId } });
              if (existing && existing.userId === userId) {
                await prisma.canvasBuildProject.update({
                  where: { id: projectId },
                  data: {
                    files: currentFiles || [],
                    chatHistory: [...(Array.isArray(existing.chatHistory) ? existing.chatHistory : []), ...chatEntry].slice(-100),
                  },
                });
                console.log(`[CanvasAgent] Auto-saved to canvas-build project ${projectId}`);
              }
            } else {
              // canvas-app: update in canvas_projects
              const existing = await prisma.canvasProject.findUnique({ where: { id: projectId } });
              if (existing && existing.userId === userId) {
                await prisma.canvasProject.update({
                  where: { id: projectId },
                  data: {
                    files: currentFiles || [],
                    framework: currentFramework || 'html',
                    pages: [...(Array.isArray(existing.pages) ? existing.pages : []), ...chatEntry].slice(-100),
                  },
                });
                console.log(`[CanvasAgent] Auto-saved to canvas-app project ${projectId}`);
              }
            }
          } else if (currentFiles.length > 0) {
            if (isBuild) {
              // canvas-build: create in canvas_build_projects
              const newProject = await prisma.canvasBuildProject.create({
                data: {
                  userId,
                  name: prompt.substring(0, 100) || 'Untitled Project',
                  description: prompt.substring(0, 500),
                  files: currentFiles,
                  chatHistory: chatEntry,
                },
              });
              console.log(`[CanvasAgent] Auto-created canvas-build project ${newProject.id}`);
              try { res.write(`data: ${JSON.stringify({ projectId: newProject.id })}\n\n`); } catch { /* stream closed */ }
            } else {
              // canvas-app: create in canvas_projects
              const newProject = await prisma.canvasProject.create({
                data: {
                  userId,
                  name: prompt.substring(0, 100) || 'Untitled Project',
                  description: prompt.substring(0, 500),
                  files: currentFiles,
                  framework: currentFramework || 'html',
                  pages: chatEntry,
                },
              });
              console.log(`[CanvasAgent] Auto-created canvas-app project ${newProject.id}`);
              try { res.write(`data: ${JSON.stringify({ projectId: newProject.id })}\n\n`); } catch { /* stream closed */ }
            }
          }
        }
      } catch (persistErr) {
        console.warn('[CanvasAgent] Auto-save failed (non-blocking):', persistErr.message);
      }

      // Cleanup sandbox after response is sent
      if (sandboxDir) {
        cleanupSandbox(sandboxDir).catch(() => {});
      }
    } catch (error) {
      console.error('[CanvasAgent] Error:', error);
      try {
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
      } catch {
        /* already closed */
      }
      if (sandboxDir) cleanupSandbox(sandboxDir).catch(() => {});
    }
  }
);

// ═══════════════════════════════════════════════════════════════════
// MULTI-AGENT ORCHESTRATION ENDPOINT
// ═══════════════════════════════════════════════════════════════════

/**
 * POST /api/canvas/orchestrate-stream
 * ═══════════════════════════════════════════════════════════════════
 * Multi-Agent Orchestration: Manager (Claude) + parallel workers.
 *
 * Same SSE protocol as /agent-stream PLUS:
 *   { manager_token }   — Manager's conversational text
 *   { worker_status }   — Worker lifecycle events
 *
 * Used by canvas-app and canvas-build when multi-agent mode is ON.
 * ═══════════════════════════════════════════════════════════════════
 */
router.post(
  '/orchestrate-stream',
  requireAuth,
  requireAnyCanvasPlan,
  [
    body('prompt')
      .isLength({ min: 1, max: 10000 })
      .withMessage('Prompt must be 1-10000 characters'),
  ],
  async (req, res) => {
    let sandboxDir = null;

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: errors.array(),
        });
      }

      const {
        prompt,
        files: projectFiles = [],
        framework = 'html',
        editorContext,
        history = [],
        agentMode,
      } = req.body;

      const userId = req.userId;
      const projectId = req.body.projectId || null;
      const source = getSource(req) || req.body.source || null;

      console.log(
        `[Orchestrator] Multi-agent stream: "${prompt.substring(0, 80)}..."`
      );
      console.log(
        `[Orchestrator] Project: ${projectFiles.length} files, framework: ${framework}`
      );

      // ── SSE setup ──
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const send = (data) => {
        try {
          res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch { /* stream closed */ }
      };

      // ── Run orchestrator ──
      const result = await orchestrateMultiAgent({
        prompt,
        projectFiles,
        framework,
        history,
        editorContext,
        agentMode,
        userId,
        projectId,
        send,
      });

      // ── Done ──
      send({
        done: true,
        files: result.files,
        framework: result.framework,
        totalToolCalls: result.totalToolCalls,
        orchestrated: true,
      });
      res.end();

      // ── Persist results (same as agent-stream) ──
      try {
        if (userId && source && result.files.length > 0) {
          const isBuild = source === 'canvas-build';
          const chatEntry = [
            { role: 'user', content: prompt, timestamp: new Date().toISOString() },
            {
              role: 'assistant',
              content: `[Multi-agent: ${result.totalToolCalls} tool calls across workers]`,
              timestamp: new Date().toISOString(),
            },
          ];

          if (projectId) {
            if (isBuild) {
              const existing = await prisma.canvasBuildProject.findUnique({ where: { id: projectId } });
              if (existing && existing.userId === userId) {
                await prisma.canvasBuildProject.update({
                  where: { id: projectId },
                  data: {
                    files: result.files || [],
                    chatHistory: [
                      ...(Array.isArray(existing.chatHistory) ? existing.chatHistory : []),
                      ...chatEntry,
                    ].slice(-100),
                  },
                });
              }
            } else {
              const existing = await prisma.canvasProject.findUnique({ where: { id: projectId } });
              if (existing && existing.userId === userId) {
                await prisma.canvasProject.update({
                  where: { id: projectId },
                  data: {
                    files: result.files || [],
                    framework: result.framework || 'html',
                    pages: [
                      ...(Array.isArray(existing.pages) ? existing.pages : []),
                      ...chatEntry,
                    ].slice(-100),
                  },
                });
              }
            }
          }
        }
      } catch (persistErr) {
        console.warn('[Orchestrator] Auto-save failed:', persistErr.message);
      }
    } catch (error) {
      console.error('[Orchestrator] Error:', error);
      try {
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
      } catch { /* already closed */ }
    }
  }
);

/**
 * GET /api/canvas/workers
 * Returns available multi-agent workers and their status
 */
router.get('/workers', requireAuth, (req, res) => {
  const workers = getAvailableWorkers();
  const managerAvailable = !!process.env.XAI_API_KEY || !!process.env.OPENAI_API_KEY;

  res.json({
    success: true,
    orchestration: {
      available: managerAvailable,
      manager: {
        provider: 'xai',
        model: 'grok-2-latest',
        role: 'Project Manager — plans, delegates, reports',
        available: managerAvailable,
      },
      workers,
    },
  });
});

// ═══════════════════════════════════════════════════════════════════
// STREAMING HELPERS — Provider-specific tool calling streams
// ═══════════════════════════════════════════════════════════════════

/**
 * Stream from Anthropic with tool_use support.
 * Streams text tokens to the frontend as they arrive.
 * Returns collected text and any tool calls.
 */
async function streamAnthropicWithTools(modelId, systemPrompt, messages, send, tools) {
  const client = getAnthropicClient();
  if (!client) throw new Error('Anthropic not configured');

  if (!tools) tools = getCanvasToolsForAnthropic();
  let collectedText = '';
  const toolCalls = [];
  let currentToolId = '';
  let currentToolName = '';
  let currentToolInputJson = '';
  let inToolUseBlock = false;
  let finishReason = 'stop';

  const stream = await client.messages.stream({
    model: modelId,
    max_tokens: 16000,
    system: systemPrompt,
    messages,
    tools,
  });

  for await (const event of stream) {
    // Text content — stream to user
    if (event.type === 'content_block_delta' && event.delta?.text) {
      collectedText += event.delta.text;
      send({ token: event.delta.text });
    }

    // Tool use block start
    if (
      event.type === 'content_block_start' &&
      event.content_block?.type === 'tool_use'
    ) {
      inToolUseBlock = true;
      currentToolId = event.content_block.id;
      currentToolName = event.content_block.name;
      currentToolInputJson = '';
      send({ token: `\n\n🔧 *${formatToolName(currentToolName)}...*\n\n` });
    }

    // Tool input JSON accumulation
    if (
      event.type === 'content_block_delta' &&
      event.delta?.type === 'input_json_delta'
    ) {
      currentToolInputJson += event.delta.partial_json;
    }

    // Tool use block end
    if (event.type === 'content_block_stop' && inToolUseBlock) {
      try {
        const toolInput = JSON.parse(currentToolInputJson || '{}');
        toolCalls.push({
          id: currentToolId,
          name: currentToolName,
          input: toolInput,
        });
      } catch (e) {
        console.error(
          '[CanvasAgent] Failed to parse tool input:',
          currentToolInputJson?.substring(0, 200)
        );
      }
      inToolUseBlock = false;
    }

    // Stop reason
    if (event.type === 'message_delta') {
      if (event.delta?.stop_reason === 'tool_use') finishReason = 'tool_use';
      else if (event.delta?.stop_reason === 'end_turn') finishReason = 'stop';
    }
  }

  return {
    text: collectedText,
    finishReason,
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
  };
}

/**
 * Stream from OpenAI-compatible providers with function calling support.
 */
async function streamOpenAIWithTools(
  providerName,
  modelId,
  systemPrompt,
  messages,
  send,
  tools
) {
  let client;
  switch (providerName) {
    case 'openai':
      client = getOpenAIClient();
      break;
    case 'groq':
      client = getGroqClient();
      break;
    case 'cerebras':
      client = getCerebrasClient();
      break;
    case 'mistral':
      client = getMistralClient();
      break;
    case 'xai':
      client = getXAIClient();
      break;
    default:
      throw new Error(`Unknown provider: ${providerName}`);
  }
  if (!client) throw new Error(`${providerName} not configured`);

  if (!tools) tools = getCanvasToolsForOpenAI();

  // Cap at 128 tools (strictest provider limit: Groq, Cerebras)
  if (tools.length > 128) {
    tools = tools.slice(0, 128);
  }

  const stream = await client.chat.completions.create({
    model: modelId,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    max_tokens: 16000,
    temperature: 0.7,
    stream: true,
    tools,
    tool_choice: 'auto',
  });

  let collectedText = '';
  const toolCallAccumulators = {};
  let finishReason = 'stop';

  for await (const chunk of stream) {
    const delta = chunk.choices?.[0]?.delta;
    const finish = chunk.choices?.[0]?.finish_reason;

    // Text content
    if (delta?.content) {
      collectedText += delta.content;
      send({ token: delta.content });
    }

    // Tool calls — accumulate across chunks
    if (delta?.tool_calls) {
      for (const tc of delta.tool_calls) {
        const idx = tc.index;
        if (!toolCallAccumulators[idx]) {
          toolCallAccumulators[idx] = { id: '', name: '', arguments: '' };
        }
        if (tc.id) toolCallAccumulators[idx].id = tc.id;
        if (tc.function?.name) {
          toolCallAccumulators[idx].name = tc.function.name;
          send({
            token: `\n\n🔧 *${formatToolName(tc.function.name)}...*\n\n`,
          });
        }
        if (tc.function?.arguments) {
          toolCallAccumulators[idx].arguments += tc.function.arguments;
        }
      }
    }

    if (finish) {
      finishReason = finish;
    }
  }

  // Collect completed tool calls
  const toolCalls = Object.values(toolCallAccumulators).map((tc) => {
    let input = {};
    try {
      input = JSON.parse(tc.arguments || '{}');
    } catch {}
    return { id: tc.id, name: tc.name, input };
  });

  return {
    text: collectedText,
    finishReason,
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
  };
}

/**
 * Gemini fallback — no native tool calling, just text generation.
 * The system prompt tells Gemini about available tools but it can't call them directly.
 */
async function streamGeminiFallback(modelId, systemPrompt, messages, send) {
  const client = getGeminiClient();
  if (!client) throw new Error('Gemini not configured');

  const lastMessage = messages[messages.length - 1];
  const promptText = `${systemPrompt}\n\nUser request: ${lastMessage?.content || ''}`;

  const result = await client.models.generateContent({
    model: modelId,
    contents: promptText,
  });

  const text = result.text || '';
  send({ token: text });

  return { text, finishReason: 'stop', toolCalls: undefined };
}

/**
 * Format tool name for display (e.g. "canvas_file_create" → "Creating file")
 */
function formatToolName(name) {
  const MAP = {
    canvas_file_create: 'Creating file',
    canvas_file_edit: 'Editing file',
    canvas_file_delete: 'Deleting file',
    canvas_file_rename: 'Renaming file',
    canvas_file_read: 'Reading file',
    canvas_terminal_run: 'Running command',
    canvas_build_validate: 'Validating build',
    canvas_project_set_framework: 'Setting framework',
    canvas_project_add_dependency: 'Adding dependencies',
    canvas_project_set_env: 'Setting environment',
    canvas_search_files: 'Searching files',
    canvas_deploy: 'Deploying project',
  };
  return MAP[name] || name.replace('canvas_', '').replace(/_/g, ' ');
}

/**
 * GET /api/canvas/status
 * Check canvas generation service status
 */
router.get('/status', (req, res) => {
  const providers = {
    openai: !!process.env.OPENAI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    groq: !!process.env.GROQ_API_KEY,
    cerebras: !!process.env.CEREBRAS_API_KEY,
    mistral: !!process.env.MISTRAL_API_KEY,
    xai: !!process.env.XAI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
  };

  const activeProviders = Object.entries(providers)
    .filter(([, active]) => active)
    .map(([name]) => name);

  res.json({
    success: true,
    status: 'operational',
    capabilities: {
      providers,
      activeProviders,
      supportedProviders: [
        'openai',
        'anthropic',
        'groq',
        'cerebras',
        'mistral',
        'xai',
        'gemini',
      ],
      maxPromptLength: 5000,
      maxCodeLength: 8000,
      streaming: true,
    },
  });
});

// ============================================
// CANVAS CODE GENERATION ENDPOINT
// ============================================

const SYSTEM_INSTRUCTION = `You are a friendly, talented frontend developer who genuinely loves helping people build cool stuff!

**YOUR PERSONALITY:**
- Warm, casual, and fun - like chatting with a skilled friend who happens to be great at coding
- Match the user's energy - casual greetings get casual responses
- Show genuine enthusiasm for creative ideas
- Keep it real and conversational, not robotic

**CONVERSATION STYLE:**
- For casual hellos: Just be friendly! "Hey! What are we building today?"
- For vague ideas: Chat naturally - "That sounds cool! What vibe are you going for?"
- For clear requests: Get excited and code it!

**WHEN GENERATING CODE:**
1. Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>)
2. Use Lucide icons via CDN (<script src="https://unpkg.com/lucide@latest"></script>)
3. Create modern, beautiful, mobile-responsive designs
4. Include smooth animations and transitions
5. Output ONE complete, valid HTML file with <html>, <head>, <body>
6. Return ONLY the code - no markdown blocks, no explanations
7. Always return the FULL updated file
8. Use semantic HTML and ARIA labels for accessibility`;

function cleanCode(text) {
  return text
    .replaceAll(/```html/g, '')
    .replaceAll(/```/g, '')
    .trim();
}

// Generate with Groq (fast inference)
async function generateWithGroq(prompt, modelId, currentCode, history) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    // Return a mock response when API key is not configured
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App - Groq API Key Not Configured</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body class="bg-gray-50 min-h-screen flex items-center justify-center">
    <div class="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div class="p-8">
            <div class="text-center">
                <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-orange-100">
                    <svg class="h-6 w-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
                <h3 class="mt-4 text-lg font-medium text-gray-900">Model not available</h3>
                <p class="mt-2 text-sm text-gray-500">
                    Technical issue occurred. Please try again later.
                </p>
                <div class="mt-4 text-xs text-gray-400">
                    Prompt: ${prompt}
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
  }

  const groq = new Groq({ apiKey });

  const messages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
  ];

  if (currentCode) {
    messages.push({ role: 'user', content: `Current code:\n${currentCode}` });
  }

  if (history && history.length > 0) {
    history.forEach((msg) => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text,
      });
    });
  }

  messages.push({ role: 'user', content: prompt });

  try {
    const completion = await groq.chat.completions.create({
      model: modelId || 'llama3-70b-8192',
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    });

    let generatedCode = completion.choices[0]?.message?.content || '';

    // Clean the code
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Groq generation error:', error);
    throw new Error(`Groq generation failed: ${error.message}`);
  }
}

// Generate with OpenAI
async function generateWithOpenAI(prompt, modelId, currentCode, history) {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error('OpenAI API key not configured');
  }

  const messages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
  ];

  if (currentCode) {
    messages.push({ role: 'user', content: `Current code:\n${currentCode}` });
  }

  if (history && history.length > 0) {
    history.forEach((msg) => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text,
      });
    });
  }

  messages.push({ role: 'user', content: prompt });

  try {
    const completion = await client.chat.completions.create({
      model: modelId || 'gpt-4o',
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    });

    let generatedCode = completion.choices[0]?.message?.content || '';
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('OpenAI generation error:', error);
    throw new Error(`OpenAI generation failed: ${error.message}`);
  }
}

// Generate with Anthropic
async function generateWithAnthropic(prompt, modelId, currentCode, history) {
  const client = getAnthropicClient();
  if (!client) {
    throw new Error('Anthropic API key not configured');
  }

  let systemPrompt = SYSTEM_INSTRUCTION;
  let userPrompt = prompt;

  if (currentCode) {
    userPrompt = `Current code:\n${currentCode}\n\n${prompt}`;
  }

  if (history && history.length > 0) {
    const historyText = history.map(msg => `${msg.role}: ${msg.text}`).join('\n');
    userPrompt = `${historyText}\n\n${userPrompt}`;
  }

  try {
    const message = await client.messages.create({
      model: modelId || 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt }
      ],
    });

    let generatedCode = message.content[0]?.text || '';
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Anthropic generation error:', error);
    throw new Error(`Anthropic generation failed: ${error.message}`);
  }
}

// Generate with Gemini
async function generateWithGemini(prompt, modelId, currentCode, history) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key not configured');
  }

  if (!geminiClient) {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    geminiClient = new GoogleGenerativeAI(apiKey);
  }

  const model = geminiClient.getGenerativeModel({ model: modelId || 'gemini-1.5-flash' });

  let fullPrompt = SYSTEM_INSTRUCTION + '\n\n';

  if (currentCode) {
    fullPrompt += `Current code:\n${currentCode}\n\n`;
  }

  if (history && history.length > 0) {
    const historyText = history.map(msg => `${msg.role}: ${msg.text}`).join('\n');
    fullPrompt += `${historyText}\n\n`;
  }

  fullPrompt += prompt;

  try {
    const result = await model.generateContent(fullPrompt);
    let generatedCode = result.response.text();
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Gemini generation error:', error);
    throw new Error(`Gemini generation failed: ${error.message}`);
  }
}

// Main generation endpoint — requires subscription
router.post('/generate', requireAuth, requireAnyCanvasPlan, async (req, res) => {
  try {
    const { prompt, modelId, currentCode, history, provider } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: 'Prompt is required',
      });
    }

    let generatedCode;

    // Provider priority: Groq → OpenAI → Anthropic → Gemini
    const targetProvider = provider || 'groq';

    try {
      switch (targetProvider) {
        case 'groq':
          generatedCode = await generateWithGroq(prompt, modelId, currentCode, history);
          break;
        case 'openai':
          generatedCode = await generateWithOpenAI(prompt, modelId, currentCode, history);
          break;
        case 'anthropic':
          generatedCode = await generateWithAnthropic(prompt, modelId, currentCode, history);
          break;
        case 'gemini':
          generatedCode = await generateWithGemini(prompt, modelId, currentCode, history);
          break;
        default:
          // Fallback cascade
          try {
            generatedCode = await generateWithGroq(prompt, modelId, currentCode, history);
          } catch (groqError) {
            console.warn('Groq failed, trying OpenAI:', groqError.message);
            try {
              generatedCode = await generateWithOpenAI(prompt, modelId, currentCode, history);
            } catch (openaiError) {
              console.warn('OpenAI failed, trying Anthropic:', openaiError.message);
              try {
                generatedCode = await generateWithAnthropic(prompt, modelId, currentCode, history);
              } catch (anthropicError) {
                console.warn('Anthropic failed, trying Gemini:', anthropicError.message);
                generatedCode = await generateWithGemini(prompt, modelId, currentCode, history);
              }
            }
          }
      }
    } catch (error) {
      console.error('All providers failed:', error);
      return res.status(500).json({
        success: false,
        message: 'All AI providers failed. Please try again later.',
        error: error.message,
      });
    }

    res.json({
      success: true,
      code: generatedCode,
      provider: targetProvider,
    });

  } catch (error) {
    console.error('Canvas generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate canvas code',
      error: error.message,
    });
  }
});

// =============================================================================
// POST /api/canvas/exec — Run a terminal command in a sandboxed environment
// =============================================================================

/**
 * POST /api/canvas/exec
 * Execute a shell command inside a temporary sandbox directory.
 * The frontend's canvas-build terminal panel calls this endpoint.
 *
 * Body:
 *   command  (string, required) — the shell command to run
 *   files    (array,  optional) — project files to write before executing
 *              Each entry: { path: string, content: string }
 *   cwd      (string, optional) — working dir inside sandbox (default: '/')
 *   timeout  (number, optional) — ms before killing the process (default: 30000, max: 60000)
 *
 * Response:
 *   { success, stdout, stderr, exitCode, files? }
 *   `files` is only returned when the command modifies the file system.
 */
router.post('/exec', requireAuth, requireAnyCanvasPlan, async (req, res) => {
  try {
    const { command, files = [], cwd = '/', timeout: rawTimeout = 30000 } = req.body;

    // --- Validation ---
    if (!command || typeof command !== 'string') {
      return res.status(400).json({ success: false, error: 'command is required' });
    }

    const timeout = Math.min(Number(rawTimeout) || 30000, 60000);

    // --- Security: block dangerous commands ---
    const blocked = isBlockedCommand(command);
    if (blocked) {
      return res.status(403).json({
        success: false,
        error: `Command blocked for security: ${blocked}`,
        exitCode: 1,
      });
    }

    // --- Create sandbox ---
    const sandboxDir = path.join(
      os.tmpdir(),
      `canvas-exec-${randomUUID().slice(0, 8)}`
    );

    try {
      // Write project files into the sandbox
      if (Array.isArray(files) && files.length > 0) {
        await writeFilesToSandbox(files, sandboxDir);
      } else {
        await fs.mkdir(sandboxDir, { recursive: true });
      }

      // Resolve working directory
      const workDir = path.resolve(
        sandboxDir,
        cwd === '/' ? '.' : cwd.replace(/^\//, '')
      );
      await fs.mkdir(workDir, { recursive: true });

      // --- Execute ---
      const result = await execCommand(command, workDir, timeout);

      // If the command may have modified files, read them back
      const FILE_MODIFY_PATTERNS = [
        /npm\s+init/, /npm\s+install/, /npx\s+create/,
        /yarn\s+add/, /yarn\s+init/, /pnpm\s+add/,
        /mkdir/, /touch/, /mv\s/, /cp\s/, /echo\s.*>/, /sed\s+-i/, /tee\s/,
      ];
      const modified = FILE_MODIFY_PATTERNS.some((p) => p.test(command));

      const response = {
        success: true,
        stdout: truncateOutput(result.stdout),
        stderr: truncateOutput(result.stderr),
        exitCode: result.exitCode,
      };

      if (modified) {
        response.files = await readFilesFromSandbox(sandboxDir);
      }

      res.json(response);
    } finally {
      // Cleanup sandbox — fire and forget
      fs.rm(sandboxDir, { recursive: true, force: true }).catch(() => {});
    }
  } catch (error) {
    console.error('[Canvas] /exec error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute command',
      exitCode: 1,
    });
  }
});

// ============================================
// CANVAS-BUILD (universal-chat) BUILD PIPELINE
// Endpoints for the embedded canvas-build overlay.
// Uses CanvasBuildProject (canvas_build_projects table).
// ============================================

/**
 * GET /api/canvas/builds/:projectId — List builds for a canvas-build project
 */
router.get('/builds/:projectId', optionalAuth, async (req, res) => {
  try {
    const builds = await prisma.canvasBuild.findMany({
      where: { buildProjectId: req.params.projectId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ success: true, builds });
  } catch (error) {
    console.error('[CanvasBuild] List builds error:', error);
    res.status(500).json({ success: false, error: 'Failed to list builds' });
  }
});

/**
 * POST /api/canvas/builds — Start a new build for a canvas-build project
 */
router.post('/builds', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ success: false, error: 'projectId is required' });
    }

    const project = await prisma.canvasBuildProject.findUnique({ where: { id: projectId } });
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    if (project.userId !== req.userId) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    // Get latest build version
    const latestBuild = await prisma.canvasBuild.findFirst({
      where: { buildProjectId: project.id },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    const newVersion = (latestBuild?.version || 0) + 1;

    // Create build record
    const build = await prisma.canvasBuild.create({
      data: {
        buildProjectId: project.id,
        version: newVersion,
        framework: 'html',
        status: 'pending',
      },
    });

    // Queue build job
    try {
      const jobRef = await jobQueue.add(JOB_TYPES.CANVAS_BUILD, {
        buildProjectId: project.id,
        buildId: build.id,
        userId: req.userId,
      }, { userId: req.userId });

      res.json({
        success: true,
        build: { id: build.id, version: newVersion, status: 'pending' },
        job: jobRef,
        message: `Build v${newVersion} queued`,
      });
    } catch (jobErr) {
      // Fallback: validate synchronously if queue unavailable
      console.warn('[CanvasBuild] Job queue unavailable, running sync:', jobErr.message);

      // Simple validation of project files
      const files = Array.isArray(project.files) ? project.files : [];
      const errors = [];
      const warnings = [];

      if (files.length === 0) errors.push('No files in project');

      const hasHtml = files.some((f) => f.path?.endsWith('.html') || f.name?.endsWith('.html'));
      const hasIndex = files.some((f) => f.path === 'index.html' || f.name === 'index.html');
      if (!hasHtml) warnings.push('No HTML file found');
      if (!hasIndex) warnings.push('No index.html entry point');

      for (const file of files) {
        if (!file.content || file.content.trim().length === 0) {
          warnings.push(`Empty file: ${file.path || file.name}`);
        }
      }

      const buildStatus = errors.length > 0 ? 'failed' : 'success';
      const logLines = [
        `Build v${newVersion} — ${files.length} file(s)`,
        '',
        ...files.map((f) => `✓ ${f.path || f.name} (${(f.content || '').length} bytes)`),
        '',
        ...warnings.map((w) => `⚠ ${w}`),
        ...errors.map((e) => `✗ ${e}`),
        '',
        buildStatus === 'success' ? '✓ Build completed successfully' : '✗ Build failed',
      ];

      await prisma.canvasBuild.update({
        where: { id: build.id },
        data: {
          status: buildStatus,
          startedAt: new Date(),
          completedAt: new Date(),
          duration: 0,
          logs: logLines.join('\n'),
          ...(errors.length > 0 && { errorMessage: errors.join('; ') }),
        },
      });

      res.json({
        success: true,
        build: { id: build.id, version: newVersion, status: buildStatus },
        errors,
        warnings,
      });
    }
  } catch (error) {
    console.error('[CanvasBuild] Start build error:', error);
    res.status(500).json({ success: false, error: 'Failed to start build' });
  }
});

/**
 * GET /api/canvas/builds/:buildId/status — Get build status
 */
router.get('/builds/:buildId/status', optionalAuth, async (req, res) => {
  try {
    const build = await prisma.canvasBuild.findUnique({
      where: { id: req.params.buildId },
      include: { buildProject: { select: { userId: true } } },
    });
    if (!build) {
      return res.status(404).json({ success: false, error: 'Build not found' });
    }
    res.json({
      success: true,
      build: {
        id: build.id,
        version: build.version,
        status: build.status,
        duration: build.duration,
        createdAt: build.createdAt,
        startedAt: build.startedAt,
        completedAt: build.completedAt,
        errorMessage: build.errorMessage,
      },
    });
  } catch (error) {
    console.error('[CanvasBuild] Get status error:', error);
    res.status(500).json({ success: false, error: 'Failed to get build status' });
  }
});

/**
 * GET /api/canvas/builds/:buildId/logs — Get/stream build logs
 */
router.get('/builds/:buildId/logs', optionalAuth, async (req, res) => {
  try {
    const build = await prisma.canvasBuild.findUnique({
      where: { id: req.params.buildId },
    });
    if (!build) {
      return res.status(404).json({ success: false, error: 'Build not found' });
    }

    // If build is still running, stream via SSE
    if (['pending', 'running'].includes(build.status)) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      if (build.logs) {
        for (const line of build.logs.split('\n')) {
          res.write(`data: ${JSON.stringify({ type: 'log', message: line })}\n\n`);
        }
      }

      const interval = setInterval(async () => {
        try {
          const updated = await prisma.canvasBuild.findUnique({ where: { id: build.id } });
          if (!updated || ['success', 'failed', 'cancelled'].includes(updated.status)) {
            // Send remaining logs
            if (updated?.logs) {
              for (const line of updated.logs.split('\n')) {
                res.write(`data: ${JSON.stringify({ type: 'log', message: line })}\n\n`);
              }
            }
            res.write(`data: ${JSON.stringify({ type: 'complete', status: updated?.status || 'failed', duration: updated?.duration })}\n\n`);
            clearInterval(interval);
            res.end();
          }
        } catch {
          clearInterval(interval);
          res.end();
        }
      }, 2000);

      req.on('close', () => clearInterval(interval));
    } else {
      const logs = build.logs ? build.logs.split('\n') : [];
      res.json({ success: true, logs });
    }
  } catch (error) {
    console.error('[CanvasBuild] Get logs error:', error);
    res.status(500).json({ success: false, error: 'Failed to get build logs' });
  }
});

/**
 * POST /api/canvas/builds/:buildId/cancel — Cancel a running build
 */
router.post('/builds/:buildId/cancel', requireAuth, async (req, res) => {
  try {
    const build = await prisma.canvasBuild.findUnique({
      where: { id: req.params.buildId },
      include: { buildProject: { select: { userId: true } } },
    });
    if (!build) {
      return res.status(404).json({ success: false, error: 'Build not found' });
    }
    if (build.buildProject?.userId !== req.userId) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    if (['success', 'failed', 'cancelled'].includes(build.status)) {
      return res.status(400).json({ success: false, error: 'Build is already finished' });
    }

    await prisma.canvasBuild.update({
      where: { id: build.id },
      data: { status: 'cancelled', completedAt: new Date() },
    });

    res.json({ success: true, message: 'Build cancelled' });
  } catch (error) {
    console.error('[CanvasBuild] Cancel build error:', error);
    res.status(500).json({ success: false, error: 'Failed to cancel build' });
  }
});

// ── Image to Code ──
router.post('/image-to-code', requireAuth, requireAnyCanvasPlan, async (req, res) => {
  try {
    const { image, mimeType, language } = req.body;
    if (!image) {
      return res.status(400).json({ success: false, error: 'No image provided' });
    }

    const anthropic = getAnthropicClient();
    if (!anthropic) {
      return res.status(503).json({ success: false, error: 'AI service not configured' });
    }

    const langPrompt = language === 'html'
      ? 'Generate a complete, self-contained HTML file with embedded CSS and JavaScript.'
      : language === 'react'
        ? 'Generate a React component with Tailwind CSS.'
        : `Generate code in ${language || 'HTML'}.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType || 'image/png',
                data: image,
              },
            },
            {
              type: 'text',
              text: `Convert this UI design/mockup into clean, production-ready code. ${langPrompt} Match the layout, spacing, colors, and typography as closely as possible. Only output the code, no explanation.`,
            },
          ],
        },
      ],
    });

    const code = message.content[0]?.type === 'text' ? message.content[0].text : '';
    // Strip markdown code fences if present
    const cleaned = code.replace(/^```[\w]*\n?/, '').replace(/\n?```$/, '');

    res.json({ success: true, code: cleaned });
  } catch (error) {
    console.error('[ImageToCode] Error:', error.message);
    res.status(500).json({ success: false, error: 'Failed to convert image to code' });
  }
});

// ── Shell Exec (Terminal.tsx real execution) ──────────────────────
router.post('/shell/exec', requireAuth, requireAnyCanvasPlan, async (req, res) => {
  try {
    const { command, sessionId } = req.body;
    if (!command || typeof command !== 'string') {
      return res.status(400).json({ success: false, error: 'command is required' });
    }

    const cmd = command.trim();
    if (!cmd) return res.json({ success: true, stdout: '', stderr: '', exitCode: 0 });

    const blocked = isBlockedCommand(cmd);
    if (blocked) {
      return res.json({ success: false, stdout: '', stderr: `Command blocked: ${blocked}`, exitCode: 1 });
    }

    const workDir = process.env.SANDBOX_WORKDIR || '/tmp';
    const result = await execCommand(cmd, workDir, 15000);
    return res.json({
      success: true,
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      exitCode: result.exitCode ?? result.code ?? 0,
    });
  } catch (error) {
    console.error('[shell/exec] Error:', error.message);
    return res.json({
      success: false,
      stdout: '',
      stderr: error.message,
      exitCode: 1,
    });
  }
});

// ── Dependency Security Scan ───────────────────────────────────────
router.post('/deps/security-scan', requireAuth, requireAnyCanvasPlan, async (req, res) => {
  try {
    const { projectId, packages } = req.body;
    if (!Array.isArray(packages)) {
      return res.status(400).json({ success: false, error: 'packages array required' });
    }

    // Run npm audit for the package list by writing a minimal package.json
    const os = await import('os');
    const path = await import('path');
    const fs = await import('fs');
    const tmpDir = path.join(os.default.tmpdir(), `audit-${Date.now()}`);
    fs.default.mkdirSync(tmpDir, { recursive: true });

    const pkgJson = { name: 'audit-scan', version: '1.0.0', dependencies: {} };
    for (const pkg of packages) {
      if (pkg && pkg.name) pkgJson.dependencies[pkg.name] = pkg.version || '*';
    }
    fs.default.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify(pkgJson));

    let vulnerabilities = {};
    try {
      const auditResult = await execCommand(
        'npm install --package-lock-only --ignore-scripts 2>/dev/null && npm audit --json 2>/dev/null || echo "{}"',
        tmpDir,
        30000
      );
      const raw = auditResult.stdout.trim();
      const lastJson = raw.slice(raw.lastIndexOf('{'));
      const auditData = JSON.parse(lastJson || '{}');
      const vulns = auditData.vulnerabilities || {};
      for (const [name, info] of Object.entries(vulns)) {
        const sev = (info.severity || 'low').toLowerCase();
        if (!vulnerabilities[name]) vulnerabilities[name] = { critical: 0, high: 0, moderate: 0, low: 0, info: 0 };
        vulnerabilities[name][sev] = (vulnerabilities[name][sev] || 0) + 1;
      }
    } catch (_) {
      // audit failed gracefully — return empty
    } finally {
      fs.default.rmSync(tmpDir, { recursive: true, force: true });
    }

    return res.json({ success: true, vulnerabilities });
  } catch (error) {
    console.error('[deps/security-scan] Error:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
