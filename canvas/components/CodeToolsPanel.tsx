import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'code_execute',
    icon: '▶️',
    label: 'Run Code',
    desc: 'Execute JavaScript, TypeScript, Python, or Bash directly on the server sandbox.',
    color: 'emerald',
    fields: [
      { key: 'language', type: 'select', label: 'Language', options: ['javascript','typescript','python','bash'], default: 'javascript' },
      { key: 'code', type: 'textarea', label: 'Code', rows: 6, placeholder: 'console.log("Hello World");' },
    ],
    prompt: (v: any) => `Execute this ${v.language} code:\n\`\`\`${v.language}\n${v.code}\n\`\`\``,
  },
  {
    id: 'code_format',
    icon: '✨',
    label: 'Format Code',
    desc: 'Auto-format with Prettier (JS/TS/CSS/HTML) or Black (Python). Returns clean, styled code.',
    color: 'cyan',
    fields: [
      { key: 'language', type: 'select', label: 'Language', options: ['javascript','typescript','css','html','json','python'], default: 'javascript' },
      { key: 'code', type: 'textarea', label: 'Code to Format', rows: 6, placeholder: 'Paste your code here...' },
    ],
    prompt: (v: any) => `Format this ${v.language} code using the code_format tool:\n\`\`\`${v.language}\n${v.code}\n\`\`\``,
  },
  {
    id: 'code_lint',
    icon: '🧹',
    label: 'Lint Code',
    desc: 'Run ESLint (JS/TS) or pylint (Python) and get a list of issues with line numbers.',
    color: 'yellow',
    fields: [
      { key: 'language', type: 'select', label: 'Language', options: ['javascript','typescript','python'], default: 'javascript' },
      { key: 'code', type: 'textarea', label: 'Code to Lint', rows: 6, placeholder: 'Paste your code here...' },
    ],
    prompt: (v: any) => `Lint this ${v.language} code and show all issues:\n\`\`\`${v.language}\n${v.code}\n\`\`\``,
  },
  {
    id: 'code_analyze',
    icon: '📊',
    label: 'Analyze Code',
    desc: 'Count lines, detect functions, find TODOs, list imports, and flag security risks.',
    color: 'blue',
    fields: [
      { key: 'code', type: 'textarea', label: 'Code to Analyze', rows: 6, placeholder: 'Paste your code here...' },
      { key: 'checks', type: 'multicheck', label: 'Checks', options: ['metrics','todos','imports','functions','security'], default: ['metrics','todos','functions'] },
    ],
    prompt: (v: any) => `Analyze this code (checks: ${v.checks?.join(', ') || 'all'}):\n\`\`\`\n${v.code}\n\`\`\``,
  },
  {
    id: 'code_transform',
    icon: '🔄',
    label: 'Transform Code',
    desc: 'Minify, remove comments, sort imports, convert to arrow functions, or add semicolons.',
    color: 'purple',
    fields: [
      { key: 'operation', type: 'select', label: 'Operation', options: ['minify','remove_comments','add_semicolons','sort_imports','to_arrow'], default: 'minify' },
      { key: 'code', type: 'textarea', label: 'Source Code', rows: 6, placeholder: 'Paste your code here...' },
    ],
    prompt: (v: any) => `Transform this code using operation "${v.operation}":\n\`\`\`\n${v.code}\n\`\`\``,
  },
];

const COLOR: Record<string, string> = {
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
};

interface CodeToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const CodeToolsPanel: React.FC<CodeToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [checks, setChecks] = useState<Record<string, string[]>>({
    code_analyze: ['metrics', 'todos', 'functions'],
  });

  const activeTool = TOOLS.find(t => t.id === activeToolId);

  const handleRun = () => {
    if (!activeTool) return;
    const v = { ...values, checks: checks[activeTool.id] };
    onRunTool(activeTool.prompt(v));
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    setActiveToolId(null);
    setValues({});
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Code Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Execute, format, lint & analyze code</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-cyan-400 transition-colors" title="Close">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 space-y-3">
        {!activeToolId ? (
          /* Tool list */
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          /* Tool form */
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-cyan-400 transition-colors uppercase tracking-wider font-bold">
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none"
                  >
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none resize-y min-h-[100px]"
                  />
                )}
                {field.type === 'multicheck' && (
                  <div className="flex flex-wrap gap-2">
                    {(field as any).options.map((o: string) => {
                      const sel = (checks[activeTool.id] || []).includes(o);
                      return (
                        <button
                          key={o}
                          onClick={() => setChecks(p => {
                            const cur = p[activeTool.id] || [];
                            return { ...p, [activeTool.id]: sel ? cur.filter(x => x !== o) : [...cur, o] };
                          })}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded border transition-all ${sel ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' : 'bg-black/30 text-gray-500 border-gray-700 hover:border-gray-600'}`}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!values[activeTool?.fields.find(f => f.type === 'textarea')?.key || '']?.trim()}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeToolsPanel;
