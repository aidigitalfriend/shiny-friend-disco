/**
 * AI Service
 * Proxies AI generation through backend API instead of direct SDK calls
 * This keeps API keys secure on the server
 */

import { ChatMessage } from '../types';

// ============================================
// CONFIGURATION
// ============================================

// Use relative path - will be proxied to backend
const API_BASE = '/api/studio/chat';
const CANVAS_GENERATE_API = '/api/canvas/generate';

// ============================================
// TYPES
// ============================================

interface GenerateOptions {
  prompt: string;
  modelId: string;
  currentCode?: string;
  history?: ChatMessage[];
  isThinking?: boolean;
}

interface APIResponse {
  success: boolean;
  content?: string;
  code?: string;
  error?: string;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function extractCodeFromResponse(text: string): string {
  // Try to extract HTML code from markdown code blocks
  const htmlMatch = text.match(/```html\n?([\s\S]*?)```/);
  if (htmlMatch) {
    return htmlMatch[1].trim();
  }
  
  // Try generic code block
  const codeMatch = text.match(/```\n?([\s\S]*?)```/);
  if (codeMatch) {
    return codeMatch[1].trim();
  }
  
  // If response starts with <!DOCTYPE or <html, it's raw HTML
  if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
    return text.trim();
  }
  
  // Return as-is
  return text.trim();
}

// ============================================
// AI SERVICE
// ============================================

export const aiService = {
  /**
   * Generate app code through backend API
   * Uses /api/studio/chat for AI generation
   */
  async generateCode(options: GenerateOptions): Promise<string> {
    const { prompt, modelId, currentCode, history = [], isThinking = false } = options;
    
    // Build the system message for app generation
    const systemPrompt = `You are a world-class senior frontend engineer and UI/UX designer. 
Your task is to generate or modify a complete, high-quality, single-file HTML application.

Rules for generated code:
1. Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>).
2. Use Lucide icons via CDN (<script src="https://unpkg.com/lucide@latest"></script>).
3. Ensure the design is modern, professional, and mobile-responsive.
4. Include all necessary JavaScript.
5. The output MUST be a single, valid HTML file containing <html>, <head>, and <body> tags.
6. Return ONLY the code. No explanations, no markdown blocks.
7. Always return the FULL updated file.`;

    // Build messages array
    const messages: Array<{ role: string; content: string }> = [];
    
    // Add current code context if exists
    if (currentCode) {
      messages.push({
        role: 'user',
        content: `Current code:\n${currentCode}`
      });
      messages.push({
        role: 'assistant', 
        content: 'I understand. I have the current code context. What changes would you like me to make?'
      });
    }
    
    // Add history
    history.forEach(msg => {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.text
      });
    });
    
    // Add current prompt
    messages.push({
      role: 'user',
      content: prompt
    });

    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          messages,
          model: modelId,
          systemPrompt,
          stream: false,
          temperature: isThinking ? 1 : 0.7,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data: APIResponse = await response.json();
      
      if (!data.success && data.error) {
        throw new Error(data.error);
      }

      const content = data.content || data.code || '';
      return extractCodeFromResponse(content);
      
    } catch (error) {
      console.error('AI Service Error:', error);
      throw error;
    }
  },

  /**
   * Alternative: Use canvas/generate endpoint directly
   */
  async generateViaCanvas(prompt: string, currentCode?: string): Promise<string> {
    try {
      const response = await fetch(CANVAS_GENERATE_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          prompt,
          currentCode,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      return data.code || data.content || '';
      
    } catch (error) {
      console.error('Canvas Generate Error:', error);
      throw error;
    }
  },

  /**
   * Check if user is authenticated and has valid subscription
   */
  async checkAccess(): Promise<{ authenticated: boolean; hasValidPlan: boolean }> {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
      });
      
      if (!response.ok) {
        return { authenticated: false, hasValidPlan: false };
      }
      
      const data = await response.json();
      const user = data.user;
      
      if (!user) {
        return { authenticated: false, hasValidPlan: false };
      }
      
      // Check subscription
      const hasValidPlan = user.planType && 
        ['pro', 'enterprise', 'lifetime', 'premium'].includes(user.planType.toLowerCase());
      
      return { authenticated: true, hasValidPlan };
      
    } catch {
      return { authenticated: false, hasValidPlan: false };
    }
  }
};

export default aiService;
