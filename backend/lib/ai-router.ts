// AI Router - Manages multiple AI providers with fallback and circuit breaker
import { GoogleGenerativeAI } from '@google/generative-ai'
import { getAgentPersonalityConfig, buildAgentSystemMessage } from './personality-integration'
import { AGENT_TEMPERATURES } from './agent-strict-prompts'

export interface AIProvider {
  name: string
  priority: number
  available: boolean
  latency: number
  errorCount: number
  lastError?: Date
  circuitBreakerOpen: boolean
}

export interface AIResponse {
  text: string
  provider: string
  latency: number
  tokenCount?: number
}

export interface AIRouterConfig {
  providers: {
    ollama?: {
      endpoint: string
      models: string[]
    }
    gemini?: {
      apiKey: string
      model: string
    }
    anthropic?: {
      apiKey: string
      model: string
    }
    openai?: {
      apiKey: string
      model: string
    }
  }
  latencyBudgets: {
    first_token_ms: number
    total_response_ms: number
  }
  circuitBreaker: {
    errorThreshold: number
    timeoutMs: number
    resetTimeMs: number
  }
}

export class AIRouter {
  private providers: Map<string, AIProvider> = new Map()
  private config: AIRouterConfig
  private geminiAI?: GoogleGenerativeAI

  constructor(config: AIRouterConfig) {
    this.config = config
    this.initializeProviders()
  }

  private initializeProviders() {
    // Initialize Ollama (local models - highest priority)
    if (this.config.providers.ollama) {
      this.providers.set('ollama', {
        name: 'ollama',
        priority: 1,
        available: true,
        latency: 0,
        errorCount: 0,
        circuitBreakerOpen: false
      })
    }

    // Initialize Gemini (medium priority)
    if (this.config.providers.gemini?.apiKey) {
      this.geminiAI = new GoogleGenerativeAI(this.config.providers.gemini.apiKey)
      this.providers.set('gemini', {
        name: 'gemini',
        priority: 2,
        available: true,
        latency: 0,
        errorCount: 0,
        circuitBreakerOpen: false
      })
    }

    // Initialize Anthropic (lower priority)
    if (this.config.providers.anthropic?.apiKey) {
      this.providers.set('anthropic', {
        name: 'anthropic',
        priority: 3,
        available: true,
        latency: 0,
        errorCount: 0,
        circuitBreakerOpen: false
      })
    }

    // Initialize OpenAI (lowest priority)
    if (this.config.providers.openai?.apiKey) {
      this.providers.set('openai', {
        name: 'openai',
        priority: 4,
        available: true,
        latency: 0,
        errorCount: 0,
        circuitBreakerOpen: false
      })
    }
  }

  /**
   * Get the best available provider based on priority and circuit breaker status
   */
  private getBestProvider(): AIProvider | null {
    const availableProviders = Array.from(this.providers.values())
      .filter(p => p.available && !p.circuitBreakerOpen)
      .sort((a, b) => a.priority - b.priority)

    return availableProviders[0] || null
  }

  /**
   * Update provider metrics and circuit breaker status
   */
  private updateProviderMetrics(providerName: string, success: boolean, latency: number) {
    const provider = this.providers.get(providerName)
    if (!provider) return

    provider.latency = latency

    if (success) {
      provider.errorCount = Math.max(0, provider.errorCount - 1)
    } else {
      provider.errorCount++
      provider.lastError = new Date()

      // Open circuit breaker if error threshold exceeded
      if (provider.errorCount >= this.config.circuitBreaker.errorThreshold) {
        provider.circuitBreakerOpen = true
        console.log(`Circuit breaker opened for ${providerName}`)

        // Reset circuit breaker after timeout
        setTimeout(() => {
          provider.circuitBreakerOpen = false
          provider.errorCount = 0
          console.log(`Circuit breaker reset for ${providerName}`)
        }, this.config.circuitBreaker.resetTimeMs)
      }
    }
  }

  /**
   * Generate AI response using the best available provider
   */
  async generateResponse(
    prompt: string, 
    context?: string,
    systemPrompt?: string,
    agentId?: string
  ): Promise<AIResponse> {
    const startTime = Date.now()
    
    // Use agent-specific system prompt if agentId provided and no custom systemPrompt
    let finalSystemPrompt = systemPrompt
    if (!finalSystemPrompt && agentId) {
      // Use STRICT_AGENT_PROMPTS from personality-integration
      finalSystemPrompt = buildAgentSystemMessage(agentId, context || '')
    }
    
    const fullPrompt = this.buildPrompt(prompt, context, finalSystemPrompt)

    // Try providers in order of priority
    const providerNames = Array.from(this.providers.keys())
      .filter(name => {
        const provider = this.providers.get(name)
        return provider?.available && !provider.circuitBreakerOpen
      })
      .sort((a, b) => {
        const providerA = this.providers.get(a)!
        const providerB = this.providers.get(b)!
        return providerA.priority - providerB.priority
      })

    for (const providerName of providerNames) {
      try {
        const response = await Promise.race([
          this.callProvider(providerName, fullPrompt),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), this.config.latencyBudgets.total_response_ms)
          )
        ])

