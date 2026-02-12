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
} from '../lib/canvas-tool-definitions.js';
import {
  executeCanvasTool,
  cleanupSandbox,
} from '../lib/canvas-tool-executor.js';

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
      } = req.body;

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

      // ── Prepare tool definitions per provider ──
      const isAnthropic = provider === 'anthropic';
      const isGemini = provider === 'gemini';

      // ── Run the tool calling loop ──
      let currentFiles = [...projectFiles];
      let currentFramework = framework;
      const MAX_TOOL_ROUNDS = 10;
      let totalToolCalls = 0;

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        let streamResult;

        try {
          if (isAnthropic) {
            streamResult = await streamAnthropicWithTools(
              modelId,
              systemPrompt,
              conversationMessages,
              send
            );
          } else if (isGemini) {
            // Gemini doesn't support tool calling in the same way — fallback to text + parse
            streamResult = await streamGeminiFallback(
              modelId,
              systemPrompt,
              conversationMessages,
              send
            );
          } else {
            // OpenAI-compatible providers (openai, groq, cerebras, mistral, xai)
            streamResult = await streamOpenAIWithTools(
              provider,
              modelId,
              systemPrompt,
              conversationMessages,
              send
            );
          }
        } catch (streamErr) {
          console.error(
            `[CanvasAgent] Stream error on round ${round}:`,
            streamErr
          );
          send({ error: `Provider error: ${streamErr.message}` });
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
          projectId: req.body.projectId || 'temp',
          userId: req.body.userId || 'anonymous',
          sandboxDir,
        };

        if (isAnthropic) {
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
// STREAMING HELPERS — Provider-specific tool calling streams
// ═══════════════════════════════════════════════════════════════════

/**
 * Stream from Anthropic with tool_use support.
 * Streams text tokens to the frontend as they arrive.
 * Returns collected text and any tool calls.
 */
async function streamAnthropicWithTools(modelId, systemPrompt, messages, send) {
  const client = getAnthropicClient();
  if (!client) throw new Error('Anthropic not configured');

  const tools = getCanvasToolsForAnthropic();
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
  send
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

  const tools = getCanvasToolsForOpenAI();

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

export default router;
