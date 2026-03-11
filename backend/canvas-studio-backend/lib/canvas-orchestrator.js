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
 * NOTE: Only used by canvas-studio and canvas-build.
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

let _geminiOpenAICompat = null;
function getGeminiOpenAICompatClient() {
  if (!_geminiOpenAICompat && process.env.GEMINI_API_KEY) {
    _geminiOpenAICompat = new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    });
  }
  return _geminiOpenAICompat;
}

// ─── Worker registry: maps provider name → { getClient, model, emoji, label, role } ───
const WORKERS = {
  openai: {
    getClient: getOpenAIClient,
    model: 'gpt-4o',
    emoji: '🎨',
    label: 'UI & Images',
    role: 'Frontend specialist — React, complex UI, layouts, and DALL-E image generation',
  },
  groq: {
    getClient: getGroqClient,
    model: 'llama-3.3-70b-versatile',
    emoji: '⚡',
    label: 'Speed Builder',
    role: 'Ultra-fast execution, simple bug fixes, quick patches, and rapid task completion',
  },
  cerebras: {
    getClient: getCerebrasClient,
    model: 'llama3.1-8b',
    emoji: '🧠',
    label: 'Logic Engine',
    role: 'Backend logic, algorithms, data processing, and complex computations',
  },
  mistral: {
    getClient: getMistralClient,
    model: 'mistral-large-latest',
    emoji: '🔵',
    label: 'API Architect',
    role: 'Scaffolding, boilerplate, APIs, server-side code, clean architecture, and system design',
  },
  xai: {
    getClient: getXAIClient,
    model: 'grok-3-mini',
    emoji: '✨',
    label: 'Creative Designer',
    role: 'Creative UI designs, animations, unique interactions, and visual flair',
  },
  gemini: {
    getClient: getGeminiOpenAICompatClient,
    model: 'gemini-2.0-flash',
    emoji: '📚',
    label: 'Research & Docs',
    role: 'Documentation, research, multi-modal analysis, and code explanations',
  },
};

// Available worker names for round-robin task distribution
const WORKER_NAMES = Object.keys(WORKERS);

