'use client';
/**
 * NetworkPanel — HTTP request monitor for canvas-build preview
 */
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wifi, Trash2, ChevronDown, ChevronRight, Clock,
  ArrowDown, ArrowUp, Filter, X,
} from 'lucide-react';

export interface NetworkRequest {
  id: string;
  method: string;
  url: string;
  status: number;
  statusText: string;
  type: 'xhr' | 'fetch' | 'script' | 'css' | 'image' | 'font' | 'other';
  size: number;
  duration: number;
  timestamp: number;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: string;
  responseBody?: string;
}

interface NetworkPanelProps {
  requests: NetworkRequest[];
  onClear: () => void;
  className?: string;
}

const methodColors: Record<string, string> = {
  GET: 'text-emerald-400', POST: 'text-blue-400', PUT: 'text-amber-400',
  PATCH: 'text-orange-400', DELETE: 'text-red-400', OPTIONS: 'text-gray-400',
};

const statusColor = (status: number) =>
  status >= 500 ? 'text-red-400' : status >= 400 ? 'text-amber-400' : status >= 300 ? 'text-blue-400' : 'text-emerald-400';

const formatSize = (bytes: number) => bytes < 1024 ? `${bytes}B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)}KB` : `${(bytes / (1024 * 1024)).toFixed(1)}MB`;

const NetworkPanel: React.FC<NetworkPanelProps> = ({ requests, onClear, className = '' }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [detailTab, setDetailTab] = useState<'headers' | 'request' | 'response'>('headers');

  const types = ['all', 'xhr', 'fetch', 'script', 'css', 'image', 'font'];
  const filtered = filter === 'all' ? requests : requests.filter(r => r.type === filter);
  const selected = requests.find(r => r.id === selectedId);
  const totalSize = filtered.reduce((sum, r) => sum + r.size, 0);
  const totalDuration = filtered.length > 0 ? Math.max(...filtered.map(r => r.duration)) : 0;

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center gap-2">
        <Wifi className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">Network</span>
        <span className="text-[10px] text-gray-600">{filtered.length} requests</span>
        <div className="flex-1" />
        <span className="text-[10px] text-gray-600">{formatSize(totalSize)}</span>
        <button onClick={onClear} className="p-1 text-gray-500 hover:text-gray-300"><Trash2 className="w-3 h-3" /></button>
      </div>

      <div className="px-3 py-1 border-b border-white/[0.06] flex gap-0.5 overflow-x-auto">
        {types.map(t => (
          <button key={t} onClick={() => setFilter(t)} className={`px-1.5 py-0.5 rounded text-[9px] font-medium capitalize shrink-0 ${filter === t ? 'bg-white/[0.08] text-white' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>
        ))}
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Request list */}
        <div className={`${selected ? 'w-1/2 border-r border-white/[0.06]' : 'w-full'} overflow-y-auto`}>
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-600 text-xs">No network requests</div>
          ) : filtered.map(req => (
            <div key={req.id} onClick={() => setSelectedId(req.id === selectedId ? null : req.id)} className={`flex items-center gap-1.5 px-3 py-1 border-b border-white/[0.02] cursor-pointer hover:bg-white/[0.02] ${selectedId === req.id ? 'bg-white/[0.04]' : ''}`}>
              <span className={`text-[9px] font-bold w-8 shrink-0 ${methodColors[req.method] || 'text-gray-400'}`}>{req.method}</span>
              <span className={`text-[10px] font-mono shrink-0 w-8 ${statusColor(req.status)}`}>{req.status}</span>
              <span className="text-[10px] text-gray-400 flex-1 truncate font-mono">{(() => { try { return new URL(req.url, window.location.origin).pathname; } catch { return req.url; } })()}</span>
              <span className="text-[9px] text-gray-600 shrink-0">{formatSize(req.size)}</span>
              <span className="text-[9px] text-gray-600 shrink-0">{req.duration}ms</span>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-1/2 flex flex-col overflow-hidden">
            <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center gap-2">
              <span className={`text-[10px] font-bold ${methodColors[selected.method]}`}>{selected.method}</span>
              <span className={`text-[10px] font-mono ${statusColor(selected.status)}`}>{selected.status} {selected.statusText}</span>
              <div className="flex-1" />
              <button onClick={() => setSelectedId(null)} className="p-0.5 text-gray-500 hover:text-gray-300"><X className="w-3 h-3" /></button>
            </div>

            <div className="flex border-b border-white/[0.06]">
              {(['headers', 'request', 'response'] as const).map(tab => (
                <button key={tab} onClick={() => setDetailTab(tab)} className={`flex-1 py-1 text-[10px] font-medium capitalize border-b-2 ${detailTab === tab ? 'text-white border-violet-500' : 'text-gray-500 border-transparent'}`}>{tab}</button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-2 text-[10px] font-mono">
              {detailTab === 'headers' && (
                <div className="space-y-2">
                  <div><span className="text-gray-500 uppercase text-[9px]">General</span>
                    <div className="mt-0.5 space-y-0.5">
                      <div className="flex"><span className="text-gray-500 w-20 shrink-0">URL:</span><span className="text-gray-300 break-all">{selected.url}</span></div>
                      <div className="flex"><span className="text-gray-500 w-20 shrink-0">Duration:</span><span className="text-gray-300">{selected.duration}ms</span></div>
                      <div className="flex"><span className="text-gray-500 w-20 shrink-0">Size:</span><span className="text-gray-300">{formatSize(selected.size)}</span></div>
                    </div>
                  </div>
                  {selected.responseHeaders && Object.keys(selected.responseHeaders).length > 0 && (
                    <div><span className="text-gray-500 uppercase text-[9px]">Response Headers</span>
                      <div className="mt-0.5 space-y-0.5">{Object.entries(selected.responseHeaders).map(([k, v]) => (
                        <div key={k} className="flex"><span className="text-cyan-400/60 w-32 shrink-0 truncate">{k}:</span><span className="text-gray-400 break-all">{v}</span></div>
                      ))}</div>
                    </div>
                  )}
                </div>
              )}
              {detailTab === 'request' && (
                <pre className="text-gray-400 whitespace-pre-wrap break-words">{selected.requestBody || '(no body)'}</pre>
              )}
              {detailTab === 'response' && (
                <pre className="text-gray-400 whitespace-pre-wrap break-words">{selected.responseBody || '(no body)'}</pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NetworkPanel;
