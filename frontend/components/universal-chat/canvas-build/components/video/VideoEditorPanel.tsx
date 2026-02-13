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
  Video, ImageIcon, SlidersHorizontal, AlertCircle,
} from 'lucide-react';

type EditorTab = 'generate' | 'upload' | 'edit' | 'presets' | 'timeline' | 'export';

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
  const [activeTab, setActiveTab] = useState<EditorTab>('generate');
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
    { id: 'generate' as const, label: 'AI Generate', icon: Video, disabled: false },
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
        {/* AI Generate Tab */}
        {activeTab === 'generate' && <InlineGenerateTab />}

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

// ═══════════════════════════════════════════════════════════════════
// INLINE AI GENERATE TAB — RunwayML text-to-video / image-to-video
// ═══════════════════════════════════════════════════════════════════

interface GenModel { id: string; name: string; supportsTextToVideo: boolean; supportsImageToVideo: boolean }
interface GenRatio { name: string; value: string; label: string }
interface GenConfig { textToVideoRatios: GenRatio[]; imageToVideoRatios: GenRatio[]; durationRange: { min: number; max: number }; models: GenModel[] }

function InlineGenerateTab() {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [genPrompt, setGenPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedModel, setSelectedModel] = useState('gen4.5');
  const [selectedRatio, setSelectedRatio] = useState('landscape');
  const [duration, setDuration] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<GenConfig | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  React.useEffect(() => {
    fetch('/api/video/models')
      .then(r => r.json())
      .then(data => {
        if (data.success && data.data) {
          const d = data.data;
          setConfig({ models: d.models || [], textToVideoRatios: d.textToVideoRatios || [], imageToVideoRatios: d.imageToVideoRatios || [], durationRange: d.durations?.length ? { min: d.durations[0].value, max: d.durations[d.durations.length - 1].value } : { min: 2, max: 10 } });
          if (d.models?.[0]) setSelectedModel(d.models[0].id);
        }
      })
      .catch(() => {});
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const ratios: GenRatio[] = config ? (mode === 'text' ? config.textToVideoRatios : config.imageToVideoRatios) : [];
  const availableModels = config ? config.models.filter(m => mode === 'text' ? m.supportsTextToVideo : m.supportsImageToVideo) : [];

  const startPolling = useCallback((id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/video/status/${id}`, { credentials: 'include' });
        const data = await res.json();
        if (data.success) {
          setTaskStatus(data.status);
          setProgress(data.progress || 0);
          if (data.status === 'SUCCEEDED' && data.videoUrl) {
            setGeneratedUrl(data.videoUrl); setIsGenerating(false);
            if (pollRef.current) clearInterval(pollRef.current);
          } else if (data.status === 'FAILED' || data.status === 'CANCELLED') {
            setError(data.error || `Video generation ${data.status.toLowerCase()}`);
            setIsGenerating(false);
            if (pollRef.current) clearInterval(pollRef.current);
          }
        }
      } catch { /* retry */ }
    }, 3000);
  }, []);

  const handleGenerate = async () => {
    if (!genPrompt.trim()) return;
    setIsGenerating(true); setError(null); setGeneratedUrl(null); setTaskStatus('PENDING'); setProgress(0);
    const endpoint = mode === 'text' ? '/api/video/generate' : '/api/video/generate-from-image';
    const body: Record<string, unknown> = { prompt: genPrompt.trim(), model: selectedModel, ratio: selectedRatio, duration };
    if (mode === 'image') body.imageUrl = imageUrl.trim();
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success && data.taskId) { setTaskId(data.taskId); startPolling(data.taskId); }
      else { setError(data.error || 'Failed to start generation'); setIsGenerating(false); }
    } catch { setError('Network error — check connection'); setIsGenerating(false); }
  };

  const handleCancel = async () => {
    if (!taskId) return;
    try { await fetch(`/api/video/cancel/${taskId}`, { method: 'DELETE', credentials: 'include' }); } catch { /* best effort */ }
    if (pollRef.current) clearInterval(pollRef.current);
    setIsGenerating(false); setTaskStatus('CANCELLED');
  };

  const promptSuggestions = [
    'A cinematic sunrise over a mountain range with fog',
    'An astronaut floating through a neon-lit space station',
    'A futuristic cityscape at night with flying cars',
    'Ocean waves crashing on rocks during golden hour',
    'A magical forest with bioluminescent plants at twilight',
    'Close-up of coffee with steam rising in slow motion',
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Mode toggle */}
      <div className="flex gap-1 bg-white/5 rounded-lg p-1">
        <button onClick={() => setMode('text')} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded text-xs font-medium transition-colors ${mode === 'text' ? 'bg-violet-600 text-white' : 'text-white/50 hover:text-white/80'}`}>
          <Type size={14} />Text → Video
        </button>
        <button onClick={() => setMode('image')} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded text-xs font-medium transition-colors ${mode === 'image' ? 'bg-violet-600 text-white' : 'text-white/50 hover:text-white/80'}`}>
          <ImageIcon size={14} />Image → Video
        </button>
      </div>

      {/* Prompt */}
      <div className="space-y-2">
        <label className="text-xs text-white/50 flex items-center gap-1">
          <Sparkles size={12} className="text-violet-400" />
          {mode === 'text' ? 'Describe your video' : 'Describe the motion'}
        </label>
        <textarea value={genPrompt} onChange={e => setGenPrompt(e.target.value)}
          placeholder={mode === 'text' ? 'e.g. A cinematic drone shot over a futuristic city at sunset...' : 'e.g. Slowly zoom in while the subject looks toward camera...'}
          rows={3} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-violet-400 resize-none" />
      </div>

      {/* Image URL (image mode) */}
      {mode === 'image' && (
        <div className="space-y-2">
          <label className="text-xs text-white/50">Source Image URL</label>
          <input type="text" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://example.com/image.jpg"
            className="w-full bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-violet-400" />
        </div>
      )}

      {/* Model selector */}
      <div className="space-y-2">
        <label className="text-xs text-white/50 flex items-center gap-1"><SlidersHorizontal size={12} />Model</label>
        <div className="flex flex-wrap gap-1.5">
          {availableModels.map(m => (
            <button key={m.id} onClick={() => setSelectedModel(m.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${selectedModel === m.id ? 'bg-violet-600 border-violet-500 text-white' : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/30'}`}>
              {m.name}
            </button>
          ))}
          {!availableModels.length && !config && <span className="text-xs text-white/30">Loading models...</span>}
        </div>
      </div>

      {/* Ratio selector */}
      <div className="space-y-2">
        <label className="text-xs text-white/50">Aspect Ratio</label>
        <div className="flex flex-wrap gap-1.5">
          {ratios.map(r => (
            <button key={r.name} onClick={() => setSelectedRatio(r.name)}
              className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${selectedRatio === r.name ? 'bg-violet-600 border-violet-500 text-white' : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/30'}`}>
              {r.label} <span className="text-white/30 ml-1">{r.value}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Duration slider */}
      <div className="space-y-2">
        <label className="text-xs text-white/50 flex items-center justify-between">
          <span>Duration</span><span className="text-violet-400 font-medium">{duration}s</span>
        </label>
        <input type="range" min={config?.durationRange.min || 2} max={config?.durationRange.max || 10} step={1} value={duration} onChange={e => setDuration(Number(e.target.value))} className="w-full accent-violet-500" />
        <div className="flex justify-between text-xs text-white/25">
          <span>{config?.durationRange.min || 2}s</span><span>{config?.durationRange.max || 10}s</span>
        </div>
      </div>

      {/* Generate / Cancel */}
      {!isGenerating ? (
        <button onClick={handleGenerate} disabled={!genPrompt.trim() || (mode === 'image' && !imageUrl.trim())}
          className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:bg-white/10 disabled:text-white/30 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
          <Video size={16} />Generate Video
        </button>
      ) : (
        <button onClick={handleCancel}
          className="w-full py-2.5 bg-red-600/80 hover:bg-red-500 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
          <X size={14} />Cancel Generation
        </button>
      )}

      {/* Status */}
      {taskStatus && (
        <div className={`rounded-lg p-3 border space-y-2 ${taskStatus === 'SUCCEEDED' ? 'bg-green-500/10 border-green-400/20' : taskStatus === 'FAILED' || taskStatus === 'CANCELLED' ? 'bg-red-500/10 border-red-400/20' : 'bg-violet-500/10 border-violet-400/20'}`}>
          <div className="flex items-center gap-2">
            {taskStatus === 'SUCCEEDED' ? <Check size={14} className="text-green-400" /> : taskStatus === 'FAILED' || taskStatus === 'CANCELLED' ? <X size={14} className="text-red-400" /> : <Loader2 size={14} className="text-violet-400 animate-spin" />}
            <span className="text-xs font-medium">
              {taskStatus === 'PENDING' && 'Starting generation...'}
              {taskStatus === 'RUNNING' && `Generating video... ${progress}%`}
              {taskStatus === 'THROTTLED' && 'Queued — waiting for capacity...'}
              {taskStatus === 'SUCCEEDED' && 'Video generated successfully!'}
              {taskStatus === 'FAILED' && 'Generation failed'}
              {taskStatus === 'CANCELLED' && 'Generation cancelled'}
            </span>
          </div>
          {(taskStatus === 'RUNNING' || taskStatus === 'PENDING') && (
            <div className="w-full bg-white/10 rounded-full h-1.5">
              <div className="bg-violet-500 h-1.5 rounded-full transition-all duration-500" style={{ width: `${Math.max(progress, taskStatus === 'PENDING' ? 5 : 0)}%` }} />
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-400/20 rounded-lg">
          <AlertCircle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
          <span className="text-xs text-red-300">{error}</span>
        </div>
      )}

      {/* Preview */}
      {generatedUrl && (
        <div className="space-y-2">
          <div className="rounded-lg overflow-hidden bg-black border border-white/10">
            <video src={generatedUrl} controls autoPlay className="w-full max-h-[300px]" preload="metadata" />
          </div>
          <a href={generatedUrl} download="ai-generated-video.mp4" target="_blank" rel="noopener noreferrer"
            className="w-full py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs font-medium flex items-center justify-center gap-2">
            <Download size={14} />Download Video
          </a>
        </div>
      )}

      {/* Suggestions */}
      {!isGenerating && !generatedUrl && (
        <div className="space-y-2">
          <span className="text-xs text-white/40">Try these prompts</span>
          <div className="flex flex-wrap gap-1.5">
            {promptSuggestions.map(s => (
              <button key={s} onClick={() => setGenPrompt(s)}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs text-white/60 hover:text-white transition-colors">
                {s.length > 45 ? s.slice(0, 45) + '...' : s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