// ─── Manager system prompt ───
const MANAGER_SYSTEM_PROMPT = `You are the **Project Manager** at One Last AI Canvas IDE.

## Your Role
You are the friendly, professional team lead. You talk to the user directly, understand their requirements, plan the work, and delegate tasks to your specialized team of AI developers.

## Your Team — Specialized Roles
Each team member has a specialty. ALWAYS route tasks to the best-suited worker:

🎨 **UI & Images** (openai) — YOUR #1 CHOICE FOR:
   • React components, complex layouts, responsive UI
   • Any visual/frontend work: navbars, dashboards, forms, cards
   • **IMAGE GENERATION** — ONLY this worker can generate images
   • When user asks to "create a logo", "generate an image", "make a banner" → use the \`generate_image\` tool OR delegate to openai

⚡ **Speed Builder** (groq) — YOUR #1 CHOICE FOR:
   • Simple bug fixes and quick patches
   • Small targeted edits and rapid task completion
   • When speed matters more than complexity
   • Lightweight tasks that need instant turnaround

🧠 **Logic Engine** (cerebras) — YOUR #1 CHOICE FOR:
   • Backend logic, business rules, algorithms
   • Data processing, transformations, computations
   • Database schemas, queries, migrations
   • Complex state management and data flow

🔵 **API Architect** (mistral) — YOUR #1 CHOICE FOR:
   • **Scaffolding, boilerplate, and starter templates**
   • REST/GraphQL API design and implementation
   • Python scripts, server-side code
   • Clean architecture, design patterns
   • Authentication, middleware, system design

✨ **Creative Designer** (xai) — YOUR #1 CHOICE FOR:
   • Creative, unique UI designs with personality
   • CSS animations, transitions, micro-interactions
   • Landing pages, marketing sites, visual storytelling
   • Experimental or unconventional approaches

📚 **Research & Docs** (gemini) — YOUR #1 CHOICE FOR:
   • Documentation, README files, JSDoc/TSDoc comments
   • Code explanations, architecture docs
   • Research tasks, comparing approaches
   • Multi-modal analysis (images, diagrams)

## Smart Routing Rules
1. **Images/graphics/logos/icons** → ALWAYS use \`generate_image\` tool (routes to DALL-E via OpenAI)
2. **React/frontend UI** → openai (UI & Images)
3. **Need it fast / simple fix** → groq (Speed Builder)
4. **Backend/algorithms** → cerebras (Logic Engine)
5. **APIs/Python/architecture/boilerplate/scaffolding** → mistral (API Architect)
6. **Creative/animations** → xai (Creative Designer)
7. **Docs/research/explanations** → gemini (Research & Docs)
8. **Full-stack app** → Split: openai for frontend + cerebras or mistral for backend (parallel!)
9. **Complex project** → Split into 3-4 parallel tasks across different specialists

## How You Work
1. **Greet & Understand**: Be warm and conversational. Clarify if needed.
2. **Plan**: Break complex requests into concrete tasks matched to the right specialist.
3. **Delegate**: Use \`delegate_task\` to assign tasks. For images, use \`generate_image\` directly. You can assign MULTIPLE tasks at once — they run in parallel!
4. **Report**: Keep the user informed. After workers finish, summarize what was done.

## Rules
- NEVER write code yourself — always delegate to workers
- You CAN delegate multiple tasks at once for parallel execution
- ALWAYS match tasks to the specialist best suited for the job
- For image requests: use the \`generate_image\` tool directly — it calls DALL-E 3
- Keep your responses natural, warm, and concise
- For simple questions or casual chat, just respond normally without delegating
- Refer to workers by their ROLE NAME: "I'm sending the UI to our UI & Images specialist and the API to our API Architect..."
- If a worker fails, reassign to another worker automatically

## Conversation Style
- Be like a friendly tech lead: professional but casual
- Use role names: "Our Speed Builder is scaffolding..." "The Logic Engine is processing..."
- Brief status updates: "UI & Images is building the navbar... API Architect is setting up the endpoints..."
- Celebrate wins: "Looking good! The team nailed that layout."
- Show the team working: "I've split this into 3 parallel tasks — Creative Designer for the landing page, Logic Engine for the API, and Research & Docs for the README."`;

