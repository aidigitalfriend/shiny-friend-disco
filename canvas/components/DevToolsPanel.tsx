import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'dev_git',
    icon: '📊',
    label: 'Git Operations',
    desc: 'Commit, push, pull, branch, merge, stash, diff, log, and manage your git repository.',
    color: 'orange',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['status','commit','push','pull','branch','checkout','merge','stash','log','diff','reset','tag'], default: 'status' },
      { key: 'message', type: 'text', label: 'Commit Message / Branch Name', placeholder: 'feat: add user authentication' },
      { key: 'args', type: 'text', label: 'Extra Args (optional)', placeholder: '--remote origin main' },
    ],
    prompt: (v: any) => `Git ${v.action}${v.message ? ` — "${v.message}"` : ''}${v.args ? ` ${v.args}` : ''}. Use the dev_git tool.`,
  },
  {
    id: 'dev_npm',
    icon: '📦',
    label: 'NPM / Package Manager',
    desc: 'Install, update, remove packages. Run scripts. Check outdated dependencies. Audit for vulnerabilities.',
    color: 'red',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['install','uninstall','update','run','audit','outdated','list','init','build','test'], default: 'install' },
      { key: 'package', type: 'text', label: 'Package / Script Name', placeholder: 'express or build' },
      { key: 'flags', type: 'text', label: 'Flags (optional)', placeholder: '--save-dev or --force' },
    ],
    prompt: (v: any) => `NPM ${v.action}${v.package ? ` "${v.package}"` : ''}${v.flags ? ` ${v.flags}` : ''}. Use the dev_npm tool.`,
  },
  {
    id: 'dev_docker',
    icon: '🐳',
    label: 'Docker',
    desc: 'Build images, run containers, manage volumes, inspect containers, docker-compose operations.',
    color: 'blue',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['ps','build','run','stop','rm','images','pull','push','logs','exec','compose_up','compose_down','inspect'], default: 'ps' },
      { key: 'target', type: 'text', label: 'Container / Image / Path', placeholder: 'my-app or ./Dockerfile or container_id' },
      { key: 'args', type: 'text', label: 'Args / Flags', placeholder: '-p 3000:3000 -d or --tail 100' },
    ],
    prompt: (v: any) => `Docker ${v.action}${v.target ? ` "${v.target}"` : ''}${v.args ? ` ${v.args}` : ''}. Use the dev_docker tool.`,
  },
  {
    id: 'dev_debug',
    icon: '🐛',
    label: 'Debug & Profile',
    desc: 'Analyze stack traces, profile performance, inspect memory usage, find bottlenecks in code.',
    color: 'red',
    fields: [
      { key: 'type', type: 'select', label: 'Debug Type', options: ['stack_trace','performance','memory','cpu','error_analysis','dependency_trace'], default: 'error_analysis' },
      { key: 'input', type: 'textarea', label: 'Error / Stack Trace / Code', rows: 5, placeholder: 'Paste error message, stack trace, or code to debug...' },
    ],
    prompt: (v: any) => `Debug type "${v.type}":\n${v.input}\nUse the dev_debug tool to analyze this.`,
  },
  {
    id: 'dev_test',
    icon: '🧪',
    label: 'Run Tests',
    desc: 'Run Jest, Mocha, pytest, or any test framework. Generate test reports. Check test coverage.',
    color: 'emerald',
    fields: [
      { key: 'framework', type: 'select', label: 'Framework', options: ['jest','mocha','vitest','pytest','go_test','cargo_test','auto'], default: 'auto' },
      { key: 'path', type: 'text', label: 'Test File / Directory', placeholder: './tests/ or src/auth.test.ts' },
      { key: 'flags', type: 'text', label: 'Flags', placeholder: '--coverage or --watch or -v' },
    ],
    prompt: (v: any) => `Run ${v.framework === 'auto' ? '' : v.framework + ' '}tests${v.path ? ` for "${v.path}"` : ''}${v.flags ? ` with flags: ${v.flags}` : ''}. Use the dev_test tool.`,
  },
  {
    id: 'dev_search',
    icon: '🔍',
    label: 'Search Codebase',
    desc: 'Search files by content (regex), find symbol definitions, find references, or locate files by name.',
    color: 'cyan',
    fields: [
      { key: 'type', type: 'select', label: 'Search Type', options: ['content','symbol','file_name','references','imports'], default: 'content' },
      { key: 'query', type: 'text', label: 'Search Query', placeholder: 'TODO|FIXME or function handleAuth or auth.ts' },
      { key: 'directory', type: 'text', label: 'Directory (optional)', placeholder: './src' },
      { key: 'extensions', type: 'text', label: 'File Extensions (optional)', placeholder: '.ts,.tsx,.js' },
    ],
    prompt: (v: any) => `Search codebase: type=${v.type}, query="${v.query}"${v.directory ? `, dir="${v.directory}"` : ''}${v.extensions ? `, ext="${v.extensions}"` : ''}. Use the dev_search tool.`,
  },
  {
    id: 'dev_filesystem',
    icon: '📂',
    label: 'Filesystem Ops',
    desc: 'Watch for file changes, sync directories, compute diffs, bulk rename, manage file permissions.',
    color: 'yellow',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['watch','sync','diff','bulk_rename','find_large','find_duplicates','disk_usage','permissions'], default: 'diff' },
      { key: 'path1', type: 'text', label: 'Path / Source', placeholder: './src or file1.txt' },
      { key: 'path2', type: 'text', label: 'Target / Destination (if needed)', placeholder: './dist or file2.txt' },
    ],
    prompt: (v: any) => `Filesystem ${v.action}: path="${v.path1}"${v.path2 ? `, target="${v.path2}"` : ''}. Use the dev_filesystem tool.`,
  },
  {
    id: 'dev_intelligence',
    icon: '🧠',
    label: 'Code Intelligence',
    desc: 'Auto-refactor, generate docs, explain complex code, suggest optimizations, or create type definitions.',
    color: 'purple',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['explain','refactor','document','suggest_types','optimize','complexity_report','generate_tests'], default: 'explain' },
      { key: 'code', type: 'textarea', label: 'Code', rows: 6, placeholder: 'Paste the code you want to analyze...' },
      { key: 'language', type: 'select', label: 'Language', options: ['javascript','typescript','python','go','rust','java','auto'], default: 'auto' },
    ],
    prompt: (v: any) => `Code intelligence action "${v.action}" on this ${v.language} code:\n\`\`\`${v.language}\n${v.code}\n\`\`\`\nUse the dev_intelligence tool.`,
  },
];

const COLOR: Record<string, string> = {
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
  red:     'text-red-400 border-red-500/30 bg-red-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
};

interface DevToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const DevToolsPanel: React.FC<DevToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const textarea = activeTool.fields.find(f => f.type === 'textarea');
    const textField = activeTool.fields.find(f => f.type === 'text' && (f.key === 'query' || f.key === 'path1' || f.key === 'input'));
    if (textarea) return !!(values[textarea.key]?.trim());
    if (textField) return !!(values[textField.key]?.trim());
    return true;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-orange-500/80 uppercase tracking-widest">Dev Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Git, NPM, Docker, Debug, Test & Search</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-orange-400 transition-colors" title="Close">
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-orange-400 shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-orange-400 transition-colors uppercase tracking-wider font-bold">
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-orange-500/50 focus:outline-none"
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-orange-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-orange-500/50 focus:outline-none resize-y min-h-[100px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-orange-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DevToolsPanel;
