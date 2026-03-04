/**
 * AI Agent Service — Wrapper for aiService with session management
 * 
 * Provides:
 *   - Session creation and management
 *   - Chat with tool execution
 *   - Code change application
 *   - Error analysis and test generation
 */

import { AIService } from './aiService.js';
import { v4 as uuidv4 } from 'uuid';

// In-memory session store
const sessions = new Map();

// Session cleanup interval (1 hour)
const SESSION_TTL = 60 * 60 * 1000;

class AIAgent {
  /**
   * Create a new AI session
   * 
   * @param {string} userId
   * @param {Object} options
   * @param {string} [options.projectId]
   * @param {string} [options.model='standard']
   * @param {string} [options.scenario='generate']
   * @param {Object} [options.context={}]
   * @returns {Object} Session object
   */
  createSession(userId, options = {}) {
    const {
      projectId,
      plan = 'monthly',
      model = 'standard',
      scenario = 'generate',
      context = {},
    } = options;

    const session = {
      id: `session-${uuidv4().slice(0, 8)}`,
      userId,
      projectId,
      scenario,
      model: {
        name: model,
        id: model === 'advanced' ? 'claude-opus-4-20250514' : 'claude-sonnet-4-20250514',
      },
      maxTokens: plan === 'monthly' ? 100000 : 50000,
      status: 'active',
      context,
      messages: [],
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };

    sessions.set(session.id, session);

    console.log(`[AIAgent] Created session ${session.id} for user ${userId}`);
    return session;
  }

