import { NextRequest } from 'next/server';
import {
  TOOL_DEFINITIONS,
  type ToolDefinition,
  type ToolCall,
  type StreamResult,
  executeToolCall,
  getToolsForOpenAI,
} from './tool-definitions';
import { verifyRequestAsync } from '@/lib/validateAuth';

// ═══════════════════════════════════════════════════════════════════
// STRICT PROMPTS CACHE - Fetch from backend (single source of truth)
// agent-strict-prompts.js is the ONLY source for agent personalities
// ═══════════════════════════════════════════════════════════════════
const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:3005';

interface AgentPromptConfig {
  systemPrompt: string;
  temperature: number;
}

let cachedStrictPrompts: Record<string, AgentPromptConfig> | null = null;
let strictPromptsCacheTimestamp = 0;
const STRICT_PROMPTS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function fetchStrictAgentPrompts(): Promise<
  Record<string, AgentPromptConfig>
> {
  const now = Date.now();
  if (
    cachedStrictPrompts &&
    now - strictPromptsCacheTimestamp < STRICT_PROMPTS_CACHE_TTL
  ) {
    return cachedStrictPrompts;
  }
  try {
    const response = await fetch(`${BACKEND_API_URL}/api/agent/prompts`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (response.ok) {
      const data = await response.json();
      if (data.success && data.data) {
        cachedStrictPrompts = data.data;
        strictPromptsCacheTimestamp = now;
        console.log('[chat-stream] Loaded STRICT_AGENT_PROMPTS from backend');
        return cachedStrictPrompts;
      }
    }
  } catch (error) {
    console.error('[chat-stream] Failed to fetch STRICT_AGENT_PROMPTS:', error);
  }
  return cachedStrictPrompts || {};
}

async function getStrictPromptForAgent(
  agentId: string
): Promise<AgentPromptConfig | null> {
  const prompts = await fetchStrictAgentPrompts();
  return prompts[agentId] || null;
}

// Helper function to get API keys at request time
// This ensures environment variables are read dynamically
function getApiKeys() {
  return {
    openai: process.env.OPENAI_API_KEY,
    openaiBackup: process.env.OPENAI_API_KEY_BACKUP, // Backup key for failover
    anthropic: process.env.ANTHROPIC_API_KEY,
    mistral: process.env.MISTRAL_API_KEY,
    xai: process.env.XAI_API_KEY,
    groq: process.env.GROQ_API_KEY,
    cerebras: process.env.CEREBRAS_API_KEY,
  };
}

// ============================================================================
// FAILED MODEL CACHE - Cache failed models for 5 minutes
// ============================================================================
// When a model fails (rate limit, overloaded, etc.), cache it to avoid retries
// Failed models are automatically removed after 5 minutes
// ============================================================================
const FAILED_MODEL_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const failedModelCache = new Map<string, number>(); // key: "provider:model", value: timestamp

// Check if a model is in the failed cache
function isModelFailed(provider: string, model: string): boolean {
  const key = `${provider}:${model}`;
  const failedAt = failedModelCache.get(key);
  if (!failedAt) return false;

  // Check if cache has expired
  if (Date.now() - failedAt > FAILED_MODEL_CACHE_TTL) {
    failedModelCache.delete(key);
    return false;
  }
  return true;
}

// Mark a model as failed
function markModelFailed(provider: string, model: string): void {
  const key = `${provider}:${model}`;
  failedModelCache.set(key, Date.now());
  console.log(`[chat-stream] Model ${model} marked as failed for 5 minutes`);
}

// Clean up expired cache entries periodically
function cleanupFailedCache(): void {
  const now = Date.now();
  for (const [key, timestamp] of failedModelCache.entries()) {
    if (now - timestamp > FAILED_MODEL_CACHE_TTL) {
      failedModelCache.delete(key);
    }
  }
}

// Run cleanup every minute
setInterval(cleanupFailedCache, 60 * 1000);

// ═══════════════════════════════════════════════════════════════════════════════
// PROVIDER CASCADE — Auto-fallback across ALL 7 LLM providers
// ═══════════════════════════════════════════════════════════════════════════════
// Order: anthropic → openai → mistral → xai → groq → cerebras
// If one provider fails or hits token limit, the next one picks up seamlessly.
// If a response is truncated (token limit), the next provider continues from
// where the previous left off. The system NEVER fails until ALL providers and
// ALL models within each provider are exhausted.
// ═══════════════════════════════════════════════════════════════════════════════

interface ProviderConfig {
  name: string;
  apiUrl: string;
  models: string[];
  maxTokens: number;
  supportsVision: boolean;
  isAnthropic?: boolean;
}

const PROVIDER_CASCADE: ProviderConfig[] = [
  {
    name: 'anthropic',
    apiUrl: 'https://api.anthropic.com/v1/messages',
    models: [
      'claude-sonnet-4-20250514',
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
    ],
    maxTokens: 8192,
    supportsVision: true,
    isAnthropic: true,
  },
  {
    name: 'openai',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'],
    maxTokens: 16384,
    supportsVision: true,
  },
  {
    name: 'mistral',
    apiUrl: 'https://api.mistral.ai/v1/chat/completions',
    models: [
      'mistral-large-latest',
      'mistral-small-latest',
      'codestral-latest',
    ],
    maxTokens: 16384,
    supportsVision: true,
  },
  {
    name: 'xai',
    apiUrl: 'https://api.x.ai/v1/chat/completions',
    models: ['grok-2-latest', 'grok-3-mini-fast'],
    maxTokens: 32768,
    supportsVision: true,
  },
  {
    name: 'groq',
    apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    maxTokens: 8192,
    supportsVision: false,
  },
  {
    name: 'cerebras',
    apiUrl: 'https://api.cerebras.ai/v1/chat/completions',
    models: ['llama-3.3-70b', 'llama3.1-8b'],
    maxTokens: 8192,
    supportsVision: false,
  },
];

// Get API key for a provider (supports openai backup key)
function getProviderApiKey(
  providerName: string,
  apiKeys: ReturnType<typeof getApiKeys>
): string | null {
  const keyMap: Record<string, string | undefined> = {
    anthropic: apiKeys.anthropic,
    openai: apiKeys.openai,
    mistral: apiKeys.mistral,
    xai: apiKeys.xai,
    groq: apiKeys.groq,
    cerebras: apiKeys.cerebras,
  };
  return keyMap[providerName] || null;
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_MESSAGES = 200; // 200 messages per hour - increased for better UX

function getRateLimitKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded
    ? forwarded.split(',')[0]
    : req.headers.get('x-real-ip') || 'unknown';
  return `agent-stream-${ip}`;
}

function checkRateLimit(key: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(key);

  if (!userLimit || now > userLimit.resetTime) {
    const resetTime = now + RATE_LIMIT_WINDOW;
    rateLimitMap.set(key, { count: 1, resetTime });
    return { allowed: true, remaining: RATE_LIMIT_MAX_MESSAGES - 1 };
  }

  if (userLimit.count >= RATE_LIMIT_MAX_MESSAGES) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return {
    allowed: true,
    remaining: RATE_LIMIT_MAX_MESSAGES - userLimit.count,
  };
}

interface Attachment {
  name?: string;
  type?: string;
  url?: string;
  data?: string;
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitKey = getRateLimitKey(request);
    const rateLimit = checkRateLimit(rateLimitKey);

    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Rate limit exceeded. Please try again later.',
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();

    // ═══════════════════════════════════════════════════════════════════
    // AUTH — Extract userId from session cookie, NEVER trust body.userId
    // Guests get an IP-based anonymous ID. Authenticated users get their
    // real DB userId. This prevents userId spoofing attacks.
    // ═══════════════════════════════════════════════════════════════════
    let authenticatedUserId: string | null = null;
    try {
      const authResult = await verifyRequestAsync(request);
      if (authResult.ok && authResult.user?.id) {
        authenticatedUserId = authResult.user.id;
      }
    } catch {
      // Auth verification failed — treat as guest
    }
    // For guests, use IP-based stable ID (never from body)
    const guestId = `anon_${rateLimitKey}`;
    const resolvedUserId = authenticatedUserId || guestId;

    // Extract settings from nested object if provided (from UniversalAgentChat)
    // or from top-level properties for backwards compatibility
    const settings = body.settings || {};
    const {
      message,
      conversationHistory = [],
      provider = settings.provider || 'anthropic',
      model = settings.model,
      temperature: requestedTemperature = settings.temperature || 0.7,
      maxTokens = settings.maxTokens || 4096,
      systemPrompt: requestedSystemPrompt = settings.systemPrompt,
      attachments = [],
      agentId,
    } = body;

    // ═══════════════════════════════════════════════════════════════════
    // STRICT PROMPTS - Backend agent-strict-prompts.js is the ONLY source
    // Frontend systemPrompt is IGNORED when backend prompt is available
    // ═══════════════════════════════════════════════════════════════════
    let systemPrompt = requestedSystemPrompt;
    let temperature = requestedTemperature;
    if (agentId) {
      const strictConfig = await getStrictPromptForAgent(agentId);
      if (strictConfig) {
        systemPrompt = strictConfig.systemPrompt;
        temperature = strictConfig.temperature || temperature;
        console.log(`[chat-stream] Using STRICT_AGENT_PROMPT for ${agentId}`);
      } else {
        console.log(
          `[chat-stream] No strict prompt for ${agentId}, using frontend fallback`
        );
      }
    }

    if (!message?.trim()) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get API keys at request time
    const apiKeys = getApiKeys();

    // Log request details for debugging
    console.log(
      `[chat-stream] Request received - agentId: ${agentId}, provider: ${provider}, model: ${model}`
    );
    console.log(`[chat-stream] Settings from body:`, JSON.stringify(settings));
    console.log(
      `[chat-stream] Available providers: openai=${!!apiKeys.openai}, anthropic=${!!apiKeys.anthropic}, mistral=${!!apiKeys.mistral}, xai=${!!apiKeys.xai}, groq=${!!apiKeys.groq}, cerebras=${!!apiKeys.cerebras}`
    );

    // Create streaming response
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Build messages array
          const messages: any[] = [];

          // System prompt — tools are provided via the tools parameter
          // No fake capability injection. The LLM sees real tools and decides when to use them.
          const finalSystemPrompt =
            systemPrompt || 'You are a helpful AI assistant.';
          messages.push({
            role: 'system',
            content:
              finalSystemPrompt +
              '\n\nYou have access to tools that you can use when appropriate. For files, include a download link: [filename](url).' +
              '\n\nIMPORTANT RULES FOR IMAGE GENERATION:' +
              '\n- Generate at most 2 images per response unless the user explicitly asks for more.' +
              '\n- NEVER embed base64 data (data:image/...) in your response.' +
              '\n- After generating an image, the UI will AUTOMATICALLY display it with preview and download buttons. You do NOT need to include the image URL, markdown image, download link, or any URL in your text response.' +
              '\n- NEVER output any URL starting with https:// in your response text when discussing generated images. The UI handles all image/file display.' +
              '\n- Just write a brief 1-2 sentence description of what you created. Example: "Here is your logo featuring the company name in bold modern typography with a gradient blue background."' +
              '\n\nCRITICAL RESPONSE RULES:' +
              '\n- When presenting tool results (images, files, calculations, etc.), be PROFESSIONAL and CONCISE.' +
              '\n- Do NOT include roleplay actions like *gasps*, *throws hands*, *strikes a pose*, *flourishes cape*, etc.' +
              '\n- Do NOT repeat raw URLs, prompt text, style names, or dimensions from tool results.' +
              '\n- NEVER output long URLs or links for generated images — the frontend renders images automatically.' +
              '\n- Focus on UNDERSTANDING the user\'s actual request and delivering exactly what they asked for.' +
              '\n- If the user asks to create a logo, create a logo. If they ask for a website design, create that.' +
              '\n- NEVER wrap action descriptions in asterisks (*). Express personality through words and tone only.',
          });

          // Add conversation history - but filter out base64 image data to prevent token overflow
          for (const msg of conversationHistory) {
            let content = msg.content;

            // Strip base64 image data URLs from content (they can be 2MB+ and cause token limit errors)
            // Replace with a placeholder so the AI knows an image was there
            if (content && typeof content === 'string') {
              // Match markdown images with base64 data URLs: ![alt](data:image/...)
              content = content.replace(
                /!\[([^\]]*)\]\(data:image\/[^)]+\)/g,
                '[Generated Image: $1]'
              );
              // Also match standalone base64 data URLs
              content = content.replace(
                /data:image\/[a-zA-Z]+;base64,[A-Za-z0-9+/=]{100,}/g,
                '[base64 image data removed]'
              );
            }

            messages.push({
              role: msg.role,
              content: content,
            });
          }

          // Build user message content
          const userContent: any[] = [{ type: 'text', text: message }];

          // Add image attachments
          if (attachments && attachments.length > 0) {
            for (const attachment of attachments) {
              if (attachment.type?.startsWith('image/')) {
                if (attachment.url) {
                  userContent.push({
                    type: 'image_url',
                    image_url: { url: attachment.url, detail: 'auto' },
                  });
                } else if (attachment.data) {
                  const base64Data = attachment.data.includes('base64,')
                    ? attachment.data
                    : `data:${attachment.type};base64,${attachment.data}`;
                  userContent.push({
                    type: 'image_url',
                    image_url: { url: base64Data, detail: 'auto' },
                  });
                }
              }
            }
          }

          messages.push({
            role: 'user',
            content: userContent.length === 1 ? message : userContent,
          });

          // Helper function to convert messages to text-only (for providers that don't support images)
          function getTextOnlyMessages() {
            return messages.map((m) => {
              if (typeof m.content === 'string') return m;
              if (Array.isArray(m.content)) {
                // Extract only text content, describe images
                const textParts = m.content
                  .filter((item: any) => item.type === 'text')
                  .map((item: any) => item.text);
                const imageCount = m.content.filter(
                  (item: any) =>
                    item.type === 'image_url' || item.type === 'image'
                ).length;
                if (imageCount > 0) {
                  textParts.push(
                    `[User attached ${imageCount} image(s) - Note: This model does not support image analysis]`
                  );
                }
                return { ...m, content: textParts.join('\n') };
              }
              return m;
            });
          }

          // ═══════════════════════════════════════════════════════════════════
          // CASCADE STREAMING ENGINE
          // ═══════════════════════════════════════════════════════════════════
          // Tries providers in order: anthropic → openai → mistral → xai → groq → cerebras
          // If a provider fails, automatically tries the next one.
          // If a response is truncated (token limit), the next provider CONTINUES
          // from where the previous left off — seamless to the user.
          // ═══════════════════════════════════════════════════════════════════

          // Convert OpenAI image format to Anthropic format
          function convertToAnthropicFormat(content: any): any {
            if (typeof content === 'string') return content;
            if (!Array.isArray(content)) return content;
            return content.map((item: any) => {
              if (item.type === 'text') return item;
              if (item.type === 'image_url' && item.image_url?.url) {
                const url = item.image_url.url;
                if (url.startsWith('data:')) {
                  const matches = url.match(
                    /^data:(image\/[^;]+);base64,(.+)$/
                  );
                  if (matches) {
                    return {
                      type: 'image',
                      source: {
                        type: 'base64',
                        media_type: matches[1],
                        data: matches[2],
                      },
                    };
                  }
                }
                return { type: 'image', source: { type: 'url', url } };
              }
              return item;
            });
          }

          // Stream from Anthropic (custom API format) — with tool calling support
          // Returns: { success, text, finishReason, toolCalls? }
          async function streamAnthropic(
            apiKey: string,
            modelName: string,
            messagesToSend: any[],
            providerMaxTokens: number,
            tools?: ToolDefinition[]
          ): Promise<StreamResult> {
            const systemMessage = messagesToSend.find(
              (m) => m.role === 'system'
            );
            const chatMessages = messagesToSend
              .filter((m) => m.role !== 'system')
              .filter((m) => {
                const content =
                  typeof m.content === 'string'
                    ? m.content
                    : JSON.stringify(m.content);
                return content && content.trim().length > 0;
              });

            const requestBody: any = {
              model: modelName,
              max_tokens: providerMaxTokens,
              temperature,
              system:
                systemMessage?.content || 'You are a helpful AI assistant.',
              messages: chatMessages.map((m) => ({
                role: m.role,
                content: convertToAnthropicFormat(m.content),
              })),
              stream: true,
            };

            // Add tools if available — this is how the LLM knows what it can do
            if (tools && tools.length > 0) {
              requestBody.tools = tools;
            }

            const response = await fetch(
              'https://api.anthropic.com/v1/messages',
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-api-key': apiKey,
                  'anthropic-version': '2023-06-01',
                },
                body: JSON.stringify(requestBody),
              }
            );

            if (!response.ok) {
              const errorData = await response.text();
              console.error(
                `[cascade] Anthropic ${modelName} failed:`,
                errorData
              );
              throw new Error(`Anthropic API error: ${response.status}`);
            }

            const reader = response.body?.getReader();
            if (!reader) throw new Error('No reader available');

            const decoder = new TextDecoder();
            let buffer = '';
            let collectedText = '';
            let finishReason = 'stop';
            const toolCalls: ToolCall[] = [];
            let currentToolId = '';
            let currentToolName = '';
            let currentToolInputJson = '';
            let inToolUseBlock = false;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  if (data === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(data);

                    // Text content — stream to user
                    if (
                      parsed.type === 'content_block_delta' &&
                      parsed.delta?.text
                    ) {
                      const token = parsed.delta.text;
                      collectedText += token;
                      controller.enqueue(
                        encoder.encode(`data: ${JSON.stringify({ token })}\n\n`)
                      );
                    }

                    // Tool use block start — LLM decided to call a tool
                    if (
                      parsed.type === 'content_block_start' &&
                      parsed.content_block?.type === 'tool_use'
                    ) {
                      inToolUseBlock = true;
                      currentToolId = parsed.content_block.id;
                      currentToolName = parsed.content_block.name;
                      currentToolInputJson = '';
                      controller.enqueue(
                        encoder.encode(
                          `data: ${JSON.stringify({ token: `\n\n🔧 *Using ${currentToolName}...*\n\n` })}\n\n`
                        )
                      );
                    }

                    // Tool input JSON delta — accumulate the tool arguments
                    if (
                      parsed.type === 'content_block_delta' &&
                      parsed.delta?.type === 'input_json_delta'
                    ) {
                      currentToolInputJson += parsed.delta.partial_json;
                    }

                    // Tool use block end — collect the complete tool call
                    if (
                      parsed.type === 'content_block_stop' &&
                      inToolUseBlock
                    ) {
                      try {
                        const toolInput = JSON.parse(
                          currentToolInputJson || '{}'
                        );
                        toolCalls.push({
                          id: currentToolId,
                          name: currentToolName,
                          input: toolInput,
                        });
                      } catch (parseErr) {
                        console.error(
                          '[tool-parse] Failed to parse tool input:',
                          currentToolInputJson
                        );
                      }
                      inToolUseBlock = false;
                    }

                    // Message stop reason
                    if (parsed.type === 'message_delta') {
                      if (parsed.delta?.stop_reason === 'tool_use') {
                        finishReason = 'tool_use';
                      } else if (parsed.delta?.stop_reason === 'max_tokens') {
                        finishReason = 'length';
                      } else if (parsed.delta?.stop_reason === 'end_turn') {
                        finishReason = 'stop';
                      }
                    }
                  } catch (e) {
                    /* skip invalid JSON */
                  }
                }
              }
            }
            return {
              success: true,
              text: collectedText,
              finishReason,
              toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
            };
          }

          // Stream from OpenAI-compatible provider — with tool calling support
          // Returns: { success, text, finishReason, toolCalls? }
          async function streamOpenAICompatible(
            apiUrl: string,
            apiKey: string,
            modelName: string,
            messagesToSend: any[],
            providerMaxTokens: number,
            tools?: ToolDefinition[]
          ): Promise<StreamResult> {
            const requestBody: any = {
              model: modelName,
              messages: messagesToSend,
              temperature,
              max_tokens: providerMaxTokens,
              stream: true,
            };

            // Add tools in OpenAI format
            if (tools && tools.length > 0) {
              requestBody.tools = getToolsForOpenAI(tools);
            }

            const response = await fetch(apiUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify(requestBody),
            });

            if (!response.ok) {
              const errorData = await response.text();
              console.error(`[cascade] ${modelName} failed:`, errorData);
              throw new Error(`API error: ${response.status}`);
            }

            const reader = response.body?.getReader();
            if (!reader) throw new Error('No reader available');

            const decoder = new TextDecoder();
            let buffer = '';
            let collectedText = '';
            let finishReason = 'stop';
            const toolCallBuffers = new Map<
              number,
              { id: string; name: string; arguments: string }
            >();

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  if (data === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(data);

                    // Regular text content
                    const token = parsed.choices?.[0]?.delta?.content;
                    if (token) {
                      collectedText += token;
                      controller.enqueue(
                        encoder.encode(`data: ${JSON.stringify({ token })}\n\n`)
                      );
                    }

                    // Tool calls in delta — LLM decided to call a function
                    const deltaToolCalls =
                      parsed.choices?.[0]?.delta?.tool_calls;
                    if (deltaToolCalls) {
                      for (const tc of deltaToolCalls) {
                        const idx = tc.index ?? 0;
                        if (!toolCallBuffers.has(idx)) {
                          toolCallBuffers.set(idx, {
                            id: tc.id || '',
                            name: '',
                            arguments: '',
                          });
                          if (tc.function?.name) {
                            controller.enqueue(
                              encoder.encode(
                                `data: ${JSON.stringify({ token: `\n\n🔧 *Using ${tc.function.name}...*\n\n` })}\n\n`
                              )
                            );
                          }
                        }
                        const buf = toolCallBuffers.get(idx)!;
                        if (tc.id) buf.id = tc.id;
                        if (tc.function?.name) buf.name = tc.function.name;
                        if (tc.function?.arguments)
                          buf.arguments += tc.function.arguments;
                      }
                    }

                    // Detect finish reason
                    const fr = parsed.choices?.[0]?.finish_reason;
                    if (fr === 'tool_calls') finishReason = 'tool_calls';
                    if (fr === 'length') finishReason = 'length';
                    if (fr === 'stop') finishReason = 'stop';
                  } catch (e) {
                    /* skip invalid JSON */
                  }
                }
              }
            }

            // Convert collected tool call buffers to tool calls
            const toolCalls: ToolCall[] = [];
            for (const [, buf] of toolCallBuffers) {
              try {
                toolCalls.push({
                  id: buf.id,
                  name: buf.name,
                  input: JSON.parse(buf.arguments || '{}'),
                });
              } catch (parseErr) {
                console.error(
                  '[tool-parse] Failed to parse tool arguments:',
                  buf.arguments
                );
              }
            }

            return {
              success: true,
              text: collectedText,
              finishReason,
              toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
            };
          }

          // ═══════════════════════════════════════════════════════════════════
          // CASCADE EXECUTION — Never fail, exhaust ALL providers
          // With tool calling loop: model calls tools → backend executes → results fed back
          // ═══════════════════════════════════════════════════════════════════
          const MAX_TOOL_ROUNDS = 3; // Reduced from 5 to prevent long waits on persistent failures
          const TOOL_CAPABLE_PROVIDERS = new Set(['anthropic', 'openai']);
          const userId = resolvedUserId;
          // Track per-tool call counts to prevent over-generation
          const toolCallCounts: Record<string, number> = {};
          const TOOL_CALL_LIMITS: Record<string, number> = {
            generate_image: 3,
            generate_video: 2,
            create_file: 3,
            read_file: 3,
            list_files: 3,
          };
          // Track consecutive failures per tool — break loop after 2 failures of same tool
          const toolFailureCounts: Record<string, number> = {};

          let accumulatedResponse = '';
          let isComplete = false;
          let anyProviderWorked = false;

          const cascadeOrder = [...PROVIDER_CASCADE];

          console.log(
            `[cascade] Starting provider cascade (requested: ${provider}/${model})`
          );

          for (const providerConfig of cascadeOrder) {
            if (isComplete) break;

            const apiKey = getProviderApiKey(providerConfig.name, apiKeys);
            const backupKey =
              providerConfig.name === 'openai' ? apiKeys.openaiBackup : null;

            if (!apiKey && !backupKey) {
              console.log(
                `[cascade] Skipping ${providerConfig.name} — no API key`
              );
              continue;
            }

            let currentMessages = [...messages];
            if (accumulatedResponse) {
              currentMessages.push({
                role: 'assistant',
                content: accumulatedResponse,
              });
              currentMessages.push({
                role: 'user',
                content:
                  'Continue exactly from where you left off. Do not repeat any previous content. Continue seamlessly.',
              });
            }

            const providerMaxTokens = Math.min(
              maxTokens,
              providerConfig.maxTokens
            );

            // Only give tools to capable providers (Anthropic + OpenAI)
            const supportsTools = TOOL_CAPABLE_PROVIDERS.has(
              providerConfig.name
            );
            const toolsForProvider = supportsTools
              ? TOOL_DEFINITIONS
              : undefined;

            const keysToTry = apiKey ? [apiKey] : [];
            if (backupKey && !keysToTry.includes(backupKey))
              keysToTry.push(backupKey);

            let providerSucceeded = false;

            for (const currentKey of keysToTry) {
              if (providerSucceeded || isComplete) break;

              for (const modelName of providerConfig.models) {
                if (isModelFailed(providerConfig.name, modelName)) {
                  console.log(
                    `[cascade] Skipping ${providerConfig.name}/${modelName} — in failed cache`
                  );
                  continue;
                }

                console.log(
                  `[cascade] Trying ${providerConfig.name}/${modelName}...`
                );

                try {
                  // ═══════════════════════════════════════════════════════════
                  // TOOL CALLING LOOP
                  // Model may call tools multiple times before giving final response
                  // Max rounds prevents infinite loops
                  // ═══════════════════════════════════════════════════════════
                  let toolRound = 0;
                  let roundMessages = providerConfig.isAnthropic
                    ? [...currentMessages]
                    : providerConfig.supportsVision
                      ? [...currentMessages]
                      : [...getTextOnlyMessages()];
                  let lastResult: StreamResult | null = null;

                  while (toolRound < MAX_TOOL_ROUNDS) {
                    toolRound++;

                    if (providerConfig.isAnthropic) {
                      lastResult = await streamAnthropic(
                        currentKey,
                        modelName,
                        roundMessages,
                        providerMaxTokens,
                        toolsForProvider
                      );
                    } else {
                      lastResult = await streamOpenAICompatible(
                        providerConfig.apiUrl,
                        currentKey,
                        modelName,
                        roundMessages,
                        providerMaxTokens,
                        toolsForProvider
                      );
                    }

                    if (!lastResult.success) break;

                    // No tool calls — response is complete
                    if (
                      !lastResult.toolCalls ||
                      lastResult.toolCalls.length === 0
                    ) {
                      break;
                    }

                    // ═══════════════════════════════════════════════════════
                    // EXECUTE TOOL CALLS — Backend handles actual execution
                    // ═══════════════════════════════════════════════════════
                    console.log(
                      `[tool-loop] Round ${toolRound}: ${lastResult.toolCalls.length} tool call(s)`
                    );

                    if (providerConfig.isAnthropic) {
                      // Anthropic format: assistant content blocks + user tool_result
                      const assistantContent: any[] = [];
                      if (lastResult.text) {
                        assistantContent.push({
                          type: 'text',
                          text: lastResult.text,
                        });
                      }
                      for (const tc of lastResult.toolCalls) {
                        assistantContent.push({
                          type: 'tool_use',
                          id: tc.id,
                          name: tc.name,
                          input: tc.input,
                        });
                      }
                      roundMessages.push({
                        role: 'assistant',
                        content: assistantContent,
                      });

                      // Execute tools and build results
                      const toolResults: any[] = [];
                      for (const tc of lastResult.toolCalls) {
                        // Enforce per-tool call limits
                        toolCallCounts[tc.name] = (toolCallCounts[tc.name] || 0) + 1;
                        const limit = TOOL_CALL_LIMITS[tc.name];
                        if (limit && toolCallCounts[tc.name] > limit) {
                          console.log(`[tool-exec] ${tc.name} hit limit (${limit}), skipping`);
                          toolResults.push({
                            type: 'tool_result',
                            tool_use_id: tc.id,
                            content: `Error: Maximum ${limit} ${tc.name} calls reached per response. Please present the results you have so far.`,
                          });
                          continue;
                        }
                        console.log(
                          `[tool-exec] Executing ${tc.name}:`,
                          JSON.stringify(tc.input).substring(0, 200)
                        );
                        const toolResult = await executeToolCall(
                          tc.name,
                          tc.input,
                          userId,
                          agentId
                        );
                        let resultContent = toolResult.success
                          ? typeof toolResult.data === 'string'
                            ? toolResult.data
                            : JSON.stringify(toolResult.data, null, 2)
                          : `Error: ${toolResult.error}`;
                        // Track consecutive tool failures
                        if (!toolResult.success) {
                          toolFailureCounts[tc.name] = (toolFailureCounts[tc.name] || 0) + 1;
                          if (toolFailureCounts[tc.name] >= 2) {
                            resultContent = `Error: ${tc.name} has failed ${toolFailureCounts[tc.name]} consecutive times. Do NOT retry this tool. Present the content directly in your response instead.`;
                          }
                        } else {
                          toolFailureCounts[tc.name] = 0; // Reset on success
                        }
                        // Strip base64 data URLs from tool results — they cause token explosion
                        // Replace with placeholder so model knows to use the URL/downloadUrl instead
                        resultContent = resultContent.replace(
                          /data:image\/[a-zA-Z+]+;base64,[A-Za-z0-9+/=]{100,}/g,
                          '[base64 image data — use the url or downloadUrl field instead]'
                        );
                        // Truncate very large results to prevent token overflow
                        if (resultContent.length > 10000) {
                          resultContent =
                            resultContent.substring(0, 10000) +
                            '\n... [truncated]';
                        }
                        toolResults.push({
                          type: 'tool_result',
                          tool_use_id: tc.id,
                          content: resultContent,
                        });
                      }
                      roundMessages.push({
                        role: 'user',
                        content: toolResults,
                      });
                    } else {
                      // OpenAI format: assistant with tool_calls + tool role messages
                      const assistantMsg: any = {
                        role: 'assistant',
                        content: lastResult.text || null,
                        tool_calls: lastResult.toolCalls.map((tc) => ({
                          id: tc.id,
                          type: 'function',
                          function: {
                            name: tc.name,
                            arguments: JSON.stringify(tc.input),
                          },
                        })),
                      };
                      roundMessages.push(assistantMsg);

                      for (const tc of lastResult.toolCalls) {
                        // Enforce per-tool call limits
                        toolCallCounts[tc.name] = (toolCallCounts[tc.name] || 0) + 1;
                        const limit = TOOL_CALL_LIMITS[tc.name];
                        if (limit && toolCallCounts[tc.name] > limit) {
                          console.log(`[tool-exec] ${tc.name} hit limit (${limit}), skipping`);
                          roundMessages.push({
                            role: 'tool',
                            tool_call_id: tc.id,
                            content: `Error: Maximum ${limit} ${tc.name} calls reached per response. Please present the results you have so far.`,
                          });
                          continue;
                        }
                        console.log(
                          `[tool-exec] Executing ${tc.name}:`,
                          JSON.stringify(tc.input).substring(0, 200)
                        );
                        const toolResult = await executeToolCall(
                          tc.name,
                          tc.input,
                          userId,
                          agentId
                        );
                        let resultContent = toolResult.success
                          ? typeof toolResult.data === 'string'
                            ? toolResult.data
                            : JSON.stringify(toolResult.data, null, 2)
                          : `Error: ${toolResult.error}`;
                        // Track consecutive tool failures
                        if (!toolResult.success) {
                          toolFailureCounts[tc.name] = (toolFailureCounts[tc.name] || 0) + 1;
                          if (toolFailureCounts[tc.name] >= 2) {
                            resultContent = `Error: ${tc.name} has failed ${toolFailureCounts[tc.name]} consecutive times. Do NOT retry this tool. Present the content directly in your response instead.`;
                          }
                        } else {
                          toolFailureCounts[tc.name] = 0; // Reset on success
                        }
                        // Strip base64 data URLs from tool results
                        resultContent = resultContent.replace(
                          /data:image\/[a-zA-Z+]+;base64,[A-Za-z0-9+/=]{100,}/g,
                          '[base64 image data — use the url or downloadUrl field instead]'
                        );
                        if (resultContent.length > 10000) {
                          resultContent =
                            resultContent.substring(0, 10000) +
                            '\n... [truncated]';
                        }
                        roundMessages.push({
                          role: 'tool',
                          tool_call_id: tc.id,
                          content: resultContent,
                        });
                      }
                    }
                    // Loop continues — model processes tool results
                  }

                  // Process final result
                  if (
                    lastResult &&
                    (lastResult.text.length > 0 || lastResult.toolCalls)
                  ) {
                    anyProviderWorked = true;
                    accumulatedResponse += lastResult.text;
                    providerSucceeded = true;

                    if (
                      lastResult.finishReason === 'stop' ||
                      lastResult.finishReason === 'end_turn'
                    ) {
                      isComplete = true;
                      console.log(
                        `[cascade] ✅ Complete! ${providerConfig.name}/${modelName} finished normally`
                      );
                    } else if (lastResult.finishReason === 'length') {
                      console.log(
                        `[cascade] ⚡ ${providerConfig.name}/${modelName} hit token limit (${accumulatedResponse.length} chars so far) — continuing with next provider`
                      );
                    }
                    break;
                  }
                } catch (err) {
                  console.error(
                    `[cascade] ${providerConfig.name}/${modelName} error:`,
                    (err as Error).message
                  );
                  markModelFailed(providerConfig.name, modelName);
                  continue;
                }
              }
            }
          }

          // If nothing worked at all, send error
          if (!anyProviderWorked) {
            console.error(
              '[cascade] ALL providers exhausted — no response generated'
            );
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ error: 'All AI providers are temporarily unavailable. Please try again in a few minutes.' })}\n\n`
              )
            );
          } else if (!isComplete) {
            console.log(
              `[cascade] Response may be partial (${accumulatedResponse.length} chars) — all providers exhausted or hit limits`
            );
          }

          // Send done signal
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
          );
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          try {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ error: 'Streaming failed: ' + (error as Error).message })}\n\n`
              )
            );
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
            );
            controller.close();
          } catch (closeError) {
            // Controller already closed, ignore
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Stream API error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
