import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'web_search',
    icon: '🔎',
    label: 'Web Search',
    desc: 'Search the internet for current information, news, documentation, or research topics.',
    color: 'cyan',
    fields: [
      { key: 'query', type: 'text', label: 'Search Query', placeholder: 'React 19 new features or best practices for JWT auth' },
      { key: 'num_results', type: 'select', label: 'Results', options: ['5','10','20','50'], default: '10' },
      { key: 'site', type: 'text', label: 'Restrict to Site (optional)', placeholder: 'github.com or docs.python.org' },
    ],
    prompt: (v: any) => `Web search: "${v.query}"${v.site ? `, site:${v.site}` : ''}, return ${v.num_results || 10} results. Use the web_search tool.`,
  },
  {
    id: 'fetch_url',
    icon: '📥',
    label: 'Fetch URL',
    desc: 'Download the content of any URL — HTML, JSON, text, or binary. Supports redirects and custom headers.',
    color: 'teal',
    fields: [
      { key: 'url', type: 'text', label: 'URL', placeholder: 'https://api.github.com/repos/owner/repo' },
      { key: 'format', type: 'select', label: 'Output Format', options: ['auto','text','json','html','binary'], default: 'auto' },
      { key: 'headers', type: 'textarea', label: 'Headers (optional)', rows: 2, placeholder: '{"Authorization": "token ghp_..."}' },
    ],
    prompt: (v: any) => `Fetch URL "${v.url}", format="${v.format}"${v.headers ? `, headers: ${v.headers}` : ''}. Use the fetch_url tool.`,
  },
  {
    id: 'web_scrape',
    icon: '🕷️',
    label: 'Web Scrape',
    desc: 'Extract structured data from web pages using CSS selectors, XPath, or natural language descriptions.',
    color: 'green',
    fields: [
      { key: 'url', type: 'text', label: 'URL to Scrape', placeholder: 'https://example.com/products' },
      { key: 'method', type: 'select', label: 'Extraction Method', options: ['css_selector','xpath','ai_describe','full_text','json_ld'], default: 'css_selector' },
      { key: 'selector', type: 'text', label: 'Selector or Description', placeholder: '.product-card h2, .price or "list of product names and prices"' },
      { key: 'paginate', type: 'select', label: 'Follow Pagination', options: ['no','yes'], default: 'no' },
    ],
    prompt: (v: any) => `Scrape "${v.url}" using ${v.method}${v.selector ? ` with selector/desc "${v.selector}"` : ''}${v.paginate === 'yes' ? ', follow pagination' : ''}. Use the web_scrape tool.`,
  },
  {
    id: 'web_screenshot',
    icon: '📸',
    label: 'Screenshot Page',
    desc: 'Take a full-page or viewport screenshot of any URL. Supports mobile viewport emulation.',
    color: 'blue',
    fields: [
      { key: 'url', type: 'text', label: 'URL', placeholder: 'https://example.com' },
      { key: 'viewport', type: 'select', label: 'Viewport', options: ['desktop_1920','desktop_1280','tablet_768','mobile_375'], default: 'desktop_1280' },
      { key: 'full_page', type: 'select', label: 'Full Page', options: ['yes','no'], default: 'yes' },
      { key: 'output', type: 'text', label: 'Output File (optional)', placeholder: './screenshot.png' },
    ],
    prompt: (v: any) => `Screenshot "${v.url}", viewport="${v.viewport}", full_page=${v.full_page}${v.output ? `, save to "${v.output}"` : ''}. Use the web_screenshot tool.`,
  },
  {
    id: 'web_lighthouse',
    icon: '🔦',
    label: 'Lighthouse Audit',
    desc: 'Run a Google Lighthouse audit for performance, accessibility, SEO, and best practices scores.',
    color: 'yellow',
    fields: [
      { key: 'url', type: 'text', label: 'URL', placeholder: 'https://myapp.com' },
      { key: 'categories', type: 'select', label: 'Audit Categories', options: ['all','performance','accessibility','seo','best-practices'], default: 'all' },
      { key: 'device', type: 'select', label: 'Device', options: ['desktop','mobile'], default: 'desktop' },
    ],
    prompt: (v: any) => `Lighthouse audit for "${v.url}", categories="${v.categories}", device="${v.device}". Use the web_lighthouse tool.`,
  },
  {
    id: 'web_analyze',
    icon: '🔬',
    label: 'Analyze Website',
    desc: 'Detect technologies, frameworks, libraries, and stack used by any website.',
    color: 'purple',
    fields: [
      { key: 'url', type: 'text', label: 'URL', placeholder: 'https://example.com' },
      { key: 'depth', type: 'select', label: 'Analysis Depth', options: ['quick','deep'], default: 'quick' },
    ],
    prompt: (v: any) => `Analyze website "${v.url}", depth="${v.depth}". Use the web_analyze tool.`,
  },
  {
    id: 'web_scaffold',
    icon: '🏗️',
    label: 'Scaffold Web App',
    desc: 'Generate a complete web project scaffold: landing page, portfolio, blog, SaaS, or e-commerce.',
    color: 'orange',
    fields: [
      { key: 'type', type: 'select', label: 'Project Type', options: ['landing_page','portfolio','blog','saas','ecommerce','dashboard','docs'], default: 'landing_page' },
      { key: 'stack', type: 'select', label: 'Stack', options: ['react_ts','next_ts','vue','svelte','vanilla_html'], default: 'next_ts' },
      { key: 'name', type: 'text', label: 'Project Name', placeholder: 'my-website' },
      { key: 'features', type: 'text', label: 'Key Features (optional)', placeholder: 'dark mode, newsletter, animations' },
    ],
    prompt: (v: any) => `Scaffold a ${v.type} web project named "${v.name || 'my-project'}" using ${v.stack}${v.features ? `, features: ${v.features}` : ''}. Use the web_scaffold tool.`,
  },
  {
    id: 'web_optimize',
    icon: '⚡',
    label: 'Optimize Web App',
    desc: 'Analyze and fix web performance issues: bundle size, image optimization, lazy loading, caching.',
    color: 'emerald',
    fields: [
      { key: 'path', type: 'text', label: 'Project Path', placeholder: './frontend or ./my-app' },
      { key: 'focus', type: 'select', label: 'Optimization Focus', options: ['all','bundle_size','images','caching','code_splitting','css','fonts'], default: 'all' },
    ],
    prompt: (v: any) => `Optimize web app at "${v.path}", focus="${v.focus}". Use the web_optimize tool.`,
  },
  {
    id: 'web_transform',
    icon: '🔀',
    label: 'Transform HTML/CSS',
    desc: 'Convert HTML to React/Vue components, CSS to Tailwind, or extract design tokens from a page.',
    color: 'pink',
    fields: [
      { key: 'action', type: 'select', label: 'Transform Action', options: ['html_to_react','html_to_vue','css_to_tailwind','extract_design_tokens','minify','prettify'], default: 'html_to_react' },
      { key: 'input', type: 'textarea', label: 'Input HTML / CSS', rows: 5, placeholder: 'Paste HTML or CSS here...' },
    ],
    prompt: (v: any) => `Transform: action="${v.action}" on:\n\`\`\`\n${v.input}\n\`\`\`\nUse the web_transform tool.`,
  },
];

const COLOR: Record<string, string> = {
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  teal:    'text-teal-400 border-teal-500/30 bg-teal-500/10',
  green:   'text-green-400 border-green-500/30 bg-green-500/10',
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  pink:    'text-pink-400 border-pink-500/30 bg-pink-500/10',
};

interface WebToolsPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const WebToolsPanel: React.FC<WebToolsPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const reqField = activeTool.fields.find(f =>
      f.key === 'url' || f.key === 'query' || f.key === 'input' || f.key === 'path' || f.key === 'name'
    );
    return !!(reqField && values[reqField.key]?.trim());
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Web Tools</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Search, Scrape, Screenshot, Audit & Build</p>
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-cyan-400 shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                {field.type === 'select' && (
                  <select
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none"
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
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none"
                  />
                )}
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-cyan-500/50 focus:outline-none resize-y min-h-[80px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-cyan-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WebToolsPanel;
