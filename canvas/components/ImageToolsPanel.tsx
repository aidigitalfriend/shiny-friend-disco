import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'image_create',
    icon: '🖼️',
    label: 'Create Image',
    desc: 'Generate a blank canvas, gradient, pattern, or solid color image at any resolution.',
    color: 'violet',
    fields: [
      { key: 'type', type: 'select', label: 'Type', options: ['blank','gradient','pattern','solid'], default: 'blank' },
      { key: 'width', type: 'text', label: 'Width (px)', placeholder: '1920', default: '1920' },
      { key: 'height', type: 'text', label: 'Height (px)', placeholder: '1080', default: '1080' },
      { key: 'color', type: 'text', label: 'Color / Params', placeholder: '#ffffff or gradient:blue,purple' },
      { key: 'output', type: 'text', label: 'Output Filename', placeholder: 'output.png' },
    ],
    prompt: (v: any) => `Create a ${v.width}x${v.height} ${v.type} image${v.color ? ` with "${v.color}"` : ''} and save as "${v.output || 'output.png'}". Use the image_create tool.`,
  },
  {
    id: 'image_transform',
    icon: '🔄',
    label: 'Transform Image',
    desc: 'Resize, crop, rotate, flip, or adjust brightness/contrast/saturation on any image.',
    color: 'blue',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'image.jpg' },
      { key: 'operation', type: 'select', label: 'Operation', options: ['resize','crop','rotate','flip','adjust'], default: 'resize' },
      { key: 'params', type: 'text', label: 'Parameters', placeholder: 'width=800,height=600 or angle=90 or x=0,y=0,w=400,h=300' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'output.jpg' },
    ],
    prompt: (v: any) => `Transform image "${v.input}" — operation: ${v.operation}${v.params ? `, params: ${v.params}` : ''} → save as "${v.output || 'output.jpg'}". Use the image_transform tool.`,
  },
  {
    id: 'image_convert',
    icon: '💱',
    label: 'Convert Format',
    desc: 'Convert between JPG, PNG, WebP, GIF, TIFF, BMP, AVIF. Control quality and compression.',
    color: 'cyan',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'photo.jpg' },
      { key: 'format', type: 'select', label: 'Target Format', options: ['png','jpg','webp','gif','tiff','bmp','avif'], default: 'webp' },
      { key: 'quality', type: 'text', label: 'Quality (1-100)', placeholder: '85', default: '85' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'photo.webp' },
    ],
    prompt: (v: any) => `Convert "${v.input}" to ${v.format}${v.quality ? ` at quality ${v.quality}` : ''} → "${v.output || `output.${v.format}`}". Use the image_convert tool.`,
  },
  {
    id: 'image_compose',
    icon: '🎭',
    label: 'Compose / Watermark',
    desc: 'Overlay images, add watermarks, merge layers, or composite multiple images together.',
    color: 'pink',
    fields: [
      { key: 'base', type: 'text', label: 'Base Image', placeholder: 'background.jpg' },
      { key: 'overlay', type: 'text', label: 'Overlay Image / Text', placeholder: 'logo.png or "© 2026 Company"' },
      { key: 'position', type: 'select', label: 'Position', options: ['center','top-left','top-right','bottom-left','bottom-right','tile'], default: 'bottom-right' },
      { key: 'opacity', type: 'text', label: 'Opacity (0-100)', placeholder: '80', default: '80' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'composed.jpg' },
    ],
    prompt: (v: any) => `Compose image: base="${v.base}", overlay="${v.overlay}", position=${v.position}, opacity=${v.opacity || 80}% → "${v.output || 'composed.jpg'}". Use the image_compose tool.`,
  },
  {
    id: 'image_filter',
    icon: '🎨',
    label: 'Apply Filter',
    desc: 'Apply artistic filters: blur, sharpen, grayscale, sepia, vintage, emboss, edge detection, and 20+ more.',
    color: 'orange',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'photo.jpg' },
      { key: 'filter', type: 'select', label: 'Filter', options: ['blur','sharpen','grayscale','sepia','vintage','emboss','edge','invert','vignette','posterize','pixelate','oil_paint','watercolor','sketch','neon','glitch'], default: 'blur' },
      { key: 'intensity', type: 'text', label: 'Intensity (1-10)', placeholder: '5', default: '5' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'filtered.jpg' },
    ],
    prompt: (v: any) => `Apply "${v.filter}" filter (intensity: ${v.intensity || 5}) to "${v.input}" → "${v.output || 'filtered.jpg'}". Use the image_filter tool.`,
  },
  {
    id: 'image_analyze',
    icon: '🔬',
    label: 'Analyze Image',
    desc: 'Detect objects, read EXIF metadata, get dominant colors, measure dimensions, or run quality assessment.',
    color: 'green',
    fields: [
      { key: 'input', type: 'text', label: 'Input File or URL', placeholder: 'photo.jpg or https://...' },
      { key: 'analysis', type: 'select', label: 'Analysis Type', options: ['metadata','colors','objects','quality','histogram','all'], default: 'all' },
    ],
    prompt: (v: any) => `Analyze image "${v.input}" — analysis type: ${v.analysis}. Use the image_analyze tool.`,
  },
  {
    id: 'image_background',
    icon: '✂️',
    label: 'Remove Background',
    desc: 'AI-powered background removal. Replace with transparent, solid color, or another image.',
    color: 'violet',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'portrait.jpg' },
      { key: 'replacement', type: 'select', label: 'Replace With', options: ['transparent','white','black','blur','custom'], default: 'transparent' },
      { key: 'custom_bg', type: 'text', label: 'Custom BG (color or file)', placeholder: '#f0f0f0 or background.jpg' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'no-bg.png' },
    ],
    prompt: (v: any) => `Remove background from "${v.input}", replace with ${v.replacement}${v.custom_bg ? ` (${v.custom_bg})` : ''} → "${v.output || 'no-bg.png'}". Use the image_background tool.`,
  },
  {
    id: 'image_ocr',
    icon: '📝',
    label: 'OCR — Extract Text',
    desc: 'Extract text from images, screenshots, scanned documents. Supports 60+ languages.',
    color: 'yellow',
    fields: [
      { key: 'input', type: 'text', label: 'Input File or URL', placeholder: 'screenshot.png' },
      { key: 'language', type: 'select', label: 'Language', options: ['eng','fra','deu','spa','ita','por','chi_sim','jpn','kor','ara','rus','auto'], default: 'eng' },
      { key: 'output_format', type: 'select', label: 'Output Format', options: ['text','json','hocr'], default: 'text' },
    ],
    prompt: (v: any) => `Extract text from "${v.input}" using OCR (language: ${v.language}, format: ${v.output_format}). Use the image_ocr tool.`,
  },
  {
    id: 'image_ai',
    icon: '🤖',
    label: 'AI Vision Analysis',
    desc: 'Use AI vision to describe image content, answer questions about it, or generate captions.',
    color: 'purple',
    fields: [
      { key: 'input', type: 'text', label: 'Input File or URL', placeholder: 'photo.jpg or https://...' },
      { key: 'task', type: 'select', label: 'Task', options: ['describe','caption','question','tags','nsfw_check','accessibility_alt'], default: 'describe' },
      { key: 'question', type: 'text', label: 'Question (if asking)', placeholder: 'What is the person doing?' },
    ],
    prompt: (v: any) => `AI vision task "${v.task}" on image "${v.input}"${v.question ? ` — question: "${v.question}"` : ''}. Use the image_ai tool.`,
  },
  {
    id: 'image_face',
    icon: '👤',
    label: 'Face Detection',
    desc: 'Detect faces, landmarks, expressions, blur faces for privacy, or extract face regions.',
    color: 'cyan',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'photo.jpg' },
      { key: 'action', type: 'select', label: 'Action', options: ['detect','blur','extract','landmarks','expressions'], default: 'detect' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'faces.jpg' },
    ],
    prompt: (v: any) => `Face ${v.action} on "${v.input}"${v.output ? ` → "${v.output}"` : ''}. Use the image_face tool.`,
  },
  {
    id: 'generate_image',
    icon: '✨',
    label: 'AI Image Generation',
    desc: 'Generate images from text prompts using DALL-E 3, Stable Diffusion, or other AI models.',
    color: 'pink',
    fields: [
      { key: 'prompt', type: 'textarea', label: 'Prompt', rows: 3, placeholder: 'A futuristic cityscape at sunset with neon lights reflecting on rain-soaked streets...' },
      { key: 'model', type: 'select', label: 'Model', options: ['dall-e-3','dall-e-2','stable-diffusion','midjourney-style'], default: 'dall-e-3' },
      { key: 'size', type: 'select', label: 'Size', options: ['1024x1024','1792x1024','1024x1792','512x512'], default: '1024x1024' },
      { key: 'style', type: 'select', label: 'Style', options: ['vivid','natural','artistic','photorealistic','cartoon'], default: 'vivid' },
    ],
    prompt: (v: any) => `Generate an image using ${v.model}: "${v.prompt}" — size: ${v.size}, style: ${v.style}. Use the generate_image tool.`,
  },
  {
    id: 'image_batch',
    icon: '📦',
    label: 'Batch Process',
    desc: 'Apply the same operation (resize, convert, filter, watermark) to an entire folder of images.',
    color: 'orange',
    fields: [
      { key: 'input_dir', type: 'text', label: 'Input Directory', placeholder: './images/' },
      { key: 'operation', type: 'select', label: 'Operation', options: ['resize','convert','filter','watermark','compress'], default: 'resize' },
      { key: 'params', type: 'text', label: 'Parameters', placeholder: 'width=800,height=600' },
      { key: 'output_dir', type: 'text', label: 'Output Directory', placeholder: './images/processed/' },
    ],
    prompt: (v: any) => `Batch ${v.operation} all images in "${v.input_dir}"${v.params ? ` (params: ${v.params})` : ''} → "${v.output_dir || './output/'}". Use the image_batch tool.`,
  },
  {
    id: 'image_export',
    icon: '📤',
    label: 'Export / Optimize',
    desc: 'Optimize images for web (reduce file size while preserving quality). Supports lossless and lossy compression.',
    color: 'green',
    fields: [
      { key: 'input', type: 'text', label: 'Input File', placeholder: 'photo.jpg' },
      { key: 'mode', type: 'select', label: 'Export Mode', options: ['web_optimize','lossless','lossy','progressive'], default: 'web_optimize' },
      { key: 'max_kb', type: 'text', label: 'Target Size (KB)', placeholder: '200' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: 'optimized.jpg' },
    ],
    prompt: (v: any) => `Export/optimize "${v.input}" using mode "${v.mode}"${v.max_kb ? `, target size: ${v.max_kb}KB` : ''} → "${v.output || 'optimized.jpg'}". Use the image_export tool.`,
  },
];

