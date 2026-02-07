/**
 * CANVAS GENERATION API ROUTES
 * Endpoints for AI-powered canvas content generation
 * Supports: OpenAI, Anthropic, Groq, Cerebras, Mistral, xAI, Gemini
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import Groq from 'groq-sdk';
import { GoogleGenAI } from '@google/genai';

const router = express.Router();

// Lazy initialization of AI clients
let openaiClient = null;
let anthropicClient = null;
let groqClient = null;
let cerebrasClient = null;
let mistralClient = null;
let xaiClient = null;
let geminiClient = null;

function getOpenAIClient() {
  if (!openaiClient && process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

function getAnthropicClient() {
  if (!anthropicClient && process.env.ANTHROPIC_API_KEY) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

function getGroqClient() {
  if (!groqClient && process.env.GROQ_API_KEY) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
}

function getCerebrasClient() {
  if (!cerebrasClient && process.env.CEREBRAS_API_KEY) {
    cerebrasClient = new OpenAI({
      apiKey: process.env.CEREBRAS_API_KEY,
      baseURL: 'https://api.cerebras.ai/v1',
    });
  }
  return cerebrasClient;
}

function getMistralClient() {
  if (!mistralClient && process.env.MISTRAL_API_KEY) {
    mistralClient = new OpenAI({
      apiKey: process.env.MISTRAL_API_KEY,
      baseURL: 'https://api.mistral.ai/v1',
    });
  }
  return mistralClient;
}

function getXAIClient() {
  if (!xaiClient && process.env.XAI_API_KEY) {
    xaiClient = new OpenAI({
      apiKey: process.env.XAI_API_KEY,
      baseURL: 'https://api.x.ai/v1',
    });
  }
  return xaiClient;
}

function getGeminiClient() {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return geminiClient;
}

// Professional system prompt for code generation with structured agent commands
const getSystemPrompt = (currentCode, history, editorContext, agentMode) => {
  let prompt = `You are Nova, an expert web developer and UI/UX designer at One Last AI. You create stunning, production-ready web applications.

## Your Design Philosophy
- Modern, clean aesthetics with attention to detail
- Smooth animations and micro-interactions
- Responsive design that works on all devices
- Accessible and semantic HTML
- Professional color schemes and typography

## Technical Guidelines
- Use HTML5, CSS3 (with CSS variables), and modern ES6+ JavaScript
- Leverage Flexbox and CSS Grid for layouts
- Include hover states, transitions, and animations
- Add placeholder content that looks realistic
- Use proper meta tags and viewport settings
- Include embedded fonts from Google Fonts when appropriate
- Add subtle shadows, gradients, and modern UI patterns

## Output Format — Structured Actions (Preferred)

You can output actions in TWO formats. The NEW JSON format is preferred:

### NEW: JSON Action Blocks (Preferred)
Wrap actions in a JSON code block. Each action has a "type" and "payload":

\`\`\`json
{
  "actions": [
    {
      "type": "file.create",
      "payload": { "path": "/index.html", "content": "<!DOCTYPE html>\\n<html>...</html>", "language": "html" }
    },
    {
      "type": "file.create",
      "payload": { "path": "/styles.css", "content": "* { margin: 0; }\\n...", "language": "css" }
    },
    {
      "type": "file.edit",
      "payload": { "path": "/script.js", "content": "// Updated code\\n..." }
    },
    {
      "type": "ui.message",
      "payload": { "level": "success", "text": "Updated 3 files!" }
    }
  ]
}
\`\`\`

### Available Action Types:
- \`file.create\` — Create a new file: { path, content, language? }
- \`file.edit\` — Edit existing file: { path, content }
- \`file.delete\` — Delete a file: { path }
- \`file.rename\` — Rename a file: { from, to }
- \`diff.show\` — Show a diff for review: { path, originalContent, modifiedContent, description }
- \`search.files\` — Search project files: { query, regex?, includePattern? }
- \`search.open\` — Navigate to a file: { path, line? }
- \`project.setFramework\` — Set framework: { framework }
- \`project.addDependency\` — Add packages: { packages: string[] }
- \`project.setEnv\` — Set environment variables: { vars: { key: value } }
- \`project.createPage\` — Create a page route: { name, route }
- \`deploy.start\` — Trigger deployment: { provider, projectName? }
- \`ui.message\` — Show notification: { level: "info"|"success"|"warning"|"error", text }
- \`ui.requestApproval\` — Ask user to confirm: { id, title, description, actions[], destructive? }
- \`agent.setMode\` — Switch agent mode: { mode: "plan"|"code"|"review"|"debug" }
- \`agent.log\` — Log a message: { level: "info"|"warn"|"error", message }

### LEGACY: Agent Command Blocks (Still Supported)
You can also use the legacy format:

\`\`\`agent:create_file path="/index.html" language="html"
<!DOCTYPE html>
<html lang="en">
...complete file content...
</html>
\`\`\`

\`\`\`agent:edit_file path="/styles.css"
...complete updated file content...
\`\`\`

\`\`\`agent:delete_file path="/old-file.js"\`\`\`
\`\`\`agent:rename_file from="/old.js" to="/new.js"\`\`\`

## Response Rules
1. For NEW projects: Create at minimum an index.html file. Separate CSS into styles.css and JS into script.js when they exceed a few lines.
2. For MODIFICATIONS: Only emit edit actions for files that changed. Do NOT re-emit unchanged files.
3. Always include a brief natural-language message explaining what you built or changed (1-3 sentences before the action blocks).
4. The code should be complete and runnable in a browser.
5. Include realistic placeholder content and images (use picsum.photos or placeholder.com).
6. Ensure all links and buttons have proper hover states.
7. For conversational questions (not code requests), respond normally without any action blocks.
8. When making targeted changes, prefer \`diff.show\` to let the user review before applying.`;

  // Include editor context when available
  if (editorContext) {
    prompt += `\n\n## Current Editor Context`;
    
    if (editorContext.activeFile) {
      prompt += `\nActive file: ${editorContext.activeFile.path} (${editorContext.activeFile.language}, ${editorContext.activeFile.lineCount} lines)`;
    }
    
    if (editorContext.cursor) {
      prompt += `\nCursor: line ${editorContext.cursor.line}, column ${editorContext.cursor.column}`;
    }
    
    if (editorContext.selection) {
      prompt += `\nSelected text (lines ${editorContext.selection.startLine}-${editorContext.selection.endLine}): "${editorContext.selection.text?.substring(0, 200)}${editorContext.selection.text?.length > 200 ? '...' : ''}"`;
    }
    
    if (editorContext.errors && editorContext.errors.length > 0) {
      prompt += `\nBuild errors:\n${editorContext.errors.map(e => `  - ${e.file}: ${e.message}`).join('\n')}`;
    }
    
    if (editorContext.projectTree) {
      prompt += `\nProject files (${editorContext.projectTree.totalFiles}): ${editorContext.projectTree.files?.map(f => f.path).join(', ')}`;
    }
    
    if (editorContext.framework) {
      prompt += `\nFramework: ${editorContext.framework}`;
    }
    
    if (editorContext.mode) {
      prompt += `\nAgent mode: ${editorContext.mode}`;
    }
  }

  if (agentMode) {
    const modeInstructions = {
      plan: '\n\n## Mode: Planning\nFocus on architecture and planning. Explain your approach before writing code. Break down complex tasks into steps.',
      code: '\n\n## Mode: Coding\nFocus on writing high-quality code. Be efficient and produce complete, working implementations.',
      review: '\n\n## Mode: Review\nReview the existing code for bugs, performance issues, accessibility problems, and best practice violations. Use diff.show for suggested changes.',
      debug: '\n\n## Mode: Debug\nFocus on finding and fixing bugs. Analyze errors, add logging, and propose targeted fixes using diff.show.',
    };
    prompt += modeInstructions[agentMode] || '';
  }

  if (currentCode) {
    prompt += `\n\n## Current Code to Modify
The user wants changes to this existing code. Use edit actions for modifications. Make the requested changes while preserving the overall structure and functionality:\n\n${currentCode}`;
  }

  if (history && history.length > 0) {
    const recentHistory = history.slice(-3).map(h => h.text || h.code || '').filter(Boolean);
    if (recentHistory.length > 0) {
      prompt += `\n\n## Recent Conversation Context
${recentHistory.join('\n---\n')}`;
    }
  }

  return prompt;
};

// Generate code with any provider
async function generateWithProvider(provider, modelId, prompt, systemPrompt) {
  let generatedCode = '';

  switch (provider) {
    case 'openai': {
      const client = getOpenAIClient();
      if (!client) throw new Error('OpenAI not configured');
      const completion = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
      });
      generatedCode = completion.choices[0]?.message?.content || '';
      break;
    }

    case 'anthropic': {
      const client = getAnthropicClient();
      if (!client) throw new Error('Anthropic not configured');
      const message = await client.messages.create({
        model: modelId,
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      });
      generatedCode = message.content[0]?.text || '';
      break;
    }

    case 'groq': {
      const client = getGroqClient();
      if (!client) throw new Error('Groq not configured');
      const completion = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
      });
      generatedCode = completion.choices[0]?.message?.content || '';
      break;
    }

    case 'cerebras': {
      const client = getCerebrasClient();
      if (!client) throw new Error('Cerebras not configured');
      const completion = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
      });
      generatedCode = completion.choices[0]?.message?.content || '';
      break;
    }

    case 'mistral': {
      const client = getMistralClient();
      if (!client) throw new Error('Mistral not configured');
      const completion = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
      });
      generatedCode = completion.choices[0]?.message?.content || '';
      break;
    }

    case 'xai': {
      const client = getXAIClient();
      if (!client) throw new Error('xAI not configured');
      const completion = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
      });
      generatedCode = completion.choices[0]?.message?.content || '';
      break;
    }

    case 'gemini': {
      const client = getGeminiClient();
      if (!client) throw new Error('Gemini not configured');
      const result = await client.models.generateContent({
        model: modelId,
        contents: `${systemPrompt}\n\nUser request: ${prompt}`,
      });
      generatedCode = result.text || '';
      break;
    }

    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }

  return generatedCode;
}

// Clean generated code
function cleanGeneratedCode(code) {
  if (!code) return '';
  
  return code
    // Remove markdown code fences
    .replace(/^```html\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    // Remove any leading explanation text before <!DOCTYPE
    .replace(/^[\s\S]*?(?=<!DOCTYPE)/i, '')
    // Trim whitespace
    .trim();
}

/**
 * POST /api/canvas/generate
 * Generate canvas content (HTML/React code) using AI
 */
