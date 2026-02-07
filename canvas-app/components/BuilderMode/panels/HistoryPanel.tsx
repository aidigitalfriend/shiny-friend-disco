/**
 * HISTORY PANEL
 * Shows generation history, file change timeline, and version snapshots
 */

import React, { useState } from 'react';

export interface HistoryEntry {
  id: string;
  type: 'generation' | 'edit' | 'build' | 'deploy' | 'save';
  title: string;
  description: string;
  timestamp: number;
  filesChanged?: string[];
  prompt?: string;
  status?: 'success' | 'error' | 'pending';
}

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onRestore?: (entryId: string) => void;
  onClear?: () => void;
}

const ICON_MAP: Record<string, { icon: React.ReactNode; color: string }> = {
  generation: {
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    color: 'text-violet-400 bg-violet-500/10',
  },
  edit: {
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
    color: 'text-blue-400 bg-blue-500/10',
  },
  build: {
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
    color: 'text-amber-400 bg-amber-500/10',
  },
  deploy: {
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
      </svg>
    ),
    color: 'text-emerald-400 bg-emerald-500/10',
  },
  save: {
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
      </svg>
    ),
    color: 'text-gray-400 bg-white/[0.04]',
  },
};

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  entries,
  onRestore,
  onClear,
}) => {
  const [filter, setFilter] = useState<string>('all');

  const filtered = filter === 'all'
    ? entries
    : entries.filter((e) => e.type === filter);

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Filter bar */}
      <div className="p-3 border-b border-white/[0.04] flex items-center justify-between">
        <div className="flex gap-1">
          {['all', 'generation', 'edit', 'build', 'deploy'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors capitalize ${
                filter === f
                  ? 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/20'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        {onClear && entries.length > 0 && (
          <button
            onClick={onClear}
            className="text-[11px] text-gray-500 hover:text-red-400 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <svg className="w-12 h-12 text-gray-700 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-gray-400 font-medium">No history yet</p>
            <p className="text-xs text-gray-600 mt-1">
              Actions will appear here as you work
            </p>
          </div>
        ) : (
          <div className="py-2">
            {filtered.map((entry, i) => {
              const { icon, color } = ICON_MAP[entry.type] || ICON_MAP.save;
              return (
                <div key={entry.id} className="relative group">
                  {/* Timeline line */}
                  {i < filtered.length - 1 && (
                    <div className="absolute left-[22px] top-10 bottom-0 w-px bg-white/[0.06]" />
                  )}
                  <div className="flex gap-3 px-3 py-2.5 hover:bg-white/[0.02] transition-colors">
                    {/* Icon */}
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${color}`}>
                      {icon}
                    </div>
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm text-gray-200 font-medium truncate">{entry.title}</p>
                        <span className="text-[10px] text-gray-600 whitespace-nowrap">
                          {formatTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{entry.description}</p>
                      {entry.filesChanged && entry.filesChanged.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {entry.filesChanged.slice(0, 3).map((f) => (
                            <span key={f} className="px-1.5 py-0.5 text-[10px] bg-white/[0.04] text-gray-500 rounded">
                              {f.split('/').pop()}
                            </span>
                          ))}
                          {entry.filesChanged.length > 3 && (
                            <span className="text-[10px] text-gray-600">
                              +{entry.filesChanged.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="p-3 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-gray-500">
        <span>{entries.length} actions recorded</span>
        <span>
          {entries.filter(e => e.type === 'generation').length} AI generations
        </span>
      </div>
    </div>
  );
};
