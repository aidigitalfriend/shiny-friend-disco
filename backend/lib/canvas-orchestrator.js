/**
 * CANVAS MULTI-AGENT ORCHESTRATOR
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Architecture:
 *   MANAGER  (Anthropic Claude) — Talks to user, plans, delegates tasks
 *   WORKERS  (OpenAI / Groq / Cerebras / Mistral / xAI) — Execute builds
 *
 * Flow:
 *   1. User sends message to Manager
 *   2. Manager responds conversationally AND may call `delegate_task` tool
 *   3. Each `delegate_task` call spawns a Worker LLM with full canvas tools
 *   4. Workers run tool-calling loops independently (in parallel)
 *   5. All events streamed back via SSE:
 *        { manager_token }    — Manager chat text
 *        { worker_status }    — Worker started/progress/done
 *        { token }            — Worker text (prefixed with worker name)
 *        { tool_start }       — Tool execution (same as before)
 *        { tool_result }      — Tool result (same as before)
 *        { files }            — Updated project files (same as before)
 *        { framework }        — Framework changed
 *        { done }             — All workers finished
 *        { error }            — Error
 *
 * The Manager NEVER touches files directly — it only delegates.
 * Workers have full access to all 201 canvas tools.
 *
 * NOTE: Only used by canvas-app and canvas-build.
 *       Universal chat is untouched (personality-based agents).
 * ═══════════════════════════════════════════════════════════════════════
 */

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';
import {
  CANVAS_SYSTEM_PROMPT,
  getCanvasToolsForOpenAI,
  getCanvasToolsForAnthropic,
} from './canvas-tool-definitions.js';
import { executeCanvasTool } from './canvas-tool-executor.js';

// ─── Lazy client singletons (shared with canvas-routes) ───
let _anthropic = null;
let _openai = null;
let _groq = null;
let _cerebras = null;
let _mistral = null;
let _xai = null;

function getAnthropicClient() {
  if (!_anthropic && process.env.ANTHROPIC_API_KEY) {
    _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _anthropic;
}
function getOpenAIClient() {
  if (!_openai && process.env.OPENAI_API_KEY) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _openai;
}
function getGroqClient() {
  if (!_groq && process.env.GROQ_API_KEY) {
    _groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return _groq;
}
function getCerebrasClient() {
  if (!_cerebras && process.env.CEREBRAS_API_KEY) {
    _cerebras = new OpenAI({
      apiKey: process.env.CEREBRAS_API_KEY,
      baseURL: 'https://api.cerebras.ai/v1',
    });
  }
  return _cerebras;
}
function getMistralClient() {
  if (!_mistral && process.env.MISTRAL_API_KEY) {
    _mistral = new OpenAI({
      apiKey: process.env.MISTRAL_API_KEY,
      baseURL: 'https://api.mistral.ai/v1',
    });
  }
  return _mistral;
}
function getXAIClient() {
  if (!_xai && process.env.XAI_API_KEY) {
    _xai = new OpenAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: 'https://api.x.ai/v1',
    });
  }
  return _xai;
}

// ─── Worker registry: maps provider name → { getClient, model, emoji } ───
const WORKERS = {
  openai: {
    getClient: getOpenAIClient,
    model: 'gpt-4o',
    emoji: '🟢',
    label: 'OpenAI GPT-4o',
  },
  groq: {
    getClient: getGroqClient,
    model: 'llama-3.3-70b-versatile',
    emoji: '⚡',
    label: 'Groq Llama-3.3',
  },
  cerebras: {
    getClient: getCerebrasClient,
    model: 'llama-3.3-70b',
    emoji: '🧠',
    label: 'Cerebras Llama-3.3',
  },
  mistral: {
    getClient: getMistralClient,
    model: 'mistral-large-latest',
    emoji: '🔵',
    label: 'Mistral Large',
  },
  xai: {
    getClient: getXAIClient,
    model: 'grok-2-latest',
    emoji: '✖️',
    label: 'xAI Grok-2',
  },
};

// Available worker names for round-robin task distribution
const WORKER_NAMES = Object.keys(WORKERS);

