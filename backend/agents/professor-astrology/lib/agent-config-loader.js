/**
 * AGENT CONFIG LOADER
 * 
 * Reads per-agent configuration from environment variables.
 * Each agent can override: provider cascade, rate limits, temperature, tools.
 * Falls back to sensible defaults.
 */

export function loadAgentConfig(agentId) {
  const config = {
    agentId,

    // Provider preferences (comma-separated)
    // Default cascade: mistral,xai,openai
    primaryProvider: process.env.AGENT_PRIMARY_PROVIDER || 'mistral',
    providerCascade: (process.env.AGENT_PROVIDER_CASCADE || 'mistral,xai,openai').split(','),

    // Rate limits
    rateLimitPerIp: parseInt(process.env.AGENT_RATE_LIMIT_PER_IP || '30', 10),

    // Temperature override (0.0-2.0)
    // If not set, the strict-prompts system handles it
    temperature: process.env.AGENT_TEMPERATURE
      ? parseFloat(process.env.AGENT_TEMPERATURE)
      : undefined,

    // Enabled tools (comma-separated names, or empty for all)
    enabledTools: process.env.AGENT_ENABLED_TOOLS
      ? process.env.AGENT_ENABLED_TOOLS.split(',').map(t => t.trim())
      : null,

    // Max tokens per response
    maxTokens: parseInt(process.env.AGENT_MAX_TOKENS || '16384', 10),

    // Max tool rounds
    maxToolRounds: parseInt(process.env.AGENT_MAX_TOOL_ROUNDS || '3', 10),
  };

  return config;
}
