import { MultiModalAIService } from './multimodal-ai-service.js';

// ALL AGENTS USE: OpenAI (primary) → Anthropic → Mistral → xAI
// Unified provider strategy for consistent quality
const AGENT_AI_ASSIGNMENTS = {
  // Companion Category
  'julie-girlfriend': {
    agentId: 'julie-girlfriend',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Emotional support', 'Relationship advice', 'Conversational companionship'],
  },
  'emma-emotional': {
    agentId: 'emma-emotional',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Emotional support', 'Mental wellness', 'Empathetic conversations'],
  },
  // Technology Category
  'ben-sega': {
    agentId: 'ben-sega',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Code generation', 'Software development', 'Technical architecture'],
  },
  'tech-wizard': {
    agentId: 'tech-wizard',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Advanced programming', 'System architecture', 'Technology consulting'],
  },
  'knight-logic': {
    agentId: 'knight-logic',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Logic puzzles', 'Creative problem solving', 'Strategic thinking'],
  },
  // Education Category
  einstein: {
    agentId: 'einstein',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Physics', 'Scientific research', 'Mathematical concepts'],
  },
  'professor-astrology': {
    agentId: 'professor-astrology',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Astrology', 'Mystical guidance', 'Cosmic wisdom'],
  },
  // Entertainment Category
  'comedy-king': {
    agentId: 'comedy-king',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Humor generation', 'Entertainment', 'Creative comedy'],
  },
  'drama-queen': {
    agentId: 'drama-queen',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Dramatic storytelling', 'Theater arts', 'Creative expression'],
  },
  'nid-gaming': {
    agentId: 'nid-gaming',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Gaming advice', 'Game strategies', 'Gaming culture'],
  },
  // Business Category
  'mrs-boss': {
    agentId: 'mrs-boss',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Leadership', 'Business strategy', 'Management'],
  },
  'chess-player': {
    agentId: 'chess-player',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Strategic thinking', 'Game analysis', 'Pattern recognition'],
  },
  'lazy-pawn': {
    agentId: 'lazy-pawn',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Efficient solutions', 'Productivity hacks', 'Smart shortcuts'],
  },
  'rook-jokey': {
    agentId: 'rook-jokey',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Business humor', 'Light business advice', 'Workplace comedy'],
  },
  // Health & Wellness
  'fitness-guru': {
    agentId: 'fitness-guru',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Fitness training', 'Health advice', 'Wellness coaching'],
  },
  // Home & Lifestyle
  'chef-biew': {
    agentId: 'chef-biew',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Cooking recipes', 'Culinary creativity', 'Food culture'],
  },
  'travel-buddy': {
    agentId: 'travel-buddy',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Travel planning', 'Destination information', 'Cultural insights'],
  },
  // Creative
  'bishop-burger': {
    agentId: 'bishop-burger',
    primaryProvider: 'openai',
    fallbackProviders: ['anthropic', 'mistral', 'xai'],
    model: 'gpt-4o',
    specializedFor: ['Creative projects', 'Artistic inspiration', 'Creative problem solving'],
  },
};
// Default config for ANY agent not in the hardcoded list
const DEFAULT_AGENT_CONFIG = {
  primaryProvider: 'anthropic',
  fallbackProviders: ['openai', 'mistral', 'xai'],
  model: 'claude-sonnet-4-20250514',
  specializedFor: ['General assistance', 'Conversation', 'Problem solving'],
};

