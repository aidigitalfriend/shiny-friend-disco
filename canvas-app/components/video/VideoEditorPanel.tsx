/**
 * VideoEditorPanel — Main AI Video Editor UI
 *
 * Tabs: Upload → Edit (NL prompt) → Presets → Timeline → Export
 * Pattern matches canvas-app component style (Tailwind + Lucide icons)
 */
import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  Play,
  Pause,
  Wand2,
  Film,
  Scissors,
  Type,
  Music,
  Sparkles,
  Download,
  Check,
  X,
  AlertCircle,
  Clock,
  Loader2,
  ChevronRight,
  SkipForward,
  Zap,
  Shield,
  Volume2,
  Eye,
  Palette,
  Layers,
  MonitorPlay,
  FileVideo,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useVideoEditor } from '../../hooks/useVideoEditor';
import {
  VIDEO_PRESETS,
  type VideoPreset,
  type VideoToolCall,
} from '../../services/videoEditorService';

interface VideoEditorPanelProps {
  userId?: string;
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════

export default function VideoEditorPanel({
  userId = 'default',
}: VideoEditorPanelProps) {
  const editor = useVideoEditor(userId);
  const [prompt, setPrompt] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Upload handlers ──────────────────────────────────────────
  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('video/')) {
        alert('Please upload a video file');
        return;
      }
      await editor.uploadVideo(file);
    },
    [editor]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handlePromptSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!prompt.trim() || editor.isPlanning) return;
      await editor.planEdit(prompt.trim());
      setPrompt('');
    },
    [prompt, editor]
  );

  // ── Tab bar ──────────────────────────────────────────────────
  const tabs = [
    { id: 'upload' as const, label: 'Upload', icon: Upload, disabled: false },
    {
      id: 'edit' as const,
      label: 'AI Edit',
      icon: Wand2,
      disabled: !editor.project,
    },
    {
      id: 'presets' as const,
      label: 'Presets',
      icon: Zap,
      disabled: !editor.project,
    },
    {
      id: 'timeline' as const,
      label: 'Timeline',
      icon: Film,
      disabled: !editor.activePlan,
    },
    {
      id: 'export' as const,
      label: 'Export',
      icon: Download,
      disabled: !editor.project?.outputFiles.length,
    },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0e0e10] text-white">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
        <MonitorPlay size={18} className="text-violet-400" />
        <span className="font-semibold text-sm">AI Video Editor</span>
        {editor.project && (
          <span className="ml-auto text-xs text-white/40 truncate max-w-[150px]">
            {editor.project.name}
          </span>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-white/10">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && editor.setActiveTab(tab.id)}
            disabled={tab.disabled}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors
              ${
                editor.activeTab === tab.id
                  ? 'text-violet-400 border-b-2 border-violet-400 bg-white/5'
                  : tab.disabled
                    ? 'text-white/20 cursor-not-allowed'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5'
              }`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {editor.activeTab === 'upload' && (
          <UploadTab
            editor={editor}
            dragOver={dragOver}
            setDragOver={setDragOver}
            handleDrop={handleDrop}
            handleFile={handleFile}
            fileInputRef={fileInputRef}
          />
        )}
        {editor.activeTab === 'edit' && (
          <EditTab
            editor={editor}
            prompt={prompt}
            setPrompt={setPrompt}
            onSubmit={handlePromptSubmit}
          />
        )}
        {editor.activeTab === 'presets' && <PresetsTab editor={editor} />}
        {editor.activeTab === 'timeline' && <TimelineTab editor={editor} />}
        {editor.activeTab === 'export' && <ExportTab editor={editor} />}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// UPLOAD TAB
// ═══════════════════════════════════════════════════════════════════

function UploadTab({
  editor,
  dragOver,
  setDragOver,
  handleDrop,
  handleFile,
  fileInputRef,
}: {
  editor: ReturnType<typeof useVideoEditor>;
  dragOver: boolean;
  setDragOver: (v: boolean) => void;
  handleDrop: (e: React.DragEvent) => void;
  handleFile: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [urlInput, setUrlInput] = useState('');

  return (
    <div className="p-4 space-y-4">
      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all
          ${
            dragOver
              ? 'border-violet-400 bg-violet-500/10'
              : 'border-white/20 hover:border-white/40 hover:bg-white/5'
          }
          ${editor.isUploading ? 'pointer-events-none opacity-60' : ''}`}
      >
        {editor.isUploading ? (
          <div className="space-y-3">
            <Loader2
              size={32}
              className="mx-auto animate-spin text-violet-400"
            />
            <p className="text-sm text-white/60">
              Uploading... {editor.uploadProgress}%
            </p>
            <div className="w-full bg-white/10 rounded-full h-1.5">
              <div
                className="bg-violet-500 h-1.5 rounded-full transition-all"
                style={{ width: `${editor.uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <FileVideo size={40} className="mx-auto text-white/30 mb-3" />
            <p className="text-sm font-medium text-white/70">
              Drop video here or click to browse
            </p>
            <p className="text-xs text-white/40 mt-1">
              MP4, WebM, MOV, AVI — up to 500MB
            </p>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
      </div>

      {/* URL import */}
      <div className="space-y-2">
        <label className="text-xs text-white/50">Or import from URL</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/video.mp4"
            className="flex-1 bg-white/5 border border-white/10 rounded px-3 py-1.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-violet-400"
          />
          <button
            onClick={() => {
              if (urlInput.trim()) {
                editor.loadVideo(urlInput.trim());
                setUrlInput('');
              }
            }}
            className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 rounded text-xs font-medium transition-colors"
          >
            Import
          </button>
        </div>
      </div>

      {/* Current project info */}
      {editor.project && (
        <div className="bg-white/5 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Check size={14} className="text-green-400" />
            <span className="text-sm font-medium">{editor.project.name}</span>
          </div>
          {editor.project.sourceMetadata && (
            <div className="grid grid-cols-2 gap-1 text-xs text-white/50">
              <span>
                Duration: {editor.project.sourceMetadata.durationFormatted}
              </span>
              <span>
                Size: {formatBytes(editor.project.sourceMetadata.size)}
              </span>
              <span>
                Resolution: {editor.project.sourceMetadata.width}×
                {editor.project.sourceMetadata.height}
              </span>
              <span>Format: {editor.project.sourceMetadata.format}</span>
              {editor.project.sourceMetadata.fps && (
                <span>FPS: {editor.project.sourceMetadata.fps}</span>
              )}
              {editor.project.sourceMetadata.codec && (
                <span>Codec: {editor.project.sourceMetadata.codec}</span>
              )}
            </div>
          )}
          <button
            onClick={() => editor.setActiveTab('edit')}
            className="w-full mt-2 py-2 bg-violet-600 hover:bg-violet-500 rounded text-xs font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Wand2 size={14} />
            Start Editing
          </button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// AI EDIT TAB — Natural language prompt
// ═══════════════════════════════════════════════════════════════════

function EditTab({
  editor,
  prompt,
  setPrompt,
  onSubmit,
}: {
  editor: ReturnType<typeof useVideoEditor>;
  prompt: string;
  setPrompt: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const suggestions = [
    // 🧠 Understanding & Planning
    'Make this video cinematic',
    'Create 3 viral shorts from this podcast',
    'Clean up this interview — remove silence, fix audio, add captions',
    // ✂️ Trimming & Cutting
    'Remove all silence and dead frames',
    'Auto-detect scenes and split into chapters',
    'Trim to best 60 seconds',
    // 🎬 Highlights & Shorts
    'Extract top 5 highlights as TikTok shorts',
    'Find the best 30-second moment',
    'Create energy-based highlight reel',
    // 📐 Platform Resize
    'Crop for TikTok (9:16) with face tracking',
    'Make Instagram-ready (1:1 square)',
    'Resize for YouTube (16:9 1080p)',
    // 💬 Subtitles & Captions
    'Add captions in English with highlighted words',
    'Transcribe and translate captions to Spanish',
    'Burn emoji captions for social media',
    // 🎨 Style & Look
    'Apply cinematic film look with warm tones',
    'Make it brighter and more vibrant — vlog style',
    'Dark moody aesthetic with grain',
    // 📝 Overlays
    'Add hook text in first 3 seconds',
    'Add lower third with my name',
    'Add watermark and brand overlay',
    // 🎵 Audio
    'Remove background noise and normalize audio',
    'Add background music and fade out at end',
    'Mute audio and replace with music track',
    // 👤 Face & Object
    'Detect and focus on speaker face',
    'Blur background — keep subject sharp',
    'Smart crop to follow face movement',
    // 🛡️ Content Moderation
    'Check for NSFW content before publishing',
    'Run full safety + profanity scan',
    // 🔁 Batch
    'Process all clips with same cinematic filter',
    // 📦 Output
    'Generate a thumbnail and compress for web',
    'Auto-describe this video for metadata',
    'Export as GIF preview',
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Prompt input */}
      <form onSubmit={onSubmit} className="space-y-2">
        <label className="text-xs text-white/50 flex items-center gap-1">
          <Sparkles size={12} className="text-violet-400" />
          Describe what you want
        </label>
        <div className="flex gap-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e);
              }
            }}
            placeholder="e.g. Make this cinematic, add captions, and crop for TikTok..."
            rows={3}
            className="flex-1 bg-white/5 border border-white/10 rounded px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-violet-400 resize-none"
          />
        </div>
        <button
          type="submit"
          disabled={!prompt.trim() || editor.isPlanning}
          className="w-full py-2 bg-violet-600 hover:bg-violet-500 disabled:bg-white/10 disabled:text-white/30 rounded text-xs font-medium transition-colors flex items-center justify-center gap-2"
        >
          {editor.isPlanning ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              AI is planning...
            </>
          ) : (
            <>
              <Send size={14} />
              Plan Edit
            </>
          )}
        </button>
      </form>

      {/* Quick suggestions */}
      <div className="space-y-2">
        <span className="text-xs text-white/40">Quick actions</span>
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => setPrompt(s)}
              className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs text-white/60 hover:text-white transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Video metadata summary */}
      {editor.project?.sourceMetadata && (
        <div className="bg-white/5 rounded-lg p-3">
          <div className="text-xs text-white/40 mb-2 flex items-center gap-1">
            <Film size={12} />
            Source Video
          </div>
          <div className="grid grid-cols-2 gap-1 text-xs text-white/60">
            <span>{editor.project.sourceMetadata.durationFormatted}</span>
            <span>
              {editor.project.sourceMetadata.width}×
              {editor.project.sourceMetadata.height}
            </span>
            <span>{formatBytes(editor.project.sourceMetadata.size)}</span>
            <span>{editor.project.sourceMetadata.format?.toUpperCase()}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// PRESETS TAB — One-click pipelines
// ═══════════════════════════════════════════════════════════════════

function PresetsTab({ editor }: { editor: ReturnType<typeof useVideoEditor> }) {
  const iconMap: Record<string, React.ReactNode> = {
    '🎙️': <Music size={18} />,
    '📚': <Layers size={18} />,
    '🎤': <Volume2 size={18} />,
    '🎬': <Palette size={18} />,
    '▶️': <Play size={18} />,
    '🎵': <Zap size={18} />,
    '🛡️': <Shield size={18} />,
    '🔊': <Volume2 size={18} />,
    '🔇': <Scissors size={18} />,
    '📹': <Film size={18} />,
    '📸': <MonitorPlay size={18} />,
    '👤': <Eye size={18} />,
    '💬': <Type size={18} />,
    '✨': <Sparkles size={18} />,
  };

  return (
    <div className="p-4 space-y-2">
      <p className="text-xs text-white/40 mb-3">
        One-click AI pipelines — select and execute
      </p>
      {VIDEO_PRESETS.map((preset) => (
        <button
          key={preset.id}
          onClick={() => {
            editor.applyPreset(preset);
          }}
          className="w-full flex items-start gap-3 p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-violet-400/30 rounded-lg transition-all text-left group"
        >
          <div className="mt-0.5 text-violet-400 opacity-70 group-hover:opacity-100">
            {iconMap[preset.icon] || <Sparkles size={18} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white/90">
              {preset.name}
            </div>
            <div className="text-xs text-white/40 mt-0.5">
              {preset.description}
            </div>
            <div className="text-xs text-white/25 mt-1">
              {preset.steps.length} steps:{' '}
              {preset.steps.map((s) => s.action).join(' → ')}
            </div>
          </div>
          <ChevronRight
            size={14}
            className="text-white/20 group-hover:text-violet-400 mt-1"
          />
        </button>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TIMELINE TAB — Plan view + execution status
// ═══════════════════════════════════════════════════════════════════

function TimelineTab({
  editor,
}: {
  editor: ReturnType<typeof useVideoEditor>;
}) {
  const plan = editor.activePlan;
  if (!plan) return <EmptyState icon={Film} text="No plan created yet" />;

  const toolIcons: Record<string, React.ReactNode> = {
    video_transform: <Scissors size={14} />,
    video_convert: <RefreshCw size={14} />,
    video_analyze: <Eye size={14} />,
    video_overlay: <Type size={14} />,
    video_filter: <Palette size={14} />,
    video_audio: <Music size={14} />,
    video_ai: <Sparkles size={14} />,
    video_batch: <Layers size={14} />,
  };

  const statusIcons: Record<string, React.ReactNode> = {
    pending: <Clock size={12} className="text-white/30" />,
    running: <Loader2 size={12} className="text-violet-400 animate-spin" />,
    completed: <Check size={12} className="text-green-400" />,
    failed: <X size={12} className="text-red-400" />,
    skipped: <SkipForward size={12} className="text-white/20" />,
  };

  return (
    <div className="p-4 space-y-4">
      {/* Plan header */}
      <div className="bg-white/5 rounded-lg p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/40">AI Plan</span>
          <StatusBadge status={plan.status} />
        </div>
        <p className="text-sm text-white/80">{plan.interpretation}</p>
        {plan.userPrompt && (
          <p className="text-xs text-white/30 italic">"{plan.userPrompt}"</p>
        )}
      </div>

      {/* Steps timeline */}
      <div className="space-y-1">
        {plan.steps.map((step, i) => (
          <div
            key={step.id}
            className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all
              ${
                step.status === 'running'
                  ? 'bg-violet-500/10 border-violet-400/30'
                  : step.status === 'completed'
                    ? 'bg-green-500/5 border-green-400/20'
                    : step.status === 'failed'
                      ? 'bg-red-500/5 border-red-400/20'
                      : 'bg-white/[0.02] border-white/5'
              }`}
          >
            <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
              {statusIcons[step.status]}
            </div>
            <div className="flex-shrink-0 text-white/40">
              {toolIcons[step.tool] || <Film size={14} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white/80">
                {step.tool.replace('video_', '')} → {step.action}
              </div>
              {step.error && (
                <div className="text-xs text-red-400 mt-0.5 truncate">
                  {step.error}
                </div>
              )}
              {step.result && step.status === 'completed' && (
                <div className="text-xs text-green-400/60 mt-0.5 truncate">
                  {summarizeResult(step)}
                </div>
              )}
            </div>
            <span className="text-xs text-white/20">
              {i + 1}/{plan.steps.length}
            </span>
          </div>
        ))}
      </div>

      {/* Execute / Cancel buttons */}
      <div className="flex gap-2">
        {plan.status === 'planning' && (
          <button
            onClick={editor.executePlan}
            className="flex-1 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Play size={14} />
            Execute Plan ({plan.steps.length} steps)
          </button>
        )}
        {plan.status === 'executing' && (
          <button
            onClick={editor.cancelExecution}
            className="flex-1 py-2.5 bg-red-600/80 hover:bg-red-500 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Pause size={14} />
            Cancel
          </button>
        )}
        {(plan.status === 'completed' || plan.status === 'failed') && (
          <>
            <button
              onClick={() => editor.setActiveTab('edit')}
              className="flex-1 py-2.5 bg-white/10 hover:bg-white/15 rounded-lg text-sm font-medium transition-colors"
            >
              New Edit
            </button>
            {editor.project?.outputFiles.length ? (
              <button
                onClick={() => editor.setActiveTab('export')}
                className="flex-1 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Download size={14} />
                Export
              </button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// EXPORT TAB — Output files + download
// ═══════════════════════════════════════════════════════════════════

function ExportTab({ editor }: { editor: ReturnType<typeof useVideoEditor> }) {
  const outputs = editor.project?.outputFiles || [];

  if (!outputs.length)
    return (
      <EmptyState icon={Download} text="No outputs yet — run an edit first" />
    );

  return (
    <div className="p-4 space-y-3">
      <p className="text-xs text-white/40">
        {outputs.length} output file{outputs.length > 1 ? 's' : ''}
      </p>

      {outputs.map((file, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10"
        >
          <FileVideo size={16} className="text-violet-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm text-white/80 truncate">
              {file.filename}
            </div>
            <div className="text-xs text-white/40">
              {file.label} • {file.format?.toUpperCase()}
              {file.size ? ` • ${formatBytes(file.size)}` : ''}
            </div>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => editor.setPreviewUrl(file.url)}
              className="p-1.5 hover:bg-white/10 rounded transition-colors"
              title="Preview"
            >
              <Eye size={14} className="text-white/50" />
            </button>
            <a
              href={file.url}
              download={file.filename}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 hover:bg-white/10 rounded transition-colors"
              title="Download"
            >
              <Download size={14} className="text-white/50" />
            </a>
          </div>
        </div>
      ))}

      {/* Preview */}
      {editor.previewUrl && (
        <div className="rounded-lg overflow-hidden bg-black border border-white/10">
          <video
            src={editor.previewUrl}
            controls
            className="w-full max-h-[300px]"
            preload="metadata"
          />
        </div>
      )}

      {/* Back to edit */}
      <button
        onClick={() => editor.setActiveTab('edit')}
        className="w-full py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-2"
      >
        <Wand2 size={14} />
        Continue Editing
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SHARED COMPONENTS
// ═══════════════════════════════════════════════════════════════════

function EmptyState({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-white/30">
      <Icon size={32} className="mb-2" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    planning: 'bg-yellow-500/20 text-yellow-400',
    executing: 'bg-violet-500/20 text-violet-400',
    completed: 'bg-green-500/20 text-green-400',
    failed: 'bg-red-500/20 text-red-400',
    cancelled: 'bg-white/10 text-white/40',
  };

  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-white/10 text-white/40'}`}
    >
      {status}
    </span>
  );
}

function summarizeResult(step: VideoToolCall): string {
  const r = step.result;
  if (!r) return 'Done';

  if (r.duration) return `${r.durationFormatted || r.duration + 's'}`;
  if (r.faceCount !== undefined) return `${r.faceCount} face(s)`;
  if (r.sceneCount !== undefined) return `${r.sceneCount} scene(s)`;
  if (r.transcription) return `${r.transcription.substring(0, 60)}...`;
  if (r.highlights) return `${r.highlights.length} highlight(s)`;
  if (r.safe !== undefined) return r.safe ? 'Content safe' : 'Issues detected';
  if (r.url || r.s3Url) return 'Output ready';
  if (r.format) return r.format.toUpperCase();
  return 'Done';
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
