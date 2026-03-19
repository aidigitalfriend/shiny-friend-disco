import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'backend_scaffold',
    icon: '🏗️',
    label: 'Scaffold Backend',
    desc: 'Generate a full backend project: Express/Fastify/Hono with auth, cors, rate-limit, prisma, swagger and more.',
    color: 'indigo',
    fields: [
      { key: 'type', type: 'select', label: 'Framework', options: ['express','fastify','nestjs','hono'], default: 'express' },
      { key: 'name', type: 'text', label: 'Project Name', placeholder: 'my-api' },
      { key: 'language', type: 'select', label: 'Language', options: ['typescript','javascript'], default: 'typescript' },
    ],
    features: ['auth','cors','rate-limit','swagger','prisma','postgres','redis','jwt','logging'],
    prompt: (v: any) => `Scaffold a ${v.type} ${v.language} backend project named "${v.name || 'my-api'}" with features: ${v.features?.join(', ') || 'auth, cors, rate-limit'}. Use the backend_scaffold tool.`,
  },
  {
    id: 'backend_route',
    icon: '🔀',
    label: 'Generate Route',
    desc: 'Generate full CRUD REST routes for a resource with auth middleware and Prisma operations.',
    color: 'cyan',
    fields: [
      { key: 'resource', type: 'text', label: 'Resource Name', placeholder: 'users, products, orders...' },
      { key: 'framework', type: 'select', label: 'Framework', options: ['express','fastify','hono'], default: 'express' },
    ],
    operations: ['list','get','create','update','delete'],
    prompt: (v: any) => `Generate a full CRUD route for the "${v.resource}" resource using ${v.framework} with auth middleware and operations: ${v.operations?.join(', ') || 'list, get, create, update, delete'}. Use the backend_route tool.`,
  },
  {
    id: 'backend_middleware',
    icon: '🛡️',
    label: 'Generate Middleware',
    desc: 'Generate auth (JWT), CORS, rate-limit, logging, error-handler, caching, or compression middleware.',
    color: 'violet',
    fields: [
      { key: 'type', type: 'select', label: 'Middleware Type', options: ['auth','rate_limit','logging','cors','error_handler','cache','compression'], default: 'auth' },
      { key: 'language', type: 'select', label: 'Language', options: ['typescript','javascript'], default: 'typescript' },
    ],
    prompt: (v: any) => `Generate a ${v.type} middleware in ${v.language} for an Express/Node.js app. Use the backend_middleware tool.`,
  },
  {
    id: 'backend_schema',
    icon: '📐',
    label: 'Generate Schema',
    desc: 'Generate Prisma/Mongoose/TypeORM model schemas from field definitions with relations.',
    color: 'teal',
    fields: [
      { key: 'model', type: 'text', label: 'Model Name', placeholder: 'User, Product, Order...' },
      { key: 'orm', type: 'select', label: 'ORM', options: ['prisma','typeorm','mongoose','drizzle'], default: 'prisma' },
      { key: 'fields', type: 'textarea', label: 'Fields (JSON)', rows: 4, placeholder: '{ "name": {"type":"String","required":true}, "email": {"type":"String","unique":true} }' },
    ],
    prompt: (v: any) => {
      let fieldsStr = '';
      try { fieldsStr = JSON.stringify(JSON.parse(v.fields || '{}')); } catch { fieldsStr = v.fields || ''; }
      return `Generate a ${v.orm} schema/model for "${v.model}" with fields: ${fieldsStr}. Use the backend_schema tool.`;
    },
  },
];

const COLOR: Record<string, string> = {
  indigo: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
  cyan:   'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  violet: 'text-violet-400 border-violet-500/30 bg-violet-500/10',
  teal:   'text-teal-400 border-teal-500/30 bg-teal-500/10',
};

interface BackendToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const BackendToolsPanel: React.FC<BackendToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [selFeatures, setSelFeatures] = useState<string[]>(['auth', 'cors', 'rate-limit']);
  const [selOps, setSelOps] = useState<string[]>(['list', 'get', 'create', 'update', 'delete']);

  const activeTool = TOOLS.find(t => t.id === activeToolId);

  const handleRun = () => {
    if (!activeTool) return;
    const v = { ...values, features: selFeatures, operations: selOps };
    onRunTool(activeTool.prompt(v));
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    onPreviewContent?.({ type: "html", title: "TOOL_RUN", icon: "🔧", html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{background:#0a0a0a;color:#e5e7eb;font-family:system-ui;display:flex;min-height:100vh;align-items:center;justify-content:center}</style></head><body><div style="text-align:center;max-width:380px;padding:32px"><div style="font-size:40px;margin-bottom:16px">&#x1F916;</div><div style="font-size:15px;font-weight:700;color:#22d3ee;margin-bottom:8px">Sent to AI Agent</div><div style="font-size:12px;color:#6b7280">Your tool request is being processed. The response will appear in the chat.</div></div></body></html>` });
    setActiveToolId(null);
    setValues({});
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Backend Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Scaffold, routes, middleware & schemas</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-indigo-400 transition-colors">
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
                tool.fields.forEach(f => { if ('default' in f) defaults[f.key] = (f as any).default; });
                setValues(defaults);
              }}
              className="w-full text-left p-4 bg-black/30 hover:bg-black/50 border border-gray-800 hover:border-gray-700 rounded-lg transition-all group"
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-indigo-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-indigo-400 transition-colors uppercase tracking-wider font-bold">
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
                  <input
                    type="text"
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'select' && (
                  <select
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none"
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none resize-y"
                  />
                )}
              </div>
            ))}

            {activeToolId === 'backend_scaffold' && (
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Features</label>
                <div className="flex flex-wrap gap-2">
                  {['auth','cors','rate-limit','swagger','prisma','postgres','redis','jwt','logging'].map(f => {
                    const sel = selFeatures.includes(f);
                    return (
                      <button key={f} onClick={() => setSelFeatures(p => sel ? p.filter(x => x !== f) : [...p, f])}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded border transition-all ${sel ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40' : 'bg-black/30 text-gray-500 border-gray-700 hover:border-gray-600'}`}>
                        {f}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeToolId === 'backend_route' && (
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Operations</label>
                <div className="flex flex-wrap gap-2">
                  {['list','get','create','update','delete','search'].map(op => {
                    const sel = selOps.includes(op);
                    return (
                      <button key={op} onClick={() => setSelOps(p => sel ? p.filter(x => x !== op) : [...p, op])}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded border transition-all ${sel ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' : 'bg-black/30 text-gray-500 border-gray-700 hover:border-gray-600'}`}>
                        {op}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={handleRun}
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-indigo-900/20"
            >
              ▶ Generate with AI
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BackendToolsPanel;