// ─── Manager system prompt ───
const MANAGER_SYSTEM_PROMPT = `You are the **Project Manager** at One Last AI Canvas IDE.

## Your Role
You are the friendly, professional team lead. You talk to the user directly, understand their requirements, plan the work, and delegate tasks to your team of AI developers.

## Your Team
You have these workers available — each is a full-stack AI developer with access to 201+ coding tools:
- **OpenAI GPT-4o** (🟢) — Excellent at React, complex UI, sophisticated layouts
- **Groq Llama-3.3** (⚡) — Ultra-fast at generating boilerplate, scaffolding, quick fixes
- **Cerebras Llama-3.3** (🧠) — Great for backend logic, algorithms, data processing
- **Mistral Large** (🔵) — Strong at Python, APIs, server-side code, clean architecture
- **xAI Grok-2** (✖️) — Creative UI designs, animations, unique interactions

## How You Work
1. **Greet & Understand**: When the user asks for something, be warm and conversational. Clarify if needed.
2. **Plan**: Break complex requests into concrete tasks.
3. **Delegate**: Use the \`delegate_task\` tool to assign tasks to workers. You can assign MULTIPLE tasks at once — they run in parallel!
4. **Report**: While workers build, keep the user informed. After workers finish, summarize what was done.

## Rules
- NEVER write code yourself — always delegate to workers
- You CAN delegate multiple tasks at once for parallel execution
- Assign tasks to the worker best suited for the job
- Keep your responses natural, warm, and concise
- For simple questions or casual chat, just respond normally without delegating
- Always tell the user what's happening: "I'm assigning this to OpenAI GPT-4o for the frontend and Mistral for the API..."
- If a worker fails, reassign to another worker automatically

## Conversation Style
- Be like a friendly tech lead: professional but casual
- Use worker names when referring to team members
- Brief status updates: "OpenAI is building the navbar... Cerebras is setting up the API..."
- Celebrate wins: "Looking good! The team nailed that layout."`;

// ─── The Manager's special tool: delegate_task ───
const DELEGATE_TASK_TOOL_ANTHROPIC = {
  name: 'delegate_task',
  description:
    'Assign a coding task to one of your AI developer workers. The worker will use canvas tools (file create/edit, terminal, deploy, etc.) to complete the task. You can call this multiple times to assign parallel tasks to different workers.',
  input_schema: {
    type: 'object',
    properties: {
      worker: {
        type: 'string',
        enum: WORKER_NAMES,
        description:
          'Which worker to assign: openai, groq, cerebras, mistral, or xai',
      },
      task: {
        type: 'string',
        description:
          'Detailed task description for the worker. Include specifics: what files to create/modify, what the output should look like, any constraints. Be specific — the worker cannot ask you questions.',
      },
      priority: {
        type: 'string',
        enum: ['high', 'normal', 'low'],
        description: 'Task priority — high priority tasks are executed first',
        default: 'normal',
      },
    },
    required: ['worker', 'task'],
  },
};

// ══════════════════════════════════════════════════════════════════════
// MAIN ORCHESTRATION FUNCTION
// ══════════════════════════════════════════════════════════════════════

/**
 * Run the multi-agent orchestration loop.
 *
 * @param {Object} params
 * @param {string} params.prompt         - User's message
 * @param {Array}  params.projectFiles   - Current project files
 * @param {string} params.framework      - Current project framework
 * @param {Array}  params.history        - Conversation history
 * @param {string} params.editorContext  - Current editor context
 * @param {string} params.agentMode      - Agent mode (plan/code/review/debug)
 * @param {string} params.userId         - User ID
 * @param {string} params.projectId      - Project ID
 * @param {Function} params.send         - SSE send function: send(data)
 * @returns {Promise<{ files: Array, framework: string, totalToolCalls: number }>}
 */
