'use client';
/**
 * ConsolePanel — Browser console output viewer for canvas-build preview
 */
import React, { useState, useRef, useEffect } from 'react';
import { Trash2, ChevronDown, AlertCircle, AlertTriangle, Info, Bug } from 'lucide-react';

type LogLevel = 'log' | 'warn' | 'error' | 'info' | 'debug';

export interface ConsoleEntry {
  id: string;
  level: LogLevel;
  message: string;
  timestamp: number;
  source?: string;
  count?: number;
}

interface ConsolePanelProps {
  entries: ConsoleEntry[];
  onClear: () => void;
  className?: string;
}

const levelConfig: Record<LogLevel, { icon: React.ComponentType<{ size?: number; className?: string }>; color: string; bg: string }> = {
  log: { icon: Info, color: 'text-gray-400', bg: 'bg-transparent' },
  info: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-500/[0.03]' },
  warn: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/[0.03]' },
  error: { icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-500/[0.03]' },
  debug: { icon: Bug, color: 'text-violet-400', bg: 'bg-violet-500/[0.03]' },
};

const ConsolePanel: React.FC<ConsolePanelProps> = ({ entries, onClear, className = '' }) => {
  const [filter, setFilter] = useState<LogLevel | 'all'>('all');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [entries]);

  const filtered = filter === 'all' ? entries : entries.filter(e => e.level === filter);
  const errorCount = entries.filter(e => e.level === 'error').length;
  const warnCount = entries.filter(e => e.level === 'warn').length;

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center gap-2">
        <span className="text-xs text-gray-300 font-medium">Console</span>
        <div className="flex-1" />
        {errorCount > 0 && <span className="text-[10px] text-red-400">{errorCount} errors</span>}
        {warnCount > 0 && <span className="text-[10px] text-amber-400">{warnCount} warnings</span>}
        <div className="flex gap-0.5 ml-2">
          {(['all', 'error', 'warn', 'log', 'info'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-1.5 py-0.5 rounded text-[9px] font-medium capitalize ${filter === f ? 'bg-white/[0.08] text-white' : 'text-gray-500 hover:text-gray-300'}`}>{f}</button>
          ))}
        </div>
        <button onClick={onClear} className="p-1 text-gray-500 hover:text-gray-300 ml-1"><Trash2 className="w-3 h-3" /></button>
      </div>

      <div className="flex-1 overflow-y-auto font-mono text-[11px]">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-600 text-xs">No console output</div>
        ) : filtered.map(entry => {
          const config = levelConfig[entry.level];
          const Icon = config.icon;
          return (
            <div key={entry.id} className={`flex items-start gap-1.5 px-3 py-1 border-b border-white/[0.02] ${config.bg} hover:bg-white/[0.02]`}>
              <Icon className={`w-3 h-3 mt-0.5 shrink-0 ${config.color}`} />
              <span className={`flex-1 whitespace-pre-wrap break-words ${config.color}`}>{entry.message}</span>
              {entry.count && entry.count > 1 && <span className="px-1.5 py-0 rounded-full text-[9px] bg-white/[0.06] text-gray-500">{entry.count}</span>}
              {entry.source && <span className="text-[9px] text-gray-600 shrink-0">{entry.source}</span>}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default ConsolePanel;
