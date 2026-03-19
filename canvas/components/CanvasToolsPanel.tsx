import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TEMPLATES = ['html', 'react', 'nextjs', 'vue', 'node', 'express', 'python', 'blank'];

const TOOLS = [
  {
    id: 'canvas_list_files',
    icon: '📁',
    label: 'List Project Files',
    desc: 'Show all files in the current canvas project with their sizes.',
    color: 'cyan',
    fields: [],
    prompt: () => `List all files in the current canvas project using the canvas_list_files tool.`,
  },
  {
    id: 'canvas_read_file',
    icon: '📖',
    label: 'Read File',
    desc: 'Read the content of a specific project file.',
    color: 'blue',
    fields: [
      { key: 'path', type: 'text', label: 'File Path', placeholder: 'src/App.tsx' },
    ],
    prompt: (v: any) => `Read the file "${v.path}" from the current canvas project using the canvas_read_file tool.`,
  },
  {
    id: 'canvas_write_file',
    icon: '📝',
    label: 'Write / Update File',
    desc: 'Create or overwrite a file in the current canvas project.',
    color: 'emerald',
    fields: [
      { key: 'path', type: 'text', label: 'File Path', placeholder: 'src/utils.ts' },
      { key: 'content', type: 'textarea', label: 'File Content', rows: 8, placeholder: '// your code here' },
    ],
    prompt: (v: any) => `Write the following content to "${v.path}" in the canvas project:\n\`\`\`\n${v.content}\n\`\`\`\nUse the canvas_write_file tool.`,
  },
  {
    id: 'canvas_delete_file',
    icon: '🗑️',
    label: 'Delete File',
    desc: 'Delete a file from the current canvas project.',
    color: 'rose',
    fields: [
      { key: 'path', type: 'text', label: 'File Path to Delete', placeholder: 'src/old-file.ts' },
    ],
    prompt: (v: any) => `Delete the file "${v.path}" from the canvas project using the canvas_delete_file tool.`,
  },
  {
    id: 'canvas_rename_file',
    icon: '🏷️',
    label: 'Rename / Move File',
    desc: 'Rename or move a file within the current canvas project.',
    color: 'amber',
    fields: [
      { key: 'old_path', type: 'text', label: 'Current Path', placeholder: 'src/Component.jsx' },
      { key: 'new_path', type: 'text', label: 'New Path', placeholder: 'src/components/Component.tsx' },
    ],
    prompt: (v: any) => `Rename/move file from "${v.old_path}" to "${v.new_path}" in the canvas project using the canvas_rename_file tool.`,
  },
  {
    id: 'canvas_get_state',
    icon: '🧩',
    label: 'Get Project State',
    desc: 'Get the current canvas state: active file, language, file count, and project structure.',
    color: 'violet',
    fields: [],
    prompt: () => `Get the current canvas project state using the canvas_get_state tool.`,
  },
  {
    id: 'canvas_create_project',
    icon: '🚀',
    label: 'Create New Project',
    desc: 'Scaffold a new multi-file project from a template (HTML, React, Next.js, Node, etc.).',
    color: 'teal',
    fields: [
      { key: 'name', type: 'text', label: 'Project Name', placeholder: 'my-project' },
      { key: 'template', type: 'select', label: 'Template', options: TEMPLATES, default: 'html' },
    ],
    prompt: (v: any) => `Create a new canvas project named "${v.name || 'my-project'}" using the "${v.template}" template. Use the canvas_create_project tool.`,
  },
];

const COLOR: Record<string, string> = {
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  rose:    'text-rose-400 border-rose-500/30 bg-rose-500/10',
  amber:   'text-amber-400 border-amber-500/30 bg-amber-500/10',
  violet:  'text-violet-400 border-violet-500/30 bg-violet-500/10',
  teal:    'text-teal-400 border-teal-500/30 bg-teal-500/10',
};

interface CanvasToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const CanvasToolsPanel: React.FC<CanvasToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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

  const canRun = !activeTool || activeTool.fields.length === 0 ||
    activeTool.fields.some(f => !!values[f.key]?.trim?.());

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-teal-400/80 uppercase tracking-widest">Canvas Workspace</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Read, write & manage project files</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-teal-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 space-y-3">
        {!activeToolId ? (
          TOOLS.map(tool => (
            <button key={tool.id} onClick={() => {
              if (tool.fields.length === 0) { onRunTool(tool.prompt({})); return; }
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
                    {tool.fields.length === 0 && <span className="text-[9px] text-gray-600">1-click</span>}
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{tool.desc}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-teal-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-teal-400 transition-colors uppercase tracking-wider font-bold">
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-teal-500/50 focus:outline-none" />
                )}
                {field.type === 'select' && (
                  <select value={values[field.key] || ''} onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-teal-500/50 focus:outline-none">
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
                {field.type === 'textarea' && (
                  <textarea rows={(field as any).rows || 4} placeholder={(field as any).placeholder || ''} value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-teal-500/50 focus:outline-none resize-y" />
                )}
              </div>
            ))}

            <button onClick={handleRun} disabled={!canRun}
              className="w-full py-2.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-teal-900/20">
              ▶ Run via AI Agent
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CanvasToolsPanel;