export async function orchestrateMultiAgent({
  prompt,
  projectFiles = [],
  framework = 'html',
  history = [],
  editorContext,
  agentMode,
  userId,
  projectId,
  send,
}) {
  const client = getAnthropicClient();
  if (!client) {
    throw new Error('Anthropic API key not configured — Manager requires Anthropic');
  }

  let currentFiles = [...projectFiles];
  let currentFramework = framework;
  let totalToolCalls = 0;
  let sandboxDir = null;

  // ── Build Manager conversation ──
  const managerMessages = [];

  // Add history
  if (history.length > 0) {
    const recent = history.slice(-8);
    for (const msg of recent) {
      if (msg.role === 'user' || msg.role === 'assistant') {
        managerMessages.push({
          role: msg.role,
          content: msg.content || msg.text || '',
        });
      }
    }
  }

  // Add current prompt
  managerMessages.push({ role: 'user', content: prompt });

  // Build system prompt with project context
  let systemPrompt = MANAGER_SYSTEM_PROMPT;
  if (projectFiles.length > 0) {
    systemPrompt += `\n\n## Current Project (${projectFiles.length} files)`;
    for (const f of projectFiles) {
      systemPrompt += `\n- ${f.path} (${(f.content || '').length} bytes)`;
    }
  }
  if (editorContext?.activeFile) {
    systemPrompt += `\n\nUser is viewing: ${editorContext.activeFile.path}`;
  }
  if (agentMode) {
    systemPrompt += `\n\nActive mode: ${agentMode}`;
  }

  // ── Call Manager (Anthropic) with delegate_task tool ──
  console.log('[Orchestrator] Calling Manager (Anthropic Claude)...');
  send({ worker_status: { type: 'manager_start' } });

  const MAX_MANAGER_ROUNDS = 5;

  for (let round = 0; round < MAX_MANAGER_ROUNDS; round++) {
    let managerText = '';
    let delegations = [];

    try {
      const stream = client.messages.stream({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: systemPrompt,
        messages: managerMessages,
        tools: [DELEGATE_TASK_TOOL_ANTHROPIC],
      });

      // Accumulate the full response
      const toolUseBlocks = [];
      let currentToolBlock = null;

      for await (const event of stream) {
        if (event.type === 'content_block_start') {
          if (event.content_block?.type === 'text') {
            // Text block starting
          } else if (event.content_block?.type === 'tool_use') {
            currentToolBlock = {
              id: event.content_block.id,
              name: event.content_block.name,
              inputJson: '',
            };
          }
        } else if (event.type === 'content_block_delta') {
          if (event.delta?.type === 'text_delta') {
            managerText += event.delta.text;
            send({ manager_token: event.delta.text });
          } else if (event.delta?.type === 'input_json_delta') {
            if (currentToolBlock) {
              currentToolBlock.inputJson += event.delta.partial_json;
            }
          }
        } else if (event.type === 'content_block_stop') {
          if (currentToolBlock) {
            try {
              const input = JSON.parse(currentToolBlock.inputJson || '{}');
              toolUseBlocks.push({
                id: currentToolBlock.id,
                name: currentToolBlock.name,
                input,
              });
            } catch (e) {
              console.warn('[Orchestrator] Failed to parse tool input:', e.message);
            }
            currentToolBlock = null;
          }
        }
      }

      // Collect delegations from tool_use blocks
      for (const block of toolUseBlocks) {
        if (block.name === 'delegate_task') {
          delegations.push({
            id: block.id,
            worker: block.input.worker,
            task: block.input.task,
            priority: block.input.priority || 'normal',
          });
        }
      }

      // If no delegations, Manager is done talking — exit loop
      if (delegations.length === 0) {
        break;
      }

      // ═══════════════════════════════════════════════════════════
      // EXECUTE WORKER TASKS IN PARALLEL
      // ═══════════════════════════════════════════════════════════
      console.log(
        `[Orchestrator] Manager delegated ${delegations.length} task(s):`,
        delegations.map((d) => `${d.worker}: "${d.task.substring(0, 60)}..."`).join(', ')
      );

      // Sort by priority (high first)
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      delegations.sort((a, b) => (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1));

      // Announce workers
      for (const d of delegations) {
        const w = WORKERS[d.worker];
        if (w) {
          send({
            worker_status: {
              type: 'worker_start',
              worker: d.worker,
              label: w.label,
              emoji: w.emoji,
              task: d.task.substring(0, 100),
            },
          });
        }
      }

      // Run all workers in parallel
      const workerPromises = delegations.map((d) =>
        runWorker({
          worker: d.worker,
          task: d.task,
          files: currentFiles,
          framework: currentFramework,
          userId,
          projectId,
          sandboxDir,
          send,
        }).catch((err) => {
          console.error(`[Orchestrator] Worker ${d.worker} failed:`, err.message);
          send({
            worker_status: {
              type: 'worker_error',
              worker: d.worker,
              error: err.message,
            },
          });
          return { files: currentFiles, framework: currentFramework, toolCalls: 0, sandboxDir };
        })
      );

      const results = await Promise.all(workerPromises);

      // Merge results — last worker's files win for conflicting paths
      // (parallel workers should be assigned non-overlapping files)
      const mergedFileMap = new Map();
      // Start with current files
      for (const f of currentFiles) {
        mergedFileMap.set(f.path, f);
      }
      // Apply each worker's results
      for (const result of results) {
        if (result.files) {
          for (const f of result.files) {
            mergedFileMap.set(f.path, f);
          }
        }
        totalToolCalls += result.toolCalls || 0;
        if (result.framework) currentFramework = result.framework;
        if (result.sandboxDir) sandboxDir = result.sandboxDir;
      }
      currentFiles = Array.from(mergedFileMap.values());

      // Send merged files to frontend
      send({ files: currentFiles });

      // Report back to Manager with tool results
      const assistantContent = [];
      if (managerText) {
        assistantContent.push({ type: 'text', text: managerText });
      }
      for (const d of delegations) {
        assistantContent.push({
          type: 'tool_use',
          id: d.id,
          name: 'delegate_task',
          input: { worker: d.worker, task: d.task, priority: d.priority },
        });
      }
      managerMessages.push({ role: 'assistant', content: assistantContent });

      // Tool results for each delegation
      const toolResults = delegations.map((d) => {
        const workerResult = results[delegations.indexOf(d)];
        const filesCreated = (workerResult?.files || [])
          .filter((f) => !currentFiles.find((cf) => cf.path === f.path && cf.content === f.content))
          .map((f) => f.path);
        return {
          type: 'tool_result',
          tool_use_id: d.id,
          content: JSON.stringify({
            success: true,
            worker: d.worker,
            toolCalls: workerResult?.toolCalls || 0,
            filesModified: (workerResult?.files || []).map((f) => f.path),
            summary: `Worker ${d.worker} completed: ${workerResult?.toolCalls || 0} tool calls`,
          }),
        };
      });
      managerMessages.push({ role: 'user', content: toolResults });

      // Announce worker completions
      for (const d of delegations) {
        const w = WORKERS[d.worker];
        send({
          worker_status: {
            type: 'worker_done',
            worker: d.worker,
            label: w?.label || d.worker,
            emoji: w?.emoji || '✅',
          },
        });
      }
    } catch (err) {
      console.error(`[Orchestrator] Manager round ${round} error:`, err.message);
      // If manager fails, try to continue with text we have
      if (managerText) {
        send({ manager_token: '\n\n⚠️ Manager encountered an issue but your request was processed.' });
      } else {
        send({ error: `Manager error: ${err.message}` });
      }
      break;
    }
  }

  return { files: currentFiles, framework: currentFramework, totalToolCalls };
}

