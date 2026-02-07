import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  GeneratedApp,
  GenerationState,
  ChatMessage,
  ModelOption,
} from './types';

// ============================================
// CONSTANTS
// ============================================

const MODELS: ModelOption[] = [
  { id: 'claude-sonnet-4-20250514', name: 'Code Expert Pro', provider: 'anthropic', description: 'Best for complex apps' },
  { id: 'gpt-4o', name: 'Vision Master', provider: 'openai', description: 'Multimodal power' },
  { id: 'grok-2-latest', name: 'Creative Studio', provider: 'xai', description: 'Strong reasoning' },
  { id: 'codestral-2501', name: 'Master Coder', provider: 'mistral', description: 'Code specialist' },
  { id: 'llama-3.3-70b-versatile', name: 'Ultra Fast', provider: 'groq', description: 'Lightning fast' },
];

const STARTER_PROMPTS = [
  { icon: '\u{1F6D2}', title: 'E-Commerce Store', desc: 'Product grid, cart & checkout', prompt: 'Build a beautiful e-commerce store with product cards, shopping cart sidebar, search bar, category filters, and a checkout form. Use modern design with smooth transitions.' },
  { icon: '\u{1F4CA}', title: 'Analytics Dashboard', desc: 'Charts, stats & data tables', prompt: 'Create a dark-themed analytics dashboard with sidebar navigation, 4 metric cards with trends, 3 chart areas (bar, line, pie), recent activity feed, and a data table with pagination.' },
  { icon: '\u{1F4BC}', title: 'SaaS Landing Page', desc: 'Hero, pricing & testimonials', prompt: 'Build a modern SaaS landing page with gradient hero section, feature grid with icons, pricing table with 3 tiers, testimonial carousel, FAQ accordion, and footer with newsletter signup.' },
  { icon: '\u{1F4F1}', title: 'Social Media App', desc: 'Feed, stories & profiles', prompt: 'Create a social media app with stories bar, post feed with likes/comments, user profiles, messaging sidebar, and a create post modal with image upload.' },
  { icon: '\u{1F3AE}', title: 'Game Interface', desc: 'Interactive mini game', prompt: 'Build an interactive browser game with a canvas-based game area, score counter, lives display, start/pause controls, and a leaderboard sidebar. Make it a simple but fun click/reaction game.' },
  { icon: '\u{1F4DD}', title: 'Task Manager', desc: 'Kanban board & calendar', prompt: 'Create a project management tool with Kanban board (drag-feel columns: To Do, In Progress, Done), task cards with labels/assignees, calendar view toggle, and a quick-add task form.' },
];

interface User { id: string; email: string; name?: string; }
interface DeployState {
  subdomain: string; checking: boolean; available: boolean | null;
  suggestion: string; deploying: boolean; deployedUrl: string | null; error: string | null;
}

// ============================================
// MAIN APP
// ============================================

