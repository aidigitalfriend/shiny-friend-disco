import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'deploy_generate',
    icon: '📄',
    label: 'Generate Config',
    desc: 'Generate Dockerfile, docker-compose.yml, GitHub Actions CI, Nginx config, PM2 ecosystem, or systemd service file.',
    color: 'cyan',
    fields: [
      { key: 'type', type: 'select', label: 'Config Type', options: ['dockerfile','docker-compose','github-actions','nginx','pm2','systemd'], default: 'dockerfile' },
      { key: 'app_type', type: 'select', label: 'App Type', options: ['node','nextjs','react','python','static'], default: 'node' },
      { key: 'port', type: 'number', label: 'Port', placeholder: '3000' },
      { key: 'name', type: 'text', label: 'App/Service Name', placeholder: 'my-app' },
    ],
    prompt: (v: any) => `Generate a ${v.type} config for a ${v.app_type} app named "${v.name || 'app'}" on port ${v.port || 3000}. Use the deploy_generate tool.`,
  },
  {
    id: 'docker_build',
    icon: '🔨',
    label: 'Build Image',
    desc: 'Run docker build on a Dockerfile. Optionally pass build args and disable cache.',
    color: 'blue',
    fields: [
      { key: 'tag', type: 'text', label: 'Image Tag', placeholder: 'myapp:latest' },
      { key: 'path', type: 'text', label: 'Build Path', placeholder: '. (current dir)' },
    ],
    prompt: (v: any) => `Build a Docker image tagged "${v.tag}" from path "${v.path || '.'}". Use the docker_build tool.`,
  },
  {
    id: 'docker_run',
    icon: '▶️',
    label: 'Run Container',
    desc: 'Start a Docker container from an image with port mappings, env vars, and volume mounts.',
    color: 'emerald',
    fields: [
      { key: 'image', type: 'text', label: 'Image', placeholder: 'myapp:latest or nginx:alpine' },
      { key: 'name', type: 'text', label: 'Container Name', placeholder: 'my-container' },
      { key: 'ports', type: 'text', label: 'Port Mapping', placeholder: '8080:80 (host:container)' },
    ],
    prompt: (v: any) => `Run Docker container from image "${v.image}"${v.name ? ` named "${v.name}"` : ''}${v.ports ? ` with port mapping ${v.ports}` : ''}. Use the docker_run tool.`,
  },
  {
    id: 'docker_compose',
    icon: '🎼',
    label: 'Docker Compose',
    desc: 'Run docker compose up/down/restart/logs/ps on a project directory.',
    color: 'violet',
    fields: [
      { key: 'operation', type: 'select', label: 'Operation', options: ['up','down','restart','logs','ps','pull'], default: 'up' },
      { key: 'path', type: 'text', label: 'Project Path', placeholder: '. (current dir)' },
      { key: 'service', type: 'text', label: 'Service (optional)', placeholder: 'web, db, redis...' },
    ],
    prompt: (v: any) => `Run "docker compose ${v.operation}"${v.path ? ` in "${v.path}"` : ''}${v.service ? ` for service "${v.service}"` : ''}. Use the docker_compose tool.`,
  },
  {
    id: 'docker_manage',
    icon: '🗂️',
    label: 'Manage Docker',
    desc: 'List containers/images, stop, remove, view logs, inspect, or prune system.',
    color: 'rose',
    fields: [
      { key: 'operation', type: 'select', label: 'Operation', options: ['ps','images','stop','rm','logs','inspect','prune'], default: 'ps' },
      { key: 'target', type: 'text', label: 'Container/Image (optional)', placeholder: 'container-name or image-id' },
    ],
    prompt: (v: any) => `Docker ${v.operation}${v.target ? ` on "${v.target}"` : ''}. Use the docker_manage tool.`,
  },
];

const COLOR: Record<string, string> = {
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  violet:  'text-violet-400 border-violet-500/30 bg-violet-500/10',
  rose:    'text-rose-400 border-rose-500/30 bg-rose-500/10',
};

interface DockerPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const DockerPanel: React.FC<DockerPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
          <h3 className="text-xs font-bold text-cyan-400/80 uppercase tracking-widest">Docker & Deploy</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Containers, compose & config generation</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-cyan-400 transition-colors">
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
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
                {(field.type === 'text' || field.type === 'number') && (
                  <input type={field.type === 'number' ? 'number' : 'text'} placeholder={(field as any).placeholder || ''} value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none" />
                )}
                {field.type === 'select' && (
                  <select value={values[field.key] || ''} onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none">
                    {(field as any).options.map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
              </div>
            ))}

            <button onClick={handleRun}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20">
              🐳 Run via AI Agent
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DockerPanel;
