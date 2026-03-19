import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'video_transform',
    icon: '✂️',
    label: 'Transform',
    desc: 'Trim, split, concat, speed-change, resize, or crop a video using ffmpeg.',
    color: 'cyan',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path', placeholder: 'uploads/video.mp4' },
      { key: 'output', type: 'text', label: 'Output File Path', placeholder: 'uploads/out.mp4' },
      { key: 'operation', type: 'select', label: 'Operation', options: ['trim','resize','speed','crop','concat'], default: 'trim' },
      { key: 'start', type: 'text', label: 'Start (s) — for trim', placeholder: '0' },
      { key: 'end', type: 'text', label: 'End (s) — for trim', placeholder: '30' },
      { key: 'width', type: 'text', label: 'Width px — resize/crop', placeholder: '1280' },
      { key: 'height', type: 'text', label: 'Height px — resize/crop', placeholder: '720' },
    ],
    prompt: (v: any) => `Transform video "${v.input}" → "${v.output}" using operation "${v.operation}"${v.start !== undefined ? `, start=${v.start}s` : ''}${v.end !== undefined ? `, end=${v.end}s` : ''}${v.width ? `, width=${v.width}` : ''}${v.height ? `, height=${v.height}` : ''}. Use the video_transform tool.`,
  },
  {
    id: 'video_convert',
    icon: '💱',
    label: 'Convert Format',
    desc: 'Convert to MP4/WebM/GIF/MOV/AVI/MKV, extract a thumbnail frame, or create a GIF.',
    color: 'emerald',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path', placeholder: 'uploads/video.mov' },
      { key: 'output', type: 'text', label: 'Output File Path', placeholder: 'uploads/video.mp4' },
      { key: 'format', type: 'select', label: 'Target Format', options: ['mp4','webm','gif','mov','avi','mkv'], default: 'mp4' },
      { key: 'quality', type: 'select', label: 'Quality', options: ['low','medium','high'], default: 'medium' },
    ],
    prompt: (v: any) => `Convert video "${v.input}" to ${v.format} format at ${v.quality} quality → "${v.output}". Use the video_convert tool.`,
  },
  {
    id: 'video_analyze',
    icon: '🔬',
    label: 'Analyze',
    desc: 'Extract metadata (duration, fps, codec, resolution), detect scenes, or find silence.',
    color: 'blue',
    fields: [
      { key: 'input', type: 'text', label: 'Video File Path', placeholder: 'uploads/video.mp4' },
      { key: 'operation', type: 'select', label: 'Analysis Type', options: ['metadata','scenes','silence','validate'], default: 'metadata' },
    ],
    prompt: (v: any) => `Analyze video "${v.input}" — operation: ${v.operation}. Use the video_analyze tool.`,
  },
  {
    id: 'video_filter',
    icon: '🎨',
    label: 'Apply Filter',
    desc: 'Apply grayscale, sepia, blur, sharpen, brightness, contrast, saturation, or vintage filter.',
    color: 'pink',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path', placeholder: 'uploads/video.mp4' },
      { key: 'output', type: 'text', label: 'Output File Path', placeholder: 'uploads/filtered.mp4' },
      { key: 'filter', type: 'select', label: 'Filter', options: ['grayscale','sepia','blur','sharpen','brightness','contrast','saturation','vintage'], default: 'grayscale' },
    ],
    prompt: (v: any) => `Apply "${v.filter}" filter to video "${v.input}" → "${v.output}". Use the video_filter tool.`,
  },
  {
    id: 'video_audio',
    icon: '🔊',
    label: 'Audio Operations',
    desc: 'Extract audio track, replace audio, adjust volume, normalize loudness, or mute video.',
    color: 'violet',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path', placeholder: 'uploads/video.mp4' },
      { key: 'output', type: 'text', label: 'Output File Path', placeholder: 'uploads/out.mp3' },
      { key: 'operation', type: 'select', label: 'Operation', options: ['extract','replace','volume','normalize','mute'], default: 'extract' },
      { key: 'volume', type: 'text', label: 'Volume multiplier (e.g. 1.5)', placeholder: '1.5' },
    ],
    prompt: (v: any) => `Audio operation "${v.operation}" on "${v.input}" → "${v.output}"${v.volume ? `, volume=${v.volume}` : ''}. Use the video_audio tool.`,
  },
  {
    id: 'video_overlay',
    icon: '📐',
    label: 'Overlay',
    desc: 'Burn text, subtitles, lower thirds, or watermarks onto a video.',
    color: 'amber',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path', placeholder: 'uploads/video.mp4' },
      { key: 'output', type: 'text', label: 'Output File Path', placeholder: 'uploads/captioned.mp4' },
      { key: 'type', type: 'select', label: 'Overlay Type', options: ['text','lower_third','watermark'], default: 'text' },
      { key: 'text', type: 'text', label: 'Text Content', placeholder: 'Hello World' },
      { key: 'position', type: 'select', label: 'Position', options: ['top','bottom','center','bottom-left','bottom-right'], default: 'bottom' },
    ],
    prompt: (v: any) => `Add ${v.type} overlay "${v.text}" at ${v.position} on video "${v.input}" → "${v.output}". Use the video_overlay tool.`,
  },
  {
    id: 'video_ai',
    icon: '🤖',
    label: 'AI Video Analysis',
    desc: 'AI-powered video analysis: auto-generate captions, transcribe speech, describe scenes, or detect content.',
    color: 'purple',
    fields: [
      { key: 'input', type: 'text', label: 'Input File Path or URL', placeholder: 'uploads/video.mp4 or https://...' },
      { key: 'action', type: 'select', label: 'AI Action', options: ['transcribe','caption','describe','moderate','summarize','chapter'], default: 'transcribe' },
      { key: 'language', type: 'select', label: 'Language', options: ['auto','en','es','fr','de','ja','zh','pt'], default: 'auto' },
      { key: 'output', type: 'text', label: 'Output File (optional)', placeholder: 'uploads/transcript.srt' },
    ],
    prompt: (v: any) => `AI video ${v.action} on "${v.input}", language=${v.language}${v.output ? `, output to "${v.output}"` : ''}. Use the video_ai tool.`,
  },
  {
    id: 'video_batch',
    icon: '📦',
    label: 'Batch Process',
    desc: 'Apply the same operation (convert, compress, extract frames, add subtitle) to a folder of videos.',
    color: 'orange',
    fields: [
      { key: 'input_dir', type: 'text', label: 'Input Directory', placeholder: 'uploads/videos/' },
      { key: 'operation', type: 'select', label: 'Operation', options: ['compress','convert','extract_frames','add_subtitles','resize','watermark'], default: 'compress' },
      { key: 'params', type: 'text', label: 'Operation Params (optional)', placeholder: 'format=mp4 quality=medium or fps=1' },
      { key: 'output_dir', type: 'text', label: 'Output Directory', placeholder: 'uploads/processed/' },
    ],
    prompt: (v: any) => `Batch video ${v.operation} on directory "${v.input_dir}"${v.params ? `, params: ${v.params}` : ''}, output to "${v.output_dir || 'uploads/processed/'}". Use the video_batch tool.`,
  },
];

