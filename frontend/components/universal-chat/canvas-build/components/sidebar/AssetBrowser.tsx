'use client';
/**
 * AssetBrowser — Upload, view, manage project assets for canvas-build
 * Drag-and-drop upload with progress, grid/list view, CDN URL copy
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, Image as ImageIcon, File, Film, Music, Type,
  Grid, List, Trash2, Copy, Check, Loader2, Search,
  RefreshCw, X, Download, ExternalLink, FolderOpen,
} from 'lucide-react';

interface Asset {
  id: string;
  type: 'image' | 'video' | 'font' | 'document' | 'other';
  originalName: string;
  originalSize: number;
  optimizedSize?: number;
  cdnUrl: string;
  thumbnailUrl?: string;
  createdAt: string;
}

interface AssetBrowserProps {
  projectId: string;
  onInsertUrl?: (url: string) => void;
  className?: string;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  image: <ImageIcon size={16} className="text-violet-400" />,
  video: <Film size={16} className="text-blue-400" />,
  font: <Type size={16} className="text-orange-400" />,
  document: <File size={16} className="text-cyan-400" />,
  other: <File size={16} className="text-zinc-400" />,
};

const AssetBrowser: React.FC<AssetBrowserProps> = ({ projectId, onInsertUrl, className = '' }) => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAssets = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const res = await fetch(`/api/assets/${projectId}`, { credentials: 'include' });
      if (!res.ok) {
        setApiError(res.status === 404 ? 'Asset management is not available yet.' : `Server error (${res.status})`);
        return;
      }
      const data = await res.json();
      if (data.success) setAssets(data.assets || []);
    } catch {
      setApiError('Asset service is not available yet.');
    } finally { setIsLoading(false); }
  }, [projectId]);

  useEffect(() => { loadAssets(); }, [loadAssets]);

  const uploadFile = async (file: File) => {
    if (apiError) return;
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectId);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/assets/upload');
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.success && data.asset) setAssets(prev => [data.asset, ...prev]);
        } catch {}
        setIsUploading(false);
      };
      xhr.onerror = () => setIsUploading(false);
      xhr.send(formData);
    } catch { setIsUploading(false); }
  };

  const deleteAsset = async (id: string) => {
    try {
      const res = await fetch(`/api/assets/${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) setAssets(prev => prev.filter(a => a.id !== id));
    } catch {}
  };

  const copyUrl = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  };

  const filtered = assets.filter(a => a.originalName.toLowerCase().includes(searchQuery.toLowerCase()));
  const formatSize = (bytes: number) => bytes < 1024 ? `${bytes}B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)}KB` : `${(bytes / (1024 * 1024)).toFixed(1)}MB`;

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`} onDragOver={e => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}>
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center gap-2">
        <FolderOpen className="w-3.5 h-3.5 text-violet-400" />
        <span className="text-xs text-gray-300 font-medium">Assets</span>
        <span className="text-[10px] text-gray-600">({assets.length})</span>
        <div className="flex-1" />
        <button onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')} className="p-1 text-gray-500 hover:text-gray-300">
          {viewMode === 'grid' ? <List className="w-3.5 h-3.5" /> : <Grid className="w-3.5 h-3.5" />}
        </button>
        <button onClick={() => fileInputRef.current?.click()} className="p-1 text-gray-500 hover:text-violet-400">
          <Upload className="w-3.5 h-3.5" />
        </button>
        <button onClick={loadAssets} className="p-1 text-gray-500 hover:text-gray-300">
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <input ref={fileInputRef} type="file" className="hidden" onChange={e => { if (e.target.files?.[0]) uploadFile(e.target.files[0]); }} />
      </div>

      <div className="px-3 py-1.5 border-b border-white/[0.06]">
        <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-lg px-2 py-1 gap-1.5">
          <Search className="w-3 h-3 text-gray-500" />
          <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search assets..." className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder-gray-600" />
        </div>
      </div>

      {isDragging && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-cyan-500/10 border-2 border-dashed border-cyan-500 rounded-lg m-2">
          <div className="text-center"><Upload className="w-8 h-8 text-cyan-400 mx-auto mb-2" /><p className="text-sm text-cyan-400">Drop to upload</p></div>
        </div>
      )}

      {isUploading && (
        <div className="px-3 py-2 border-b border-white/[0.06]">
          <div className="flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin text-violet-400" /><span className="text-[10px] text-gray-400">Uploading... {uploadProgress}%</span></div>
          <div className="h-1 bg-white/[0.04] rounded-full mt-1"><div className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} /></div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-500" /></div>
        ) : apiError ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2 px-4">
            <FolderOpen className="w-8 h-8 text-gray-600/40" />
            <span className="text-xs text-gray-500 text-center">{apiError}</span>
            <span className="text-[10px] text-gray-600 text-center">Upload and CDN features will be available once the asset service is configured.</span>
            <button onClick={loadAssets} className="mt-1 text-[10px] text-violet-400 hover:text-violet-300">Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <FolderOpen className="w-8 h-8 text-gray-600/40" />
            <span className="text-xs text-gray-500">No assets yet</span>
            <button onClick={() => fileInputRef.current?.click()} className="text-[10px] text-violet-400 hover:text-violet-300">Upload your first asset</button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-3 gap-2">
            {filtered.map(asset => (
              <motion.div key={asset.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="group relative bg-white/[0.02] rounded-lg border border-white/[0.06] overflow-hidden hover:border-violet-500/30 transition-colors">
                {asset.thumbnailUrl ? (
                  <img src={asset.thumbnailUrl} alt={asset.originalName} className="w-full h-20 object-cover" />
                ) : (
                  <div className="w-full h-20 flex items-center justify-center bg-white/[0.02]">{TYPE_ICONS[asset.type]}</div>
                )}
                <div className="p-1.5">
                  <p className="text-[10px] text-gray-400 truncate">{asset.originalName}</p>
                  <p className="text-[9px] text-gray-600">{formatSize(asset.originalSize)}</p>
                </div>
                <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => copyUrl(asset.id, asset.cdnUrl)} className="p-1 bg-black/60 rounded text-gray-300 hover:text-white">
                    {copiedId === asset.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                  {onInsertUrl && <button onClick={() => onInsertUrl(asset.cdnUrl)} className="p-1 bg-black/60 rounded text-gray-300 hover:text-violet-400"><ExternalLink className="w-3 h-3" /></button>}
                  <button onClick={() => deleteAsset(asset.id)} className="p-1 bg-black/60 rounded text-gray-300 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {filtered.map(asset => (
              <motion.div key={asset.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/[0.02] group">
                {TYPE_ICONS[asset.type]}
                <span className="text-xs text-gray-300 flex-1 truncate">{asset.originalName}</span>
                <span className="text-[10px] text-gray-600">{formatSize(asset.originalSize)}</span>
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => copyUrl(asset.id, asset.cdnUrl)} className="p-0.5 text-gray-500 hover:text-gray-300">
                    {copiedId === asset.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                  <button onClick={() => deleteAsset(asset.id)} className="p-0.5 text-gray-500 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AssetBrowser;
