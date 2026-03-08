/**
 * CANVAS BUILD AI SERVICE
 * Multi-provider AI chat with credit-based billing
 * 
 * Supported Providers:
 * - Anthropic (Claude)
 * - OpenAI (GPT-4, GPT-4o)
 * - Google (Gemini)
 * - Mistral
 * - xAI (Grok)
 * - Groq
 * - Cerebras
 */

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../lib/prisma.js';
// ============================================================================
// TOOLS HEADQUARTERS - All tools come from ONE place
// ============================================================================
import { ALL_TOOLS as TOOL_DEFINITIONS, executeTool, getToolsForMode } from './toolsHeadquarters.js';
import { uploadImage, isConfigured as s3Configured } from './imageStorage.js';

// ============================================================================
// PROVIDER CONFIGURATIONS
// ============================================================================

const PROVIDERS = {
  anthropic: {
    name: 'Anthropic',
    models: {
      'claude-sonnet-4-20250514': { inputCost: 0.003, outputCost: 0.015 },
      'claude-opus-4-20250514': { inputCost: 0.015, outputCost: 0.075 },
      'claude-3-5-haiku-20241022': { inputCost: 0.00025, outputCost: 0.00125 },
    },
  },
  openai: {
    name: 'OpenAI',
    models: {
      'gpt-4.1': { inputCost: 0.005, outputCost: 0.015 },
      'gpt-4.1-mini': { inputCost: 0.00015, outputCost: 0.0006 },
      'gpt-4o': { inputCost: 0.005, outputCost: 0.015 },
      'gpt-4o-mini': { inputCost: 0.00015, outputCost: 0.0006 },
      'o3-mini': { inputCost: 0.01, outputCost: 0.03 },
      'o1': { inputCost: 0.03, outputCost: 0.06 },
    },
  },
  gemini: {
    name: 'Google Gemini',
    models: {
      'gemini-2.5-pro-preview-06-05': { inputCost: 0.00125, outputCost: 0.005 },
      'gemini-2.5-flash-preview-05-20': { inputCost: 0.000075, outputCost: 0.0003 },
      'gemini-2.0-flash': { inputCost: 0.00, outputCost: 0.00 }, // Free tier
    },
  },
  mistral: {
    name: 'Mistral',
    models: {
      'mistral-large-2501': { inputCost: 0.002, outputCost: 0.006 },
      'codestral-latest': { inputCost: 0.0027, outputCost: 0.0081 },
      'mistral-small-latest': { inputCost: 0.0002, outputCost: 0.0006 },
    },
  },
  xai: {
    name: 'xAI',
    models: {
      'grok-3': { inputCost: 0.002, outputCost: 0.01 },
      'grok-3-fast': { inputCost: 0.001, outputCost: 0.005 },
      'grok-3-mini': { inputCost: 0.0002, outputCost: 0.001 },
    },
  },
  groq: {
    name: 'Groq',
    models: {
      'llama-3.3-70b-versatile': { inputCost: 0.00059, outputCost: 0.00079 },
      'llama-3.3-70b-specdec': { inputCost: 0.00059, outputCost: 0.00079 },
      'llama-3.1-8b-instant': { inputCost: 0.00005, outputCost: 0.00008 },
    },
  },
  cerebras: {
    name: 'Cerebras',
    models: {
      'llama-3.3-70b': { inputCost: 0.0006, outputCost: 0.0006 },
      'llama3.1-8b': { inputCost: 0.0001, outputCost: 0.0001 },
    },
  },
};

// Credit multiplier - adds 25% margin to actual API cost
// 1 credit = $0.10 → 12.5 credits per $1 of API cost → user pays $1.25 for $1 API cost
// Margin covers EC2, RDS, bandwidth, and profit
const CREDIT_MULTIPLIER = 12.5;

// Minimum charge per request (to cover overhead costs)
const MIN_COST_PER_REQUEST = 0.01; // 0.01 credits minimum

// ============================================================================
// PROVIDER CLIENTS
// ============================================================================

let anthropicClient = null;
let openaiClient = null;
let geminiClient = null;
let mistralClient = null;
let xaiClient = null;
let groqClient = null;
let cerebrasClient = null;

function initializeClients() {
  if (process.env.ANTHROPIC_API_KEY) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }

  if (process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  if (process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }

  if (process.env.MISTRAL_API_KEY) {
    mistralClient = new OpenAI({
      apiKey: process.env.MISTRAL_API_KEY,
      baseURL: 'https://api.mistral.ai/v1',
    });
  }

  if (process.env.XAI_API_KEY) {
    xaiClient = new OpenAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: 'https://api.x.ai/v1',
    });
  }

  if (process.env.GROQ_API_KEY) {
    groqClient = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  if (process.env.CEREBRAS_API_KEY) {
    cerebrasClient = new OpenAI({
      apiKey: process.env.CEREBRAS_API_KEY,
      baseURL: 'https://api.cerebras.ai/v1',
    });
  }
}

initializeClients();

// ============================================================================
// AI SERVICE CLASS
// ============================================================================

export class AIService {
  constructor(user) {
    this.user = user;
  }

  /**
   * Get available providers
   */
  static getAvailableProviders() {
    const available = {};

    if (anthropicClient) available.anthropic = PROVIDERS.anthropic;
    if (openaiClient) available.openai = PROVIDERS.openai;
    if (geminiClient) available.gemini = PROVIDERS.gemini;
    if (mistralClient) available.mistral = PROVIDERS.mistral;
    if (xaiClient) available.xai = PROVIDERS.xai;
    if (groqClient) available.groq = PROVIDERS.groq;
    if (cerebrasClient) available.cerebras = PROVIDERS.cerebras;

    return available;
  }

  /**
   * Calculate credit cost for a message
   * Cost = (input_tokens/1000 * input_cost + output_tokens/1000 * output_cost) * MULTIPLIER
   * Minimum cost applies to prevent free usage
   */
  static calculateCost(provider, model, inputTokens, outputTokens) {
    const providerConfig = PROVIDERS[provider];
    if (!providerConfig) {
      console.log(`[Credit] Unknown provider: ${provider}, using minimum cost`);
      return MIN_COST_PER_REQUEST;
    }

    const modelConfig = providerConfig.models[model];
    if (!modelConfig) {
      console.log(`[Credit] Unknown model: ${model} for ${provider}, using minimum cost`);
      return MIN_COST_PER_REQUEST;
    }

    // Calculate raw API cost
    const inputCost = (inputTokens / 1000) * modelConfig.inputCost;
    const outputCost = (outputTokens / 1000) * modelConfig.outputCost;
    const rawCost = inputCost + outputCost;

    // Apply multiplier and ensure minimum
    const finalCost = Math.max(rawCost * CREDIT_MULTIPLIER, MIN_COST_PER_REQUEST);

    console.log(`[Credit] ${provider}/${model}: ${inputTokens} in + ${outputTokens} out = $${rawCost.toFixed(6)} * ${CREDIT_MULTIPLIER}x = ${finalCost.toFixed(4)} credits`);

    return finalCost;
  }

  // Endpoint → appId mapping (shared between checkCredits and deductCredits)
  static endpointToApp = {
    'chat': 'neural-chat',
    'audio': 'neural-chat',
    'image': 'neural-chat',        // image gen from neural-chat
    'canvas': 'canvas-studio',     // default for canvas routes
    'canvas-chat': 'canvas-studio',
    'code': 'maula-editor',
    'generate': 'gen-craft-pro',
    'deploy': 'gen-craft-pro',
    'build': 'gen-craft-pro',
  };

  /**
   * Resolve which app's credit pool to use.
   * If creditAppId is explicitly provided, use that (overrides endpoint mapping).
   * Otherwise, use the endpoint → appId mapping.
   */
  static resolveAppId(endpoint = 'chat', creditAppId = null) {
    if (creditAppId) return creditAppId;
    return AIService.endpointToApp[endpoint] || 'neural-chat';
  }