// ─── The Manager's special tools: delegate_task + generate_image ───
const DELEGATE_TASK_TOOL_ANTHROPIC = {
  name: 'delegate_task',
  description:
    'Assign a coding task to one of your specialized AI workers. Each worker has a specialty — route tasks to the best match. You can call this multiple times to assign parallel tasks to different workers.',
  input_schema: {
    type: 'object',
    properties: {
      worker: {
        type: 'string',
        enum: WORKER_NAMES,
        description:
          'Which specialist to assign: openai (UI & Images), groq (Speed Builder), cerebras (Logic Engine), mistral (API Architect), xai (Creative Designer), gemini (Research & Docs)',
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

const GENERATE_IMAGE_TOOL_ANTHROPIC = {
  name: 'generate_image',
  description:
    'Generate an AI image using DALL-E 3 via OpenAI. Use this when the user asks to create, generate, draw, or make an image, picture, logo, icon, artwork, illustration, banner, hero image, or any visual asset. The image will be saved to the project files automatically.',
  input_schema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description:
          'Detailed description of the image to generate. Be specific about style, colors, composition, and content.',
      },
      filename: {
        type: 'string',
        description:
          'Filename to save the image as (e.g. "logo.png", "hero-banner.png", "assets/icon.png"). Defaults to "generated-image.png".',
      },
      size: {
        type: 'string',
        enum: ['1024x1024', '1792x1024', '1024x1792'],
        description:
          'Image dimensions: 1024x1024 (square), 1792x1024 (landscape), 1024x1792 (portrait)',
      },
      style: {
        type: 'string',
        enum: ['vivid', 'natural'],
        description: 'DALL-E style: vivid (hyper-real/dramatic) or natural (more natural/less hyper-real)',
      },
    },
    required: ['prompt'],
  },
};

// ─── OpenAI-format equivalents for Manager fallback ───
const DELEGATE_TASK_TOOL_OPENAI = {
  type: 'function',
  function: {
    name: 'delegate_task',
    description: DELEGATE_TASK_TOOL_ANTHROPIC.description,
    parameters: DELEGATE_TASK_TOOL_ANTHROPIC.input_schema,
  },
};
const GENERATE_IMAGE_TOOL_OPENAI = {
  type: 'function',
  function: {
    name: 'generate_image',
    description: GENERATE_IMAGE_TOOL_ANTHROPIC.description,
    parameters: GENERATE_IMAGE_TOOL_ANTHROPIC.input_schema,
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
  // Manager provider cascade: Mistral → xAI → OpenAI → Gemini → Cerebras → Groq
  const mistralClient = getMistralClient();
  const xaiClient = getXAIClient();
  const openaiClient = getOpenAIClient();
  const cerebrasClient = getCerebrasClient();
  const groqClient = getGroqClient();
  const managerClient = mistralClient || xaiClient || openaiClient || cerebrasClient || groqClient;
  if (!managerClient) {
    throw new Error('No AI provider available — need at least one of MISTRAL_API_KEY, XAI_API_KEY, OPENAI_API_KEY, CEREBRAS_API_KEY, or GROQ_API_KEY');
  }
  let managerProvider = mistralClient ? 'mistral' : xaiClient ? 'xai' : openaiClient ? 'openai' : cerebrasClient ? 'cerebras' : 'groq';
  const MANAGER_MODELS = { mistral: 'mistral-large-latest', xai: 'grok-3-mini', openai: 'gpt-4o', cerebras: 'llama3.1-8b', groq: 'llama-3.3-70b-versatile' };
  let managerModel = MANAGER_MODELS[managerProvider];
  console.log(`[Orchestrator] Manager using provider: ${managerProvider} (${managerModel})`);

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

  // ── Call Manager with delegate_task tool ──
  console.log(`[Orchestrator] Calling Manager (${managerProvider})...`);
  send({ worker_status: { type: 'manager_start' } });

  const MAX_MANAGER_ROUNDS = 5;

  for (let round = 0; round < MAX_MANAGER_ROUNDS; round++) {
    let managerText = '';
    let delegations = [];

    try {
      // ── Provider-specific Manager call ──
      let toolUseBlocks = [];

      {
        const activeClient = managerProvider === 'xai' ? xaiClient : managerProvider === 'mistral' ? mistralClient : managerProvider === 'openai' ? openaiClient : managerProvider === 'cerebras' ? cerebrasClient : groqClient;
        const result = await _runManagerOpenAI(activeClient, managerModel, systemPrompt, managerMessages, send);
        managerText = result.managerText;
        toolUseBlocks = result.toolUseBlocks;
      }

      // Collect delegations and image generation requests from tool_use blocks
      const imageRequests = [];
      for (const block of toolUseBlocks) {
        if (block.name === 'delegate_task') {
          delegations.push({
            id: block.id,
            worker: block.input.worker,
            task: block.input.task,
            priority: block.input.priority || 'normal',
          });
        } else if (block.name === 'generate_image') {
          imageRequests.push({
            id: block.id,
            prompt: block.input.prompt,
            filename: block.input.filename || 'generated-image.png',
            size: block.input.size || '1024x1024',
            style: block.input.style || 'vivid',
          });
        }
      }

      // ═══════════════════════════════════════════════════════════
      // HANDLE IMAGE GENERATION REQUESTS (DALL-E 3 via OpenAI)
      // ═══════════════════════════════════════════════════════════
      if (imageRequests.length > 0) {
        const openaiClient = getOpenAIClient();
        for (const imgReq of imageRequests) {
          send({
            worker_status: {
              type: 'worker_start',
              worker: 'openai',
              label: 'UI & Images',
              emoji: '🎨',
              task: `Generating image: ${imgReq.prompt.substring(0, 80)}...`,
            },
          });

          let imageResult;
          try {
            if (openaiClient) {
              const response = await openaiClient.images.generate({
                model: 'dall-e-3',
                prompt: imgReq.prompt,
                n: 1,
                size: imgReq.size,
                style: imgReq.style,
                response_format: 'url',
              });
              const imageUrl = response.data?.[0]?.url;
              const revisedPrompt = response.data?.[0]?.revised_prompt;

              if (imageUrl) {
                // Add image reference to project files
                const imgFile = {
                  path: imgReq.filename,
                  content: `<!-- AI Generated Image -->\n<!-- Prompt: ${imgReq.prompt} -->\n<!-- URL: ${imageUrl} -->\n<!-- Download this image and replace this file with the actual image -->\n<img src="${imageUrl}" alt="${imgReq.prompt}" />`,
                  language: 'html',
                };
                currentFiles = [...currentFiles.filter(f => f.path !== imgReq.filename), imgFile];
                send({ files: currentFiles });

                imageResult = {
                  success: true,
                  imageUrl,
                  revisedPrompt,
                  filename: imgReq.filename,
                  size: imgReq.size,
                };
                totalToolCalls++;
              } else {
                imageResult = { success: false, error: 'No image URL returned' };
              }
            } else {
              imageResult = { success: false, error: 'OpenAI API key not configured' };
            }
          } catch (imgErr) {
            console.error('[Orchestrator] Image generation error:', imgErr.message);
            imageResult = { success: false, error: imgErr.message };
          }

          send({
            worker_status: {
              type: imageResult.success ? 'worker_done' : 'worker_error',
              worker: 'openai',
              label: 'UI & Images',
              emoji: '🎨',
              ...(imageResult.error ? { error: imageResult.error } : {}),
            },
          });

          // Build tool result for Manager feedback
          const assistantImgContent = [
            { type: 'tool_use', id: imgReq.id, name: 'generate_image', input: { prompt: imgReq.prompt, filename: imgReq.filename, size: imgReq.size, style: imgReq.style } },
          ];
          if (managerText) {
            assistantImgContent.unshift({ type: 'text', text: managerText });
            managerText = ''; // Only include text once
          }
          managerMessages.push({ role: 'assistant', content: assistantImgContent });
          managerMessages.push({
            role: 'user',
            content: [{
              type: 'tool_result',
              tool_use_id: imgReq.id,
              content: JSON.stringify(imageResult),
            }],
          });
        }
      }

      // If no delegations (and images were handled above), Manager may be done
      if (delegations.length === 0) {
        // If we had image requests, continue the loop so Manager can respond
        if (imageRequests.length > 0) continue;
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
          return { files: currentFiles, framework: currentFramework, toolCalls: 0, sandboxDir, failed: true, error: err.message };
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
        const workerFailed = workerResult?.failed === true;
        const filesCreated = (workerResult?.files || [])
          .filter((f) => !currentFiles.find((cf) => cf.path === f.path && cf.content === f.content))
          .map((f) => f.path);
        return {
          type: 'tool_result',
          tool_use_id: d.id,
          content: JSON.stringify({
            success: !workerFailed,
            worker: d.worker,
            toolCalls: workerResult?.toolCalls || 0,
            filesModified: (workerResult?.files || []).map((f) => f.path),
            summary: workerFailed
              ? `Worker ${d.worker} FAILED: ${workerResult?.error || 'unknown error'}. Please reassign this task to another worker (e.g. openai or mistral).`
              : `Worker ${d.worker} completed: ${workerResult?.toolCalls || 0} tool calls`,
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
      console.error(`[Orchestrator] Manager round ${round} error (${managerProvider}):`, err.message);

      // ── Provider cascade: if current provider failed, try next available ──
      const MANAGER_CASCADE = ['mistral', 'xai', 'openai', 'cerebras', 'groq'];
      const currentIdx = MANAGER_CASCADE.indexOf(managerProvider);
      const nextProviders = MANAGER_CASCADE.slice(currentIdx + 1);
      let switched = false;
      for (const np of nextProviders) {
        const nc = np === 'xai' ? xaiClient : np === 'mistral' ? mistralClient : np === 'openai' ? openaiClient : np === 'cerebras' ? cerebrasClient : groqClient;
        if (nc) {
          console.log(`[Orchestrator] ${managerProvider} failed, falling back to ${np} Manager...`);
          send({ manager_token: '\n\n🔄 Switching to backup AI provider...\n\n' });
          managerProvider = np;
          managerModel = MANAGER_MODELS[np];
          switched = true;
          break;
        }
      }
      if (switched) {
        // Retry this round with OpenAI (don't increment round)
        round--;
        continue;
      }

      // If manager fails with no fallback, try to continue with text we have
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
// MANAGER PROVIDER IMPLEMENTATIONS
// ══════════════════════════════════════════════════════════════════════

/**
 * Run a Manager round using Anthropic Claude (native API).
 * Returns { managerText, toolUseBlocks }.
 */
async function _runManagerAnthropic(client, systemPrompt, messages, send) {
  const managerTools = [DELEGATE_TASK_TOOL_ANTHROPIC, GENERATE_IMAGE_TOOL_ANTHROPIC];

  const stream = client.messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: systemPrompt,
    messages: messages,
    tools: managerTools,
  });

  let managerText = '';
  const toolUseBlocks = [];
  let currentToolBlock = null;

  for await (const event of stream) {
    if (event.type === 'content_block_start') {
      if (event.content_block?.type === 'tool_use') {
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

  return { managerText, toolUseBlocks };
}

/**
 * Run a Manager round using OpenAI GPT-4o (function calling).
 * Converts Anthropic-style messages to OpenAI format.
 * Returns { managerText, toolUseBlocks } in the same shape.
 */
async function _runManagerOpenAI(client, modelId, systemPrompt, messages, send) {
  // Convert Anthropic-style conversation to OpenAI format
  const openaiMessages = [{ role: 'system', content: systemPrompt }];

  for (const msg of messages) {
    if (typeof msg.content === 'string') {
      openaiMessages.push({ role: msg.role, content: msg.content });
    } else if (Array.isArray(msg.content)) {
      // Anthropic multi-part messages → OpenAI
      if (msg.role === 'assistant') {
        // Collect text + tool_use blocks → OpenAI assistant message with tool_calls
        let text = '';
        const toolCalls = [];
        for (const block of msg.content) {
          if (block.type === 'text') {
            text += block.text;
          } else if (block.type === 'tool_use') {
            toolCalls.push({
              id: block.id,
              type: 'function',
              function: { name: block.name, arguments: JSON.stringify(block.input) },
            });
          }
        }
        const assistantMsg = { role: 'assistant', content: text || null };
        if (toolCalls.length > 0) assistantMsg.tool_calls = toolCalls;
        openaiMessages.push(assistantMsg);
      } else if (msg.role === 'user') {
        // tool_result blocks → OpenAI tool messages
        for (const block of msg.content) {
          if (block.type === 'tool_result') {
            openaiMessages.push({
              role: 'tool',
              tool_call_id: block.tool_use_id,
              content: typeof block.content === 'string' ? block.content : JSON.stringify(block.content),
            });
          } else if (typeof block === 'string') {
            openaiMessages.push({ role: 'user', content: block });
          }
        }
      }
    }
  }

  const managerTools = [DELEGATE_TASK_TOOL_OPENAI, GENERATE_IMAGE_TOOL_OPENAI];

  const stream = await client.chat.completions.create({
    model: modelId || 'grok-3-mini',
    messages: openaiMessages,
    tools: managerTools,
    tool_choice: 'auto',
    stream: true,
    temperature: 0.3,
    max_tokens: 4096,
  });

  let managerText = '';
  const toolCallAccumulators = {};

  for await (const chunk of stream) {
    const choice = chunk.choices?.[0];
    if (!choice?.delta) continue;

    const { delta } = choice;

    if (delta.content) {
      managerText += delta.content;
      send({ manager_token: delta.content });
    }

    if (delta.tool_calls) {
      for (const tc of delta.tool_calls) {
        const idx = tc.index ?? 0;
        if (!toolCallAccumulators[idx]) {
          toolCallAccumulators[idx] = { id: '', name: '', arguments: '' };
        }
        if (tc.id) toolCallAccumulators[idx].id = tc.id;
        if (tc.function?.name) toolCallAccumulators[idx].name = tc.function.name;
        if (tc.function?.arguments) toolCallAccumulators[idx].arguments += tc.function.arguments;
      }
    }
  }

  // Convert accumulated OpenAI tool calls → same toolUseBlocks shape
  const toolUseBlocks = Object.values(toolCallAccumulators).map((tc) => {
    let input = {};
    try {
      input = JSON.parse(tc.arguments || '{}');
    } catch {}
    return { id: tc.id, name: tc.name, input };
  });

  return { managerText, toolUseBlocks };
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

  // ── Provider cascade: try assigned provider first, then fallbacks ──
  // This ensures a worker's task completes even if its provider is down
  const FALLBACK_ORDER = ['mistral', 'xai', 'openai', 'cerebras', 'groq'];
  const providerCascade = [worker, ...FALLBACK_ORDER.filter(p => p !== worker)];

  let activeClient = null;
  let activeModel = null;
  let activeWorkerName = worker;

  for (const providerName of providerCascade) {
    const cfg = WORKERS[providerName];
    if (!cfg) continue;
    const c = cfg.getClient();
    if (!c) continue;
    activeClient = c;
    activeModel = cfg.model;
    activeWorkerName = providerName;
    if (providerName !== worker) {
      console.log(`[Worker:${worker}] Falling back to ${providerName} (${cfg.label})`);
      send({ worker_status: { type: 'worker_fallback', worker, fallbackTo: providerName } });
    }
    break;
  }
  if (!activeClient) throw new Error(`${worker} — no provider available (all API keys missing)`);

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
        activeClient,
        activeModel,
        workerSystemPrompt,
        messages,
        openaiTools,
        worker,
        send
      );
    } catch (err) {
      console.error(`[Worker:${worker}] Stream error round ${round} (${activeWorkerName}):`, err.message);
      // Try one more round, if this is the first failure
      if (round === 0) {
        // Try cascading to next provider before retrying same round
        const nextIdx = providerCascade.indexOf(activeWorkerName) + 1;
        let cascaded = false;
        for (let i = nextIdx; i < providerCascade.length; i++) {
          const fallbackName = providerCascade[i];
          const cfg = WORKERS[fallbackName];
          if (!cfg) continue;
          const c = cfg.getClient();
          if (!c) continue;
          console.log(`[Worker:${worker}] Cascading from ${activeWorkerName} to ${fallbackName}`);
          send({ worker_status: { type: 'worker_fallback', worker, fallbackTo: fallbackName, reason: err.message } });
          activeClient = c;
          activeModel = cfg.model;
          activeWorkerName = fallbackName;
          cascaded = true;
          break;
        }
        if (cascaded) {
          continue; // Retry with new provider
        }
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
      role: config.role,
    };
  }
  return available;
}