class AgentAIProviderService {
  multiModalService;
  constructor() {
    this.multiModalService = new MultiModalAIService();
  }
  /**
   * Get AI configuration for specific agent
   * Returns default config if agent not in hardcoded list
   */
  getAgentAIConfig(agentId) {
    if (AGENT_AI_ASSIGNMENTS[agentId]) {
      return AGENT_AI_ASSIGNMENTS[agentId];
    }
    // Return default config for ANY agent (dynamic agents, user-created, etc.)
    return {
      ...DEFAULT_AGENT_CONFIG,
      agentId: agentId,
    };
  }
  /**
   * Send chat message using optimal provider for agent
   */
  async sendAgentMessage(agentId, message, systemPrompt, options = {}) {
    const config = this.getAgentAIConfig(agentId); // Always returns config (default if not hardcoded)
    const provider = options.forceProvider || config.primaryProvider;
    const model = options.model || config.model;
    try {
      console.log(`[AgentAI] ${agentId} -> ${provider} (${model})`);
      const response = await this.multiModalService.getChatResponse(
        message,
        agentId,
        {
          provider,
          model,
          temperature: options.temperature || 0.7,
          maxTokens: options.maxTokens || 1500,
        },
      );
      return {
        response: response.text,
        provider: response.provider,
        model: response.model,
        tokensUsed: response.tokensUsed,
        latency: response.latency,
        agentConfig: config,
      };
    } catch (error) {
      console.error(`[AgentAI] Error with ${provider} for ${agentId}:`, error);
      for (const fallbackProvider of config.fallbackProviders) {
        try {
          console.log(
            `[AgentAI] Trying fallback: ${agentId} -> ${fallbackProvider}`,
          );
          const fallbackResponse = await this.multiModalService.getChatResponse(
            message,
            agentId,
            {
              provider: fallbackProvider,
              model: this.getFallbackModel(fallbackProvider),
              temperature: options.temperature || 0.7,
              maxTokens: options.maxTokens || 1500,
            },
          );
          return {
            response: fallbackResponse.text,
            provider: fallbackResponse.provider,
            model: fallbackResponse.model,
            tokensUsed: fallbackResponse.tokensUsed,
            latency: fallbackResponse.latency,
            agentConfig: config,
            usedFallback: true,
          };
        } catch (fallbackError) {
          console.error(
            `[AgentAI] Fallback ${fallbackProvider} failed for ${agentId}:`,
            fallbackError,
          );
          continue;
        }
      }
      throw new Error(`All AI providers failed for agent ${agentId}`);
    }
  }
  /**
   * Get fallback model for provider
   */
  getFallbackModel(provider) {
    const fallbackModels = {
      mistral: 'mistral-large-latest',         // Latest Mistral Large
      anthropic: 'claude-3-5-sonnet-20241022', // Latest Claude 3.5 Sonnet
      openai: 'gpt-4o-mini',                   // Latest GPT-4o mini
      gemini: 'gemini-2.0-flash-exp',          // Latest Gemini 2.0 Flash
      cohere: 'command-r-plus-08-2024',        // Latest Command R+
      xai: 'grok-2-latest',                    // Latest Grok 2
      groq: 'llama-3.3-70b-versatile',         // Fast Llama 3.3
    };
    return fallbackModels[provider];
  }
  /**
   * Get all agents using a specific provider
   */
  getAgentsByProvider(provider) {
    return Object.values(AGENT_AI_ASSIGNMENTS).filter(
      (config) => config.primaryProvider === provider,
    );
  }
  /**
   * Get provider statistics
   */
  getProviderStats() {
    const stats = {
      mistral: 0,
      anthropic: 0,
      openai: 0,
      gemini: 0,
      cohere: 0,
      xai: 0,
      groq: 0,
    };
    Object.values(AGENT_AI_ASSIGNMENTS).forEach((config) => {
      stats[config.primaryProvider]++;
    });
    return stats;
  }
  /**
   * List all configured agents
   */
  getAllAgentIds() {
    return Object.keys(AGENT_AI_ASSIGNMENTS);
  }
  /**
   * Check if agent has AI configuration
   * Now always returns true since we have default config for all agents
   */
  hasAIConfig(agentId) {
    return true; // All agents now have config (default if not hardcoded)
  }

  /**
   * Check if agent has CUSTOM (hardcoded) AI configuration
   */
  hasCustomAIConfig(agentId) {
    return agentId in AGENT_AI_ASSIGNMENTS;
  }

  /**
   * Send agent message with tool calling support
   */
  async sendAgentMessageWithTools(agentId, message, systemPrompt, tools = [], options = {}) {
    const config = this.getAgentAIConfig(agentId); // Always returns config (default if not hardcoded)
    const provider = options.forceProvider || config.primaryProvider;
    const model = options.model || config.model;

    try {
      console.log(`[AgentAI Tools] ${agentId} -> ${provider} (${model}) with ${tools.length} tools`);

      const response = await this.multiModalService.getChatWithTools(
        message,
        agentId,
        {
          provider,
          model,
          temperature: options.temperature || 0.7,
          maxTokens: options.maxTokens || 1500,
          tools,
        },
      );

      return {
        response: response.content,
        toolCalls: response.toolCalls || [],
        provider,
        model,
        tokensUsed: response.usage?.total_tokens,
        latency: response.duration,
        agentConfig: config,
      };
    } catch (error) {
      console.error(`[AgentAI Tools] Error with ${provider} for ${agentId}:`, error);

      // Fallback to regular chat without tools
      return await this.sendAgentMessage(agentId, message, systemPrompt, options);
    }
  }
}
const agentAIService = new AgentAIProviderService();
const agent_ai_provider_service_default = agentAIService;
export {
  AgentAIProviderService,
  agentAIService,
  agent_ai_provider_service_default as default,
};
