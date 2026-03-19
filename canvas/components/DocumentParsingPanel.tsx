import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'parse_pdf',
    icon: '📄',
    label: 'Parse PDF',
    desc: 'Extract text, tables, images, and metadata from PDF files. Supports multi-page and scanned PDFs.',
    color: 'red',
    fields: [
      { key: 'path', type: 'text', label: 'File Path or URL', placeholder: './docs/report.pdf or https://...' },
      { key: 'extract', type: 'select', label: 'Extract', options: ['text','tables','images','metadata','all'], default: 'text' },
      { key: 'pages', type: 'text', label: 'Pages (optional)', placeholder: '1-5 or 1,3,7' },
    ],
    prompt: (v: any) => `Parse PDF "${v.path}", extract "${v.extract}"${v.pages ? `, pages: ${v.pages}` : ''}. Use the parse_pdf tool.`,
  },
  {
    id: 'parse_docx',
    icon: '📝',
    label: 'Parse Word (DOCX)',
    desc: 'Extract text, headings, tables, comments, and styles from Microsoft Word documents.',
    color: 'blue',
    fields: [
      { key: 'path', type: 'text', label: 'File Path', placeholder: './document.docx' },
      { key: 'extract', type: 'select', label: 'Extract', options: ['text','headings','tables','comments','styles','all'], default: 'text' },
      { key: 'format', type: 'select', label: 'Output Format', options: ['plain','markdown','json','html'], default: 'markdown' },
    ],
    prompt: (v: any) => `Parse DOCX "${v.path}", extract "${v.extract}", format as "${v.format}". Use the parse_docx tool.`,
  },
  {
    id: 'parse_csv',
    icon: '📊',
    label: 'Parse & Analyze CSV',
    desc: 'Load CSV files, preview data, run statistics (mean, median, std), filter rows, or export to JSON.',
    color: 'emerald',
    fields: [
      { key: 'path', type: 'text', label: 'File Path', placeholder: './data.csv' },
      { key: 'action', type: 'select', label: 'Action', options: ['preview','stats','filter','sort','groupby','export_json','export_excel'], default: 'preview' },
      { key: 'query', type: 'text', label: 'Filter / Sort Query (optional)', placeholder: 'age > 18 or sort by name asc' },
    ],
    prompt: (v: any) => `Parse CSV "${v.path}", action="${v.action}"${v.query ? `, query="${v.query}"` : ''}. Use the parse_csv tool.`,
  },
  {
    id: 'parse_json',
    icon: '🗂️',
    label: 'Parse & Query JSON',
    desc: 'Validate, format, query with JMESPath/JSONPath, transform, or diff two JSON files.',
    color: 'yellow',
    fields: [
      { key: 'path', type: 'text', label: 'File Path or inline JSON', placeholder: './config.json or paste JSON...' },
      { key: 'action', type: 'select', label: 'Action', options: ['validate','format','query','flatten','schema','diff'], default: 'validate' },
      { key: 'query', type: 'text', label: 'JMESPath / JSONPath Query (if querying)', placeholder: 'users[*].name or $.store.book[0]' },
    ],
    prompt: (v: any) => `Parse JSON file/data: "${v.path}", action="${v.action}"${v.query ? `, query="${v.query}"` : ''}. Use the parse_json tool.`,
  },
  {
    id: 'parse_markdown',
    icon: '📋',
    label: 'Parse Markdown',
    desc: 'Extract headings/TOC, render to HTML, extract code blocks, find broken links, or validate structure.',
    color: 'purple',
    fields: [
      { key: 'path', type: 'text', label: 'File Path', placeholder: './README.md' },
      { key: 'action', type: 'select', label: 'Action', options: ['html','toc','code_blocks','links','validate','stats'], default: 'html' },
    ],
    prompt: (v: any) => `Parse markdown "${v.path}", action="${v.action}". Use the parse_markdown tool.`,
  },
  {
    id: 'parse_html',
    icon: '🌐',
    label: 'Parse HTML',
    desc: 'Extract text, links, images, tables, or metadata from HTML files or web pages.',
    color: 'orange',
    fields: [
      { key: 'source', type: 'text', label: 'File Path or URL', placeholder: './page.html or https://...' },
      { key: 'extract', type: 'select', label: 'Extract', options: ['text','links','images','tables','meta','forms','all'], default: 'text' },
      { key: 'selector', type: 'text', label: 'CSS Selector (optional)', placeholder: '#main-content or .article-body' },
    ],
    prompt: (v: any) => `Parse HTML from "${v.source}", extract "${v.extract}"${v.selector ? `, selector="${v.selector}"` : ''}. Use the parse_html tool.`,
  },
  {
    id: 'transcribe_audio',
    icon: '🎙️',
    label: 'Transcribe Audio',
    desc: 'Speech-to-text transcription of audio files (MP3, WAV, M4A). Supports language auto-detection.',
    color: 'pink',
    fields: [
      { key: 'path', type: 'text', label: 'Audio File Path or URL', placeholder: './recording.mp3 or https://...' },
      { key: 'language', type: 'select', label: 'Language', options: ['auto','en','es','fr','de','ja','zh','pt','it','ru'], default: 'auto' },
      { key: 'format', type: 'select', label: 'Output Format', options: ['text','srt','vtt','json'], default: 'text' },
    ],
    prompt: (v: any) => `Transcribe audio "${v.path}", language="${v.language}", format="${v.format}". Use the transcribe_audio tool.`,
  },
];

const COLOR: Record<string, string> = {
  red:     'text-red-400 border-red-500/30 bg-red-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
  pink:    'text-pink-400 border-pink-500/30 bg-pink-500/10',
};

interface DocumentParsingPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const DocumentParsingPanel: React.FC<DocumentParsingPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const pathField = activeTool.fields.find(f => f.key === 'path' || f.key === 'source');
    return !!(pathField && values[pathField.key]?.trim());
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-red-500/80 uppercase tracking-widest">Document Parsing</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">PDF, DOCX, CSV, JSON, HTML & Audio</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-red-400 transition-colors" title="Close">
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
                    <span className="text-xs font-bold text-gray-200 group-hover:text-white">{tool.label}</span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${COLOR[tool.color]}`}>{tool.id}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{tool.desc}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-red-400 shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-red-400 transition-colors uppercase tracking-wider font-bold">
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-red-500/50 focus:outline-none"
                  >
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
                {field.type === 'text' && (
                  <input
                    type="text"
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-red-500/50 focus:outline-none"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-red-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentParsingPanel;
