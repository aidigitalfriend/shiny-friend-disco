'use client';
/**
 * VideoEditorPanel — AI Video Editor with upload, NL editing, presets, timeline, export
 * Self-contained version for canvas-build (no external hooks/services required)
 */
import React, { useState, useCallback, useRef } from 'react';
import {
  Upload, Play, Pause, Wand2, Film, Scissors, Type, Music,
  Sparkles, Download, Check, X, Clock, Loader2, ChevronRight,
  SkipForward, Zap, Volume2, Eye, Palette, Layers,
  MonitorPlay, FileVideo, RefreshCw, Send, Shield,
} from 'lucide-react';

type EditorTab = 'upload' | 'edit' | 'presets' | 'timeline' | 'export';

interface VideoProject {
  id: string;
  name: string;
  sourceUrl?: string;
  sourceMetadata?: {
    duration: number;
    durationFormatted: string;
    width: number;
    height: number;
    size: number;
    format: string;
    fps?: number;
    codec?: string;
  };
  outputFiles: { filename: string; url: string; label: string; format?: string; size?: number }[];
}

interface PlanStep {
  id: string;
  tool: string;
  action: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  error?: string;
  result?: Record<string, unknown>;
}

interface EditPlan {
  id: string;
  status: 'planning' | 'executing' | 'completed' | 'failed' | 'cancelled';
  interpretation: string;
  userPrompt?: string;
  steps: PlanStep[];
}