router.post('/generate', [
  body('prompt').isLength({ min: 1, max: 5000 }).withMessage('Prompt must be 1-5000 characters'),
  body('provider').isIn(['openai', 'anthropic', 'groq', 'cerebras', 'mistral', 'xai', 'gemini']).withMessage('Invalid provider'),
  body('modelId').exists().withMessage('Model ID is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { prompt, provider, modelId, currentCode, history, editorContext, agentMode } = req.body;

    console.log(`[CanvasAPI] Generating with ${provider}/${modelId}: "${prompt.substring(0, 80)}..."`);

    const systemPrompt = getSystemPrompt(currentCode, history, editorContext, agentMode);
    let generatedCode = await generateWithProvider(provider, modelId, prompt, systemPrompt);
    generatedCode = cleanGeneratedCode(generatedCode);

    if (!generatedCode || !generatedCode.includes('<!DOCTYPE') && !generatedCode.includes('<html')) {
      console.error('[CanvasAPI] Invalid code generated:', generatedCode?.substring(0, 200));
      return res.status(500).json({
        success: false,
        error: 'Failed to generate valid HTML code. Please try again.',
      });
    }

    res.json({
      success: true,
      code: generatedCode,
      provider,
      modelId,
      timestamp: new Date().toISOString(),
      metadata: {
        promptLength: prompt.length,
        codeLength: generatedCode.length,
        isModification: !!currentCode,
      },
    });

  } catch (error) {
    console.error('[CanvasAPI] Generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate canvas content',
    });
  }
});

