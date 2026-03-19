import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'api_request',
    icon: '🌐',
    label: 'HTTP Request',
    desc: 'Send HTTP requests (GET, POST, PUT, DELETE, PATCH). Set headers, body, auth, and view response.',
    color: 'indigo',
    fields: [
      { key: 'method', type: 'select', label: 'Method', options: ['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'], default: 'GET' },
      { key: 'url', type: 'text', label: 'URL', placeholder: 'https://api.example.com/users' },
      { key: 'headers', type: 'textarea', label: 'Headers (JSON or key: value lines)', rows: 3, placeholder: '{"Authorization": "Bearer token", "Content-Type": "application/json"}' },
      { key: 'body', type: 'textarea', label: 'Request Body (POST/PUT/PATCH)', rows: 4, placeholder: '{"name": "Alice", "email": "alice@example.com"}' },
    ],
    prompt: (v: any) => `HTTP ${v.method} request to "${v.url}"${v.headers ? `, headers: ${v.headers}` : ''}${v.body ? `, body: ${v.body}` : ''}. Use the api_request tool.`,
  },
  {
    id: 'api_mock',
    icon: '🃏',
    label: 'Mock API Server',
    desc: 'Start a local mock server from an OpenAPI spec or manual route definitions. Returns fake responses.',
    color: 'violet',
    fields: [
      { key: 'source', type: 'select', label: 'Source', options: ['openapi_file','manual','postman_collection'], default: 'openapi_file' },
      { key: 'path', type: 'text', label: 'Spec File Path (if file)', placeholder: './openapi.yaml or ./postman.json' },
      { key: 'port', type: 'text', label: 'Port', placeholder: '4000' },
      { key: 'routes', type: 'textarea', label: 'Manual Routes (JSON, if manual)', rows: 3, placeholder: '[{"path":"/users","method":"GET","response":{"users":[]}}]' },
    ],
    prompt: (v: any) => `Start mock API server from ${v.source}${v.path ? ` at "${v.path}"` : ''}${v.port ? ` on port ${v.port}` : ''}${v.routes ? `, routes: ${v.routes}` : ''}. Use the api_mock tool.`,
  },
  {
    id: 'api_document',
    icon: '📖',
    label: 'Generate API Docs',
    desc: 'Auto-generate OpenAPI 3.0 spec, Markdown docs, or Postman collection from your codebase or routes.',
    color: 'blue',
    fields: [
      { key: 'source', type: 'select', label: 'Source', options: ['codebase','express_routes','fastapi','openapi_import'], default: 'codebase' },
      { key: 'path', type: 'text', label: 'Path to Scan', placeholder: './backend/routes or ./app/api' },
      { key: 'format', type: 'select', label: 'Output Format', options: ['openapi_yaml','openapi_json','markdown','postman'], default: 'openapi_yaml' },
      { key: 'output', type: 'text', label: 'Output File', placeholder: './docs/api.yaml' },
    ],
    prompt: (v: any) => `Generate API docs from ${v.source} at "${v.path}", format="${v.format}"${v.output ? `, save to "${v.output}"` : ''}. Use the api_document tool.`,
  },
  {
    id: 'api_test',
    icon: '🧪',
    label: 'Test API Endpoints',
    desc: 'Run automated API tests from an OpenAPI spec or test suite. Validate responses, schemas, and status codes.',
    color: 'emerald',
    fields: [
      { key: 'spec', type: 'text', label: 'OpenAPI Spec or Test File Path', placeholder: './openapi.yaml or ./tests/api.test.js' },
      { key: 'base_url', type: 'text', label: 'Base URL', placeholder: 'http://localhost:3000' },
      { key: 'filter', type: 'text', label: 'Filter Endpoints (optional)', placeholder: '/users or POST' },
    ],
    prompt: (v: any) => `Test API endpoints from "${v.spec}" against base URL "${v.base_url}"${v.filter ? `, filter="${v.filter}"` : ''}. Use the api_test tool.`,
  },
  {
    id: 'api_transform',
    icon: '🔄',
    label: 'Transform / Convert',
    desc: 'Convert between OpenAPI, Postman, GraphQL schema, RAML, cURL, and other API specification formats.',
    color: 'cyan',
    fields: [
      { key: 'input_format', type: 'select', label: 'From', options: ['openapi','postman','graphql','raml','curl','har','swagger_v2'], default: 'openapi' },
      { key: 'output_format', type: 'select', label: 'To', options: ['openapi','postman','graphql','raml','curl','markdown','sdk'], default: 'postman' },
      { key: 'path', type: 'text', label: 'Input File', placeholder: './api.yaml or ./collection.json' },
    ],
    prompt: (v: any) => `Convert API spec "${v.path}" from ${v.input_format} to ${v.output_format}. Use the api_transform tool.`,
  },
  {
    id: 'webhook_listen',
    icon: '📡',
    label: 'Webhook Listener',
    desc: 'Start a local webhook receiver and expose it via a public tunnel. Log and inspect incoming payloads.',
    color: 'yellow',
    fields: [
      { key: 'port', type: 'text', label: 'Local Port', placeholder: '8080' },
      { key: 'path', type: 'text', label: 'Endpoint Path', placeholder: '/webhook' },
      { key: 'tunnel', type: 'select', label: 'Tunnel Provider', options: ['ngrok','localtunnel','none'], default: 'ngrok' },
      { key: 'secret', type: 'text', label: 'Webhook Secret (optional)', placeholder: 'whsec_...' },
    ],
    prompt: (v: any) => `Start webhook listener on port ${v.port || 8080}${v.path ? ` at "${v.path}"` : ''}, tunnel="${v.tunnel}"${v.secret ? `, secret="${v.secret}"` : ''}. Use the webhook_listen tool.`,
  },
  {
    id: 'sdk_generate',
    icon: '📦',
    label: 'Generate SDK',
    desc: 'Generate client SDK in TypeScript, Python, Go, or other languages from an OpenAPI specification.',
    color: 'purple',
    fields: [
      { key: 'spec', type: 'text', label: 'OpenAPI Spec Path or URL', placeholder: './openapi.yaml or https://api.example.com/openapi.json' },
      { key: 'language', type: 'select', label: 'Target Language', options: ['typescript','python','go','java','ruby','php','csharp','swift'], default: 'typescript' },
      { key: 'output', type: 'text', label: 'Output Directory', placeholder: './sdk/ts-client' },
      { key: 'package', type: 'text', label: 'Package Name (optional)', placeholder: 'my-api-client' },
    ],
    prompt: (v: any) => `Generate ${v.language} SDK from spec "${v.spec}"${v.output ? `, output to "${v.output}"` : ''}${v.package ? `, package="${v.package}"` : ''}. Use the sdk_generate tool.`,
  },
];

const COLOR: Record<string, string> = {
  indigo:  'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
  violet:  'text-violet-400 border-violet-500/30 bg-violet-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
};

interface ApiToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const ApiToolsPanel: React.FC<ApiToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const urlField = activeTool.fields.find(f => f.key === 'url' || f.key === 'spec' || f.key === 'path' || f.key === 'port');
    return !!(urlField && values[urlField.key]?.trim());
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-indigo-500/80 uppercase tracking-widest">API Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Request, Mock, Docs, Test & SDK</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-indigo-400 transition-colors" title="Close">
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-indigo-400 shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                {field.type === 'select' && (
                  <select
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none"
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-indigo-500/50 focus:outline-none resize-y min-h-[80px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-indigo-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApiToolsPanel;