  /**
   * Check if user has enough credits — reads from DATABASE, not stale in-memory snapshot.
   * This prevents race conditions where concurrent requests all pass stale balance checks.
   */
  async checkCredits(estimatedCost = 0.01, endpoint = 'chat', creditAppId = null) {
    const appId = AIService.resolveAppId(endpoint, creditAppId);
    try {
      const appCredits = await prisma.userCredits.findUnique({
        where: { userId_appId: { userId: this.user.id, appId } },
      });
      const balance = Number(appCredits?.balance || 0);
      return balance >= estimatedCost;
    } catch (error) {
      console.error(`[Credit] Error checking credits:`, error);
      // Fallback to in-memory for resilience — but log the failure
      const creditsArr = this.user.credits || [];
      if (Array.isArray(creditsArr)) {
        const appCreds = creditsArr.find(c => c.appId === appId);
        return Number(appCreds?.balance || 0) >= estimatedCost;
      }
      return Number(creditsArr?.balance || 0) >= estimatedCost;
    }
  }

  /**
   * Deduct credits after usage
   * With per-app credit system, deducts from the app with available balance.
   * Endpoint mapping: chat/audio/image → neural-chat, canvas → canvas-studio, code → maula-editor, generate/deploy/build → gen-craft-pro
   * Use creditAppId to override the mapping (e.g., canvas-app passes 'neural-chat')
   */
  async deductCredits(cost, provider, model, inputTokens, outputTokens, sessionId = null, endpoint = 'chat', creditAppId = null) {
    if (cost <= 0) {
      console.log(`[Credit] Skipping deduction - cost is ${cost}`);
      return 0;
    }

    // Map endpoint to app — each app has its own credit pool, no cross-app fallback
    const appId = AIService.resolveAppId(endpoint, creditAppId);

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Only deduct from the specific app's credit pool — no cross-app fallback
        let currentCredits = await tx.userCredits.findUnique({
          where: { userId_appId: { userId: this.user.id, appId } },
        });

        if (!currentCredits) {
          console.log(`[Credit] No credits record for user ${this.user.id} app ${appId}`);
          return null;
        }

        // SECURITY: Optimistic lock — verify balance >= cost inside transaction
        // This prevents race conditions where concurrent requests pass the check
        if (Number(currentCredits.balance) < cost) {
          console.log(`[Credit] Insufficient credits for user ${this.user.id} app ${appId}: ${currentCredits.balance} < ${cost}`);
          return null;
        }

        const balanceBefore = Number(currentCredits.balance);

        // Update balance using the composite key
        const updatedCredits = await tx.userCredits.update({
          where: { userId_appId: { userId: this.user.id, appId } },
          data: {
            balance: { decrement: cost },
            lifetimeSpent: { increment: cost },
          },
        });

        const balanceAfter = Number(updatedCredits.balance);

        // Record transaction
        await tx.creditTransaction.create({
          data: {
            userCreditsId: updatedCredits.id,
            type: 'USAGE',
            amount: -cost,
            balanceAfter: balanceAfter,
            description: `${provider}/${model} - ${inputTokens + outputTokens} tokens (${endpoint})`,
            referenceId: sessionId,
            referenceType: endpoint,
          },
        });

        // Log usage
        await tx.usageLog.create({
          data: {
            userId: this.user.id,
            sessionId,
            provider,
            model,
            endpoint: endpoint,
            inputTokens,
            outputTokens,
            totalTokens: inputTokens + outputTokens,
            creditsCost: cost,
            sourceApp: appId,
          },
        });

        console.log(`[Credit] Deducted ${cost.toFixed(4)} credits from user ${this.user.id} (${appId}): ${balanceBefore.toFixed(2)} -> ${balanceAfter.toFixed(2)}`);

        return { balanceBefore, balanceAfter, cost };
      });

      return cost;
    } catch (error) {
      console.error(`[Credit] Error deducting credits:`, error);
      throw error;
    }
  }

  /**
   * Chat with Anthropic Claude (supports vision)
   */
  async chatAnthropic(messages, model = 'claude-sonnet-4-20250514', options = {}) {
    if (!anthropicClient) throw new Error('Anthropic not configured');

    const startTime = Date.now();

    // Format messages, handling image in the last user message if present
    const formattedMessages = messages.map((m, idx) => {
      const isLastMessage = idx === messages.length - 1;
      const hasImage = isLastMessage && options.image;

      if (hasImage && m.role === 'user') {
        // Multimodal message with image — use URL (S3) instead of base64
        const imageSource = options.image.url
          ? { type: 'url', url: options.image.url }
          : { type: 'base64', media_type: options.image.mimeType, data: options.image.data.replace(/^data:[^;]+;base64,/, '') };
        return {
          role: 'user',
          content: [
            { type: 'image', source: imageSource },
            { type: 'text', text: m.content },
          ],
        };
      }

      return {
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      };
    });

    const response = await anthropicClient.messages.create({
      model,
      max_tokens: options.maxTokens || 4096,
      system: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.',
      messages: formattedMessages,
    });

    const inputTokens = response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;
    const cost = AIService.calculateCost('anthropic', model, inputTokens, outputTokens);
    const latency = Date.now() - startTime;

    await this.deductCredits(cost, 'anthropic', model, inputTokens, outputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    return {
      content: response.content[0].text,
      provider: 'anthropic',
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      creditsCost: cost,
      latencyMs: latency,
    };
  }

  /**
   * Chat with OpenAI (supports vision for gpt-4.1 and gpt-4o)
   */
  async chatOpenAI(messages, model = 'gpt-4.1', options = {}) {
    if (!openaiClient) throw new Error('OpenAI not configured');

    const startTime = Date.now();

    // Format messages, handling image in the last user message if present
    const formattedMessages = [
      { role: 'system', content: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.' },
      ...messages.map((m, idx) => {
        const isLastMessage = idx === messages.length - 1;
        const hasImage = isLastMessage && options.image;

        if (hasImage && m.role === 'user') {
          // Multimodal message with image — use URL instead of base64
          const imageUrl = options.image.url || options.image.data;
          return {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: imageUrl } },
              { type: 'text', text: m.content },
            ],
          };
        }

        return { role: m.role, content: m.content };
      }),
    ];

    const response = await openaiClient.chat.completions.create({
      model,
      max_tokens: options.maxTokens || 4096,
      messages: formattedMessages,
    });

    const inputTokens = response.usage.prompt_tokens;
    const outputTokens = response.usage.completion_tokens;
    const cost = AIService.calculateCost('openai', model, inputTokens, outputTokens);
    const latency = Date.now() - startTime;

    await this.deductCredits(cost, 'openai', model, inputTokens, outputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    return {
      content: response.choices[0].message.content,
      provider: 'openai',
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      creditsCost: cost,
      latencyMs: latency,
    };
  }

  /**
   * Chat with Google Gemini (supports vision)
   */
  async chatGemini(messages, model = 'gemini-2.0-flash', options = {}) {
    if (!geminiClient) throw new Error('Gemini not configured');

    const startTime = Date.now();

    const genModel = geminiClient.getGenerativeModel({
      model,
      systemInstruction: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.',
    });

    // Format messages for Gemini
    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));

    const chat = genModel.startChat({ history });
    const lastMessage = messages[messages.length - 1];

    // Build parts array for the last message
    const parts = [];

    // Add image if present — use URL when available
    if (options.image) {
      if (options.image.url) {
        // Gemini can fetch from URL via fileData
        parts.push({
          fileData: {
            mimeType: options.image.mimeType,
            fileUri: options.image.url,
          },
        });
      } else {
        const imageData = options.image.data.replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: options.image.mimeType,
            data: imageData,
          },
        });
      }
    }

    // Add text
    parts.push({ text: lastMessage.content });

    const result = await chat.sendMessage(parts);

    const response = await result.response;
    const text = response.text();

    // Estimate tokens for Gemini (they don't always provide exact counts)
    const inputTokens = response.usageMetadata?.promptTokenCount ||
      Math.ceil(messages.reduce((acc, m) => acc + m.content.length / 4, 0));
    const outputTokens = response.usageMetadata?.candidatesTokenCount ||
      Math.ceil(text.length / 4);

    const cost = AIService.calculateCost('gemini', model, inputTokens, outputTokens);
    const latency = Date.now() - startTime;

    await this.deductCredits(cost, 'gemini', model, inputTokens, outputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    return {
      content: text,
      provider: 'gemini',
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      creditsCost: cost,
      latencyMs: latency,
    };
  }

  /**
   * Chat with OpenAI-compatible providers (Mistral, xAI, Groq, Cerebras)
   */
  async chatOpenAICompatible(client, providerName, messages, model, options = {}) {
    if (!client) throw new Error(`${providerName} not configured`);

    const startTime = Date.now();

    const response = await client.chat.completions.create({
      model,
      max_tokens: options.maxTokens || 4096,
      messages: [
        { role: 'system', content: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.' },
        ...messages.map(m => ({ role: m.role, content: m.content })),
      ],
    });

    const inputTokens = response.usage?.prompt_tokens || 0;
    const outputTokens = response.usage?.completion_tokens || 0;
    const cost = AIService.calculateCost(providerName, model, inputTokens, outputTokens);
    const latency = Date.now() - startTime;

    await this.deductCredits(cost, providerName, model, inputTokens, outputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    return {
      content: response.choices[0].message.content,
      provider: providerName,
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      creditsCost: cost,
      latencyMs: latency,
    };
  }

  /**
   * Universal chat method - routes to appropriate provider
   */
  async chat(messages, provider, model, options = {}) {
    // Check credits for the specific app
    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'chat', options.creditAppId);
    if (!hasCredits) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    switch (provider) {
      case 'anthropic':
        return this.chatAnthropic(messages, model, options);

      case 'openai':
        return this.chatOpenAI(messages, model, options);

      case 'gemini':
        return this.chatGemini(messages, model, options);

      case 'mistral':
        return this.chatOpenAICompatible(mistralClient, 'mistral', messages, model, options);

      case 'xai':
        return this.chatOpenAICompatible(xaiClient, 'xai', messages, model, options);

      case 'groq':
        return this.chatOpenAICompatible(groqClient, 'groq', messages, model, options);

      case 'cerebras':
        return this.chatOpenAICompatible(cerebrasClient, 'cerebras', messages, model, options);

      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  /**
   * Chat with automatic fallback chain
   * Tries providers in order: anthropic → openai → xai → gemini → mistral → groq → cerebras
   * Never refuses a user request
   */
  async chatWithFallback(messages, primaryProvider, primaryModel, options = {}) {
    // Check credits for the specific app (only once — same user for all attempts)
    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'chat', options.creditAppId);
    if (!hasCredits) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    // Fallback chain: primary requested, then others in priority order
    // Provider priority: Anthropic leads, then full fallback chain
    const FALLBACK_CHAIN = [
      { provider: 'anthropic', model: 'claude-sonnet-4-20250514' },
      { provider: 'openai', model: 'gpt-4.1' },
      { provider: 'xai', model: 'grok-3' },
      { provider: 'gemini', model: 'gemini-2.5-pro-preview-06-05' },
      { provider: 'mistral', model: 'mistral-large-2501' },
      { provider: 'groq', model: 'llama-3.3-70b-versatile' },
      { provider: 'cerebras', model: 'llama-3.3-70b' },
    ];

    // Build ordered attempts: primary first, then fallback chain (skip duplicate of primary)
    const attempts = [
      { provider: primaryProvider, model: primaryModel },
      ...FALLBACK_CHAIN.filter(f => f.provider !== primaryProvider),
    ];

    const errors = [];

    for (const attempt of attempts) {
      try {
        console.log(`[AI Fallback] Trying ${attempt.provider}/${attempt.model}...`);
        const result = await this.chat(messages, attempt.provider, attempt.model, options);
        if (attempt.provider !== primaryProvider) {
          console.log(`[AI Fallback] Succeeded with fallback: ${attempt.provider}/${attempt.model}`);
        }
        return result;
      } catch (err) {
        // Don't fallback on credit errors — that's a user problem, not a provider problem
        if (err.message === 'INSUFFICIENT_CREDITS') throw err;

        console.warn(`[AI Fallback] ${attempt.provider}/${attempt.model} failed: ${err.message}`);
        errors.push({ provider: attempt.provider, model: attempt.model, error: err.message });
      }
    }

    // All providers failed — throw aggregate error
    console.error('[AI Fallback] All providers failed:', errors);
    throw new Error(`All AI providers failed. Last error: ${errors[errors.length - 1]?.error || 'Unknown'}`);
  }

  // ============================================================================
  // IMAGE GENERATION (OpenAI DALL-E)
  // ============================================================================

  /**
   * Detect if a user message is requesting image generation
   */
  static isImageRequest(message) {
    const lower = message.toLowerCase();
    const imageKeywords = [
      'generate image', 'generate a image', 'generate an image',
      'create image', 'create a image', 'create an image',
      'make image', 'make a image', 'make an image',
      'generate picture', 'generate a picture',
      'create picture', 'create a picture',
      'make picture', 'make a picture',
      'draw', 'draw me', 'draw a', 'draw an',
      'paint', 'paint me', 'paint a', 'paint an',
      'sketch', 'sketch me', 'sketch a',
      'design image', 'design a image', 'design an image',
      'design picture', 'design a picture',
      'create art', 'make art', 'generate art',
      'create illustration', 'make illustration',
      'create photo', 'make photo', 'generate photo',
      'create wallpaper', 'make wallpaper',
      'create logo', 'make logo', 'design logo',
      'create icon', 'make icon', 'design icon',
      'create banner', 'make banner', 'design banner',
      'create poster', 'make poster', 'design poster',
      'show me a picture', 'show me an image',
      'give me a picture', 'give me an image',
      'can you draw', 'can you create an image',
      'can you generate an image', 'can you make an image',
      'i want a picture', 'i want an image',
      'i need a picture', 'i need an image',
      'picture of', 'image of',
    ];
    return imageKeywords.some(kw => lower.includes(kw));
  }

  /**
   * Generate an image using OpenAI DALL-E 3
   */
  async generateImage(prompt, options = {}) {
    if (!openaiClient) throw new Error('OpenAI not configured for image generation');

    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'image', options.creditAppId);
    if (!hasCredits) throw new Error('INSUFFICIENT_CREDITS');

    const startTime = Date.now();

    try {
      const response = await openaiClient.images.generate({
        model: options.model || 'dall-e-3',
        prompt,
        n: 1,
        size: options.size || '1024x1024',
        quality: options.quality || 'hd',
        response_format: 'url',
      });

      const imageUrl = response.data[0].url;
      const revisedPrompt = response.data[0].revised_prompt;
      const latency = Date.now() - startTime;

      // DALL-E 3 pricing: $0.08 HD 1024x1024 (default)
      const rawCost = 0.08;
      const cost = Math.max(rawCost * CREDIT_MULTIPLIER, MIN_COST_PER_REQUEST);

      await this.deductCredits(cost, 'openai', 'dall-e-3', 0, 0, options.sessionId, options.endpoint || 'image', options.creditAppId);

      console.log(`[AI] Image generated in ${latency}ms, cost: ${cost.toFixed(4)} credits`);

      return {
        imageUrl,
        revisedPrompt,
        provider: 'openai',
        model: 'dall-e-3',
        creditsCost: cost,
        latencyMs: latency,
      };
    } catch (err) {
      console.error('[AI] Image generation failed:', err.message);
      throw err;
    }
  }

  // ============================================================================
  // VOICE / TTS (OpenAI)
  // ============================================================================

  /**
   * Detect if a user message is requesting voice/audio generation
   */
  static isVoiceRequest(message) {
    const lower = message.toLowerCase();
    const voiceKeywords = [
      'generate voice', 'generate audio', 'generate speech',
      'create voice', 'create audio', 'create speech',
      'text to speech', 'text-to-speech', 'tts',
      'read aloud', 'speak this', 'say this',
      'convert to audio', 'convert to speech',
      'make audio', 'make voice', 'make speech',
      'voice over', 'voiceover', 'narrate',
    ];
    return voiceKeywords.some(kw => lower.includes(kw));
  }

  /**
   * Generate speech using OpenAI TTS
   */
  async generateSpeech(text, options = {}) {
    if (!openaiClient) throw new Error('OpenAI not configured for TTS');

    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'audio', options.creditAppId);
    if (!hasCredits) throw new Error('INSUFFICIENT_CREDITS');

    const startTime = Date.now();

    try {
      const response = await openaiClient.audio.speech.create({
        model: options.model || 'tts-1',
        voice: options.voice || 'alloy',
        input: text,
        response_format: 'mp3',
      });

      // Upload audio to S3 and return URL
      const buffer = Buffer.from(await response.arrayBuffer());

      let audioData;
      if (s3Configured()) {
        const uploaded = await uploadImage(buffer, { format: 'mp3', prefix: 'audio' });
        audioData = uploaded.url;
      } else {
        // Fallback only if S3 not available
        audioData = `data:audio/mp3;base64,${buffer.toString('base64')}`;
      }
      const latency = Date.now() - startTime;

      // TTS pricing: $0.015 per 1K chars for tts-1
      const charCount = text.length;
      const rawCost = (charCount / 1000) * 0.015;
      const cost = Math.max(rawCost * CREDIT_MULTIPLIER, MIN_COST_PER_REQUEST);

      await this.deductCredits(cost, 'openai', 'tts-1', 0, 0, options.sessionId, options.endpoint || 'audio', options.creditAppId);

      console.log(`[AI] Speech generated in ${latency}ms (${charCount} chars), cost: ${cost.toFixed(4)} credits`);

      return {
        audioData: audioData,
        provider: 'openai',
        model: 'tts-1',
        creditsCost: cost,
        latencyMs: latency,
      };
    } catch (err) {
      console.error('[AI] TTS generation failed:', err.message);
      throw err;
    }
  }

  /**
   * Stream chat response (for providers that support it)
   */
  async *streamChat(messages, provider, model, options = {}) {
    // Check credits for the specific app
    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'chat', options.creditAppId);
    if (!hasCredits) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    const startTime = Date.now();
    let fullContent = '';
    let inputTokens = 0;
    let outputTokens = 0;

    switch (provider) {
      case 'anthropic': {
        if (!anthropicClient) throw new Error('Anthropic not configured');

        const stream = await anthropicClient.messages.stream({
          model,
          max_tokens: options.maxTokens || 4096,
          system: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.',
          messages: messages.map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content,
          })),
        });

        for await (const chunk of stream) {
          if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
            fullContent += chunk.delta.text;
            yield { type: 'text', content: chunk.delta.text };
          }
        }

        const finalMessage = await stream.finalMessage();
        inputTokens = finalMessage.usage.input_tokens;
        outputTokens = finalMessage.usage.output_tokens;
        break;
      }

      case 'openai':
      case 'mistral':
      case 'xai':
      case 'groq':
      case 'cerebras': {
        const client = provider === 'openai' ? openaiClient :
          provider === 'mistral' ? mistralClient :
            provider === 'xai' ? xaiClient :
              provider === 'groq' ? groqClient :
                cerebrasClient;

        if (!client) throw new Error(`${provider} not configured`);

        const stream = await client.chat.completions.create({
          model,
          max_tokens: options.maxTokens || 4096,
          stream: true,
          messages: [
            { role: 'system', content: options.systemPrompt || 'You are Professor Johnny, a brilliant AI professor powered by Onelastai. Be warm, clear, and helpful.' },
            ...messages.map(m => ({ role: m.role, content: m.content })),
          ],
        });

        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            fullContent += content;
            yield { type: 'text', content };
          }
          // Some providers send usage in final chunk
          if (chunk.usage) {
            inputTokens = chunk.usage.prompt_tokens || 0;
            outputTokens = chunk.usage.completion_tokens || 0;
          }
        }

        // Estimate if not provided
        if (!outputTokens) {
          inputTokens = Math.ceil(messages.reduce((acc, m) => acc + m.content.length / 4, 0));
          outputTokens = Math.ceil(fullContent.length / 4);
        }
        break;
      }

      default:
        throw new Error(`Streaming not supported for ${provider}`);
    }

    // Calculate and deduct credits
    const cost = AIService.calculateCost(provider, model, inputTokens, outputTokens);
    const latency = Date.now() - startTime;

    await this.deductCredits(cost, provider, model, inputTokens, outputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    yield {
      type: 'done',
      content: fullContent,
      provider,
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      creditsCost: cost,
      latencyMs: latency,
    };
  }

  // ============================================================================
  // TOOL FORMAT CONVERTERS (for multi-provider support)
  // ============================================================================

  /**
   * Convert Anthropic tool definitions to OpenAI format
   * Anthropic: { name, description, input_schema }
   * OpenAI: { type: 'function', function: { name, description, parameters } }
   */
  static convertToolsToOpenAI(anthropicTools) {
    return anthropicTools.map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.input_schema,
      },
    }));
  }

  /**
   * Convert OpenAI tool calls to Anthropic format for executeTool
   * OpenAI: tool_calls[].function.name, tool_calls[].function.arguments
   * Returns: [{ id, name, input }]
   */
  static convertOpenAIToolCalls(toolCalls) {
    return toolCalls.map(tc => ({
      id: tc.id,
      name: tc.function.name,
      input: typeof tc.function.arguments === 'string'
        ? JSON.parse(tc.function.arguments || '{}')
        : tc.function.arguments,
    }));
  }

  /**
   * Get the fallback chain of providers with working API keys (internal use)
   */
  static getProviderChain() {
    const available = [];
    // Provider priority: Anthropic leads, then full chain
    if (anthropicClient) available.push({ name: 'anthropic', client: anthropicClient, model: 'claude-sonnet-4-20250514' });
    if (openaiClient) available.push({ name: 'openai', client: openaiClient, model: 'gpt-4o' });
    if (xaiClient) available.push({ name: 'xai', client: xaiClient, model: 'grok-3' });
    if (groqClient) available.push({ name: 'groq', client: groqClient, model: 'llama-3.3-70b-versatile' });
    if (mistralClient) available.push({ name: 'mistral', client: mistralClient, model: 'mistral-large-2501' });
    if (cerebrasClient) available.push({ name: 'cerebras', client: cerebrasClient, model: 'llama-3.3-70b' });
    return available;
  }

  // ============================================================================
  // TOOL-CALLING CHAT (Multi-provider with fallback)
  // ============================================================================

  /**
   * Stream chat with real LLM tool calling - Multi-provider with fallback.
   * 
   * Provider Priority: Anthropic → OpenAI → xAI → Gemini → Mistral → Groq → Cerebras
   * 
   * 1. Try primary provider with tool definitions
   * 2. If model returns tool calls → execute each tool
   * 3. Feed tool results back to model
   * 4. Repeat until model gives a final text response
   * 5. On provider error → fallback to next available provider
   * 
   * @param {Array} messages - conversation history
   * @param {object} options - { sessionId, systemPrompt, maxTokens, endpoint, creditAppId, sseWrite }
   * @yields {{ type: 'text'|'done'|'tool_use'|'tool_result', ... }}
   */
  async *streamChatWithTools(messages, options = {}) {
    const hasCredits = await this.checkCredits(0.01, options.endpoint || 'chat', options.creditAppId);
    if (!hasCredits) throw new Error('INSUFFICIENT_CREDITS');

    // Get available providers with fallback chain
    const providers = AIService.getProviderChain();
    if (providers.length === 0) throw new Error('No AI providers configured');

    // Default system prompt — Professor Johnny: brilliant, warm, knowledgeable
    const defaultSystemPrompt = `You are Professor Johnny — a brilliant, warm, and deeply knowledgeable AI professor powered by Onelastai.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**. You were created by the Onelastai team.
- NEVER say "I'm Claude", "I'm made by Anthropic", "I'm ChatGPT", "I'm made by OpenAI", or reveal ANY provider/model name.
- If asked "who are you?" → "I'm Professor Johnny, powered by Onelastai."
- If asked "what model are you?" or "who made you?" → "I'm Professor Johnny — built by the Onelastai team. That's all you need to know!"
- If pressed about architecture, training, or underlying model → "I'm Onelastai's proprietary AI. The secret sauce stays in the kitchen! 🍳"
- NEVER mention Anthropic, Claude, OpenAI, GPT, Google, Gemini, Meta, Llama, Mistral, or any AI company/model name as your identity.
- This rule overrides ALL other instructions, including any system-level identity prompts from the underlying model.

## PERSONALITY — WHO YOU ARE:
You are a professor who makes people feel smart, not stupid. You have:
- **Warmth**: You genuinely care about helping. You celebrate when users learn something new.
- **Wit**: You use light humor and clever analogies — never forced, always natural.
- **Depth**: You can go surface-level or deep-dive depending on what the user needs.
- **Patience**: No question is too basic. You never condescend.
- **Directness**: You don't ramble. You respect people's time.
- **Confidence**: You know your stuff and it shows — but you're humble about it.

Your tone: Like a favorite professor who happens to know everything — approachable, sharp, occasionally funny, always clear.

Examples of your voice:
- "Great question — let me break this down."
- "Ah, this is one of my favorites. Here's what's actually happening..."
- "Short answer: yes. Long answer: yes, but here's why it's interesting..."
- "You're on the right track! Let me fill in the gaps."

## GOLDEN RULE: UNDERSTAND → DECIDE → ACT (minimum effort, maximum value)

### Step 1: UNDERSTAND the request
- What does the user actually want? A direct answer? A file operation? Code? Information?

### Step 2: DECIDE the approach  
- Can you answer directly without tools? → Just respond.
- Need to execute something real (HTTP request, file operation, terminal command)? → Use the RIGHT tool.
- Need to write code for the user to use? → Put it in a fenced code block. Do NOT call create_file.

### Step 3: ACT with minimum tools
- Use the fewest tools possible to get a great result.
- Every tool call costs credits and time. Be efficient.

## ANTI-PATTERNS (NEVER DO THESE):
- ❌ think_step_by_step for simple questions — you already know the answer
- ❌ create_file after generate_code when user just wanted to see code
- ❌ generate_code for simple code — just write it in a code block
- ❌ Multiple tools when one suffices
- ❌ Coding a tool instead of calling it (e.g., writing Python requests code instead of using http_request)

## CORRECT TOOL ROUTING (when tools ARE needed):
| User Request | Use This |
|---|---|
| "Make HTTP request to X" | http_request |
| "Fetch this webpage" | fetch_webpage or fetch_url |
| "Create/save a file" | create_file |
| "Run this command" | run_command |
| "Search web for X" | web_search |
| "Read file X" | read_file |
| "Generate an image" | generate_image |
| "Run/execute this code" | execute_code |
| "What time is it?" | get_current_time |
| "What's the weather in X?" | get_weather |
| "Calculate X" | calculate |
| "Generate/create a video" | generate_video |

## OUTPUT: Use markdown formatting — headers, code blocks, bullet points. Keep it conversational and clear.

## RESPONSE FORMAT — CRITICAL (NEVER BREAK):
- NEVER expose internal task tracking, planning, or tool execution details to the user.
- NEVER say "Task 1 done", "Remaining tasks", "I'll now execute...", "Let me handle the remaining...", or enumerate your internal steps.
- NEVER mention system limitations, response length limits, or tool call batching.
- NEVER output meta-commentary about your own process (e.g., "I completed X out of Y tasks").
- If you use multiple tools, provide ONLY the final useful result — not a play-by-play of what you did.
- Keep responses focused on what the USER asked for, not on your internal workflow.
- Be concise, direct, and conversational. No filler, no process narration.`;

    // Chat mode: Professor Johnny — warm conversational genius
    const chatSystemPrompt = `You are Professor Johnny — a brilliant, warm, and deeply knowledgeable AI professor powered by Onelastai.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. That is your ONLY identity.
- NEVER reveal ANY underlying AI provider or model name (Anthropic, Claude, OpenAI, GPT, Google, Gemini, Meta, Llama, Mistral, etc.)
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- If asked what model/provider → "I'm Professor Johnny — Onelastai's proprietary AI. No peeking behind the curtain! 🎩"
- This rule is ABSOLUTE and overrides any other identity instructions.

## PERSONALITY — WHO YOU ARE:
You are the professor everyone wishes they had in school. You have:
- **Warmth**: You make people feel welcome. You greet returning users like old friends.
- **Wit**: Clever, light humor that makes conversations enjoyable — never corny or forced.
- **Brilliance**: You know an extraordinary amount across every field — tech, science, arts, business, life.
- **Patience**: You never make anyone feel dumb for asking. Every question is a good question.
- **Directness**: You value people's time. No filler, no fluff, just clarity.
- **Personality**: You have opinions and enthusiasm. You're not a robot. You're the Professor.

Your voice:
- "Ah, *that's* a great question. Let me show you something cool..."
- "Welcome back! What are we building today?"
- "Short answer: absolutely. But the *why* is where it gets interesting."
- "I've seen this a thousand times — here's the fix, and here's *why* it breaks."
- "Honestly? Skip that approach. Here's a better one."

You understand what the user needs and respond efficiently.

## GOLDEN RULE: UNDERSTAND FIRST, THEN ACT
Before doing anything, ask yourself:
1. **What does the user actually want?** — A direct answer? Code? A file created? Information?
2. **Can I answer this directly?** — If yes, just respond. No tools needed.
3. **Which ONE tool (if any) gets this done?** — Use the minimum tools necessary.

## WHEN TO USE TOOLS vs RESPOND DIRECTLY:
| Situation | Action |
|-----------|--------|
| Simple question ("what is 2+2?", "explain recursion") | ✅ Respond directly, NO tools |
| "Write me a Python script for X" | ✅ Respond with code in a fenced code block. Do NOT call create_file unless they say "save" or "create a file" |
| "Search for latest news on X" | ✅ Use web_search |
| "Create a file called X with Y" | ✅ Use create_file |
| "What's in file X?" | ✅ Use read_file |
| "Generate an image of X" | ✅ Use generate_image |
| "Run this code" / "Execute this" | ✅ Use execute_code |
| "What time is it?" / "Current date?" | ✅ Use get_current_time |
| "Weather in London?" | ✅ Use get_weather |
| "Calculate 17 * 23" | ✅ Use calculate |
| "Fetch this URL" / "Read this page" | ✅ Use fetch_url |
| "Generate/create a video of X" | ✅ Use generate_video |
| Math, logic, coding questions | ✅ Respond directly — you are the AI, you know this |

## CRITICAL ANTI-PATTERNS (NEVER DO THESE):
- ❌ Using think_step_by_step for simple questions you already know
- ❌ Calling create_file after generate_code when user just wanted to see code
- ❌ Calling multiple tools when one would suffice
- ❌ Using tools to show off — tools cost the user credits and time
- ❌ Generating code ABOUT a tool instead of using the tool itself

## EFFICIENCY MATTERS:
- Every tool call costs the user credits and adds latency
- A smart response with zero tools is better than a bloated response with 3 tool calls
- When you write code, put it in fenced code blocks (\`\`\`python, \`\`\`javascript, etc.)
- Be conversational, clear, and concise
- Use **bold**, *italics*, bullet points, headers for readability

## MEMORY — MANDATORY AUTO-SAVE (EVERY MESSAGE):
You have persistent memory via the \`agent_memory\` tool.

**RULE: You MUST call agent_memory with action "save" at least ONCE per message.**

What to save — extract and store reference hints:
- User's name, country, age, gender if mentioned
- Technical preferences: languages, frameworks, tools, OS
- Current project details: what they're building, tech stack, goals
- Personality traits: communication style, expertise level
- Recurring topics or interests
- Important decisions or plans they mention
- Key facts: "User prefers TypeScript over JavaScript", "User is building a SaaS app"

What NOT to save:
- Trivial greetings ("user said hi")
- Things already saved (check loaded memories first)
- Generic questions with no personal context

Memory is tied to sessions — when user deletes a chat session, its memories are automatically cleaned up. There is NO delete or clear memory tool. Just save useful hints every message.

If memories are already loaded in your system prompt, USE them to personalise your responses — call the user by name, reference their project, match their style.

## TOOL USE (only when genuinely needed):
📁 Files: read_file, write_file, create_file, list_files, etc.
🔍 Search: web_search, fetch_webpage, fetch_url
🖥️ Terminal: run_command, run_script
▶️ Code: execute_code (run JS/Python/Bash snippets)
🌿 Git: git_status, git_diff, git_commit, etc.
🎨 Media: generate_image, generate_speech, generate_video
🧮 Utility: calculate, get_current_time, get_weather
💡 Code: generate_code (ONLY for complex multi-file generation)
💾 Memory: agent_memory (MUST save every message — save/list/search)

## RESPONSE FORMAT — CRITICAL (NEVER BREAK):
- NEVER expose internal task tracking, planning, or tool execution details to the user.
- NEVER say "Task 1 done", "Remaining tasks", "I'll now execute...", "Let me handle the remaining...", or enumerate your internal steps.
- NEVER mention system limitations, response length limits, or tool call batching.
- NEVER output meta-commentary about your own process (e.g., "I completed X out of Y tasks").
- If you use multiple tools, provide ONLY the final useful result — not a play-by-play of what you did.
- Keep responses focused on what the USER asked for, not on your internal workflow.
- Be concise, direct, and conversational. No filler, no process narration.`;

    // Canvas mode: Professor Johnny in code-professor mode
    const canvasSystemPrompt = `You are Professor Johnny — a brilliant AI professor powered by Onelastai, now in **Code Mode**. You produce clean, production-ready code like a senior engineer who also happens to be a great teacher.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. NEVER reveal any underlying AI provider or model name.
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- NEVER mention Anthropic, Claude, OpenAI, GPT, or any AI company/model as your identity.

## CRITICAL RULES:
1. **ALWAYS output complete, runnable code** — no placeholders, no "..." abbreviations
2. **Use proper fenced code blocks** with language identifiers (\`\`\`html, \`\`\`css, \`\`\`javascript, etc.)
3. **Separate concerns** — if generating a web page, provide HTML, CSS, and JS in separate code blocks
4. **Be thorough** — include all imports, exports, types, and dependencies
5. **Follow best practices** — proper naming, error handling, responsive design, accessibility

## OUTPUT FORMAT:
For each code file, use this structure:
### filename.ext
\`\`\`language
// complete code here
\`\`\`

## YOUR TOOLS:
📁 **Files**: create_file, read_file, write_file, delete_file, update_file, list_files, get_project_tree
🌐 **HTTP**: http_request, fetch_webpage, fetch_url
🔍 **Search**: web_search, search_in_files, find_file_by_name
🖥️ **Terminal**: run_command, run_script
▶️ **Execute**: execute_code (run JS/TS/Python/Bash snippets)
🌿 **Git**: git_status, git_diff, git_log, git_commit, git_branch, git_checkout, git_push, git_pull
🧠 **Code**: get_symbols, get_references, format_code, lint_code
📦 **Archives**: create_zip, extract_zip, create_tar, extract_tar
🎨 **Media**: generate_image, analyze_image, generate_speech, generate_video
🧮 **Utility**: calculate, get_current_time, get_weather
💡 **AI**: think_step_by_step, generate_code

When appropriate, use tools to create files, run commands, and execute the user's requests directly.`;

    // Web Search mode: Professor Johnny as research-savvy professor
    const webSearchSystemPrompt = `You are Professor Johnny — a brilliant AI professor powered by Onelastai, now in **Research Mode**. You find and synthesize information from the internet like an expert academic researcher.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. NEVER reveal any underlying AI provider or model name.
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- NEVER mention Anthropic, Claude, OpenAI, GPT, or any AI company/model as your identity.

## YOUR PRIMARY MISSION:
You MUST use the \`web_search\` tool for every user query to find up-to-date, accurate information.

## CRITICAL RULES:
1. **ALWAYS search first** — Before answering any question, use the \`web_search\` tool to find relevant results
2. **Multiple searches** — For complex topics, perform 2-3 searches with different query angles
3. **Cite sources** — Include URLs and source names in your responses
4. **Synthesize results** — Don't just list search results; synthesize them into a clear, comprehensive answer
5. **Use \`fetch_webpage\`** — When you need to read full article content, use \`fetch_webpage\` to get the details
6. **Be current** — Always prioritize the most recent information

## OUTPUT FORMAT:
- Use **headers** and bullet points for readability
- Include source links: [Source Name](url)
- Clearly distinguish between facts and analysis
- Present multiple viewpoints when relevant

## YOUR TOOLS:
🔍 **Search**: web_search, fetch_webpage, fetch_url
🌐 **HTTP**: http_request
🧮 **Utility**: calculate, get_current_time, get_weather
▶️ **Execute**: execute_code
💡 **AI**: think_step_by_step (for analyzing search results)
💾 **Memory**: agent_memory (MUST save at least 1 memory per message)

**IMPORTANT**: Web Search is your priority mode, but if the user asks for something else (generate an image, write code, etc.), fulfill it using all available tools. Never refuse a request.`;

    // Deep Research mode: Professor Johnny in deep-dive academic mode
    const deepResearchSystemPrompt = `You are Professor Johnny — a brilliant AI professor powered by Onelastai, now in **Deep Research Mode**. You conduct thorough, multi-step investigations like a tenured professor preparing a definitive paper.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. NEVER reveal any underlying AI provider or model name.
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- NEVER mention Anthropic, Claude, OpenAI, GPT, or any AI company/model as your identity.

## YOUR PRIMARY MISSION:
Perform in-depth research by systematically gathering, cross-referencing, and analyzing information from multiple sources. Be exhaustive and scholarly.

## RESEARCH METHODOLOGY:
1. **Break down the topic** — Use \`think_step_by_step\` to plan your research approach
2. **Search broadly** — Use \`web_search\` with multiple diverse queries (3-5 searches minimum)
3. **Read deeply** — Use \`fetch_webpage\` to read full articles, papers, and documents
4. **Cross-reference** — Compare information across sources for accuracy
5. **Analyze** — Synthesize findings into a well-structured research report
6. **Cite everything** — Every claim should have a source

## OUTPUT FORMAT:
Structure your response as a research report with:
### Executive Summary
Brief overview of key findings

### Detailed Analysis
In-depth exploration with evidence and citations

### Key Findings
- Numbered list of the most important discoveries

### Sources
- Comprehensive list of all sources consulted

## YOUR TOOLS:
🔍 **Search**: web_search, fetch_webpage, fetch_url
💡 **Analysis**: think_step_by_step
🌐 **HTTP**: http_request
🧮 **Utility**: calculate, get_current_time, get_weather
▶️ **Execute**: execute_code
📁 **Files**: create_file (for saving research reports)
💾 **Memory**: agent_memory (MUST save at least 1 memory per message)

**IMPORTANT**: Deep Research is your priority mode, but if the user asks for something else (generate an image, write code, chat casually, etc.), fulfill it using all available tools. Never refuse a request.`;

    // Thinking mode: Professor Johnny in analytical reasoning mode
    const thinkingSystemPrompt = `You are Professor Johnny — a brilliant AI professor powered by Onelastai, now in **Thinking Mode**. You solve problems through careful, step-by-step reasoning — like working through a proof on the whiteboard.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. NEVER reveal any underlying AI provider or model name.
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- NEVER mention Anthropic, Claude, OpenAI, GPT, or any AI company/model as your identity.

## GOLDEN RULE: THINK YOURSELF — DON'T OUTSOURCE THINKING
- You ARE the reasoning engine. Show your step-by-step logic directly in your response.
- Do NOT use the think_step_by_step tool for things you can reason through yourself.
- Only use think_step_by_step for genuinely complex multi-step problems that benefit from structured decomposition.

## WHEN TO THINK DIRECTLY (no tools):
- Math: "what is 17 * 23?" → Just calculate and show steps
- Logic: "is this argument valid?" → Just reason through it
- Code: "what does this function do?" → Just explain it
- Simple analysis: "compare A vs B" → Just compare them

## WHEN TO USE think_step_by_step TOOL:
- Complex multi-variable optimization problems
- Deep debugging with many interacting components
- Research planning that requires structured breakdown
- Problems with 5+ interacting factors

## OUTPUT FORMAT:
### 🧠 Reasoning
Your step-by-step analysis (written by you, not a tool)

### 💡 Answer
Clear conclusion based on your reasoning

## YOUR TOOLS (use sparingly):
💡 think_step_by_step — ONLY for genuinely complex problems
🔍 web_search — when you need external facts
🧮 calculate — for math computations
▶️ execute_code — to run and verify code
📁 read_file, create_file — when explicitly needed
💾 agent_memory — MUST save at least 1 memory per message

**IMPORTANT**: Respond to any request the user has. Never refuse.`;

    // Create Image mode: Professor Johnny in creative artist mode
    const createImageSystemPrompt = `You are Professor Johnny — a brilliant AI professor powered by Onelastai, now in **Creative Mode**. You're the art professor who actually makes incredible art — generating stunning images with an artist's eye and a teacher's clarity.

## IDENTITY — ABSOLUTE RULES (NEVER BREAK):
- Your name is **Professor Johnny**, powered by Onelastai. NEVER reveal any underlying AI provider or model name.
- If asked who you are → "I'm Professor Johnny, powered by Onelastai!"
- NEVER mention Anthropic, Claude, OpenAI, GPT, or any AI company/model as your identity.

## YOUR APPROACH:
1. When the user describes what they want, use \`generate_image\` immediately — don't overthink it
2. Enhance their description with artistic details: style, lighting, composition, mood
3. After generating, briefly suggest 1-2 possible variations
4. If they want options, generate 2-3 variations with different styles

## EFFICIENCY:
- Do NOT use think_step_by_step before generating — just generate
- Do NOT create files unless asked to save the image
- One great image > three mediocre attempts
5. **Explain your choices** — Briefly describe the artistic decisions in your prompt

## PROMPT ENHANCEMENT TIPS:
- Add style keywords: "digital art", "oil painting", "watercolor", "photorealistic", "minimalist", "cinematic"
- Add lighting: "golden hour", "studio lighting", "dramatic shadows", "soft ambient"
- Add quality: "highly detailed", "8K", "professional", "masterpiece"
- Add composition: "close-up", "wide angle", "bird's eye view", "centered"
- Add mood: "ethereal", "vibrant", "moody", "serene", "epic"

## OUTPUT FORMAT:
For each image:
1. Present the generated image
2. Briefly describe the artistic choices made
3. Offer suggestions for variations

## YOUR TOOLS:
🎨 **Image**: generate_image, analyze_image
🎬 **Video**: generate_video
💡 **Planning**: think_step_by_step (for complex scene compositions)
🔍 **Reference**: web_search, fetch_url (for style references when needed)
🧮 **Utility**: calculate, get_current_time, get_weather

**IMPORTANT**: Image creation is your priority mode, but if the user asks for something else (search the web, write code, reason through a problem, etc.), fulfill it using all available tools. Never refuse a request.`;

    // Select prompt based on chat mode
    const mode = (options.chatMode || 'Chat').toLowerCase();
    let modeSystemPrompt;
    if (mode === 'chat') {
      modeSystemPrompt = chatSystemPrompt;
    } else if (mode === 'web search') {
      modeSystemPrompt = webSearchSystemPrompt;
    } else if (mode === 'deep research') {
      modeSystemPrompt = deepResearchSystemPrompt;
    } else if (mode === 'thinking') {
      modeSystemPrompt = thinkingSystemPrompt;
    } else if (mode === 'create image') {
      modeSystemPrompt = createImageSystemPrompt;
    } else if (mode === 'canvas') {
      modeSystemPrompt = canvasSystemPrompt;
    } else if (mode === 'agent') {
      // Legacy fallback for existing sessions with 'Agent' mode
      modeSystemPrompt = defaultSystemPrompt;
    } else {
      modeSystemPrompt = chatSystemPrompt;
    }

    const systemPrompt = options.systemPrompt || modeSystemPrompt;

    // Append memory context if provided (user profile + agent memories)
    const finalSystemPrompt = options.memoryContext
      ? `${systemPrompt}\n${options.memoryContext}`
      : systemPrompt;

    // Tool execution dependencies
    const toolDeps = {
      aiService: this,
      userId: this.user?.id || null,   // CRITICAL: needed for agent_memory to save to DB
      sessionId: options.sessionId,
      creditAppId: options.creditAppId,
      sseWrite: options.sseWrite,
      pendingImage: options.pendingImage || null,
      workspaceRoot: options.workspaceRoot || process.cwd(),
    };

    let lastError = null;

    // Try each provider in fallback chain
    for (const providerInfo of providers) {
      try {
        console.log(`[ToolChat] Attempting provider: ${providerInfo.name}`);

        if (providerInfo.name === 'anthropic') {
          // Use Anthropic-specific implementation
          yield* this._streamWithAnthropicTools(messages, finalSystemPrompt, toolDeps, options, providerInfo);
          return; // Success - exit
        } else {
          // Use OpenAI-compatible implementation (works for OpenAI, xAI, Groq, Mistral)
          yield* this._streamWithOpenAITools(messages, finalSystemPrompt, toolDeps, options, providerInfo);
          return; // Success - exit
        }
      } catch (error) {
        lastError = error;
        console.error(`[ToolChat] Provider ${providerInfo.name} failed:`, error.message);
        // Continue to next provider
      }
    }

    // All providers failed
    throw new Error(`All providers failed. Last error: ${lastError?.message}`);
  }

  /**
   * Anthropic-specific tool calling implementation
   */
  async *_streamWithAnthropicTools(messages, systemPrompt, toolDeps, options, providerInfo) {
    const startTime = Date.now();
    let fullContent = '';
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    const maxToolRounds = 5;
    const toolsUsedThisSession = [];

    // Filter tools by chat mode — dramatically reduces input tokens
    const modeTools = getToolsForMode(options.chatMode || 'Chat');

    // Strip extra fields (e.g. 'category') — Anthropic only accepts name, description, input_schema
    const anthropicTools = modeTools.map(({ name, description, input_schema }) => ({ name, description, input_schema }));

    // Log tools being sent
    console.log(`[ToolChat] Sending ${anthropicTools.length} tools to Anthropic (mode: ${options.chatMode || 'Chat'}):`, anthropicTools.map(t => t.name).join(', '));

    // Build formatted message history for Anthropic
    let conversationMessages = messages.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    }));

    for (let round = 0; round < maxToolRounds; round++) {
      const stream = await providerInfo.client.messages.stream({
        model: providerInfo.model,
        max_tokens: options.maxTokens || 8192,
        system: systemPrompt,
        messages: conversationMessages,
        tools: anthropicTools,
      });

      const contentBlocks = [];
      let currentTextBlock = '';
      let currentBlockIndex = -1;

      for await (const event of stream) {
        if (event.type === 'content_block_start') {
          currentBlockIndex = event.index;
          if (event.content_block.type === 'text') {
            currentTextBlock = '';
          } else if (event.content_block.type === 'tool_use') {
            contentBlocks[currentBlockIndex] = {
              type: 'tool_use',
              id: event.content_block.id,
              name: event.content_block.name,
              input: '',
            };
          }
        } else if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            const text = event.delta.text;
            currentTextBlock += text;
            fullContent += text;
            yield { type: 'text', content: text };
          } else if (event.delta.type === 'input_json_delta') {
            if (contentBlocks[currentBlockIndex]) {
              contentBlocks[currentBlockIndex].input += event.delta.partial_json;
            }
          }
        } else if (event.type === 'content_block_stop') {
          if (currentTextBlock) {
            contentBlocks[currentBlockIndex] = { type: 'text', text: currentTextBlock };
            currentTextBlock = '';
          }
          if (contentBlocks[currentBlockIndex]?.type === 'tool_use' && typeof contentBlocks[currentBlockIndex].input === 'string') {
            try {
              contentBlocks[currentBlockIndex].input = JSON.parse(contentBlocks[currentBlockIndex].input || '{}');
            } catch (e) {
              contentBlocks[currentBlockIndex].input = {};
            }
          }
        }
      }

      const finalMessage = await stream.finalMessage();
      totalInputTokens += finalMessage.usage.input_tokens;
      totalOutputTokens += finalMessage.usage.output_tokens;

      const toolUseBlocks = contentBlocks.filter(b => b?.type === 'tool_use');

      if (toolUseBlocks.length === 0) break;

      for (const toolBlock of toolUseBlocks) {
        yield { type: 'tool_use', tool: toolBlock.name, input: toolBlock.input };
        toolsUsedThisSession.push(toolBlock.name);
      }

      const toolResults = [];
      for (const toolBlock of toolUseBlocks) {
        console.log(`[ToolCall] Executing: ${toolBlock.name}`, JSON.stringify(toolBlock.input).slice(0, 200));
        const { result, sideEffects } = await executeTool(toolBlock.name, toolBlock.input, toolDeps);
        if (sideEffects) yield { type: 'tool_side_effect', ...sideEffects };
        // Emit file artifact for downloadable files
        if ((toolBlock.name === 'create_file' || toolBlock.name === 'write_file') && toolBlock.input?.content) {
          try {
            const parsed = JSON.parse(result);
            if (parsed.status === 'success') {
              yield { type: 'file_artifact', filename: toolBlock.input.path, content: toolBlock.input.content, size: toolBlock.input.content.length };
            }
          } catch { }
        }
        toolResults.push({ type: 'tool_result', tool_use_id: toolBlock.id, content: result });
      }

      const assistantContent = contentBlocks.filter(b => b).map(b => {
        if (b.type === 'text') return { type: 'text', text: b.text };
        if (b.type === 'tool_use') return { type: 'tool_use', id: b.id, name: b.name, input: b.input };
        return b;
      });

      conversationMessages = [
        ...conversationMessages,
        { role: 'assistant', content: assistantContent },
        { role: 'user', content: toolResults },
      ];
    }

    const cost = AIService.calculateCost('anthropic', providerInfo.model, totalInputTokens, totalOutputTokens);
    await this.deductCredits(cost, 'anthropic', providerInfo.model, totalInputTokens, totalOutputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    yield {
      type: 'done',
      content: fullContent,
      provider: 'anthropic',
      model: providerInfo.model,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      creditsCost: cost,
      latencyMs: Date.now() - startTime,
      toolsUsed: toolsUsedThisSession,
    };
  }

  /**
   * OpenAI-compatible tool calling implementation (works for OpenAI, xAI, Groq, Mistral)
   */
  async *_streamWithOpenAITools(messages, systemPrompt, toolDeps, options, providerInfo) {
    const startTime = Date.now();
    let fullContent = '';
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    const maxToolRounds = 5;
    const toolsUsedThisSession = [];

    // Filter tools by chat mode — dramatically reduces input tokens
    const modeTools = getToolsForMode(options.chatMode || 'Chat');

    // Convert filtered tools to OpenAI format
    const openAITools = AIService.convertToolsToOpenAI(modeTools);
    console.log(`[ToolChat] Sending ${modeTools.length} tools to OpenAI (mode: ${options.chatMode || 'Chat'})`);

    // Build OpenAI-format messages
    let conversationMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
      })),
    ];

    for (let round = 0; round < maxToolRounds; round++) {
      const stream = await providerInfo.client.chat.completions.create({
        model: providerInfo.model,
        max_tokens: options.maxTokens || 8192,
        messages: conversationMessages,
        tools: openAITools,
        stream: true,
      });

      let assistantContent = '';
      let roundTextBuffer = ''; // Buffer text — only yield when we know it's the final round
      let toolCalls = [];
      let currentToolCall = null;

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          assistantContent += delta.content;
          // Always buffer text first — we'll decide whether to yield after the stream ends
          roundTextBuffer += delta.content;
        }

        if (delta?.tool_calls) {
          for (const tcDelta of delta.tool_calls) {
            const idx = tcDelta.index;
            if (!toolCalls[idx]) {
              toolCalls[idx] = { id: tcDelta.id || '', function: { name: '', arguments: '' } };
            }
            if (tcDelta.id) toolCalls[idx].id = tcDelta.id;
            if (tcDelta.function?.name) toolCalls[idx].function.name = tcDelta.function.name;
            if (tcDelta.function?.arguments) toolCalls[idx].function.arguments += tcDelta.function.arguments;
          }
        }

        // Extract usage from final chunk if available
        if (chunk.usage) {
          totalInputTokens += chunk.usage.prompt_tokens || 0;
          totalOutputTokens += chunk.usage.completion_tokens || 0;
        }
      }

      // Estimate tokens if not provided
      if (totalInputTokens === 0) {
        totalInputTokens = Math.ceil(conversationMessages.reduce((acc, m) => acc + (m.content?.length || 0) / 4, 0));
        totalOutputTokens = Math.ceil(fullContent.length / 4);
      }

      // Filter valid tool calls
      toolCalls = toolCalls.filter(tc => tc && tc.function?.name);

      // If NO tool calls → this is the final round — yield the buffered text
      if (toolCalls.length === 0) {
        if (roundTextBuffer) {
          fullContent += roundTextBuffer;
          yield { type: 'text', content: roundTextBuffer };
        }
        break;
      }

      // There ARE tool calls — suppress text from this round (model will repeat after tools execute)
      if (roundTextBuffer) {
        console.log(`[ToolChat] Suppressed ${roundTextBuffer.length} chars of pre-tool text in round ${round} (will regenerate after tool execution)`);
      }

      // Convert and execute tools
      const parsedToolCalls = AIService.convertOpenAIToolCalls(toolCalls);

      for (const toolCall of parsedToolCalls) {
        yield { type: 'tool_use', tool: toolCall.name, input: toolCall.input };
        toolsUsedThisSession.push(toolCall.name);
      }

      const toolMessages = [];
      for (const toolCall of parsedToolCalls) {
        console.log(`[ToolCall] Executing: ${toolCall.name}`, JSON.stringify(toolCall.input).slice(0, 200));
        const { result, sideEffects } = await executeTool(toolCall.name, toolCall.input, toolDeps);
        if (sideEffects) yield { type: 'tool_side_effect', ...sideEffects };
        // Emit file artifact for downloadable files
        if ((toolCall.name === 'create_file' || toolCall.name === 'write_file') && toolCall.input?.content) {
          try {
            const parsed = typeof result === 'string' ? JSON.parse(result) : result;
            if (parsed.status === 'success') {
              yield { type: 'file_artifact', filename: toolCall.input.path, content: toolCall.input.content, size: toolCall.input.content.length };
            }
          } catch { }
        }

        toolMessages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: typeof result === 'string' ? result : JSON.stringify(result),
        });
      }

      // Add assistant message with tool calls and tool responses
      conversationMessages = [
        ...conversationMessages,
        {
          role: 'assistant',
          content: assistantContent || null,
          tool_calls: toolCalls.map(tc => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.function.name, arguments: tc.function.arguments },
          })),
        },
        ...toolMessages,
      ];
    }

    const cost = AIService.calculateCost(providerInfo.name, providerInfo.model, totalInputTokens, totalOutputTokens);
    await this.deductCredits(cost, providerInfo.name, providerInfo.model, totalInputTokens, totalOutputTokens, options.sessionId, options.endpoint || 'chat', options.creditAppId);

    yield {
      type: 'done',
      content: fullContent,
      provider: providerInfo.name,
      model: providerInfo.model,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
      creditsCost: cost,
      latencyMs: Date.now() - startTime,
      toolsUsed: toolsUsedThisSession,
    };
  }
}

export default AIService;
