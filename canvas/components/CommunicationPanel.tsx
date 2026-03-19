import React, { useState } from 'react';
import { PreviewContent } from './PanelPreview';

const TOOLS = [
  {
    id: 'send_email',
    icon: '📧',
    label: 'Send Email',
    desc: 'Send transactional email via Resend or SendGrid. Supports HTML. Requires RESEND_API_KEY or SENDGRID_API_KEY in environment.',
    color: 'blue',
    fields: [
      { key: 'to', type: 'text', label: 'To', placeholder: 'user@example.com' },
      { key: 'subject', type: 'text', label: 'Subject', placeholder: 'Hello from Canvas' },
      { key: 'body', type: 'textarea', label: 'Body (HTML supported)', rows: 5, placeholder: '<h1>Hello!</h1><p>This is your email.</p>' },
      { key: 'from', type: 'text', label: 'From (optional)', placeholder: 'noreply@yourdomain.com' },
    ],
    prompt: (v: any) => `Send an email to ${v.to} with subject "${v.subject}" and body: ${v.body}${v.from ? `. Send from: ${v.from}` : ''}. Use the send_email tool.`,
  },
  {
    id: 'send_webhook',
    icon: '🔗',
    label: 'Send Webhook',
    desc: 'POST a JSON payload to any webhook URL. Optionally sign with HMAC-SHA256 (adds X-Signature-256 header).',
    color: 'cyan',
    fields: [
      { key: 'url', type: 'text', label: 'Webhook URL', placeholder: 'https://hooks.example.com/...' },
      { key: 'payload', type: 'textarea', label: 'JSON Payload', rows: 5, placeholder: '{ "event": "user.created", "data": {} }' },
      { key: 'secret', type: 'text', label: 'HMAC Secret (optional)', placeholder: 'Leave blank to skip signing' },
    ],
    prompt: (v: any) => `Send a webhook POST to ${v.url} with payload: ${v.payload}${v.secret ? `. Sign with secret: ${v.secret}` : ''}. Use the send_webhook tool.`,
  },
  {
    id: 'send_push',
    icon: '🔔',
    label: 'Push Notification',
    desc: 'Send a push notification to a device via Firebase FCM. Requires FCM_SERVER_KEY in environment.',
    color: 'amber',
    fields: [
      { key: 'token', type: 'text', label: 'Device Token', placeholder: 'FCM device registration token' },
      { key: 'title', type: 'text', label: 'Title', placeholder: 'Notification title' },
      { key: 'body', type: 'text', label: 'Body', placeholder: 'Notification message' },
    ],
    prompt: (v: any) => `Send a push notification to token ${v.token} with title "${v.title}" and body "${v.body}". Use the send_push tool.`,
  },
  {
    id: 'send_sms',
    icon: '📱',
    label: 'Send SMS',
    desc: 'Send SMS via Twilio. Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM in environment.',
    color: 'emerald',
    fields: [
      { key: 'to', type: 'text', label: 'To (E.164)', placeholder: '+14155552671' },
      { key: 'message', type: 'textarea', label: 'Message', rows: 3, placeholder: 'Your message here...' },
    ],
    prompt: (v: any) => `Send an SMS to ${v.to} with message: "${v.message}". Use the send_sms tool.`,
  },
];

const COLOR: Record<string, string> = {
  blue:    'text-blue-400 border-blue-500/30 bg-blue-500/10',
  cyan:    'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  amber:   'text-amber-400 border-amber-500/30 bg-amber-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
};

const ENV_HINTS: Record<string, string[]> = {
  send_email:   ['RESEND_API_KEY', 'SENDGRID_API_KEY'],
  send_push:    ['FCM_SERVER_KEY'],
  send_sms:     ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM'],
};

interface CommunicationPanelProps {
  onClose?: () => void;
  onRunTool: (message: string) => void;
  onPreviewContent?: (c: PreviewContent) => void;
}

const CommunicationPanel: React.FC<CommunicationPanelProps> = ({ onClose, onRunTool, onPreviewContent }) => {
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});

  const activeTool = TOOLS.find(t => t.id === activeToolId);
  const hints = activeToolId ? ENV_HINTS[activeToolId] : null;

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
          <h3 className="text-xs font-bold text-blue-400 uppercase tracking-widest">Communication</h3>
          <p className="text-[10px] text-gray-600 mt-0.5">Email, SMS, push & webhooks</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-600 hover:text-blue-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4 space-y-3">
        {!activeToolId ? (
          TOOLS.map(tool => (
            <button key={tool.id} onClick={() => { setActiveToolId(tool.id); setValues({}); }}
              className="w-full text-left p-4 bg-black/30 hover:bg-black/50 border border-gray-800 hover:border-gray-700 rounded-lg transition-all group">
              <div className="flex items-start gap-3">
                <span className="text-xl mt-0.5 shrink-0">{tool.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors">{tool.label}</span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${COLOR[tool.color]}`}>{tool.id}</span>
                    {ENV_HINTS[tool.id] && <span className="text-[9px] text-gray-600">needs env vars</span>}
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{tool.desc}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-700 group-hover:text-blue-400 transition-colors shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          ))
        ) : (
          <div className="space-y-4">
            <button onClick={() => setActiveToolId(null)} className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-blue-400 transition-colors uppercase tracking-wider font-bold">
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

            {hints && (
              <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                <p className="text-[10px] text-amber-400 font-bold uppercase tracking-wider mb-1">Required Environment Variables</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {hints.map(k => <code key={k} className="text-[10px] bg-black/40 text-amber-300 px-2 py-0.5 rounded font-mono">{k}</code>)}
                </div>
                <p className="text-[10px] text-gray-600 mt-1.5">Set these in Credentials panel before running.</p>
              </div>
            )}

            {activeTool?.fields.map(field => (
              <div key={field.key}>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{field.label}</label>
                {field.type === 'text' && (
                  <input type="text" placeholder={(field as any).placeholder || ''} value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-blue-500/50 focus:outline-none" />
                )}
                {field.type === 'textarea' && (
                  <textarea rows={(field as any).rows || 4} placeholder={(field as any).placeholder || ''} value={values[field.key] || ''}
                    onChange={e => setValues(p => ({ ...p, [field.key]: e.target.value }))}
                    className="w-full bg-black/50 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2 focus:border-blue-500/50 focus:outline-none resize-y" />
                )}
              </div>
            ))}

            <button onClick={handleRun}
              className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all shadow-lg shadow-blue-900/20">
              ▶ Send via AI Agent
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunicationPanel;