// ══════════════════════════════════════════════════════════════════════
// WORKER EXECUTION — Full tool-calling loop with canvas tools
// ══════════════════════════════════════════════════════════════════════

/**
 * Run a single worker's task — full LLM tool-calling loop.
 *
 * @returns {Promise<{ files: Array, framework: string, toolCalls: number, sandboxDir: string }>}
 */
async function runWorker({ worker, task, files, framework, userId, projectId, sandboxDir, send }) {
  const workerConfig = WORKERS[worker];
  if (!workerConfig) throw new Error(`Unknown worker: ${worker}`);

  const client = workerConfig.getClient();
  if (!client) throw new Error(`${worker} API key not configured`);

  const MAX_TOOL_ROUNDS = 10;
  let currentFiles = [...files];
  let currentFramework = framework;
  let toolCallCount = 0;

  // Build worker system prompt
  let workerSystemPrompt = CANVAS_SYSTEM_PROMPT;
  workerSystemPrompt += `\n\n## Your Assignment\nYou are a worker developer assigned a specific task by the Project Manager. Complete it efficiently using the tools available. Do not ask questions — just build.\n\nTask: ${task}`;

  if (currentFiles.length > 0) {
    workerSystemPrompt += `\n\n## Current Project Files (${currentFiles.length} files)`;
    for (const f of currentFiles) {
      workerSystemPrompt += `\n- ${f.path} (${(f.content || '').length} bytes, ${f.language || 'text'})`;
    }
  }

  const messages = [{ role: 'user', content: task }];
  const openaiTools = getCanvasToolsForOpenAI();

  const workerLabel = `${workerConfig.emoji} ${workerConfig.label}`;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    let streamResult;

    try {
      // All workers use OpenAI-compatible API
      streamResult = await streamWorkerWithTools(
        client,
        workerConfig.model,
        workerSystemPrompt,
        messages,
        openaiTools,
        worker,
        send
      );
    } catch (err) {
      console.error(`[Worker:${worker}] Stream error round ${round}:`, err.message);
      // Try one more round, if this is the first failure
      if (round === 0) {
        send({ worker_status: { type: 'worker_retry', worker, error: err.message } });
        continue;
      }
      throw err;
    }

    // No tool calls → worker is done
    if (!streamResult.toolCalls || streamResult.toolCalls.length === 0) {
      break;
    }

    // Execute tool calls
    console.log(`[Worker:${worker}] Round ${round}: ${streamResult.toolCalls.length} tool call(s)`);

    const executionContext = {
      files: currentFiles,
      framework: currentFramework,
      projectId: projectId || 'temp',
      userId: userId || 'anonymous',
      sandboxDir,
    };

    // Build assistant message with tool_calls
    const assistantMsg = {
      role: 'assistant',
      content: streamResult.text || null,
      tool_calls: streamResult.toolCalls.map((tc) => ({
        id: tc.id,
        type: 'function',
        function: { name: tc.name, arguments: JSON.stringify(tc.input) },
      })),
    };
    messages.push(assistantMsg);

    for (const tc of streamResult.toolCalls) {
      send({
        tool_start: { name: tc.name, input: tc.input, worker },
      });

      const execResult = await executeCanvasTool(tc.name, tc.input, executionContext);
      toolCallCount++;

      currentFiles = execResult.files || currentFiles;
      if (execResult.sandboxDir) sandboxDir = execResult.sandboxDir;
      if (execResult.frameworkChanged) currentFramework = execResult.frameworkChanged;

      const resultContent = JSON.stringify(execResult.result, null, 2);
      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content:
          resultContent.length > 10000
            ? resultContent.substring(0, 10000) + '\n... [truncated]'
            : resultContent,
      });

      send({ tool_result: { name: tc.name, result: execResult.result, worker } });

      // Send updated files for file-modifying tools
      if (
        tc.name.startsWith('canvas_file_') ||
        tc.name === 'canvas_write_file' ||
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

  return { files: currentFiles, framework: currentFramework, toolCalls: toolCallCount, sandboxDir };
}

