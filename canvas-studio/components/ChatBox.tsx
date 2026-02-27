
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { speak } from '../services/speechService';

interface WorkerStatus {
  worker: string;
  label: string;
  emoji: string;
  status: 'working' | 'done' | 'error' | 'tool';
  task?: string;
  tool?: string;
}

interface ChatBoxProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isGenerating: boolean;
  streamingText?: string;
  multiAgentMode?: boolean;
  onToggleMultiAgent?: () => void;
  workerStatuses?: WorkerStatus[];
}

const ChatBox: React.FC<ChatBoxProps> = ({
  messages,
  onSendMessage,
  isGenerating,
  streamingText,
  multiAgentMode = false,
  onToggleMultiAgent,
  workerStatuses = [],
}) => {
  const [input, setInput] = useState('');
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText, workerStatuses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isGenerating) {
      onSendMessage(input);
      setInput('');
    }
  };

  const handleSpeak = async (text: string, idx: number) => {
    setSpeakingIdx(idx);
    await speak(text);
    setSpeakingIdx(null);
  };

  const activeWorkers = workerStatuses.filter((w) => w.status === 'working' || w.status === 'tool');

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] w-full overflow-hidden">
      {/* Multi-Agent Toggle Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-cyan-900/20 bg-[#0a0a0a]">
        <button
          onClick={onToggleMultiAgent}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
            multiAgentMode
              ? 'bg-gradient-to-r from-violet-600/30 to-cyan-600/30 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
              : 'bg-[#111] text-gray-500 border border-gray-800 hover:border-gray-600'
          }`}
        >
          <span className={`w-2 h-2 rounded-full transition-colors ${multiAgentMode ? 'bg-cyan-400 animate-pulse' : 'bg-gray-600'}`} />
          {multiAgentMode ? '⚡ Multi-Agent ON' : 'Single Agent'}
        </button>
        {multiAgentMode && (
          <span className="text-[9px] text-gray-500 italic">6 AI specialists</span>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
              multiAgentMode
                ? 'bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-cyan-400'
                : 'bg-cyan-500/20 text-cyan-400'
            }`}>
              {multiAgentMode ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              )}
            </div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
              {multiAgentMode ? 'Multi-Agent Team Ready' : 'How can I help?'}
            </p>
            <p className="text-xs text-gray-500 leading-relaxed">
              {multiAgentMode
                ? 'Your specialized AI team is standing by — UI & Images, Speed Builder, Logic Engine, API Architect, Creative Designer, and Research & Docs. Describe what to build!'
                : 'Ask me to add animations, change colors, or add complex functionality to your app.'}
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`group relative max-w-[90%] px-4 py-3 rounded-2xl text-xs leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white rounded-tr-none shadow-md shadow-cyan-500/20' 
                : 'bg-[#111] text-gray-300 rounded-tl-none border border-cyan-900/30'
            }`}>
              {msg.text}
              
              {msg.role === 'model' && (
                <button 
                  onClick={() => handleSpeak(msg.text, i)}
                  className={`absolute -right-8 top-1 p-1 text-gray-500 hover:text-cyan-400 transition-opacity ${speakingIdx === i ? 'opacity-100 animate-pulse' : 'opacity-0 group-hover:opacity-100'}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                </button>
              )}
            </div>
            <span className="text-[10px] text-gray-500 mt-1 px-1">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        ))}

        {/* Worker Status Cards (multi-agent mode) */}
        {isGenerating && multiAgentMode && workerStatuses.length > 0 && (
          <div className="space-y-2">
            <div className="text-[9px] font-bold text-violet-400 uppercase tracking-widest px-1">Team Activity</div>
            {workerStatuses.map((ws) => (
              <div
                key={ws.worker}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[10px] transition-all ${
                  ws.status === 'done'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : ws.status === 'error'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : 'bg-violet-500/10 border-violet-500/30 text-violet-300 animate-pulse'
                }`}
              >
                <span className="text-sm">{ws.emoji}</span>
                <span className="font-semibold">{ws.label}</span>
                <span className="flex-1 text-right text-gray-500 truncate">
                  {ws.status === 'done'
                    ? '✅ Done'
                    : ws.status === 'error'
                    ? '❌ Failed'
                    : ws.status === 'tool'
                    ? `🔧 ${(ws.tool || '').replace(/^canvas_/, '').replace(/_/g, ' ')}`
                    : ws.task ? `⏳ ${ws.task.substring(0, 40)}${ws.task.length > 40 ? '...' : ''}` : '⏳ Building...'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Streaming text */}
        {isGenerating && streamingText && (
          <div className="flex flex-col items-start">
            <div className="max-w-[90%] px-4 py-3 rounded-2xl text-xs leading-relaxed bg-[#111] text-gray-300 rounded-tl-none border border-cyan-900/30 whitespace-pre-wrap">
              {streamingText}
              <span className="inline-block w-1.5 h-3.5 bg-cyan-400 ml-0.5 animate-pulse" />
            </div>
          </div>
        )}
        {isGenerating && !streamingText && (
          <div className="flex items-center gap-2 text-cyan-400 text-[10px] px-2 font-bold uppercase tracking-widest italic animate-pulse">
            <span className="flex gap-1">
              <span className="w-1 h-1 bg-cyan-400 rounded-full"></span>
              <span className="w-1 h-1 bg-cyan-400 rounded-full animate-bounce"></span>
              <span className="w-1 h-1 bg-cyan-400 rounded-full animate-bounce delay-150"></span>
            </span>
            {multiAgentMode ? 'Manager is thinking...' : 'Processing...'}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-cyan-900/30 bg-[#0a0a0a]">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isGenerating}
            placeholder={multiAgentMode ? 'Tell the team what to build...' : 'Describe changes...'}
            className="w-full pl-4 pr-12 py-3 text-xs bg-[#111] border border-cyan-900/30 rounded-2xl focus:ring-2 focus:ring-cyan-500 outline-none transition-all placeholder:text-gray-600 text-gray-300"
          />
          <button type="submit" disabled={!input.trim() || isGenerating} className="absolute right-2 top-2 p-2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white rounded-xl disabled:opacity-50 transition-colors shadow-sm active:scale-95">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatBox;
