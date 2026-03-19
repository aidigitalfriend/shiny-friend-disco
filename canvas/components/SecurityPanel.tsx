import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'crypto_hash',
    icon: '🔐',
    label: 'Hash Data',
    desc: 'Generate cryptographic hashes (MD5, SHA-1, SHA-256, SHA-512, bcrypt, PBKDF2) for strings or files.',
    color: 'red',
    fields: [
      { key: 'algorithm', type: 'select', label: 'Algorithm', options: ['sha256','sha512','sha1','md5','bcrypt','pbkdf2','argon2'], default: 'sha256' },
      { key: 'input', type: 'textarea', label: 'Input Data', rows: 3, placeholder: 'Text or file path to hash...' },
      { key: 'encoding', type: 'select', label: 'Output Encoding', options: ['hex','base64','base64url'], default: 'hex' },
    ],
    prompt: (v: any) => `Hash data with ${v.algorithm} (encoding: ${v.encoding}):\n${v.input}\nUse the crypto_hash tool.`,
  },
  {
    id: 'crypto_encrypt',
    icon: '🔒',
    label: 'Encrypt / Decrypt',
    desc: 'Encrypt or decrypt data using AES-256-GCM, ChaCha20, or RSA. Generate encryption keys.',
    color: 'orange',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['encrypt','decrypt','generate_key'], default: 'encrypt' },
      { key: 'algorithm', type: 'select', label: 'Algorithm', options: ['aes-256-gcm','aes-128-cbc','chacha20','rsa-oaep'], default: 'aes-256-gcm' },
      { key: 'data', type: 'textarea', label: 'Data / Ciphertext', rows: 3, placeholder: 'Data to encrypt or decrypt...' },
      { key: 'key', type: 'text', label: 'Key (hex/base64 or "generate")', placeholder: 'Leave blank to auto-generate' },
    ],
    prompt: (v: any) => `Crypto ${v.action} using ${v.algorithm}:\nData: ${v.data}${v.key ? `\nKey: ${v.key}` : ''}\nUse the crypto_encrypt tool.`,
  },
  {
    id: 'crypto_sign',
    icon: '✍️',
    label: 'Sign / Verify',
    desc: 'Create and verify digital signatures using HMAC, RSA, or Ed25519. Generate key pairs.',
    color: 'yellow',
    fields: [
      { key: 'action', type: 'select', label: 'Action', options: ['sign','verify','generate_keypair'], default: 'sign' },
      { key: 'algorithm', type: 'select', label: 'Algorithm', options: ['hmac-sha256','rsa-pss','ed25519','ecdsa-p256'], default: 'hmac-sha256' },
      { key: 'data', type: 'textarea', label: 'Data to Sign / Verify', rows: 3, placeholder: 'Payload or message...' },
      { key: 'key', type: 'text', label: 'Key / Secret (or "generate")', placeholder: 'Paste key or leave blank' },
    ],
    prompt: (v: any) => `Digital signature ${v.action} using ${v.algorithm}:\nData: ${v.data}${v.key ? `\nKey: ${v.key}` : ''}\nUse the crypto_sign tool.`,
  },
  {
    id: 'scan_secrets',
    icon: '🔍',
    label: 'Scan for Secrets',
    desc: 'Detect hardcoded API keys, tokens, passwords, and secrets in code, config files, or git history.',
    color: 'purple',
    fields: [
      { key: 'path', type: 'text', label: 'Path to Scan', placeholder: './src or ./backend or . (entire project)' },
      { key: 'depth', type: 'select', label: 'Scan Depth', options: ['quick','thorough','git_history'], default: 'thorough' },
      { key: 'patterns', type: 'text', label: 'Extra Patterns (optional CSV regex)', placeholder: 'MY_SECRET_\\w+,INTERNAL_KEY' },
    ],
    prompt: (v: any) => `Scan for hardcoded secrets in "${v.path}", depth="${v.depth}"${v.patterns ? `, extra_patterns="${v.patterns}"` : ''}. Use the scan_secrets tool.`,
  },
  {
    id: 'scan_malware',
    icon: '🛡️',
    label: 'Security Scan',
    desc: 'Scan code for known vulnerabilities (CVEs), OWASP issues, dependency vulnerabilities, and malicious patterns.',
    color: 'red',
    fields: [
      { key: 'target', type: 'text', label: 'Directory or Package.json Path', placeholder: './backend or ./package.json' },
      { key: 'type', type: 'select', label: 'Scan Type', options: ['dependencies','static_analysis','owasp_top10','all'], default: 'all' },
      { key: 'severity', type: 'select', label: 'Min Severity', options: ['low','medium','high','critical'], default: 'medium' },
    ],
    prompt: (v: any) => `Security scan "${v.target}", type="${v.type}", min_severity="${v.severity}". Use the scan_malware tool.`,
  },
  {
    id: 'auth_generate',
    icon: '🗝️',
    label: 'Generate Auth Tokens',
    desc: 'Generate JWT tokens, API keys, random secrets, UUIDs, OAuth tokens, or secure passwords.',
    color: 'emerald',
    fields: [
      { key: 'type', type: 'select', label: 'Token Type', options: ['jwt','api_key','secret','uuid','password','oauth_token','csrf_token'], default: 'jwt' },
      { key: 'payload', type: 'textarea', label: 'JWT Payload (if JWT)', rows: 2, placeholder: '{"user_id": "123", "role": "admin", "exp": "1d"}' },
      { key: 'length', type: 'select', label: 'Length / Strength', options: ['16','24','32','64','128'], default: '32' },
    ],
    prompt: (v: any) => `Generate ${v.type}${v.type === 'jwt' && v.payload ? ` with payload: ${v.payload}` : ''}, length/strength=${v.length}. Use the auth_generate tool.`,
  },
];

const COLOR: Record<string, string> = {
  red:     'text-red-400 border-red-500/30 bg-red-500/10',
  orange:  'text-orange-400 border-orange-500/30 bg-orange-500/10',
  yellow:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
  purple:  'text-purple-400 border-purple-500/30 bg-purple-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
};

interface SecurityPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const SecurityPanel: React.FC<SecurityPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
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
    const req = activeTool.fields.find(f => f.key === 'input' || f.key === 'data' || f.key === 'path' || f.key === 'target');
    if (req) return !!(values[req.key]?.trim());
    return true; // generate_key, generate_keypair, auth_generate don't strictly need input
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#111]/95">
      <div className="px-6 py-4 flex items-center justify-between shrink-0 border-b border-gray-800/50">
        <div>
          <h3 className="text-xs font-bold text-red-500/80 uppercase tracking-widest">Security</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Crypto, Secrets, Scanning & Auth</p>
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
                {field.type === 'textarea' && (
                  <textarea
                    rows={(field as any).rows || 4}
                    placeholder={(field as any).placeholder || ''}
                    value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs font-mono rounded-lg px-3 py-2 focus:border-red-500/50 focus:outline-none resize-y min-h-[80px]"
                  />
                )}
              </div>
            ))}

            <button
              onClick={handleRun}
              disabled={!canRun()}
              className="w-full py-2.5 bg-gradient-to-r from-red-700 to-orange-700 hover:from-red-600 hover:to-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-red-900/20"
            >
              ▶ Run {activeTool?.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SecurityPanel;