const COLOR: Record<string, string> = {
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  pink:    'text-pink-400 border-pink-500/30 bg-pink-500/10',
  violet:  'text-violet-400 border-violet-500/30 bg-violet-500/10',
  amber:   'text-amber-400 border-amber-500/30 bg-amber-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
};

interface VideoProcessingPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const VideoProcessingPanel: React.FC<VideoProcessingPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});

  const activeTool = TOOLS.find(t => t.id === activeToolId);

  const handleRun = () => {
    if (!activeTool) return;
    onRunTool(activeTool.prompt(values));
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    setActiveToolId(null);
    setValues({});
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-pink-400/80 uppercase tracking-widest">Video Processing</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">ffmpeg-powered local video tools (not AI generation)</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-pink-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 space-y-3">
        {/* ffmpeg notice */}
        {!activeToolId && (
          <div className="p-3 bg-gray-900/50 border border-gray-800 rounded-lg">
            <p className="text-[10px] text-gray-500 leading-relaxed">
              <span className="text-gray-400 font-bold">Requires:</span> ffmpeg installed on the server
              (<code className="text-cyan-400 font-mono">brew install ffmpeg</code> or <code className="text-cyan-400 font-mono">apt install ffmpeg</code>).
              Files must exist at paths accessible to the backend.
            </p>
          </div>
        )}

        {!activeToolId ? (
          TOOLS.map(tool => (
            <button key={tool.id} onClick={() => {
              setActiveToolId(tool.id);
              const d: Record<string, any> = {};
              tool.fields.forEach(f => { if ('default' in f) d[f.key] = (f as any).default; });
              setValues(d);
            }} className="w-full text-left p-4 bg-black/30 hover:bg-black/50 border border-gray-800 hover:border-gray-700 rounded-lg transition-all group">
              <div className="flex items-start gap-3">
                <span className="text-xl mt-0.5 shrink-0">{tool.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors">{tool.label}</span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${COLOR[tool.color]}`}>{tool.id}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{tool.desc}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-pink-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-pink-400 transition-colors uppercase tracking-wider font-bold">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="p-4 bg-black/30 border border-gray-800 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{activeTool?.icon}</span>
                <span className="text-sm font-bold text-white">{activeTool?.label}</span>
              </div>
              <p className="text-[10px] text-gray-500 leading-relaxed">{activeTool?.desc}</p>
            </div>

            {activeTool?.fields.map(field => (
              <div key={field.key}>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{field.label}</label>
                {field.type === 'text' && (
                  <input type="text" placeholder={(field as any).placeholder || ''} value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-pink-500/50 focus:outline-none" />
                )}
                {field.type === 'select' && (
                  <select value={values[field.key] || ''} onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-pink-500/50 focus:outline-none">
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
              </div>
            ))}

            <button onClick={handleRun}
              className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-pink-900/20">
              🎬 Process via AI Agent
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoProcessingPanel;
