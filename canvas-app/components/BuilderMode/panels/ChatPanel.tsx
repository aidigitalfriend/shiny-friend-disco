/**
 * BUILDER CHAT PANEL
 * Inline AI chat for the builder – conversational coding assistant
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ProjectFile, Framework } from '../../../types/project';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  fileChanges?: { path: string; action: 'created' | 'modified' | 'deleted' }[];
}

interface ChatPanelProps {
  projectName: string;
  framework: Framework;
  files: ProjectFile[];
  isGenerating: boolean;
  onGenerate: (prompt: string) => void;
  genMessage: string;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  projectName,
  framework,
  files,
  isGenerating,
  onGenerate,
  genMessage,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I'm your AI coding assistant for **${projectName}**. Ask me to add features, fix bugs, create components, or modify your ${framework} project.`,
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, genMessage]);

  // Track genMessage as assistant responses
  useEffect(() => {
    if (genMessage && !isGenerating) {
      setMessages(prev => [
        ...prev,
        {
          id: `gen_${Date.now()}`,
          role: 'assistant',
          content: genMessage,
          timestamp: Date.now(),
        },
      ]);
    }
  }, [genMessage, isGenerating]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isGenerating) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    onGenerate(input.trim());
    setInput('');
    inputRef.current?.focus();
  }, [input, isGenerating, onGenerate]);

  const suggestions = [
    'Add a dark mode toggle',
    'Create a responsive navbar',
    'Add form validation',
    'Optimize for performance',
    'Add loading animations',
    'Create a footer component',
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-violet-600/20 text-violet-100 border border-violet-500/20'
                  : 'bg-white/[0.04] text-gray-300 border border-white/[0.06]'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-1">
                  <svg className="w-3.5 h-3.5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span className="text-xs font-medium text-violet-400">AI Assistant</span>
                </div>
              )}
              <p className="whitespace-pre-wrap">{msg.content}</p>
              <span className="block text-[10px] text-gray-600 mt-1">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}

        {/* Generating indicator */}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="bg-white/[0.04] border border-white/[0.06] rounded-2xl px-4 py-3 flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: '0s' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: '0.15s' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: '0.3s' }} />
              </div>
              <span className="text-xs text-gray-400">Generating code...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Quick suggestions */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => { setInput(s); inputRef.current?.focus(); }}
              className="px-2.5 py-1 text-[11px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-full text-gray-400 hover:text-gray-200 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Context bar */}
      <div className="px-4 py-1.5 border-t border-white/[0.04] flex items-center gap-2 text-[11px] text-gray-500">
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          {files.length} files
        </span>
        <span>·</span>
        <span>{framework}</span>
      </div>

      {/* Input */}
      <div className="p-3 border-t border-white/[0.06]">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask AI to modify your project..."
            className="flex-1 px-3 py-2 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
            rows={1}
            disabled={isGenerating}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isGenerating}
            className="px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
