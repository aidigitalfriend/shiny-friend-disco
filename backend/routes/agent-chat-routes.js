/**
 * AGENT CHAT WITH TOOL CALLING
 * Advanced chat endpoint with integrated tool calling capabilities
 * Supports multimodal AI with agent system integration
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import agentAIService from '../lib/agent-ai-provider-service.js';
import orchestrator from '../services/agent-system/orchestrator.js';
import { MultiModalAIService } from '../lib/multimodal-ai-service.js';
import { getToolsForAgent } from '../lib/agent-tools.js';
import { getAgentPersonalityConfig, buildAgentSystemMessage } from '../lib/personality-integration.js';

const router = express.Router();

// Input validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

// Authentication middleware - validates session cookie
const requireAuth = async (req, res, next) => {
  try {
    // First check if already authenticated via session or passport
    let userId = req.session?.userId || req.user?.id;
    
    // If not, try to validate via sessionId cookie
    if (!userId) {
      let sessionId = req.cookies?.sessionId || req.cookies?.session_id;
      
      // Handle duplicate cookies - use the last one (most recent)
      const rawCookie = req.headers.cookie || '';
      const sessionIdMatches = rawCookie.match(/sessionId=([^;]+)/g);
      const session_idMatches = rawCookie.match(/session_id=([^;]+)/g);
      
      if (sessionIdMatches && sessionIdMatches.length > 1) {
        const lastMatch = sessionIdMatches[sessionIdMatches.length - 1];
        sessionId = lastMatch.split('=')[1];
      } else if (session_idMatches && session_idMatches.length > 1) {
        const lastMatch = session_idMatches[session_idMatches.length - 1];
        sessionId = lastMatch.split('=')[1];
      }
      
      if (sessionId) {
        // Import prisma dynamically to avoid circular dependencies
        const { prisma } = await import('../lib/prisma.js');
        
        // Look up user by session ID
        const user = await prisma.user.findFirst({
          where: {
            sessionId: sessionId,
            OR: [
              { sessionExpiry: null },
              { sessionExpiry: { gt: new Date() } }
            ]
          },
          select: { id: true, email: true, name: true }
        });
        
        if (user) {
          userId = user.id;
          req.user = user;
        }
      }
    }
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }
    
    req.userId = userId;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication error',
    });
  }
};

/**
 * POST /api/agent/chat
 * Main chat endpoint with tool calling support
 */