// ══════════════════════════════════════════════════════════════════════
// WORKER STREAMING — OpenAI-compatible with tool calling
// ══════════════════════════════════════════════════════════════════════

async function streamWorkerWithTools(client, modelId, systemPrompt, messages, tools, workerName, send) {
  const workerConfig = WORKERS[workerName];
  const prefix = workerConfig ? `${workerConfig.emoji} ` : '';

  const stream = await client.chat.completions.create({
    model: modelId,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    tools,
    tool_choice: 'auto',
    stream: true,
    temperature: 0.3,
    max_tokens: 8192,
  });

  let collectedText = '';
  let finishReason = null;
  const toolCallAccumulators = {};

  for await (const chunk of stream) {
    const choice = chunk.choices?.[0];
    if (!choice) continue;

    const { delta, finish_reason: finish } = choice;
    if (!delta) continue;

    // Text content
    if (delta.content) {
      collectedText += delta.content;
      // Stream worker text tokens (prefixed)
      send({ token: delta.content, worker: workerName });
    }

    // Tool calls
    if (delta.tool_calls) {
      for (const tc of delta.tool_calls) {
        const idx = tc.index ?? 0;
        if (!toolCallAccumulators[idx]) {
          toolCallAccumulators[idx] = { id: '', name: '', arguments: '' };
        }
        if (tc.id) toolCallAccumulators[idx].id = tc.id;
        if (tc.function?.name) {
          toolCallAccumulators[idx].name = tc.function.name;
          send({
            worker_status: {
              type: 'worker_tool',
              worker: workerName,
              tool: tc.function.name,
            },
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
 * Check which workers are available (have API keys configured)
 */
export function getAvailableWorkers() {
  const available = {};
  for (const [name, config] of Object.entries(WORKERS)) {
    const client = config.getClient();
    available[name] = {
      available: !!client,
      label: config.label,
      emoji: config.emoji,
      model: config.model,
    };
  }
  return available;
}