const App: React.FC = () => {
  // Core state
  const [currentApp, setCurrentApp] = useState<GeneratedApp | null>(null);
  const [history, setHistory] = useState<GeneratedApp[]>([]);
  const [genState, setGenState] = useState<GenerationState>({ isGenerating: false, error: null, progressMessage: '' });
  const [streamingCode, setStreamingCode] = useState('');
  const [chatInput, setChatInput] = useState('');

  // UI state
  const [activeView, setActiveView] = useState<'preview' | 'code' | 'split'>('preview');
  const [showHistory, setShowHistory] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelOption>(MODELS[0]);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [hasValidPlan, setHasValidPlan] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Deploy state
  const [deploy, setDeploy] = useState<DeployState>({
    subdomain: '', checking: false, available: null,
    suggestion: '', deploying: false, deployedUrl: null, error: null,
  });

  // Refs
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);

  // ============================================
  // INIT
  // ============================================

  useEffect(() => {
    try {
      const saved = localStorage.getItem('gencraft_v4_history');
      if (saved) setHistory(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/session', { credentials: 'include' });
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          try {
            const sr = await fetch(`/api/agent/subscriptions/user/${data.user.id}?status=active`, { credentials: 'include' });
            const sd = await sr.json();
            if (sd.success && sd.subscriptions) {
              setHasValidPlan(sd.subscriptions.some((s: any) => s.plan === 'weekly' || s.plan === 'monthly'));
            }
          } catch {
            setHasValidPlan(false);
          }
        }
      } catch {}
      setAuthChecked(true);
    })();
  }, []);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) setShowModelMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentApp?.history, genState.isGenerating]);

  // ============================================
  // HISTORY
  // ============================================

  const saveHistory = useCallback((h: GeneratedApp[]) => {
    setHistory(h);
    localStorage.setItem('gencraft_v4_history', JSON.stringify(h));
  }, []);

  // ============================================
  // GENERATION
  // ============================================

  const handleGenerate = useCallback(async (instruction: string, isInitial: boolean = false) => {
    if (!instruction.trim() || genState.isGenerating) return;
    if (!user) {
      setGenState({ isGenerating: false, error: '__LOGIN_REQUIRED__', progressMessage: '' });
      return;
    }
    if (!hasValidPlan) {
      setGenState({ isGenerating: false, error: '__PLAN_REQUIRED__', progressMessage: '' });
      return;
    }

    // Add user message to history immediately
    const userMsg: ChatMessage = { role: 'user', text: instruction, timestamp: Date.now() };
    if (isInitial) {
      const newApp: GeneratedApp = {
        id: Date.now().toString(),
        name: instruction.substring(0, 50) + (instruction.length > 50 ? '...' : ''),
        code: '', prompt: instruction, timestamp: Date.now(),
        history: [userMsg],
      };
      setCurrentApp(newApp);
    } else if (currentApp) {
      setCurrentApp({ ...currentApp, history: [...currentApp.history, userMsg] });
    }

    setGenState({ isGenerating: true, error: null, progressMessage: 'Building your app...' });
    setStreamingCode('');
    setChatInput('');

    try {
      const response = await fetch('/api/canvas/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          prompt: instruction, provider: selectedModel.provider, modelId: selectedModel.id,
          currentCode: isInitial ? undefined : currentApp?.code,
          history: isInitial ? [] : (currentApp?.history || []).filter(m => m.role !== 'user' || m.text !== instruction).map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant', content: m.text,
          })),
          mode: 'html-single',
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(errBody.error || `HTTP ${response.status}`);
      }

      const ct = response.headers.get('content-type') || '';
      if (ct.includes('text/event-stream')) {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let acc = '';
        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            for (const line of decoder.decode(value, { stream: true }).split('\n')) {
              if (line.startsWith('data: ')) {
                const d = line.slice(6);
                if (d === '[DONE]') continue;
                try {
                  const p = JSON.parse(d);
                  if (p.content) { acc += p.content; setStreamingCode(acc); }
                  if (p.error) throw new Error(p.error);
                } catch {
                  if (d !== '[DONE]') { acc += d; setStreamingCode(acc); }
                }
              }
            }
          }
        }
        finishGeneration(extractCode(acc), instruction, isInitial);
      } else {
        const data = await response.json();
        if (!data.success) throw new Error(data.error || 'Generation failed');
        finishGeneration(data.code || extractCode(data.content || ''), instruction, isInitial);
      }
    } catch (err: any) {
      // Fallback to non-streaming
      try {
        const r = await fetch('/api/canvas/generate', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
          body: JSON.stringify({ prompt: instruction, provider: selectedModel.provider, modelId: selectedModel.id, currentCode: isInitial ? undefined : currentApp?.code }),
        });
        const d = await r.json();
        if (!r.ok || !d.success) throw new Error(d.error || 'Failed');
        finishGeneration(d.code, instruction, isInitial);
      } catch (e2: any) {
        setGenState({ isGenerating: false, error: e2.message || err.message, progressMessage: '' });
      }
    }
  }, [genState.isGenerating, user, hasValidPlan, selectedModel, currentApp]);

  function extractCode(text: string): string {
    const m = text.match(/```html\n?([\s\S]*?)```/) || text.match(/```\n?([\s\S]*?)```/);
    if (m) return m[1].trim();
    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) return text.trim();
    return text.trim();
  }

  function finishGeneration(code: string, instruction: string, isInitial: boolean) {
    const aiMsg: ChatMessage = { role: 'model', text: getSuccessMessage(instruction, isInitial), timestamp: Date.now() };

    if (isInitial) {
      const app: GeneratedApp = {
        id: currentApp?.id || Date.now().toString(),
        name: instruction.substring(0, 50) + (instruction.length > 50 ? '...' : ''),
        code, prompt: instruction, timestamp: Date.now(),
        history: [...(currentApp?.history || []), aiMsg],
      };
      setCurrentApp(app);
      saveHistory([app, ...history].slice(0, 30));
    } else if (currentApp) {
      const up = { ...currentApp, code, history: [...currentApp.history, aiMsg] };
      setCurrentApp(up);
      saveHistory(history.map(a => a.id === up.id ? up : a));
    }
    setStreamingCode('');
    setGenState({ isGenerating: false, error: null, progressMessage: '' });
    setActiveView('preview');
  }

  function getSuccessMessage(instruction: string, isInitial: boolean): string {
    if (isInitial) return "I've built your app! You can see the live preview on the right. Tell me what changes you'd like \u2014 I can modify styles, add features, or restructure the layout.";
    return "Done! I've applied your changes. Check the preview to see the updates. What else would you like to modify?";
  }

  // ============================================
  // DEPLOY
  // ============================================

  const checkSubdomain = useCallback(async (sub: string) => {
    if (!sub || sub.length < 3) return;
    setDeploy(p => ({ ...p, checking: true, available: null }));
    try {
      const r = await fetch(`/api/canvas-builder/subdomains/check?subdomain=${encodeURIComponent(sub)}`, { credentials: 'include' });
      const d = await r.json();
      setDeploy(p => ({ ...p, checking: false, available: d.available ?? false, suggestion: d.suggestion || '' }));
    } catch { setDeploy(p => ({ ...p, checking: false, available: null })); }
  }, []);

  const handleDeploy = useCallback(async () => {
    if (!currentApp?.code || !deploy.subdomain) return;
    setDeploy(p => ({ ...p, deploying: true, error: null }));
    try {
      const cr = await fetch('/api/canvas-builder/projects', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          name: currentApp.name || 'GenCraft App', description: currentApp.prompt || '', framework: 'html',
          files: [{ path: 'index.html', name: 'index.html', content: currentApp.code, language: 'html', isGenerated: true, isModified: false }],
          pages: [], routes: [], languages: ['en'], defaultLanguage: 'en', translations: {}, hasBackend: false, apiRoutes: [], status: 'draft',
        }),
      });
      const cd = await cr.json();
      if (!cd.success) throw new Error(cd.error || 'Project creation failed');
      const pid = cd.project?.id || cd.id;

      const dr = await fetch(`/api/canvas-builder/deploy/${pid}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ subdomain: deploy.subdomain }),
      });
      const dd = await dr.json();
      if (!dd.success) throw new Error(dd.error || 'Deployment failed');
      setDeploy(p => ({ ...p, deploying: false, deployedUrl: dd.deployment?.url || `https://${deploy.subdomain}.onelastai.co` }));
    } catch (e: any) { setDeploy(p => ({ ...p, deploying: false, error: e.message })); }
  }, [currentApp, deploy.subdomain]);

  // ============================================
  // HELPERS
  // ============================================

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim()) return;
    handleGenerate(chatInput.trim(), !currentApp || !currentApp.code);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const handleDownload = () => {
    if (!currentApp?.code) return;
    const b = new Blob([currentApp.code], { type: 'text/html' });
    const u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u;
    a.download = `${(currentApp.name || 'app').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.html`;
    a.click(); URL.revokeObjectURL(u);
  };

  const handleCopy = () => { if (currentApp?.code) navigator.clipboard.writeText(currentApp.code); };
  const displayCode = streamingCode || currentApp?.code || '';

  // ============================================
  // CSP + PREVIEW
  // ============================================

  function injectCSP(html: string): string {
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https://cdn.tailwindcss.com https://unpkg.com https://fonts.googleapis.com https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data: blob: https: http:; font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com; connect-src 'self' https:;">`;
    if (html.includes('<head>')) return html.replace('<head>', `<head>\n${csp}`);
    if (html.includes('<html')) return html.replace(/<html[^>]*>/, `$&\n<head>${csp}</head>`);
    return `<!DOCTYPE html><html><head>${csp}</head><body>${html}</body></html>`;
  }

  // ============================================
  // RENDER
  // ============================================

  const hasApp = currentApp && currentApp.code;

  return (
    <div className="flex h-screen bg-[#0a0a12] text-white overflow-hidden">

      {/* ===== LEFT: CHAT PANEL ===== */}
      <div className="w-[420px] shrink-0 flex flex-col bg-[#0f0f19] border-r border-white/[0.06]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-violet-500/25">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">GenCraft <span className="text-violet-400">Pro</span></h1>
              <p className="text-[10px] text-gray-500">AI App Builder</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => { setShowHistory(!showHistory); setShowDeploy(false); }}
              className={`p-2 rounded-lg transition-all ${showHistory ? 'bg-violet-500/15 text-violet-400' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
              title="History">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>
            {user && <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-[10px] font-bold ml-1">{(user.name || user.email)?.[0]?.toUpperCase() || 'U'}</div>}
          </div>
        </div>

        {/* Model Selector Bar */}
        <div className="px-4 py-2 border-b border-white/[0.04]">
          <div className="relative" ref={modelMenuRef}>
            <button onClick={() => setShowModelMenu(!showModelMenu)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.06] rounded-lg text-xs text-gray-400 transition-all w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="text-gray-300 font-medium">{selectedModel.name}</span>
              <span className="text-gray-600 text-[10px]">&middot; {selectedModel.description}</span>
              <svg className={`w-3 h-3 ml-auto text-gray-600 transition-transform ${showModelMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            {showModelMenu && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#16162a] border border-white/[0.08] rounded-xl shadow-2xl shadow-black/60 z-50 p-1 overflow-hidden">
                {MODELS.map(m => (
                  <button key={m.id} onClick={() => { setSelectedModel(m); setShowModelMenu(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${selectedModel.id === m.id ? 'bg-violet-500/10 ring-1 ring-violet-500/20' : 'hover:bg-white/[0.04]'}`}>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${selectedModel.id === m.id ? 'bg-violet-400' : 'bg-gray-600'}`} />
                    <div>
                      <p className="text-xs font-medium text-gray-200">{m.name}</p>
                      <p className="text-[10px] text-gray-500">{m.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">

          {/* History Overlay */}
          {showHistory && (
            <div className="p-4 space-y-1">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Recent Projects</h3>
                <button onClick={() => setShowHistory(false)} className="text-gray-500 hover:text-gray-300 p-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              {history.length > 0 ? history.map(app => (
                <button key={app.id} onClick={() => { setCurrentApp(app); setShowHistory(false); }}
                  className={`w-full text-left px-3 py-3 rounded-lg transition-all border ${currentApp?.id === app.id ? 'bg-violet-500/10 border-violet-500/20 text-violet-300' : 'border-transparent text-gray-400 hover:bg-white/[0.04] hover:text-gray-200'}`}>
                  <div className="text-xs font-medium truncate">{app.name}</div>
                  <div className="text-[10px] opacity-50 mt-0.5">{new Date(app.timestamp).toLocaleDateString()} &middot; {app.history.length} messages</div>
                </button>
              )) : <p className="text-center py-8 text-xs text-gray-600">No projects yet. Start building!</p>}
            </div>
          )}

          {/* Welcome Screen (no app yet) */}
          {!showHistory && !hasApp && !genState.isGenerating && (
            <div className="p-5 space-y-6">

              {/* Auth Banner — Login Required */}
              {authChecked && !user && (
                <div className="bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-violet-500/20 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 bg-violet-500/20 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-violet-200">Sign in to get started</p>
                      <p className="text-[10px] text-gray-500">Free account required to build apps</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <a href="https://onelastai.co/auth/login" className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-violet-500/20">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                      Log In
                    </a>
                    <a href="https://onelastai.co/auth/signup" className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] text-gray-300 text-xs font-medium rounded-xl border border-white/[0.08] transition-all">
                      Sign Up Free
                    </a>
                  </div>
                </div>
              )}

              {/* Auth Banner — Plan Required */}
              {authChecked && user && !hasValidPlan && (
                <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-amber-200">Upgrade to build apps</p>
                      <p className="text-[10px] text-gray-500">Hi {user.name || user.email}! You need an active plan.</p>
                    </div>
                  </div>
                  <a href="https://onelastai.co/pricing" className="mt-3 flex items-center justify-center gap-1.5 w-full px-3 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-amber-500/20">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    View Plans & Pricing
                  </a>
                </div>
              )}

              <div className="text-center pt-6 pb-2">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 rounded-2xl mb-4 border border-violet-500/10">
                  <svg className="w-7 h-7 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" /></svg>
                </div>
                <h2 className="text-lg font-bold text-gray-100 mb-1">What do you want to build?</h2>
                <p className="text-xs text-gray-500 leading-relaxed max-w-[280px] mx-auto">
                  Describe your app idea and I'll build it for you. You can iterate with follow-up messages.
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-1">Try one of these</p>
                {STARTER_PROMPTS.map(s => (
                  <button key={s.title} onClick={() => { setChatInput(s.prompt); inputRef.current?.focus(); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.04] hover:border-violet-500/20 transition-all group">
                    <span className="text-lg shrink-0">{s.icon}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-300 group-hover:text-gray-100 transition-colors">{s.title}</p>
                      <p className="text-[10px] text-gray-600">{s.desc}</p>
                    </div>
                    <svg className="w-3.5 h-3.5 text-gray-700 group-hover:text-violet-400 shrink-0 ml-auto transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {!showHistory && (hasApp || genState.isGenerating) && (
            <div className="p-4 space-y-4">
              {(currentApp?.history || []).map((msg, i) => (
                <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                  {msg.role === 'model' && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-violet-500/20">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                    </div>
                  )}
                  <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-violet-600 text-white rounded-br-md'
                      : 'bg-white/[0.05] text-gray-300 rounded-bl-md border border-white/[0.06]'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* Generating indicator */}
              {genState.isGenerating && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 animate-pulse shadow-sm shadow-violet-500/20">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                  </div>
                  <div className="bg-white/[0.05] border border-white/[0.06] rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%]">
                    <div className="flex items-center gap-2 text-violet-400 text-xs font-medium mb-2">
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      {genState.progressMessage || 'Building...'}
                    </div>
                    {streamingCode && (
                      <div className="relative mt-1 max-h-20 overflow-hidden rounded-lg bg-black/30 p-2">
                        <pre className="text-[10px] text-gray-500 font-mono whitespace-pre-wrap leading-tight">{streamingCode.slice(-300)}</pre>
                        <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-black/30" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="p-3 border-t border-white/[0.06]">
          {genState.error === '__LOGIN_REQUIRED__' && (
            <div className="mb-2 px-3 py-3 bg-violet-500/10 border border-violet-500/20 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-violet-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                <p className="text-xs text-violet-200 font-medium">Sign in to start building</p>
                <button onClick={() => setGenState(s => ({ ...s, error: null }))} className="ml-auto text-violet-500 hover:text-violet-300 shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <p className="text-[11px] text-gray-400 mb-2.5">Create a free account to use GenCraft AI App Builder.</p>
              <div className="flex gap-2">
                <a href="https://onelastai.co/auth/login" className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                  Log In
                </a>
                <a href="https://onelastai.co/auth/signup" className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-white/[0.06] hover:bg-white/[0.1] text-gray-300 text-xs font-medium rounded-lg border border-white/[0.08] transition-all">
                  Create Account
                </a>
              </div>
            </div>
          )}
          {genState.error === '__PLAN_REQUIRED__' && (
            <div className="mb-2 px-3 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                <p className="text-xs text-amber-200 font-medium">Active plan required</p>
                <button onClick={() => setGenState(s => ({ ...s, error: null }))} className="ml-auto text-amber-500 hover:text-amber-300 shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <p className="text-[11px] text-gray-400 mb-2.5">You need a Weekly or Monthly plan to generate apps with GenCraft.</p>
              <a href="https://onelastai.co/pricing" className="flex items-center justify-center gap-1.5 w-full px-3 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-amber-500/20">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                View Plans & Pricing
              </a>
            </div>
          )}
          {genState.error && genState.error !== '__LOGIN_REQUIRED__' && genState.error !== '__PLAN_REQUIRED__' && (
            <div className="mb-2 px-3 py-2 bg-red-500/10 border border-red-500/15 rounded-xl flex items-start gap-2">
              <svg className="w-4 h-4 text-red-400 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
              <p className="text-xs text-red-300 flex-1">{genState.error}</p>
              <button onClick={() => setGenState(s => ({ ...s, error: null }))} className="text-red-500 hover:text-red-300 shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              ref={inputRef}
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={genState.isGenerating}
              placeholder={hasApp ? 'Ask me to change anything...' : 'Describe the app you want to build...'}
              rows={2}
              className="w-full px-4 py-3 pr-12 text-sm bg-white/[0.04] border border-white/[0.08] rounded-2xl text-gray-200 placeholder-gray-600 outline-none focus:border-violet-500/40 focus:ring-1 focus:ring-violet-500/20 resize-none transition-all disabled:opacity-40"
            />
            <button
              type="submit"
              disabled={genState.isGenerating || !chatInput.trim()}
              className="absolute right-2.5 bottom-2.5 p-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl disabled:opacity-30 disabled:hover:bg-violet-600 transition-all shadow-lg shadow-violet-500/20 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" /></svg>
            </button>
          </form>
          <p className="text-[10px] text-gray-700 mt-1.5 text-center">
            Enter to send &middot; Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* ===== RIGHT: PREVIEW PANEL ===== */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f19] border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-1 bg-white/[0.03] p-0.5 rounded-lg border border-white/[0.04]">
            {(['preview', 'code', 'split'] as const).map(v => (
              <button key={v} onClick={() => setActiveView(v)}
                className={`px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${activeView === v ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/25' : 'text-gray-500 hover:text-gray-300'}`}>
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {hasApp && (
              <>
                <button onClick={handleCopy} className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all" title="Copy code">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                </button>
                <button onClick={handleDownload} className="p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all" title="Download HTML">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                </button>
              </>
            )}
            <button onClick={() => { setShowDeploy(!showDeploy); setShowHistory(false); }}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                showDeploy ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25' : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-500'
              }`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              DEPLOY
            </button>
          </div>
        </div>

        {/* Deploy Drawer */}
        {showDeploy && (
          <div className="px-4 py-3 bg-[#0c0c16] border-b border-white/[0.06] flex items-center gap-4 animate-in slide-in-from-top">
            {!hasApp ? (
              <p className="text-xs text-gray-500 flex-1">Generate an app first, then deploy it to your own subdomain.</p>
            ) : (
              <>
                <div className="flex items-center bg-white/[0.04] rounded-xl border border-white/[0.08] overflow-hidden flex-1 max-w-md focus-within:border-emerald-500/30">
                  <input type="text" value={deploy.subdomain}
                    onChange={e => { const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); setDeploy(p => ({ ...p, subdomain: v, available: null, deployedUrl: null, error: null })); }}
                    onBlur={() => checkSubdomain(deploy.subdomain)}
                    placeholder="your-app-name" className="flex-1 px-3 py-2 text-sm bg-transparent outline-none text-gray-200 placeholder-gray-600" />
                  <span className="text-xs text-gray-600 pr-3 whitespace-nowrap font-mono">.onelastai.co</span>
                </div>
                {deploy.checking && <span className="text-[10px] text-gray-500 animate-pulse">Checking...</span>}
                {deploy.available === true && <span className="text-[10px] text-emerald-400 font-medium">{'\u2713'} Available</span>}
                {deploy.available === false && <span className="text-[10px] text-red-400">{'\u2717'} Taken{deploy.suggestion ? ` \u2014 try "${deploy.suggestion}"` : ''}</span>}
                <button onClick={handleDeploy}
                  disabled={deploy.deploying || !deploy.subdomain || deploy.available === false}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl disabled:opacity-30 transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20">
                  {deploy.deploying ? (<><svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Deploying</>) : 'Deploy Now'}
                </button>
                {deploy.deployedUrl && (
                  <a href={deploy.deployedUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live: {deploy.deployedUrl.replace('https://', '')}
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  </a>
                )}
                {deploy.error && <span className="text-xs text-red-400">{deploy.error}</span>}
              </>
            )}
          </div>
        )}

        {/* Preview Area */}
        <main className="flex-1 relative flex overflow-hidden bg-[#0a0a12]">
          {!hasApp && !streamingCode ? (
            /* Empty State */
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md px-8">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/[0.02] border border-white/[0.06] rounded-2xl mb-6">
                  <svg className="w-10 h-10 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 21h6l-.75-4M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-gray-400 mb-2">Your app will appear here</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Describe what you want to build in the chat on the left. I'll generate a fully functional web app with live preview.
                </p>
              </div>
            </div>
          ) : activeView === 'split' ? (
            <div className="flex-1 flex">
              <div className="flex-1 border-r border-white/[0.06]">
                <iframe title="Preview" className="w-full h-full border-none bg-white" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads" srcDoc={injectCSP(displayCode)} />
              </div>
              <div className="flex-1"><InlineCodeView code={displayCode} /></div>
            </div>
          ) : activeView === 'code' ? (
            <div className="flex-1"><InlineCodeView code={displayCode} /></div>
          ) : (
            <div className="flex-1">
              <iframe title="Preview" className="w-full h-full border-none bg-white" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads" srcDoc={injectCSP(displayCode)} />
            </div>
          )}
        </main>

        {/* Status Bar */}
        <footer className="flex items-center justify-between px-4 py-1 bg-[#0c0c16] border-t border-white/[0.06] text-[10px] text-gray-600 shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${genState.isGenerating ? 'bg-violet-500 animate-pulse' : 'bg-emerald-400'}`} />
              {genState.isGenerating ? 'GENERATING' : 'READY'}
            </span>
            {hasApp && <span>{currentApp!.code.length.toLocaleString()} chars</span>}
            <span className="text-gray-700">{selectedModel.name}</span>
          </div>
          <span>GenCraft Pro &middot; Powered by One Last AI</span>
        </footer>
      </div>
    </div>
  );
};

// ============================================
// INLINE CODE VIEWER
// ============================================

const InlineCodeView: React.FC<{ code: string }> = ({ code }) => {
  if (!code) {
    return (
      <div className="flex items-center justify-center h-full bg-[#12121e] text-gray-600">
        <p className="text-sm">No code yet</p>
      </div>
    );
  }
  const lines = code.split('\n');
  return (
    <div className="h-full w-full bg-[#12121e] flex overflow-auto">
      <div className="w-12 bg-[#0e0e1a] text-gray-700 text-xs font-mono py-4 text-right pr-3 select-none shrink-0">
        {lines.map((_, i) => <div key={i} className="leading-5 h-5">{i + 1}</div>)}
      </div>
      <pre className="flex-1 p-4 font-mono text-xs text-gray-400 leading-5 whitespace-pre-wrap break-words overflow-auto">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default App;