interface VideoEditorPanelProps {
  projectId?: string;
  className?: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

const VideoEditorPanel: React.FC<VideoEditorPanelProps> = ({ projectId, className = '' }) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('upload');
  const [project, setProject] = useState<VideoProject | null>(null);
  const [activePlan, setActivePlan] = useState<EditPlan | null>(null);
  const [prompt, setPrompt] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isPlanning, setIsPlanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('video/')) return;
    setIsUploading(true); setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('video', file);
      if (projectId) formData.append('projectId', projectId);
      const res = await fetch('/api/video/upload', { method: 'POST', credentials: 'include', body: formData });
      const data = await res.json();
      if (data.success) { setProject(data.project); setUploadProgress(100); }
    } catch { /* silent */ } finally { setIsUploading(false); }
  }, [projectId]);

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isPlanning || !project) return;
    setIsPlanning(true);
    try {
      const res = await fetch('/api/video/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ projectId: project.id, prompt: prompt.trim() }),
      });
      const data = await res.json();
      if (data.success) { setActivePlan(data.plan); setActiveTab('timeline'); }
    } catch { /* silent */ } finally { setIsPlanning(false); setPrompt(''); }
  };

  const executePlan = async () => {
    if (!activePlan || !project) return;
    try {
      const res = await fetch('/api/video/execute', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ projectId: project.id, planId: activePlan.id }),
      });
      const data = await res.json();
      if (data.success) { setActivePlan(data.plan); if (data.project) setProject(data.project); }
    } catch { /* silent */ }
  };

  const tabs = [
    { id: 'upload' as const, label: 'Upload', icon: Upload, disabled: false },
    { id: 'edit' as const, label: 'AI Edit', icon: Wand2, disabled: !project },
    { id: 'presets' as const, label: 'Presets', icon: Zap, disabled: !project },
    { id: 'timeline' as const, label: 'Timeline', icon: Film, disabled: !activePlan },
    { id: 'export' as const, label: 'Export', icon: Download, disabled: !project?.outputFiles.length },
  ];

  const suggestions = [
    'Make this video cinematic', 'Create 3 viral shorts from this podcast',
    'Remove all silence and dead frames', 'Add captions in English with highlighted words',
    'Crop for TikTok (9:16) with face tracking', 'Apply cinematic film look with warm tones',
    'Remove background noise and normalize audio', 'Trim to best 60 seconds',
    'Extract top 5 highlights as TikTok shorts', 'Make Instagram-ready (1:1 square)',
    'Add hook text in first 3 seconds', 'Generate a thumbnail and compress for web',
  ];

  const presets = [
    { id: 'podcast', name: 'Podcast to Shorts', desc: 'Auto-detect highlights and create vertical clips', steps: 3 },
    { id: 'cinematic', name: 'Cinematic Look', desc: 'Color grade, letterbox, and film grain', steps: 4 },
    { id: 'social', name: 'Social Media Ready', desc: 'Resize, captions, and optimize for platforms', steps: 5 },
    { id: 'cleanup', name: 'Audio Cleanup', desc: 'Remove noise, normalize, and enhance voice', steps: 3 },
    { id: 'caption', name: 'Auto Captions', desc: 'Transcribe and burn animated captions', steps: 2 },
    { id: 'highlight', name: 'Highlight Reel', desc: 'AI-detected best moments compiled', steps: 4 },
  ];

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] text-white ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]">
        <MonitorPlay size={18} className="text-violet-400" />
        <span className="font-semibold text-sm">AI Video Editor</span>
        {project && <span className="ml-auto text-xs text-white/40 truncate max-w-[150px]">{project.name}</span>}
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-white/[0.06]">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => !tab.disabled && setActiveTab(tab.id)} disabled={tab.disabled}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${activeTab === tab.id ? 'text-violet-400 border-b-2 border-violet-400 bg-white/[0.04]' : tab.disabled ? 'text-white/20 cursor-not-allowed' : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'}`}>
            <tab.icon size={14} />{tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div className="p-4 space-y-4">
            <div onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${dragOver ? 'border-violet-400 bg-violet-500/10' : 'border-white/20 hover:border-white/40 hover:bg-white/[0.04]'} ${isUploading ? 'pointer-events-none opacity-60' : ''}`}>
              {isUploading ? (
                <div className="space-y-3">
                  <Loader2 size={32} className="mx-auto animate-spin text-violet-400" />
                  <p className="text-sm text-white/60">Uploading... {uploadProgress}%</p>
                  <div className="w-full bg-white/10 rounded-full h-1.5"><div className="bg-violet-500 h-1.5 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} /></div>
                </div>
              ) : (
                <>
                  <FileVideo size={40} className="mx-auto text-white/30 mb-3" />
                  <p className="text-sm font-medium text-white/70">Drop video here or click to browse</p>
                  <p className="text-xs text-white/40 mt-1">MP4, WebM, MOV, AVI — up to 500MB</p>
                </>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            </div>

            {project && (
              <div className="bg-white/[0.04] rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2"><Check size={14} className="text-green-400" /><span className="text-sm font-medium">{project.name}</span></div>
                {project.sourceMetadata && (
                  <div className="grid grid-cols-2 gap-1 text-xs text-white/50">
                    <span>Duration: {project.sourceMetadata.durationFormatted}</span>
                    <span>Size: {formatBytes(project.sourceMetadata.size)}</span>
                    <span>Resolution: {project.sourceMetadata.width}x{project.sourceMetadata.height}</span>
                    <span>Format: {project.sourceMetadata.format}</span>
                  </div>
                )}
                <button onClick={() => setActiveTab('edit')} className="w-full mt-2 py-2 bg-violet-600 hover:bg-violet-500 rounded text-xs font-medium flex items-center justify-center gap-2">
                  <Wand2 size={14} />Start Editing
                </button>
              </div>
            )}
          </div>
        )}

        {/* AI Edit Tab */}
        {activeTab === 'edit' && (
          <div className="p-4 space-y-4">
            <form onSubmit={handlePromptSubmit} className="space-y-2">
              <label className="text-xs text-white/50 flex items-center gap-1"><Sparkles size={12} className="text-violet-400" />Describe what you want</label>
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handlePromptSubmit(e); } }}
                placeholder="e.g. Make this cinematic, add captions, and crop for TikTok..."
                rows={3} className="w-full bg-white/[0.04] border border-white/[0.06] rounded px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-violet-400 resize-none" />
              <button type="submit" disabled={!prompt.trim() || isPlanning}
                className="w-full py-2 bg-violet-600 hover:bg-violet-500 disabled:bg-white/10 disabled:text-white/30 rounded text-xs font-medium flex items-center justify-center gap-2">
                {isPlanning ? <><Loader2 size={14} className="animate-spin" />AI is planning...</> : <><Send size={14} />Plan Edit</>}
              </button>
            </form>
            <div className="space-y-2">
              <span className="text-xs text-white/40">Quick actions</span>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map(s => (
                  <button key={s} onClick={() => setPrompt(s)} className="px-2.5 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-full text-xs text-white/60 hover:text-white transition-colors">{s}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Presets Tab */}
        {activeTab === 'presets' && (
          <div className="p-4 space-y-2">
            <p className="text-xs text-white/40 mb-3">One-click AI pipelines — select and execute</p>
            {presets.map(preset => (
              <button key={preset.id} onClick={() => { setPrompt(preset.name); setActiveTab('edit'); }}
                className="w-full flex items-start gap-3 p-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-violet-400/30 rounded-lg transition-all text-left group">
                <Sparkles size={18} className="mt-0.5 text-violet-400 opacity-70 group-hover:opacity-100" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white/90">{preset.name}</div>
                  <div className="text-xs text-white/40 mt-0.5">{preset.desc}</div>
                  <div className="text-xs text-white/25 mt-1">{preset.steps} steps</div>
                </div>
                <ChevronRight size={14} className="text-white/20 group-hover:text-violet-400 mt-1" />
              </button>
            ))}
          </div>
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && activePlan && (
          <div className="p-4 space-y-4">
            <div className="bg-white/[0.04] rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/40">AI Plan</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${activePlan.status === 'completed' ? 'bg-green-500/20 text-green-400' : activePlan.status === 'executing' ? 'bg-violet-500/20 text-violet-400' : activePlan.status === 'failed' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{activePlan.status}</span>
              </div>
              <p className="text-sm text-white/80">{activePlan.interpretation}</p>
            </div>
            <div className="space-y-1">
              {activePlan.steps.map((step, i) => (
                <div key={step.id} className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all ${step.status === 'running' ? 'bg-violet-500/10 border-violet-400/30' : step.status === 'completed' ? 'bg-green-500/[0.04] border-green-400/20' : step.status === 'failed' ? 'bg-red-500/[0.04] border-red-400/20' : 'bg-white/[0.02] border-white/[0.04]'}`}>
                  <div className="w-5 h-5 flex items-center justify-center">
                    {step.status === 'running' ? <Loader2 size={12} className="text-violet-400 animate-spin" /> : step.status === 'completed' ? <Check size={12} className="text-green-400" /> : step.status === 'failed' ? <X size={12} className="text-red-400" /> : <Clock size={12} className="text-white/30" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white/80">{step.tool.replace('video_', '')} → {step.action}</div>
                    {step.error && <div className="text-xs text-red-400 mt-0.5 truncate">{step.error}</div>}
                  </div>
                  <span className="text-xs text-white/20">{i + 1}/{activePlan.steps.length}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              {activePlan.status === 'planning' && (
                <button onClick={executePlan} className="flex-1 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                  <Play size={14} />Execute Plan ({activePlan.steps.length} steps)
                </button>
              )}
              {(activePlan.status === 'completed' || activePlan.status === 'failed') && (
                <button onClick={() => setActiveTab('edit')} className="flex-1 py-2.5 bg-white/10 hover:bg-white/15 rounded-lg text-sm font-medium">New Edit</button>
              )}
            </div>
          </div>
        )}

        {/* Export Tab */}
        {activeTab === 'export' && (
          <div className="p-4 space-y-3">
            <p className="text-xs text-white/40">{project?.outputFiles.length || 0} output file(s)</p>
            {project?.outputFiles.map((file, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-white/[0.04] rounded-lg border border-white/[0.06]">
                <FileVideo size={16} className="text-violet-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-white/80 truncate">{file.filename}</div>
                  <div className="text-xs text-white/40">{file.label} · {file.format?.toUpperCase()}{file.size ? ` · ${formatBytes(file.size)}` : ''}</div>
                </div>
                <button onClick={() => setPreviewUrl(file.url)} className="p-1.5 hover:bg-white/10 rounded" title="Preview"><Eye size={14} className="text-white/50" /></button>
                <a href={file.url} download={file.filename} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-white/10 rounded" title="Download"><Download size={14} className="text-white/50" /></a>
              </div>
            ))}
            {previewUrl && (
              <div className="rounded-lg overflow-hidden bg-black border border-white/[0.06]">
                <video src={previewUrl} controls className="w-full max-h-[300px]" preload="metadata" />
              </div>
            )}
            <button onClick={() => setActiveTab('edit')} className="w-full py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs font-medium flex items-center justify-center gap-2">
              <Wand2 size={14} />Continue Editing
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoEditorPanel;
