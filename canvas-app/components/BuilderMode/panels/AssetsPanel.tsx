/**
 * ASSETS PANEL
 * Manage project images, icons, fonts, and media files
 */

import React, { useState, useCallback, useRef } from 'react';

export interface AssetFile {
  id: string;
  name: string;
  type: 'image' | 'icon' | 'font' | 'video' | 'audio' | 'other';
  url: string;
  size: number;
  mimeType: string;
  uploadedAt: number;
  dimensions?: { width: number; height: number };
}

interface AssetsPanelProps {
  assets: AssetFile[];
  onUpload: (files: FileList) => void;
  onDelete: (assetId: string) => void;
  onInsert: (asset: AssetFile) => void;
}

const FILE_ICONS: Record<string, string> = {
  image: '🖼️',
  icon: '✨',
  font: '🔤',
  video: '🎬',
  audio: '🎵',
  other: '📄',
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

export const AssetsPanel: React.FC<AssetsPanelProps> = ({
  assets,
  onUpload,
  onDelete,
  onInsert,
}) => {
  const [filter, setFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = filter === 'all'
    ? assets
    : assets.filter((a) => a.type === filter);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files);
    }
  }, [onUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-3 border-b border-white/[0.04] space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {['all', 'image', 'icon', 'font', 'other'].map((f) => (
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
          <div className="flex items-center gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'text-white bg-white/[0.08]' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'text-white bg-white/[0.08]' : 'text-gray-500 hover:text-gray-300'}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full px-3 py-1.5 text-xs font-medium bg-violet-600/10 text-violet-300 hover:bg-violet-600/20 border border-violet-500/20 rounded-lg transition-colors flex items-center justify-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Upload Asset
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          accept="image/*,.svg,.woff,.woff2,.ttf,.otf,.mp4,.webm,.mp3"
          onChange={(e) => e.target.files && onUpload(e.target.files)}
        />
      </div>

      {/* Content area */}
      <div
        className={`flex-1 overflow-y-auto transition-colors ${
          dragActive ? 'bg-violet-500/5 ring-2 ring-inset ring-violet-500/30' : ''
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragActive(false)}
      >
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-dashed border-white/[0.1] flex items-center justify-center mb-3">
              <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-sm text-gray-400 font-medium">No assets yet</p>
            <p className="text-xs text-gray-600 mt-1">
              Drop files here or click Upload
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-3 gap-2 p-3">
            {filtered.map((asset) => (
              <div
                key={asset.id}
                className="group relative aspect-square rounded-lg bg-white/[0.04] border border-white/[0.06] overflow-hidden hover:border-violet-500/30 transition-colors cursor-pointer"
                onClick={() => onInsert(asset)}
              >
                {asset.type === 'image' ? (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <span className="text-2xl">{FILE_ICONS[asset.type]}</span>
                    <span className="text-[10px] text-gray-500 mt-1 truncate max-w-[90%] px-1">
                      {asset.name}
                    </span>
                  </div>
                )}
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); onInsert(asset); }}
                    className="p-1.5 bg-violet-600 rounded-md text-white text-[10px]"
                    title="Insert"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(asset.id); }}
                    className="p-1.5 bg-red-600 rounded-md text-white text-[10px]"
                    title="Delete"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {filtered.map((asset) => (
              <div
                key={asset.id}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-white/[0.02] group cursor-pointer transition-colors"
                onClick={() => onInsert(asset)}
              >
                <span className="text-lg">{FILE_ICONS[asset.type]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-200 truncate">{asset.name}</p>
                  <p className="text-[10px] text-gray-500">{formatSize(asset.size)} · {asset.mimeType}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(asset.id); }}
                  className="p-1 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="p-3 border-t border-white/[0.04] text-[11px] text-gray-500 flex justify-between">
        <span>{filtered.length} asset{filtered.length !== 1 ? 's' : ''}</span>
        <span>{formatSize(filtered.reduce((s, a) => s + a.size, 0))} total</span>
      </div>
    </div>
  );
};