        const latency = Date.now() - startTime
        this.updateProviderMetrics(providerName, true, latency)

        return {
          text: response,
          provider: providerName,
          latency,
          tokenCount: response.length // Approximate token count
        }

      } catch (error) {
        const latency = Date.now() - startTime
        this.updateProviderMetrics(providerName, false, latency)
        console.error(`Provider ${providerName} failed:`, error)
        
        // Continue to next provider
        continue
      }
    }

    // All providers failed - return fallback response
    throw new Error('All AI providers are unavailable')
  }

  /**
   * Call specific provider
   */
  private async callProvider(providerName: string, prompt: string): Promise<string> {
    switch (providerName) {
      case 'ollama':
        return this.callOllama(prompt)
      case 'gemini':
        return this.callGemini(prompt)
      case 'anthropic':
        return this.callAnthropic(prompt)
      case 'openai':
        return this.callOpenAI(prompt)
      default:
        throw new Error(`Unknown provider: ${providerName}`)
    }
  }

  /**
   * Call Ollama local model
   */
  private async callOllama(prompt: string): Promise<string> {
    if (!this.config.providers.ollama) {
      throw new Error('Ollama not configured')
    }

    const response = await fetch(`${this.config.providers.ollama.endpoint}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.config.providers.ollama.models[0] || 'llama2',
        prompt,
        stream: false
      })
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`)
    }

    const data = await response.json()
    return data.response || 'No response from Ollama'
  }

  /**
   * Call Gemini API
   */
  private async callGemini(prompt: string): Promise<string> {
    if (!this.geminiAI) {
      throw new Error('Gemini not configured')
    }

    const model = this.geminiAI.getGenerativeModel({ 
      model: this.config.providers.gemini?.model || 'gemini-2.0-flash' 
    })
    
    const result = await model.generateContent(prompt)
    const response = result.response
    return response.text()
  }

  /**
   * Call Anthropic API (Claude)
   */
  private async callAnthropic(prompt: string): Promise<string> {
    if (!this.config.providers.anthropic?.apiKey) {
      throw new Error('Anthropic not configured')
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.providers.anthropic.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.config.providers.anthropic.model || 'claude-3-5-sonnet-20241022',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`)
    }

    const data = await response.json()
    return data.content[0]?.text || 'No response from Anthropic'
  }

  /**
   * Call OpenAI API
   */
  private async callOpenAI(prompt: string): Promise<string> {
    if (!this.config.providers.openai?.apiKey) {
      throw new Error('OpenAI not configured')
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.providers.openai.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.providers.openai.model || 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1000
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || 'No response from OpenAI'
  }

  /**
   * Build complete prompt with context and system instructions
   */
  private buildPrompt(userPrompt: string, context?: string, systemPrompt?: string): string {
    let fullPrompt = ''

    if (systemPrompt) {
      fullPrompt += `${systemPrompt}\n\n`
    }

    if (context) {
      fullPrompt += `Context: ${context}\n\n`
    }

    fullPrompt += `User: ${userPrompt}`

    return fullPrompt
  }

  /**
   * Get provider status for monitoring
   */
  getProviderStatus() {
    return Array.from(this.providers.entries()).map(([name, provider]) => ({
      name,
      available: provider.available,
      circuitBreakerOpen: provider.circuitBreakerOpen,
      errorCount: provider.errorCount,
      averageLatency: provider.latency,
      lastError: provider.lastError
    }))
  }

  /**
   * Get system prompt for specific agent (uses STRICT_AGENT_PROMPTS)
   */
  getSystemPrompt(agentId: string): string {
    const config = getAgentPersonalityConfig(agentId)
    return config.systemPrompt
  }

  /**
   * Get temperature setting for specific agent
   */
  getAgentTemperature(agentId: string): number {
    return AGENT_TEMPERATURES[agentId] || 0.7
  }

  /**
   * Get both system prompt and temperature for an agent
   */
  getAgentConfig(agentId: string): { systemPrompt: string; temperature: number } {
    return {
      systemPrompt: this.getSystemPrompt(agentId),
      temperature: this.getAgentTemperature(agentId)
    }
  }
}