import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'markdown_convert',
    icon: '🔄',
    label: 'Convert Markdown',
    desc: 'Convert Markdown to HTML, PDF, DOCX, LaTeX, or plain text. Preserves formatting and code blocks.',
    color: 'amber',
    fields: [
      { key: 'input', type: 'textarea', label: 'Markdown Input', rows: 6, placeholder: '# Hello World\n\nSome **bold** text and `code`...' },
      { key: 'to', type: 'select', label: 'Convert To', options: ['html','pdf','docx','latex','rst','plain_text','confluence'], default: 'html' },
      { key: 'output', type: 'text', label: 'Output File (optional)', placeholder: './output.html or ./report.pdf' },
    ],
    prompt: (v: any) => `Convert markdown to ${v.to}${v.output ? `, save to "${v.output}"` : ''}:\n\`\`\`markdown\n${v.input}\n\`\`\`\nUse the markdown_convert tool.`,
  },
  {
    id: 'markdown_validate',
    icon: '✅',
    label: 'Validate Markdown',
    desc: 'Check for broken links, missing images, invalid syntax, heading structure issues, and linting errors.',
    color: 'green',
    fields: [
      { key: 'source', type: 'select', label: 'Source', options: ['file','inline'], default: 'file' },
      { key: 'path_or_content', type: 'textarea', label: 'File Path or Markdown Content', rows: 4, placeholder: './README.md or paste markdown...' },
      { key: 'checks', type: 'select', label: 'Checks', options: ['all','links','images','headings','syntax'], default: 'all' },
    ],
    prompt: (v: any) => `Validate markdown (${v.source}): "${v.path_or_content}", checks="${v.checks}". Use the markdown_validate tool.`,
  },
  {
    id: 'markdown_generate',
    icon: '✨',
    label: 'Generate Markdown',
    desc: 'AI-generate README files, changelogs, contributor guides, API docs, or blog posts in Markdown.',
    color: 'purple',
    fields: [
      { key: 'type', type: 'select', label: 'Document Type', options: ['readme','changelog','contributing','api_docs','blog_post','release_notes','tutorial','license'], default: 'readme' },
      { key: 'topic', type: 'text', label: 'Topic / Project Name', placeholder: 'My awesome Node.js authentication library' },
      { key: 'context', type: 'textarea', label: 'Additional Context (optional)', rows: 3, placeholder: 'Language: TypeScript, Features: JWT, OAuth2, Rate limiting...' },
    ],
    prompt: (v: any) => `Generate a ${v.type} in Markdown for "${v.topic}"${v.context ? `\nContext: ${v.context}` : ''}. Use the markdown_generate tool.`,
  },
  {
    id: 'markdown_toc',
    icon: '📑',
    label: 'Generate TOC',
    desc: 'Auto-generate or update a Table of Contents for a Markdown file. Supports anchor links.',
    color: 'cyan',
    fields: [
      { key: 'path_or_content', type: 'textarea', label: 'File Path or Markdown Content', rows: 4, placeholder: './README.md or paste markdown...' },
      { key: 'depth', type: 'select', label: 'Max Heading Depth', options: ['2','3','4','6'], default: '3' },
      { key: 'style', type: 'select', label: 'TOC Style', options: ['bullet','numbered'], default: 'bullet' },
    ],
    prompt: (v: any) => `Generate table of contents (depth=${v.depth}, style=${v.style}) for:\n${v.path_or_content}\nUse the markdown_toc tool.`,
  },
  {
    id: 'markdown_format',
    icon: '🎨',
    label: 'Format / Lint Markdown',
    desc: 'Auto-fix formatting: consistent heading levels, line lengths, blank lines, list styles, and code fences.',
    color: 'orange',
    fields: [
      { key: 'path_or_content', type: 'textarea', label: 'File Path or Markdown Content', rows: 5, placeholder: './docs/guide.md or paste markdown...' },
      { key: 'ruleset', type: 'select', label: 'Ruleset', options: ['github','commonmark','strict'], default: 'github' },
      { key: 'fix', type: 'select', label: 'Auto-fix Issues', options: ['yes','no'], default: 'yes' },
    ],
    prompt: (v: any) => `Format/lint markdown with ruleset="${v.ruleset}", auto_fix=${v.fix}:\n${v.path_or_content}\nUse the markdown_format tool.`,
  },
];

const COLOR: Record<string, string> = {
  amber:   'text-amber-400 border-amber-500/30 bg-amber-500/10',
  green:   'text-green-400 border-green-500/30 bg-green-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
};

interface ContentMarkdownPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const ContentMarkdownPanel: React.FC<ContentMarkdownPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const req = activeTool.fields.find(f => f.key === 'input' || f.key === 'path_or_content' || f.key === 'topic');
    return !!(req && values[req.key]?.trim());
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-amber-500/80 uppercase tracking-widest">Markdown & Content</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Convert, Validate, Generate & Format</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-amber-400 transition-colors" title="Close">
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-amber-400 shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-amber-400 transition-colors uppercase tracking-wider font-bold">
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-amber-500/50 focus:outline-none"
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-amber-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-amber-500/50 focus:outline-none resize-y min-h-[100px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-amber-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentMarkdownPanel;