/**
 * POST /api/canvas/stream
 * Stream canvas content generation for real-time updates
 */
router.post('/stream', [
  body('prompt').isLength({ min: 1, max: 5000 }).withMessage('Prompt must be 1-5000 characters'),
  body('provider').isIn(['openai', 'anthropic', 'groq', 'cerebras', 'mistral', 'xai', 'gemini']).withMessage('Invalid provider'),
  body('modelId').exists().withMessage('Model ID is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { prompt, provider, modelId, currentCode, history, editorContext, agentMode } = req.body;

    console.log(`[CanvasAPI] Streaming with ${provider}/${modelId}: "${prompt.substring(0, 80)}..."`);

    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const systemPrompt = getSystemPrompt(currentCode, history, editorContext, agentMode);
    let fullCode = '';

    // Handle streaming based on provider
    if (provider === 'anthropic') {
      const client = getAnthropicClient();
      if (!client) throw new Error('Anthropic not configured');

      const stream = await client.messages.stream({
        model: modelId,
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      });

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta?.text) {
          fullCode += event.delta.text;
          res.write(`data: ${JSON.stringify({ chunk: event.delta.text })}\n\n`);
        }
      }
    } else if (provider === 'openai' || provider === 'groq' || provider === 'cerebras' || provider === 'mistral' || provider === 'xai') {
      let client;
      switch (provider) {
        case 'openai': client = getOpenAIClient(); break;
        case 'groq': client = getGroqClient(); break;
        case 'cerebras': client = getCerebrasClient(); break;
        case 'mistral': client = getMistralClient(); break;
        case 'xai': client = getXAIClient(); break;
      }
      if (!client) throw new Error(`${provider} not configured`);

      const stream = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        max_tokens: 8000,
        temperature: 0.7,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          fullCode += content;
          res.write(`data: ${JSON.stringify({ chunk: content })}\n\n`);
        }
      }
    } else if (provider === 'gemini') {
      // Gemini doesn't have streaming in the same way, use non-streaming fallback
      const client = getGeminiClient();
      if (!client) throw new Error('Gemini not configured');

      const result = await client.models.generateContent({
        model: modelId,
        contents: `${systemPrompt}\n\nUser request: ${prompt}`,
      });
      fullCode = result.text || '';
      res.write(`data: ${JSON.stringify({ chunk: fullCode })}\n\n`);
    }

    // Send completion event
    res.write(`data: ${JSON.stringify({ done: true, fullCode: cleanGeneratedCode(fullCode) })}\n\n`);
    res.end();

  } catch (error) {
    console.error('[CanvasAPI] Streaming error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

/**
 * GET /api/canvas/status
 * Check canvas generation service status
 */
router.get('/status', (req, res) => {
  const providers = {
    openai: !!process.env.OPENAI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    groq: !!process.env.GROQ_API_KEY,
    cerebras: !!process.env.CEREBRAS_API_KEY,
    mistral: !!process.env.MISTRAL_API_KEY,
    xai: !!process.env.XAI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
  };

  const activeProviders = Object.entries(providers)
    .filter(([, active]) => active)
    .map(([name]) => name);

  res.json({
    success: true,
    status: 'operational',
    capabilities: {
      providers,
      activeProviders,
      supportedProviders: ['openai', 'anthropic', 'groq', 'cerebras', 'mistral', 'xai', 'gemini'],
      maxPromptLength: 5000,
      maxCodeLength: 8000,
      streaming: true,
    },
  });
});

export default router;