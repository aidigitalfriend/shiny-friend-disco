import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Mistral } from '@mistralai/mistralai';
import { CohereClient } from 'cohere-ai';
import Groq from 'groq-sdk';
import {
  getAgentPersonalityConfig,
  buildAgentSystemMessage,
} from './personality-integration.js';
const AGENT_VOICE_MAP = {
  // ========== FEMALE AGENTS (6) - Use nova/shimmer ==========
  'julie-girlfriend': 'nova',     // Warm, friendly girlfriend
  'emma-emotional': 'nova',       // Empathetic, caring
  'drama-queen': 'shimmer',       // Dramatic, expressive
  'mrs-boss': 'nova',             // Professional, authoritative
  'chef-biew': 'shimmer',         // Asian cuisine expert (FEMALE)
  'professor-astrology': 'shimmer', // Mystical, wise (FEMALE)
  
  // ========== MALE AGENTS (12) - Use onyx/echo/fable ==========
  'einstein': 'onyx',             // Deep, thoughtful genius
  'chess-player': 'onyx',         // Strategic, analytical
  'knight-logic': 'echo',         // Tactical problem solver
  'comedy-king': 'fable',         // Funny, expressive comedian
  'rook-jokey': 'echo',           // Witty, direct humor
  'lazy-pawn': 'fable',           // Casual, laid-back
  'tech-wizard': 'echo',          // Tech-savvy, clear
  'ben-sega': 'onyx',             // Retro gaming expert
  'bishop-burger': 'fable',       // Creative culinary chef
  'fitness-guru': 'echo',         // Energetic, motivational
  'travel-buddy': 'fable',        // Adventurous, enthusiastic
  'nid-gaming': 'echo',           // Pro gamer, competitive
  
  // Default
  default: 'alloy',
};
class MultiModalAIService {
  openai = null;
  anthropic = null;
  gemini = null;
  mistral = null;
  cohere = null;
  groq = null;
  xaiApiKey = null;
  // External API keys
  nasaApiKey = null;
  newsApiKey = null;
  alphaVantageKey = null;
  shodanKey = null;
  pineconeKey = null;
  elevenLabsKey = null;
  constructor() {
    this.initializeClients();
  }
  initializeClients() {
    // Provider order MUST match main chat cascade: Anthropic → OpenAI → Mistral → xAI → Groq → Gemini → Cohere
    if (process.env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });
      console.log('\u2705 Anthropic initialized (PRIMARY)');
    }
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
      console.log('\u2705 OpenAI initialized (SECONDARY)');
    }
    if (process.env.MISTRAL_API_KEY) {
      this.mistral = new Mistral({
        apiKey: process.env.MISTRAL_API_KEY,
      });
      console.log('\u2705 Mistral initialized (TERTIARY)');
    }
    if (process.env.GEMINI_API_KEY) {
      this.gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      console.log('\u2705 Gemini initialized (FALLBACK)');
    }
    if (process.env.COHERE_API_KEY) {
      this.cohere = new CohereClient({
        token: process.env.COHERE_API_KEY,
      });
      console.log('\u2705 Cohere initialized (LAST-RESORT)');
    }
    if (process.env.GROQ_API_KEY) {
      this.groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
      });
      console.log('\u2705 Groq initialized (ULTRA-FAST)');
    }
    if (process.env.XAI_API_KEY) {
      this.xaiApiKey = process.env.XAI_API_KEY;
      console.log('\u2705 xAI (Grok) initialized');
    }
    this.nasaApiKey = process.env.NASA_API_KEY || null;
    this.newsApiKey = process.env.NEWS_API_KEY || null;
    this.alphaVantageKey = process.env.ALPHA_VANTAGE_API_KEY || null;
    this.shodanKey = process.env.SHODAN_API_KEY || null;
    this.pineconeKey = process.env.PINECONE_API_KEY || null;
    this.elevenLabsKey = process.env.ELEVENLABS_API_KEY || null;
    if (this.nasaApiKey) console.log('\u2705 NASA API initialized');
    if (this.newsApiKey) console.log('\u2705 News API initialized');
    if (this.alphaVantageKey)
      console.log('\u2705 Alpha Vantage API initialized');
    if (this.shodanKey) console.log('\u2705 Shodan API initialized');
    if (this.pineconeKey) console.log('\u2705 Pinecone API initialized');
    if (this.elevenLabsKey) console.log('\u2705 ElevenLabs API initialized');
  }
  // ============================================
  // 1. CHAT / REASONING MODELS
  // ============================================
  async getChatResponse(message, agentId, config) {
    const startTime = Date.now();
    const personality = getAgentPersonalityConfig(agentId);
    const systemPrompt = buildAgentSystemMessage(agentId, '');
    const defaultConfig = {
      provider: 'auto',
      // Auto-fallback with priority
      model: void 0,
      temperature: personality.temperature,
      maxTokens: 2e3,
      topP: personality.topP,
      ...config,
    };
    const provider =
      defaultConfig.provider === 'auto'
        ? this.selectBestProvider()
        : defaultConfig.provider;
    try {
      switch (provider) {
      case 'gemini':
        return await this.getChatGemini(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'openai':
        return await this.getChatOpenAI(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'mistral':
        return await this.getChatMistral(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'anthropic':
        return await this.getChatAnthropic(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'cohere':
        return await this.getChatCohere(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'groq':
        return await this.getChatGroq(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      case 'xai':
        return await this.getChatXAI(
          message,
          systemPrompt,
          defaultConfig,
          startTime,
        );
      default:
        throw new Error('No AI provider available');
      }
    } catch (error) {
      console.error(`${provider} failed, trying fallback...`, error);
      return await this.getChatWithFallback(
        message,
        agentId,
        provider,
        startTime,
      );
    }
  }

  /**
   * Get chat response with tool calling support
   */
  async getChatWithTools(message, agentId, config, tools = []) {
    const startTime = Date.now();
    const personality = getAgentPersonalityConfig(agentId);
    const systemPrompt = buildAgentSystemMessage(agentId, '');

    // Add tool calling instructions to system prompt
    const enhancedSystemPrompt = this.buildToolCallingPrompt(systemPrompt, tools);

    const defaultConfig = {
      provider: 'auto',
      model: void 0,
      temperature: personality.temperature,
      maxTokens: 2e3,
      topP: personality.topP,
      enableToolCalling: true,
      tools,
      ...config,
    };

    const provider = defaultConfig.provider === 'auto'
      ? this.selectBestProvider()
      : defaultConfig.provider;

    try {
      switch (provider) {
      case 'openai':
        return await this.getChatOpenAIWithTools(
          message,
          enhancedSystemPrompt,
          defaultConfig,
          startTime,
        );
      case 'anthropic':
        return await this.getChatAnthropicWithTools(
          message,
          enhancedSystemPrompt,
          defaultConfig,
          startTime,
        );
      default:
        // Fallback to regular chat for providers that don't support tools
        // Convert response format to match tool calling interface
        const regularResponse = await this.getChatResponse(message, agentId, config);
        return {
          content: regularResponse.text,
          toolCalls: [],
          provider: regularResponse.provider,
          model: regularResponse.model,
          usage: { total_tokens: regularResponse.tokensUsed },
          duration: regularResponse.latency,
        };
      }
    } catch (error) {
      console.error(`${provider} tool calling failed, falling back to regular chat...`, error);
      const fallbackResponse = await this.getChatResponse(message, agentId, config);
      return {
        content: fallbackResponse.text,
        toolCalls: [],
        provider: fallbackResponse.provider,
        model: fallbackResponse.model,
        usage: { total_tokens: fallbackResponse.tokensUsed },
        duration: fallbackResponse.latency,
      };
    }
  }

  /**
   * Build system prompt with tool calling instructions
   */
  buildToolCallingPrompt(systemPrompt, tools) {
    if (!tools || tools.length === 0) {
      return systemPrompt;
    }

    const toolInstructions = `
You have access to the following tools:
${tools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

When you need to use a tool, respond with a JSON object containing the tool call:
{
  "tool_call": {
    "name": "tool_name",
    "arguments": {
      "param1": "value1",
      "param2": "value2"
    }
  }
}

You can make multiple tool calls if needed. After receiving tool results, provide a natural language response to the user.`;

    return `${systemPrompt}\n\n${toolInstructions}`;
  }

  /**
   * Get OpenAI chat with tool calling
   */
  async getChatOpenAIWithTools(message, systemPrompt, config, startTime) {
    if (!this.openai) throw new Error('OpenAI client not initialized');

    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ];

      // Convert tools to OpenAI format
      const openaiTools = config.tools?.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters || {
            type: 'object',
            properties: {},
            required: [],
          },
        },
      }));

      const response = await this.openai.chat.completions.create({
        model: config.model || 'gpt-4',
        messages,
        temperature: config.temperature,
        max_tokens: config.maxTokens,
        top_p: config.topP,
        tools: openaiTools,
        tool_choice: openaiTools ? 'auto' : undefined,
      });

      const duration = Date.now() - startTime;
      console.log(`[OpenAI Tools] Response in ${duration}ms`);

      const choice = response.choices[0];
      const content = choice.message.content || '';

      // Check for tool calls
      const toolCalls = choice.message.tool_calls || [];

      return {
        content,
        toolCalls: toolCalls.map(tc => ({
          id: tc.id,
          name: tc.function.name,
          arguments: JSON.parse(tc.function.arguments || '{}'),
        })),
        usage: response.usage,
        duration,
      };
    } catch (error) {
      console.error('[OpenAI Tools] Error:', error);
      throw error;
    }
  }

  /**
   * Get Anthropic chat with tool calling
   */
  async getChatAnthropicWithTools(message, systemPrompt, config, startTime) {
    if (!this.anthropic) throw new Error('Anthropic client not initialized');

    try {
      // Convert tools to Anthropic format
      const anthropicTools = config.tools?.map(tool => ({
        name: tool.name,
        description: tool.description,
        input_schema: tool.parameters || {
          type: 'object',
          properties: {},
          required: [],
        },
      }));

      const response = await this.anthropic.messages.create({
        model: config.model || 'claude-3-5-sonnet-20241022',
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: message }],
        tools: anthropicTools,
      });

      const duration = Date.now() - startTime;
      console.log(`[Anthropic Tools] Response in ${duration}ms`);

      const content = response.content.find(c => c.type === 'text')?.text || '';
      const toolCalls = response.content.filter(c => c.type === 'tool_use');

      return {
        content,
        toolCalls: toolCalls.map(tc => ({
          id: tc.id,
          name: tc.name,
          arguments: tc.input || {},
        })),
        usage: response.usage,
        duration,
      };
    } catch (error) {
      console.error('[Anthropic Tools] Error:', error);
      throw error;
    }
  }

  selectBestProvider() {
    // Match main chat cascade: Anthropic → OpenAI → Mistral → xAI → Groq → Gemini → Cohere
    if (this.anthropic) return 'anthropic';
    if (this.openai) return 'openai';
    if (this.mistral) return 'mistral';
    if (this.xaiApiKey) return 'xai';
    if (this.groq) return 'groq';
    if (this.gemini) return 'gemini';
    if (this.cohere) return 'cohere';
    throw new Error('No AI provider available');
  }
  async getChatWithFallback(message, agentId, failedProvider, startTime) {
    const systemPrompt = buildAgentSystemMessage(agentId, '');
    const personality = getAgentPersonalityConfig(agentId);
    const config = {
      provider: 'auto',
      temperature: personality.temperature,
      maxTokens: 2e3,
      topP: personality.topP,
    };
    const providers = [
      'anthropic',
      'openai',
      'mistral',
      'xai',
      'groq',
      'gemini',
      'cohere',
    ];
    for (const provider of providers) {
      if (provider === failedProvider) continue;
      try {
        switch (provider) {
        case 'gemini':
          if (this.gemini)
            return await this.getChatGemini(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'openai':
          if (this.openai)
            return await this.getChatOpenAI(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'mistral':
          if (this.mistral)
            return await this.getChatMistral(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'anthropic':
          if (this.anthropic)
            return await this.getChatAnthropic(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'xai':
          if (this.xaiApiKey)
            return await this.getChatXAI(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'groq':
          if (this.groq)
            return await this.getChatGroq(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        case 'cohere':
          if (this.cohere)
            return await this.getChatCohere(
              message,
              systemPrompt,
              config,
              startTime,
            );
          break;
        }
      } catch (error) {
        console.error(`Fallback ${provider} also failed:`, error);
        continue;
      }
    }
    throw new Error('All AI providers failed');
  }
  async getChatGemini(message, systemPrompt, config, startTime) {
    if (!this.gemini) throw new Error('Gemini not initialized');
    const model = this.gemini.getGenerativeModel({
      model: config.model || 'gemini-2.0-flash',  // Latest Gemini 2.0 Flash
      systemInstruction: systemPrompt,
    });
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: message }] }],
      generationConfig: {
        temperature: config.temperature,
        maxOutputTokens: config.maxTokens,
        topP: config.topP,
      },
    });
    return {
      text: result.response.text(),
      provider: 'gemini',
      model: config.model || 'gemini-2.0-flash',
      latency: Date.now() - startTime,
    };
  }
  async getChatOpenAI(message, systemPrompt, config, startTime) {
    if (!this.openai) throw new Error('OpenAI not initialized');
    const response = await this.openai.chat.completions.create({
      model: config.model || 'gpt-4o',  // Latest GPT-4o
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      top_p: config.topP,
    });
    return {
      text: response.choices[0]?.message?.content || '',
      provider: 'openai',
      model: config.model || 'gpt-4o',
      tokensUsed: response.usage?.total_tokens,
      latency: Date.now() - startTime,
    };
  }
  async getChatMistral(message, systemPrompt, config, startTime) {
    if (!this.mistral) throw new Error('Mistral not initialized');
    const response = await this.mistral.chat.complete({
      model: config.model || 'mistral-large-latest',  // Latest Mistral Large
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      topP: config.topP,
    });
    return {
      text: response.choices?.[0]?.message?.content || '',
      provider: 'mistral',
      model: config.model || 'mistral-large-latest',
      tokensUsed: response.usage?.totalTokens,
      latency: Date.now() - startTime,
    };
  }
  async getChatAnthropic(message, systemPrompt, config, startTime) {
    if (!this.anthropic) throw new Error('Anthropic not initialized');
    const response = await this.anthropic.messages.create({
      model: config.model || 'claude-3-5-sonnet-20241022',  // Latest Claude Sonnet 4
      max_tokens: config.maxTokens || 4096,  // Increased max tokens
      temperature: config.temperature,
      system: systemPrompt,
      messages: [{ role: 'user', content: message }],
    });
    const textContent = response.content.find((c) => c.type === 'text');
    return {
      text: textContent && 'text' in textContent ? textContent.text : '',
      provider: 'anthropic',
      model: config.model || 'claude-sonnet-4',
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
      latency: Date.now() - startTime,
    };
  }
  async getChatCohere(message, systemPrompt, config, startTime) {
    if (!this.cohere) throw new Error('Cohere not initialized');
    const response = await this.cohere.chat({
      model: config.model || 'command-r-plus-08-2024',  // Latest Command R+
      message,
      preamble: systemPrompt,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
    });
    return {
      text: response.text || '',
      provider: 'cohere',
      model: config.model || 'command-r-plus',
      latency: Date.now() - startTime,
    };
  }
  /**
   * Chat with Groq (ultra-fast LLaMA models)
   */
  async getChatGroq(message, systemPrompt, config, startTime) {
    if (!this.groq) throw new Error('Groq not initialized');
    const model = config.model || 'llama-3.3-70b-specdec';  // Ultra-fast with speculative decoding
    const response = await this.groq.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      temperature: config.temperature ?? 0.7,
      max_tokens: config.maxTokens ?? 4096,  // Increased max tokens
    });
    const text = response.choices?.[0]?.message?.content || '';
    const latency = Date.now() - startTime;
    return {
      text,
      provider: 'groq',
      model: response.model || model,
      tokensUsed: response.usage?.total_tokens,
      latency,
    };
  }
  /**
   * Chat with xAI (Grok) via HTTP API
   */
  async getChatXAI(message, systemPrompt, config, startTime) {
    if (!this.xaiApiKey) throw new Error('xAI not initialized');
    const model = config.model || 'grok-2-latest';  // Latest Grok 3
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.xaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 4096,  // Increased max tokens
      }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('xAI API error response:', errorText);
      throw new Error(`xAI API error: ${errorText}`);
    }
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';
    const latency = Date.now() - startTime;
    return {
      text,
      provider: 'xai',
      model: data.model || model,
      tokensUsed: data.usage?.total_tokens,
      latency,
    };
  }
  // ============================================
  // 2. EMBEDDING MODELS
  // ============================================
  async getEmbedding(text, config) {
    const defaultConfig = {
      provider: 'auto',
      model: 'text-embedding-3-small',
      ...config,
    };
    const provider =
      defaultConfig.provider === 'auto'
        ? this.selectBestEmbeddingProvider()
        : defaultConfig.provider;
    try {
      switch (provider) {
      case 'gemini':
        return await this.getEmbeddingGemini(text, defaultConfig);
      case 'openai':
        return await this.getEmbeddingOpenAI(text, defaultConfig);
      case 'cohere':
        return await this.getEmbeddingCohere(text, defaultConfig);
      default:
        throw new Error(`Unsupported embedding provider: ${provider}`);
      }
    } catch (error) {
      console.error('Embedding error:', error);
      throw error;
    }
  }
  selectBestEmbeddingProvider() {
    if (this.openai) return 'openai';
    if (this.gemini) return 'gemini';
    if (this.cohere) return 'cohere';
    throw new Error('No embedding provider available');
  }
  async getEmbeddingGemini(text, _config) {
    if (!this.gemini) throw new Error('Gemini not initialized');
    const model = this.gemini.getGenerativeModel({
      model: 'text-embedding-004',
    });
    const result = await model.embedContent(text);
    return {
      embedding: result.embedding.values,
      provider: 'gemini',
      model: 'text-embedding-004',
      dimensions: result.embedding.values.length,
    };
  }
  async getEmbeddingOpenAI(text, config) {
    if (!this.openai) throw new Error('OpenAI not initialized');
    const response = await this.openai.embeddings.create({
      model: config.model || 'text-embedding-3-small',
      input: text,
      encoding_format: 'float',
    });
    return {
      embedding: response.data[0].embedding,
      provider: 'openai',
      model: config.model || 'text-embedding-3-small',
      dimensions: response.data[0].embedding.length,
    };
  }
  async getEmbeddingCohere(text, config) {
    if (!this.cohere) throw new Error('Cohere not initialized');
    const response = await this.cohere.embed({
      texts: [text],
      model: config.model || 'embed-english-v3.0',
      inputType: 'search_document',
    });
    return {
      embedding: response.embeddings[0],
      provider: 'cohere',
      model: config.model || 'embed-english-v3.0',
      dimensions: response.embeddings[0].length,
    };
  }
  // ============================================
  // 3. IMAGE GENERATION MODELS
  // ============================================
  async generateImage(prompt, config) {
    const defaultConfig = {
      provider: 'openai',
      model: 'dall-e-3',
      size: '1024x1024',
      quality: 'standard',
      style: 'vivid',
      ...config,
    };
    try {
      switch (defaultConfig.provider) {
      case 'openai':
        return await this.generateImageOpenAI(prompt, defaultConfig);
      default:
        throw new Error(
          `Unsupported image provider: ${defaultConfig.provider}`,
        );
      }
    } catch (error) {
      console.error('Image generation error:', error);
      throw error;
    }
  }
  async generateImageOpenAI(prompt, config) {
    if (!this.openai) throw new Error('OpenAI not initialized');
    const response = await this.openai.images.generate({
      model: config.model,
      prompt,
      n: 1,
      size: config.size,
      quality: config.quality,
      style: config.style,
      response_format: 'url', // URL-based — no base64 transfer
    });
    
    const imageUrl = response.data[0].url;
    
    return {
      url: imageUrl,
      image: imageUrl,
      provider: 'openai',
      model: config.model,
      revisedPrompt: response.data[0].revised_prompt,
    };
  }
  // ============================================
  // 4. SPEECH-TO-TEXT MODELS
  // ============================================
  async transcribeAudio(audioFile, config) {
    const defaultConfig = {
      provider: 'openai',
      model: 'whisper-1',
      language: 'en',
      temperature: 0,
      ...config,
    };
    try {
      switch (defaultConfig.provider) {
      case 'openai':
        return await this.transcribeOpenAI(audioFile, defaultConfig);
      default:
        throw new Error(
          `Unsupported STT provider: ${defaultConfig.provider}`,
        );
      }
    } catch (error) {
      console.error('Transcription error:', error);
      throw error;
    }
  }
  async transcribeOpenAI(audioFile, config) {
    if (!this.openai) throw new Error('OpenAI not initialized');
    const response = await this.openai.audio.transcriptions.create({
      file: audioFile,
      model: config.model,
      language: config.language,
      temperature: config.temperature,
    });
    return {
      text: response.text,
      provider: 'openai',
      model: config.model,
      language: config.language,
    };
  }
  // ============================================
  // 5. TEXT-TO-SPEECH MODELS
  // ============================================
  async generateSpeech(text, agentId, config) {
    const agentVoice = AGENT_VOICE_MAP[agentId] || AGENT_VOICE_MAP['default'];
    const defaultConfig = {
      provider: 'openai',
      model: 'tts-1',
      voice: agentVoice,
      speed: 1,
      ...config,
    };
    try {
      switch (defaultConfig.provider) {
      case 'openai':
        return await this.generateSpeechOpenAI(text, defaultConfig);
      default:
        throw new Error(
          `Unsupported TTS provider: ${defaultConfig.provider}`,
        );
      }
    } catch (error) {
      console.error('TTS error:', error);
      throw error;
    }
  }
  async generateSpeechOpenAI(text, config) {
    if (!this.openai) throw new Error('OpenAI not initialized');
    const response = await this.openai.audio.speech.create({
      model: config.model,
      voice: config.voice,
      input: text,
      speed: config.speed,
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    return {
      audio: buffer,
      provider: 'openai',
      model: config.model,
      voice: config.voice,
    };
  }
  // ============================================
  // BATCH OPERATIONS
  // ============================================
  async batchGetEmbeddings(texts, config) {
    return Promise.all(texts.map((text) => this.getEmbedding(text, config)));
  }
  async chatWithMemory(message, agentId, previousMessages, config) {
    return this.getChatResponse(message, agentId, config);
  }
  // ============================================
  // EXTERNAL APIs
  // ============================================
  /**
   * NASA API - Get astronomy picture of the day, Mars rover photos, etc.
   */
  async getNASAData(endpoint = 'planetary/apod') {
    if (!this.nasaApiKey) throw new Error('NASA API key not configured');
    const response = await fetch(
      `https://api.nasa.gov/${endpoint}?api_key=${this.nasaApiKey}`,
    );
    return await response.json();
  }
  /**
   * News API - Get latest news articles
   */
  async getNews(query, language = 'en') {
    if (!this.newsApiKey) throw new Error('News API key not configured');
    const response = await fetch(
      `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        query,
      )}&language=${language}&apiKey=${this.newsApiKey}`,
    );
    return await response.json();
  }
  /**
   * Alpha Vantage - Get stock market data, crypto prices, forex
   */
  async getStockData(symbol, interval = 'daily') {
    if (!this.alphaVantageKey)
      throw new Error('Alpha Vantage API key not configured');
    const functionMap = {
      daily: 'TIME_SERIES_DAILY',
      intraday: 'TIME_SERIES_INTRADAY',
      weekly: 'TIME_SERIES_WEEKLY',
      monthly: 'TIME_SERIES_MONTHLY',
    };
    const response = await fetch(
      `https://www.alphavantage.co/query?function=${
        functionMap[interval] || functionMap.daily
      }&symbol=${symbol}&apikey=${this.alphaVantageKey}`,
    );
    return await response.json();
  }
  /**
   * Shodan - Security/network information
   */
  async getShodanData(query) {
    if (!this.shodanKey) throw new Error('Shodan API key not configured');
    const response = await fetch(
      `https://api.shodan.io/shodan/host/search?key=${
        this.shodanKey
      }&query=${encodeURIComponent(query)}`,
    );
    return await response.json();
  }
  /**
   * Get available API status
   */
  getAPIStatus() {
    return {
      ai: {
        gemini: !!this.gemini,
        openai: !!this.openai,
        mistral: !!this.mistral,
        anthropic: !!this.anthropic,
        cohere: !!this.cohere,
      },
      external: {
        nasa: !!this.nasaApiKey,
        news: !!this.newsApiKey,
        alphaVantage: !!this.alphaVantageKey,
        shodan: !!this.shodanKey,
        pinecone: !!this.pineconeKey,
        elevenLabs: !!this.elevenLabsKey,
      },
    };
  }
}
const multiModalAI = new MultiModalAIService();
export { AGENT_VOICE_MAP, MultiModalAIService, multiModalAI };