router.post('/chat', requireAuth, [
  body('message').isString().isLength({ min: 1, max: 10000 }),
  body('agentId').optional().isString(),
  body('conversationId').optional().isString(),
  body('tools').optional().isArray(),
  body('config').optional().isObject(),
], validateRequest, async (req, res) => {
  try {
    const { message, agentId, conversationId, tools = [], config = {} } = req.body;
    const userId = req.userId;

    // Get agent-specific tools if no custom tools provided
    const agentTools = tools.length > 0 ? tools : getToolsForAgent(agentId);

    console.log(`[AgentChat] Processing message for agent ${agentId || 'default'} with ${agentTools.length} tools`);

    // Build system prompt with tool calling instructions
    const systemPrompt = buildSystemPromptWithTools(agentId, agentTools);

    // Get AI response with tool calling capability
    const aiResponse = await getChatWithToolCalling(
      message,
      agentId,
      systemPrompt,
      { ...config, tools: agentTools },
      userId,
    );

    // Check if response contains tool calls
    const toolCalls = detectToolCalls(aiResponse);

    let finalResponse = aiResponse;
    let toolResults = [];

    if (toolCalls.length > 0) {
      console.log(`[AgentChat] Detected ${toolCalls.length} tool calls`);

      // Execute tools
      toolResults = await executeTools(toolCalls, {
        userId,
        agentId,
        conversationId,
        message,
      });

      // Generate follow-up response with tool results
      finalResponse = await generateFollowUpResponse(
        message,
        aiResponse,
        toolResults,
        agentId,
        systemPrompt,
        config,
      );
    }

    res.json({
      success: true,
      response: finalResponse,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      toolResults: toolResults.length > 0 ? toolResults : undefined,
      agentId,
      conversationId,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('[AgentChat] Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat request',
      message: error.message,
    });
  }
});

/**
 * POST /api/agent/chat-stream
 * Streaming chat endpoint with tool calling support
 */
router.post('/chat-stream', requireAuth, [
  body('message').isString().isLength({ min: 1, max: 10000 }),
  body('agentId').optional().isString(),
  body('conversationId').optional().isString(),
  body('tools').optional().isArray(),
  body('config').optional().isObject(),
], validateRequest, async (req, res) => {
  try {
    const { message, agentId, conversationId, tools = [], config = {} } = req.body;
    const userId = req.userId;

    // Get agent-specific tools if no custom tools provided
    const agentTools = tools.length > 0 ? tools : getToolsForAgent(agentId);

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    console.log(`[AgentChatStream] Starting stream for agent ${agentId || 'default'} with ${agentTools.length} tools`);

    // Build system prompt with tool calling instructions
    const systemPrompt = buildSystemPromptWithTools(agentId, agentTools);

    // Get streaming AI response
    const stream = await getStreamingChatWithTools(
      message,
      agentId,
      systemPrompt,
      { ...config, tools: agentTools },
      userId,
    );

    let accumulatedResponse = '';
    const toolCalls = [];

    // Process the stream
    for await (const chunk of stream) {
      if (chunk.type === 'content') {
        accumulatedResponse += chunk.content;
        res.write(`data: ${JSON.stringify({ token: chunk.content })}\n\n`);
      } else if (chunk.type === 'tool_call') {
        toolCalls.push(chunk.toolCall);
        res.write(`data: ${JSON.stringify({ 
          event: 'tool_call', 
          tool_name: chunk.toolCall.name, 
          tool_args: chunk.toolCall.arguments, 
        })}\n\n`);
      }
    }

    // If tool calls were detected, execute them
    if (toolCalls.length > 0) {
      console.log(`[AgentChatStream] Executing ${toolCalls.length} tool calls`);

      res.write(`data: ${JSON.stringify({ event: 'tool_execution_start' })}\n\n`);

      const toolResults = await executeTools(toolCalls, {
        userId,
        agentId,
        conversationId,
        message,
      });

      // Send tool results
      res.write(`data: ${JSON.stringify({ 
        event: 'tool_results', 
        tool_name: toolCalls[0].name,
        results: toolResults.map(r => r.result || r.error).join('\n'), 
      })}\n\n`);

      // Generate and stream follow-up response
      const followUpStream = await generateStreamingFollowUp(
        message,
        accumulatedResponse,
        toolResults,
        agentId,
        systemPrompt,
        config,
      );

      for await (const chunk of followUpStream) {
        res.write(`data: ${JSON.stringify({ token: chunk.content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

  } catch (error) {
    console.error('[AgentChatStream] Error:', error);
    res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
    res.end();
  }
});

/**
 * Build system prompt with tool calling instructions
 */
function buildSystemPromptWithTools(agentId, tools) {
  let basePrompt = 'You are an AI assistant';

  if (agentId) {
    // Get agent-specific personality
    const personality = getAgentPersonality(agentId);
    basePrompt = personality.systemPrompt || basePrompt;
  }

  if (tools && tools.length > 0) {
    basePrompt += `

You have access to the following tools:
${tools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

When you need to use a tool, respond with a JSON object in this format:
{
  "tool_call": {
    "name": "tool_name",
    "arguments": {
      "param1": "value1",
      "param2": "value2"
    }
  }
}

You can make multiple tool calls if needed. After receiving tool results, provide a natural language response.`;
  }

  // Add universal markdown formatting requirements
  basePrompt += `

📋 FORMATTING REQUIREMENTS (CRITICAL):
When sharing code, data, or technical information, you MUST use proper markdown formatting:

1. **Code Blocks**: Always wrap code in triple backticks with the language identifier:
   \`\`\`javascript
   // code here
   \`\`\`
   
2. **Inline Code**: Use single backticks for inline code like \`variableName\` or \`functionName()\`

3. **Lists**: Use proper markdown lists:
   - Bullet points for unordered lists
   - Numbered lists for sequential steps

4. **Headers**: Use ## or ### for section headers when organizing information

5. **Bold/Italic**: Use **bold** for emphasis and *italic* for terms

6. **Tables**: Use markdown tables for structured data when appropriate

7. **Blockquotes**: Use > for important notes or quotes

NEVER output raw code as plain text. ALWAYS wrap code in proper markdown code blocks with the appropriate language tag (javascript, python, typescript, json, html, css, bash, sql, etc.).`;

  return basePrompt;
}

/**
 * Get chat response with tool calling capability
 */
async function getChatWithToolCalling(message, agentId, systemPrompt, config, userId) {
  const startTime = Date.now();
  console.log(`[ToolChat] Starting request for ${agentId} at ${new Date().toISOString()}`);
  
  try {
    // Use the agent AI service with tool calling support
    const response = await agentAIService.sendAgentMessageWithTools(
      agentId,
      message,
      systemPrompt,
      config.tools || [],
      {
        ...config,
        userId,
      },
    );

    console.log(`[ToolChat] ${agentId} response received in ${Date.now() - startTime}ms, length: ${response.response?.length || 0}`);
    return response.response;
  } catch (error) {
    console.error(`[ToolChat] Agent AI service error for ${agentId}:`, error.message);
    // Fallback to basic multimodal service
    try {
      console.log(`[ToolChat] Trying fallback for ${agentId}...`);
      const multiModalService = new MultiModalAIService();
      const fallbackResponse = await multiModalService.getChatResponse(message, agentId, {
        ...config,
        systemPrompt,
      });
      console.log(`[ToolChat] Fallback succeeded for ${agentId}, length: ${fallbackResponse?.text?.length || 0}`);
      return fallbackResponse?.text || 'I apologize, but I encountered an issue processing your request.';
    } catch (fallbackError) {
      console.error(`[ToolChat] Fallback also failed for ${agentId}:`, fallbackError.message);
      return 'I apologize, but I encountered an issue processing your request. Please try again.';
    }
  }
}

/**
 * Get streaming chat with tool detection
 */
async function getStreamingChatWithTools(message, agentId, systemPrompt, config, userId) {
  // Get the AI response
  const response = await getChatWithToolCalling(message, agentId, systemPrompt, config, userId);

  // Safety check - if response is undefined/null, return error stream
  if (!response || typeof response !== 'string') {
    console.error('[getStreamingChatWithTools] No response received from AI service');
    return {
      async *[Symbol.asyncIterator]() {
        yield { type: 'content', content: 'Sorry, I encountered an error processing your request. Please try again.' };
      },
    };
  }

  // Parse tool calls from the response
  const toolCalls = detectToolCalls(response);

  // Create a streaming response
  const chunks = response.split(' ');
  const stream = {
    async *[Symbol.asyncIterator]() {
      // Stream the main response
      for (const chunk of chunks) {
        yield { type: 'content', content: chunk + ' ' };
        await new Promise(resolve => setTimeout(resolve, 50)); // Simulate delay
      }

      // If tool calls were detected, yield them
      for (const toolCall of toolCalls) {
        yield { type: 'tool_call', toolCall };
      }
    },
  };

  return stream;
}

/**
 * Detect tool calls in AI response
 */
function detectToolCalls(response) {
  const toolCalls = [];

  // Safety check
  if (!response || typeof response !== 'string') {
    return toolCalls;
  }

  try {
    // Look for JSON tool call objects in the response
    const jsonMatches = response.match(/\{[\s\S]*?\}/g);

    if (jsonMatches) {
      for (const match of jsonMatches) {
        try {
          const parsed = JSON.parse(match);
          if (parsed.tool_call) {
            toolCalls.push({
              id: `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: parsed.tool_call.name,
              arguments: parsed.tool_call.arguments || {},
            });
          }
        } catch (_e) {
          // Not valid JSON, continue
        }
      }
    }
  } catch (error) {
    console.warn('[ToolDetection] Error parsing tool calls:', error);
  }

  return toolCalls;
}

/**
 * Execute tools using the agent orchestrator
 */
async function executeTools(toolCalls, context) {
  const results = [];
  
  // Import agent tools service for all tool operations
  const agentTools = await import('../lib/agent-tools-service.js');

  for (const toolCall of toolCalls) {
    try {
      console.log(`[ToolExecution] Executing ${toolCall.name} with args:`, toolCall.arguments);

      let result;
      const args = toolCall.arguments || {};

      // Route tool calls to appropriate handlers
      switch (toolCall.name) {
      // ═══════════════════════════════════════════════════════════════════
      // FILE OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'create_file':
        result = await agentTools.createFile(args.filename, args.content, args.folder || '', context.userId, context.agentId);
        break;
      case 'read_file':
        result = await agentTools.readFile(args.filename, context.userId);
        break;
      case 'modify_file':
        result = await agentTools.modifyFile(args.filename, args.content, args.mode || 'replace', context.userId);
        break;
      case 'delete_file':
        result = await agentTools.deleteFile(args.filename, context.userId);
        break;
      case 'list_files':
        result = await agentTools.listFiles(args.folder || '', context.userId);
        break;
      case 'create_folder':
        result = await agentTools.createFolder(args.folder_path, context.userId);
        break;
      case 'move_file':
        result = await agentTools.moveFile(args.source, args.destination, context.userId);
        break;
      case 'copy_file':
        result = await agentTools.copyFile(args.source, args.destination, context.userId);
        break;
      case 'rename_file':
        result = await agentTools.renameFile(args.old_name, args.new_name, context.userId);
        break;
      case 'zip_files':
        result = await agentTools.zipFiles(args.files, args.output_name || 'archive.zip', context.userId);
        break;
      case 'unzip_files':
        result = await agentTools.unzipFiles(args.zip_file, args.destination || '', context.userId);
        break;
      case 'file_system':
        result = await executeFileSystemTool(args, context);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // IMAGE OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'generate_image':
        result = await agentTools.generateImage(args.prompt, args.style || 'realistic', args.width || 1024, args.height || 1024, context.userId);
        break;
      case 'convert_image':
        result = await agentTools.convertImage(args.image_url, args.format || 'png', args.quality || 90, context.userId);
        break;
      case 'edit_image':
        result = await agentTools.editImage(args.image_path, args.operations || [], context.userId);
        break;
      case 'resize_image':
        result = await agentTools.resizeImage(args.image_path, args.width, args.height, context.userId);
        break;
      case 'crop_image':
        result = await agentTools.cropImage(args.image_path, args.x, args.y, args.width, args.height, context.userId);
        break;
      case 'analyze_image':
        result = await agentTools.analyzeImage(args.image_url, context.userId);
        break;
      case 'ocr_image':
        result = await agentTools.ocrImage(args.image_path, args.language || 'en', context.userId);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // DOCUMENT / TEXT OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'extract_text':
        result = await agentTools.extractText(args.file_path, context.userId);
        break;
      case 'parse_pdf':
        result = await agentTools.parsePdf(args.file_path, context.userId);
        break;
      case 'parse_docx':
        result = await agentTools.parseDocx(args.file_path, context.userId);
        break;
      case 'parse_csv':
        result = await agentTools.parseCsv(args.file_path, args.limit || 100, context.userId);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // VIDEO OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'generate_video':
        result = await agentTools.generateVideo(args.prompt, args.duration || 4, context.userId);
        break;
      case 'convert_video':
        result = await agentTools.convertVideo(args.video_path, args.format || 'mp4', context.userId);
        break;
      case 'trim_video':
        result = await agentTools.trimVideo(args.video_path, args.start_time, args.end_time, context.userId);
        break;
      case 'extract_frames':
        result = await agentTools.extractFrames(args.video_path, args.timestamps, context.userId);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // AUDIO OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'convert_audio':
        result = await agentTools.convertAudio(args.audio_path, args.format || 'mp3', context.userId);
        break;
      case 'transcribe_audio':
        result = await agentTools.transcribeAudio(args.audio_path, args.language || 'en', context.userId);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // CODE OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'execute_code':
        result = await executeCodeTool(args, context);
        break;
      case 'analyze_code':
        result = await agentTools.analyzeCode(args.code, args.language || 'auto');
        break;
      case 'format_code':
        result = await agentTools.formatCode(args.code, args.language);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // WEB / UTILITY OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'web_search':
      case 'search_web':
        result = await agentTools.webSearch(args.query, args.num_results || args.limit || 5);
        break;
      case 'fetch_url':
        result = await agentTools.fetchUrl(args.url);
        break;
      case 'get_current_time':
        result = await agentTools.getCurrentTime(args.timezone || 'UTC');
        break;
      case 'calculate':
        result = await agentTools.calculate(args.expression);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // CANVAS OPERATIONS
      // ═══════════════════════════════════════════════════════════════════
      case 'canvas_save':
        result = await executeCanvasSaveTool(args, context);
        break;
      case 'canvas_load':
        result = await executeCanvasLoadTool(args, context);
        break;
      case 'canvas_list':
        result = await executeCanvasListTool(args, context);
        break;
      case 'canvas_export':
        result = await executeCanvasExportTool(args, context);
        break;
        
      // ═══════════════════════════════════════════════════════════════════
      // AGENT ORCHESTRATOR (fallback)
      // ═══════════════════════════════════════════════════════════════════
      case 'agent_orchestrator':
        result = await orchestrator.execute(args.task || 'Help with this request', {
          ...context,
          ...args,
        });
        break;
        
      default:
        // Check if tool exists in agent tools service
        const toolFunctionName = toolCall.name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
        if (typeof agentTools[toolFunctionName] === 'function') {
          result = await agentTools[toolFunctionName](...Object.values(args), context.userId);
        } else {
          // Try to execute via agent system as last resort
          result = await orchestrator.execute(`Execute ${toolCall.name}: ${JSON.stringify(args)}`, context);
        }
      }

      results.push({
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        success: true,
        result,
      });

    } catch (error) {
      console.error(`[ToolExecution] Error executing ${toolCall.name}:`, error);
      results.push({
        toolCallId: toolCall.id,
        toolName: toolCall.name,
        success: false,
        error: error.message,
      });
    }
  }

  return results;
}

/**
 * Generate follow-up response after tool execution
 */
async function generateFollowUpResponse(message, aiResponse, toolResults, agentId, systemPrompt, config) {
  const toolSummary = toolResults.map(result =>
    `${result.toolName}: ${result.success ? 'Success' : 'Failed'}${result.result ? ` - ${JSON.stringify(result.result).substring(0, 200)}` : ''}`,
  ).join('\n');

  const followUpPrompt = `${systemPrompt}

Original user message: ${message}
Your initial response: ${aiResponse}

Tool execution results:
${toolSummary}

Based on the tool results above, provide a comprehensive response to the user.`;

  try {
    const response = await getChatWithToolCalling(followUpPrompt, agentId, '', config, null);
    return response;
  } catch (error) {
    console.error('[FollowUp] Error generating follow-up:', error);
    return `I executed the requested tools. Here are the results:\n\n${toolSummary}`;
  }
}

/**
 * Generate streaming follow-up response
 */
async function generateStreamingFollowUp(message, aiResponse, toolResults, agentId, systemPrompt, config) {
  const followUpResponse = await generateFollowUpResponse(message, aiResponse, toolResults, agentId, systemPrompt, config);

  // Simulate streaming
  const chunks = followUpResponse.split(' ');
  const stream = {
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) {
        yield { type: 'content', content: chunk + ' ' };
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    },
  };

  return stream;
}

// Tool execution functions
async function executeCodeTool(args, _context) {
  // Use the code execution service
  const { executeCode } = await import('../services/agent-system/code-execution-service.js');
  return await executeCode(args.language || 'javascript', args.code);
}

async function executeWebSearchTool(args, _context) {
  // Use agent tools service for web search
  const { webSearch } = await import('../lib/agent-tools-service.js');
  return await webSearch(args.query, args.limit || 5);
}

async function executeImageGenerationTool(args, context) {
  // Use agent tools service for image generation
  const { generateImage } = await import('../lib/agent-tools-service.js');
  return await generateImage(args.prompt, args.style || 'realistic', args.width || 1024, args.height || 1024, context.userId);
}

async function executeFileSystemTool(args, context) {
  // Use file system agent
  const { default: FileSystemAgent } = await import('../services/agent-system/agents/filesystem-agent.js');
  const agent = new FileSystemAgent();
  const task = `${args.operation} ${args.path || ''} ${args.content ? 'with content: ' + args.content : ''}`.trim();
  return await agent.execute(task, { ...context, ...args });
}

// Canvas tool execution functions
async function executeCanvasSaveTool(args, context) {
  const { default: CanvasFileManager } = await import('../services/canvas/canvas-file-manager.js');
  const canvasManager = new CanvasFileManager();
  return await canvasManager.saveProject(args, context.userId);
}

async function executeCanvasLoadTool(args, context) {
  const { default: CanvasFileManager } = await import('../services/canvas/canvas-file-manager.js');
  const canvasManager = new CanvasFileManager();
  return await canvasManager.loadProject(args.projectId, context.userId);
}

async function executeCanvasListTool(args, context) {
  const { default: CanvasFileManager } = await import('../services/canvas/canvas-file-manager.js');
  const canvasManager = new CanvasFileManager();
  return await canvasManager.listProjects(context.userId);
}

async function executeCanvasExportTool(args, context) {
  const { default: CanvasFileManager } = await import('../services/canvas/canvas-file-manager.js');
  const canvasManager = new CanvasFileManager();
  return await canvasManager.exportProject(args.projectId, context.userId, args.format || 'html');
}

// Helper function to get agent personality (uses STRICT_AGENT_PROMPTS)
function getAgentPersonality(agentId) {
  // Use the full STRICT_AGENT_PROMPTS from personality-integration
  const config = getAgentPersonalityConfig(agentId);
  return {
    systemPrompt: config.systemPrompt,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
  };
}

/**
 * GET /api/agent/config/:agentId
 * Get agent configuration including system prompt (for frontend to use)
 * This ensures STRICT_AGENT_PROMPTS is the single source of truth
 */
router.get('/config/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    
    if (!agentId) {
      return res.status(400).json({
        success: false,
        error: 'Agent ID is required',
      });
    }
    
    const config = getAgentPersonalityConfig(agentId);
    
    res.json({
      success: true,
      data: {
        agentId,
        systemPrompt: config.systemPrompt,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      },
    });
  } catch (error) {
    console.error('[AgentConfig] Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get agent configuration',
    });
  }
});

/**
 * GET /api/agent/prompts
 * Get all agent prompts (for frontend batch loading)
 */
router.get('/prompts', async (req, res) => {
  try {
    // Import STRICT_AGENT_PROMPTS directly for batch response
    const { STRICT_AGENT_PROMPTS, AGENT_TEMPERATURES } = await import('../lib/agent-strict-prompts.js');
    
    const prompts = {};
    for (const agentId of Object.keys(STRICT_AGENT_PROMPTS)) {
      prompts[agentId] = {
        systemPrompt: STRICT_AGENT_PROMPTS[agentId],
        temperature: AGENT_TEMPERATURES[agentId] || 0.7,
      };
    }
    
    res.json({
      success: true,
      data: prompts,
    });
  } catch (error) {
    console.error('[AgentPrompts] Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get agent prompts',
    });
  }
});

export default router;
