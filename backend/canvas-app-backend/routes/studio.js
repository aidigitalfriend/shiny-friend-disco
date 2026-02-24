/**
 * STUDIO CHAT ROUTES
 * Backend implementation for AI studio chat functionality
 * Handles all AI provider integrations securely on the server
 */

import express from 'express';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for studio chat
const studioLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 messages per 15 min window
  message: {
    success: false,
    message: 'Studio chat rate limit exceeded. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting
router.use(studioLimiter);

// Provider interface - using JSDoc for type documentation
/**
 * @typedef {Object} AIProvider
 * @property {string} name - Provider name
 * @property {function} callAPI - API call function
 */

// OpenAI Provider
const openaiProvider = {
  name: 'openai',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OpenAI API key not configured');

    const messages = systemPrompt
      ? [
          { role: 'system', content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ]
      : [
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `OpenAI API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },
};

// Anthropic Provider
const anthropicProvider = {
  name: 'anthropic',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('Anthropic API key not configured');

    const systemMessage = systemPrompt ? `${systemPrompt}\n\n` : '';
    const conversationText = conversationHistory
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join('\n');

    const fullPrompt = `${systemMessage}${conversationText}\nuser: ${message}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 4096,
        temperature: 0.7,
        system: systemPrompt || '',
        messages: [
          {
            role: 'user',
            content: conversationHistory.length > 0
              ? `${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}\n\n${message}`
              : message
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Anthropic API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.content[0].text;
  },
};

// XAI Provider
const xaiProvider = {
  name: 'xai',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) throw new Error('XAI API key not configured');

    const messages = systemPrompt
      ? [
          { role: 'system', content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ]
      : [
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ];

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'grok-beta',
        messages,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `XAI API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },
};

// Mistral Provider
const mistralProvider = {
  name: 'mistral',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) throw new Error('Mistral API key not configured');

    const messages = systemPrompt
      ? [
          { role: 'system', content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ]
      : [
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ];

    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mistral-large-latest',
        messages,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Mistral API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },
};

// Gemini Provider
const geminiProvider = {
  name: 'gemini',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini API key not configured');

    const contents = [];
    if (systemPrompt) {
      contents.push({
        role: 'user',
        parts: [{ text: `System: ${systemPrompt}` }],
      });
      contents.push({
        role: 'model',
        parts: [{ text: 'Understood. I will follow these instructions.' }],
      });
    }

    contents.push(
      ...conversationHistory.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      })),
      {
        role: 'user',
        parts: [{ text: message }],
      }
    );

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Gemini API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  },
};

// Cerebras Provider
const cerebrasProvider = {
  name: 'cerebras',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.CEREBRAS_API_KEY;
    if (!apiKey) throw new Error('Cerebras API key not configured');

    const messages = systemPrompt
      ? [
          { role: 'system', content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ]
      : [
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ];

    const response = await fetch('https://api.cerebras.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3.1-70b',
        messages,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Cerebras API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },
};

// Groq Provider
const groqProvider = {
  name: 'groq',
  callAPI: async (message, conversationHistory, systemPrompt) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('Groq API key not configured');

    const messages = systemPrompt
      ? [
          { role: 'system', content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ]
      : [
          ...conversationHistory.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
          { role: 'user', content: message },
        ];

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-70b-versatile',
        messages,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Groq API returned ${response.status}: ${await response.text()}`
      );
    }

    const data = await response.json();
    return data.choices[0].message.content;
  },
};

// Simple in-memory session store (resets on server restart)
// This is intentional for Studio - sessions are temporary and per-browser
const sessionStore = new Map();
const SESSION_EXPIRY = 30 * 60 * 1000; // 30 minutes

// Generate a unique session key based on request (user-specific)
function getSessionKey(req) {
  // First try authenticated user's session
  const sessionId = req.headers['cookie']?.match(/session_id=([^;]+)/)?.[1] ||
                    req.headers['cookie']?.match(/sessionId=([^;]+)/)?.[1];
  if (sessionId) {
    return `studio_auth_${sessionId}`;
  }

  // Fallback: Use studio-specific session ID from cookie
  const studioSessionId = req.headers['cookie']?.match(/studio_session=([^;]+)/)?.[1];
  if (studioSessionId) {
    return `studio_guest_${studioSessionId}`;
  }

  // Generate a new studio session ID
  const newStudioSession = `${Date.now()}_${Math.random().toString(36).substr(2, 12)}`;
  return `studio_guest_${newStudioSession}`;
}

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [key, session] of sessionStore.entries()) {
    if (now - session.createdAt > SESSION_EXPIRY) {
      sessionStore.delete(key);
    }
  }
}

// =====================================================
// STUDIO CHAT ENDPOINT
// =====================================================

router.post('/chat', async (req, res) => {
  try {
    const {
      message,
      provider = 'openai',
      conversationHistory = [],
      systemPrompt,
      sessionId,
    } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required',
      });
    }

    const selectedProvider = providers[provider];
    if (!selectedProvider) {
      return res.status(400).json({
        success: false,
        error: `Unsupported provider: ${provider}`,
        availableProviders: Object.keys(providers),
      });
    }

    // Call the AI provider
    const response = await selectedProvider.callAPI(
      message,
      conversationHistory,
      systemPrompt
    );

    res.json({
      success: true,
      response,
      provider,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Studio chat error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process chat request',
    });
  }
});

// =====================================================
// GET STUDIO SESSION
// =====================================================

router.get('/session', (req, res) => {
  try {
    cleanupExpiredSessions();
    const sessionKey = getSessionKey(req);
    const session = sessionStore.get(sessionKey);

    if (!session) {
      return res.json({
        success: true,
        data: {
          isNew: true,
          messages: [],
          messageCount: 0,
          expired: false,
        },
      });
    }

    const now = Date.now();
    const expired = now - session.createdAt > SESSION_EXPIRY;

    if (expired) {
      sessionStore.delete(sessionKey);
      return res.json({
        success: true,
        data: {
          isNew: false,
          expired: true,
          messages: [],
          messageCount: 0,
        },
      });
    }

    res.json({
      success: true,
      data: {
        isNew: false,
        expired: false,
        messages: session.messages,
        messageCount: session.messageCount,
      },
    });
  } catch (error) {
    console.error('Session GET error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get session',
    });
  }
});

// =====================================================
// SAVE STUDIO SESSION
// =====================================================

router.post('/session', (req, res) => {
  try {
    const { messages, messageCount } = req.body;
    const sessionKey = getSessionKey(req);

    const existingSession = sessionStore.get(sessionKey);
    const createdAt = existingSession?.createdAt || Date.now();

    sessionStore.set(sessionKey, {
      messages: messages || [],
      messageCount: messageCount || 0,
      createdAt,
    });

    res.json({
      success: true,
      message: 'Session saved',
    });
  } catch (error) {
    console.error('Session POST error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save session',
    });
  }
});

// =====================================================
// CLEAR STUDIO SESSION
// =====================================================

router.delete('/session', (req, res) => {
  try {
    const sessionKey = getSessionKey(req);
    sessionStore.delete(sessionKey);

    res.json({
      success: true,
      message: 'Session cleared',
    });
  } catch (error) {
    console.error('Session DELETE error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear session',
    });
  }
});

export default router;