const COLOR: Record<string, string> = {
  violet:  'text-violet-400 border-violet-500/30 bg-violet-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  pink:    'text-pink-400 border-pink-500/30 bg-pink-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
  green:   'text-green-400 border-green-500/30 bg-green-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
};

interface ImageToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const ImageToolsPanel: React.FC<ImageToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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

  const canRun = () => {
    if (!activeTool) return false;
    const required = activeTool.fields.find(f => f.key === 'input' || f.key === 'prompt' || f.key === 'base');
    if (!required) return true;
    return !!(values[required.key]?.trim());
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-violet-500/80 uppercase tracking-widest">Image Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Transform, filter, analyze & generate images</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-violet-400 transition-colors" title="Close">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 space-y-3">
        {!activeToolId ? (
          TOOLS.map(tool => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveToolId(tool.id);
                const defaults: Record<string, any> = {};
                tool.fields.forEach(f => { if ('default' in f) defaults[f.key] = f.default; });
                setValues(defaults);
              }}
              className="w-full text-left p-4 bg-black/30 hover:bg-black/50 border border-gray-800 hover:border-gray-600 rounded-lg transition-all group"
            >
              <div className="flex items-start gap-3">
                <span className="text-xl mt-0.5 shrink-0">{tool.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors">{tool.label}</span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${COLOR[tool.color]}`}>{tool.id}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{tool.desc}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-violet-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-violet-400 transition-colors uppercase tracking-wider font-bold">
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
                {field.type === 'select' && (
                  <select
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-violet-500/50 focus:outline-none"
                  >
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
                {(field.type === 'text') && (
                  <input
                    type="text"
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-violet-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 3}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-violet-500/50 focus:outline-none resize-y min-h-[80px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-violet-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageToolsPanel;
