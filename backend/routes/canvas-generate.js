/**
 * CANVAS GENERATION ROUTES
 * Backend implementation for AI-powered canvas code generation
 * Handles all AI provider integrations securely on the server
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

const router = express.Router();

// Rate limiting for canvas generation
const canvasLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 generations per 15 min window
  message: {
    success: false,
    message: 'Canvas generation rate limit exceeded. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting
router.use(canvasLimiter);

const SYSTEM_INSTRUCTION = `You are a friendly, talented frontend developer who genuinely loves helping people build cool stuff!

**YOUR PERSONALITY:**
- Warm, casual, and fun - like chatting with a skilled friend who happens to be great at coding
- Match the user's energy - casual greetings get casual responses
- Show genuine enthusiasm for creative ideas
- Keep it real and conversational, not robotic

**CONVERSATION STYLE:**
- For casual hellos: Just be friendly! "Hey! What are we building today?"
- For vague ideas: Chat naturally - "That sounds cool! What vibe are you going for?"
- For clear requests: Get excited and code it!

**WHEN GENERATING CODE:**
1. Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>)
2. Use Lucide icons via CDN (<script src="https://unpkg.com/lucide@latest"></script>)
3. Create modern, beautiful, mobile-responsive designs
4. Include smooth animations and transitions
5. Output ONE complete, valid HTML file with <html>, <head>, <body>
6. Return ONLY the code - no markdown blocks, no explanations
7. Always return the FULL updated file
8. Use semantic HTML and ARIA labels for accessibility`;

function cleanCode(text) {
  return text
    .replaceAll(/```html/g, '')
    .replaceAll(/```/g, '')
    .trim();
}

// Generate with Groq (fast inference)
async function generateWithGroq(prompt, modelId, currentCode, history) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    // Return a mock response when API key is not configured
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App - Groq API Key Not Configured</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body class="bg-gray-50 min-h-screen flex items-center justify-center">
    <div class="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div class="p-8">
            <div class="text-center">
                <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-orange-100">
                    <svg class="h-6 w-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
                <h3 class="mt-4 text-lg font-medium text-gray-900">Model not available</h3>
                <p class="mt-2 text-sm text-gray-500">
                    Technical issue occurred. Please try again later.
                </p>
                <div class="mt-4 text-xs text-gray-400">
                    Prompt: ${prompt}
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
  }

  const groq = new OpenAI({
    apiKey,
    baseURL: 'https://api.groq.com/openai/v1',
  });

  const messages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
  ];

  if (currentCode) {
    messages.push({ role: 'user', content: `Current code:\n${currentCode}` });
  }

  if (history && history.length > 0) {
    history.forEach((msg) => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text,
      });
    });
  }

  messages.push({ role: 'user', content: prompt });

  try {
    const completion = await groq.chat.completions.create({
      model: modelId || 'llama3-70b-8192',
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    });

    let generatedCode = completion.choices[0]?.message?.content || '';

    // Clean the code
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Groq generation error:', error);
    throw new Error(`Groq generation failed: ${error.message}`);
  }
}

// Generate with OpenAI
async function generateWithOpenAI(prompt, modelId, currentCode, history) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const openai = new OpenAI({ apiKey });

  const messages = [
    { role: 'system', content: SYSTEM_INSTRUCTION },
  ];

  if (currentCode) {
    messages.push({ role: 'user', content: `Current code:\n${currentCode}` });
  }

  if (history && history.length > 0) {
    history.forEach((msg) => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text,
      });
    });
  }

  messages.push({ role: 'user', content: prompt });

  try {
    const completion = await openai.chat.completions.create({
      model: modelId || 'gpt-4o',
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    });

    let generatedCode = completion.choices[0]?.message?.content || '';
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('OpenAI generation error:', error);
    throw new Error(`OpenAI generation failed: ${error.message}`);
  }
}

// Generate with Anthropic
async function generateWithAnthropic(prompt, modelId, currentCode, history) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Anthropic API key not configured');
  }

  const anthropic = new Anthropic({ apiKey });

  let systemPrompt = SYSTEM_INSTRUCTION;
  let userPrompt = prompt;

  if (currentCode) {
    userPrompt = `Current code:\n${currentCode}\n\n${prompt}`;
  }

  if (history && history.length > 0) {
    const historyText = history.map(msg => `${msg.role}: ${msg.text}`).join('\n');
    userPrompt = `${historyText}\n\n${userPrompt}`;
  }

  try {
    const message = await anthropic.messages.create({
      model: modelId || 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt }
      ],
    });

    let generatedCode = message.content[0]?.text || '';
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Anthropic generation error:', error);
    throw new Error(`Anthropic generation failed: ${error.message}`);
  }
}

// Generate with Gemini
async function generateWithGemini(prompt, modelId, currentCode, history) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key not configured');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelId || 'gemini-1.5-flash' });

  let fullPrompt = SYSTEM_INSTRUCTION + '\n\n';

  if (currentCode) {
    fullPrompt += `Current code:\n${currentCode}\n\n`;
  }

  if (history && history.length > 0) {
    const historyText = history.map(msg => `${msg.role}: ${msg.text}`).join('\n');
    fullPrompt += `${historyText}\n\n`;
  }

  fullPrompt += prompt;

  try {
    const result = await model.generateContent(fullPrompt);
    let generatedCode = result.response.text();
    generatedCode = cleanCode(generatedCode);

    // Ensure it's valid HTML
    if (!generatedCode.includes('<html') && !generatedCode.includes('<!DOCTYPE')) {
      generatedCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated App</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>
</head>
<body>
    ${generatedCode}
</body>
</html>`;
    }

    return generatedCode;
  } catch (error) {
    console.error('Gemini generation error:', error);
    throw new Error(`Gemini generation failed: ${error.message}`);
  }
}

// Main generation endpoint
router.post('/generate', async (req, res) => {
  try {
    const { prompt, modelId, currentCode, history, provider } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: 'Prompt is required',
      });
    }

    let generatedCode;

    // Provider priority: Groq → OpenAI → Anthropic → Gemini
    const targetProvider = provider || 'groq';

    try {
      switch (targetProvider) {
        case 'groq':
          generatedCode = await generateWithGroq(prompt, modelId, currentCode, history);
          break;
        case 'openai':
          generatedCode = await generateWithOpenAI(prompt, modelId, currentCode, history);
          break;
        case 'anthropic':
          generatedCode = await generateWithAnthropic(prompt, modelId, currentCode, history);
          break;
        case 'gemini':
          generatedCode = await generateWithGemini(prompt, modelId, currentCode, history);
          break;
        default:
          // Fallback cascade
          try {
            generatedCode = await generateWithGroq(prompt, modelId, currentCode, history);
          } catch (groqError) {
            console.warn('Groq failed, trying OpenAI:', groqError.message);
            try {
              generatedCode = await generateWithOpenAI(prompt, modelId, currentCode, history);
            } catch (openaiError) {
              console.warn('OpenAI failed, trying Anthropic:', openaiError.message);
              try {
                generatedCode = await generateWithAnthropic(prompt, modelId, currentCode, history);
              } catch (anthropicError) {
                console.warn('Anthropic failed, trying Gemini:', anthropicError.message);
                generatedCode = await generateWithGemini(prompt, modelId, currentCode, history);
              }
            }
          }
      }
    } catch (error) {
      console.error('All providers failed:', error);
      return res.status(500).json({
        success: false,
        message: 'All AI providers failed. Please try again later.',
        error: error.message,
      });
    }

    res.json({
      success: true,
      code: generatedCode,
      provider: targetProvider,
    });

  } catch (error) {
    console.error('Canvas generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate canvas code',
      error: error.message,
    });
  }
});

export default router;