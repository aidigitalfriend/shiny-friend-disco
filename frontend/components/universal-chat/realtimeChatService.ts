// Shared type definitions for the universal chat system

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  feedback?: 'positive' | 'negative' | null;
  isStreaming?: boolean;
  codeBlocks?: CodeBlock[];
}

export interface CodeBlock {
  language: string;
  code: string;
  filename?: string;
}

export interface ChatSession {
  id: string;
  name: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
  agentId: string;
  model?: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxTokens: number;
  provider: 'openai' | 'anthropic' | 'gemini' | 'cohere' | 'mistral' | 'xai' | 'huggingface' | 'groq' | 'cerebras';
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullMessage: string) => void;
  onError: (error: Error) => void;
  onCodeBlock?: (codeBlock: CodeBlock) => void;
}