  /**
   * Send a message to the AI agent
   * 
   * @param {string} sessionId
   * @param {string} message
   * @param {Object} options
   * @returns {Object} AI response
   */
  async chat(sessionId, message, options = {}) {
    const session = sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const { includeFiles = [], executeTools = true } = options;

    // Update activity
    session.lastActivityAt = new Date().toISOString();

    // Add user message to history
    session.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    });

    // Create AIService instance
    const aiService = new AIService({ id: session.userId });

    // Build conversation history
    const messageHistory = session.messages.map(m => ({
      role: m.role,
      content: m.content,
    }));

    // Stream chat with tools
    let finalResponse = null;
    const toolResults = [];

    for await (const chunk of aiService.streamChatWithTools(messageHistory, {
      sessionId,
      systemPrompt: this._getSystemPrompt(session.scenario),
    })) {
      if (chunk.type === 'tool_result') {
        toolResults.push({
          tool: chunk.tool,
          summary: chunk.summary,
        });
      }
      if (chunk.type === 'done') {
        finalResponse = chunk;
      }
    }

    // Add assistant response to history
    if (finalResponse) {
      session.messages.push({
        role: 'assistant',
        content: finalResponse.content,
        timestamp: new Date().toISOString(),
        toolsUsed: toolResults,
      });
    }

    return {
      content: finalResponse?.content || '',
      toolsUsed: toolResults,
      tokens: finalResponse?.totalTokens || 0,
      credits: finalResponse?.creditsCost || 0,
    };
  }

  /**
   * Apply code changes suggested by the AI
   * 
   * @param {string} sessionId
   * @param {Array} changes
   * @returns {Object} Result
   */
  async applyChanges(sessionId, changes) {
    const session = sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    // This would normally apply file changes
    // For now, just acknowledge
    return {
      success: true,
      applied: changes.length,
      message: `Applied ${changes.length} changes`,
    };
  }

  /**
   * End a session
   * 
   * @param {string} sessionId
   * @returns {Object} Session summary
   */
  endSession(sessionId) {
    const session = sessions.get(sessionId);
    if (!session) {
      return null;
    }

    session.status = 'ended';
    session.endedAt = new Date().toISOString();

    const summary = {
      id: session.id,
      messagesCount: session.messages.length,
      duration: new Date(session.endedAt) - new Date(session.createdAt),
      scenario: session.scenario,
    };

    // Remove after a delay
    setTimeout(() => sessions.delete(sessionId), SESSION_TTL);

    return summary;
  }

  /**
   * List sessions for a user
   * 
   * @param {string} userId
   * @param {Object} options
   * @returns {Array} Sessions
   */
  listSessions(userId, options = {}) {
    const { status } = options;

    return Array.from(sessions.values())
      .filter(s => s.userId === userId && (!status || s.status === status))
      .map(s => ({
        id: s.id,
        scenario: s.scenario,
        status: s.status,
        messagesCount: s.messages.length,
        createdAt: s.createdAt,
        lastActivityAt: s.lastActivityAt,
      }));
  }

  /**
   * Get usage stats for a user
   * 
   * @param {string} userId
   * @returns {Object} Usage stats
   */
  getUsageStats(userId) {
    const userSessions = Array.from(sessions.values())
      .filter(s => s.userId === userId);

    return {
      totalSessions: userSessions.length,
      activeSessions: userSessions.filter(s => s.status === 'active').length,
      totalMessages: userSessions.reduce((sum, s) => sum + s.messages.length, 0),
    };
  }

  /**
   * Analyze code errors
   * 
   * @param {string} userId
   * @param {Object} options
   * @returns {Object} Analysis
   */
  async analyzeErrors(userId, options = {}) {
    const { code, errors, filePath } = options;

    // Create temporary session for analysis
    const session = this.createSession(userId, { scenario: 'debug' });

    const prompt = `Analyze and fix the following code errors:

File: ${filePath || 'unknown'}
Errors: ${JSON.stringify(errors, null, 2)}

Code:
\`\`\`
${code}
\`\`\`

Provide:
1. Root cause analysis
2. Specific fixes
3. Prevention tips`;

    const result = await this.chat(session.id, prompt);
    this.endSession(session.id);

    return {
      analysis: result.content,
      suggestions: [],
    };
  }

  /**
   * Generate test cases
   * 
   * @param {string} userId
   * @param {Object} options
   * @returns {Object} Generated tests
   */
  async generateTests(userId, options = {}) {
    const { code, framework = 'jest', coverage = 'unit' } = options;

    const session = this.createSession(userId, { scenario: 'test' });

    const prompt = `Generate ${coverage} tests for the following code using ${framework}:

\`\`\`
${code}
\`\`\`

Include:
1. Happy path tests
2. Edge cases
3. Error handling tests`;

    const result = await this.chat(session.id, prompt);
    this.endSession(session.id);

    return {
      tests: result.content,
      framework,
      coverage,
    };
  }

  /**
   * Analyze refactoring opportunities
   * 
   * @param {string} userId
   * @param {Object} options
   * @returns {Object} Analysis
   */
  async analyzeForRefactoring(userId, options = {}) {
    const { code, goals = [] } = options;

    const session = this.createSession(userId, { scenario: 'refactor' });

    const prompt = `Analyze the following code for refactoring opportunities:

Goals: ${goals.join(', ') || 'Improve maintainability'}

\`\`\`
${code}
\`\`\`

Suggest:
1. Code smells
2. Design pattern improvements
3. Performance optimizations`;

    const result = await this.chat(session.id, prompt);
    this.endSession(session.id);

    return {
      opportunities: result.content,
      goals,
    };
  }

  /**
   * Get system prompt for scenario
   */
  _getSystemPrompt(scenario) {
    const prompts = {
      generate: 'You are an expert code generator. Create clean, efficient code.',
      debug: 'You are an expert debugger. Identify and fix issues systematically.',
      refactor: 'You are a refactoring expert. Improve code quality and maintainability.',
      test: 'You are a testing expert. Write comprehensive, maintainable tests.',
      explain: 'You are a patient teacher. Explain code clearly with examples.',
    };

    return prompts[scenario] || prompts.generate;
  }
}

// Cleanup expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions) {
    const lastActivity = new Date(session.lastActivityAt).getTime();
    if (now - lastActivity > SESSION_TTL) {
      sessions.delete(id);
      console.log(`[AIAgent] Cleaned up expired session ${id}`);
    }
  }
}, 10 * 60 * 1000); // Every 10 minutes

// Export singleton
export const aiAgent = new AIAgent();

export default { aiAgent };
