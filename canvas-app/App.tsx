import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  GeneratedApp,
  ViewMode,
  GenerationState,
  ChatMessage,
  ModelOption,
} from './types';
import Preview from './components/Preview';
import ChatBox from './components/ChatBox';
import VideoGenerator from './components/VideoGenerator';

// ============================================
// CONSTANTS
// ============================================

const MODELS: ModelOption[] = [
  { id: 'claude-sonnet-4', name: 'Code Expert Pro', provider: 'Maula AI', description: 'Best for coding - highly recommended.' },
  { id: 'gpt-4o', name: 'Vision Master', provider: 'One Last AI', description: 'Most capable multimodal model.' },
  { id: 'grok-2-latest', name: 'Creative Studio', provider: 'Designer', description: 'Strong reasoning and coding.' },
  { id: 'codestral-2501', name: 'Master Coder', provider: 'Code Expert', description: 'Specialized for code generation.' },
  { id: 'llama-3.3-70b', name: 'Ultra Fast', provider: 'Speed AI', description: 'Ultra-fast inference.' },
];

const PRESET_TEMPLATES = [
  { name: '\u{1F680} SaaS Landing', prompt: 'Build a modern SaaS landing page with hero, features, pricing sections, dark mode toggle, and smooth scroll animations.' },
  { name: '\u{1F4CA} Dashboard', prompt: 'Create a dark-themed analytics dashboard with sidebar navigation, 4 stat cards, 3 chart areas, and a data table.' },
  { name: '\u{1F6CD}\uFE0F Store', prompt: 'Generate an elegant e-commerce storefront with product grid, cart sidebar, search, and category filters.' },
  { name: '\u{1F4F1} Portfolio', prompt: 'Build a personal portfolio website with hero section, projects grid, skills, timeline, and contact form.' },
  { name: '\u{1F4AC} Chat App', prompt: 'Create a real-time chat application UI with sidebar conversations list, message area, and message input with emoji picker.' },
  { name: '\u{1F4DD} Blog', prompt: 'Build a clean blog platform with featured post, article grid, categories sidebar, and newsletter signup.' },
];

type ActivePanel = 'workspace' | 'assistant' | 'history' | 'video' | 'deploy' | null;
type ActiveView = 'preview' | 'code' | 'split';

interface User {
  id: string;
  email: string;
  name?: string;
}

interface DeployState {
  subdomain: string;
  checking: boolean;
  available: boolean | null;
  suggestion: string;
  deploying: boolean;
  deployedUrl: string | null;
  error: string | null;
}

// ============================================
// SMALL COMPONENTS (defined before App)
// ============================================

const Spinner = () => (
  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const BoltIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const CloudUpIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const CopyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2" />
  </svg>
);

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={`h-3 w-3 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

const SIDEBAR_ICONS: Record<string, React.ReactNode> = {
  workspace: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  ),
  chat: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  ),
  history: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  deploy: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
  ),
  video: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
};

const SidebarBtn: React.FC<{ icon: string; label: string; active: boolean; onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`p-2.5 rounded-xl transition-all duration-200 relative group ${active ? 'bg-indigo-500/15 text-indigo-400' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
    title={label}
  >
    {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-indigo-400 rounded-r" />}
    {SIDEBAR_ICONS[icon]}
    <div className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-[#1e1e2e] border border-white/10 rounded-lg text-[10px] font-medium text-gray-300 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap shadow-xl z-50">
      {label}
    </div>
  </button>
);

const PanelHeader: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => (
  <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
    <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest">{title}</h3>
    <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-all">
      <CloseIcon />
    </button>
  </div>
);

const CodeEditor: React.FC<{ code: string; onCopy: () => void }> = ({ code, onCopy }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!code) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-[#1e1e2e]">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
        <p className="text-sm">No code generated yet</p>
      </div>
    );
  }

  const lines = code.split('\n');
  return (
    <div className="relative h-full w-full bg-[#1e1e2e] group flex">
      <div className="w-12 bg-[#181825] text-gray-600 text-xs font-mono py-4 text-right pr-3 select-none overflow-hidden shrink-0">
        {lines.map((_, i) => (
          <div key={i} className="leading-5 h-5">{i + 1}</div>
        ))}
      </div>
      <div className="flex-1 overflow-auto">
        <button
          onClick={handleCopy}
          className="absolute top-3 right-3 z-10 px-3 py-1.5 bg-gray-700/80 hover:bg-gray-600 text-white text-xs rounded-lg flex items-center gap-1.5 transition-all opacity-0 group-hover:opacity-100 backdrop-blur-sm"
        >
          {copied ? '\u2713 Copied' : 'Copy'}
        </button>
        <pre className="p-4 font-mono text-xs text-gray-300 leading-5 whitespace-pre-wrap break-words">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

// ============================================
// MAIN APP
// ============================================

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState<ModelOption>(MODELS[0]);
  const [activeView, setActiveView] = useState<ActiveView>('preview');
  const [currentApp, setCurrentApp] = useState<GeneratedApp | null>(null);
  const [history, setHistory] = useState<GeneratedApp[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>('workspace');
  const [genState, setGenState] = useState<GenerationState>({ isGenerating: false, error: null, progressMessage: '' });
  const [streamingCode, setStreamingCode] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [hasValidPlan, setHasValidPlan] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [deployState, setDeployState] = useState<DeployState>({
    subdomain: '', checking: false, available: null, suggestion: '',
    deploying: false, deployedUrl: null, error: null,
  });
  const [showModelSelector, setShowModelSelector] = useState(false);
  const modelSelectorRef = useRef<HTMLDivElement>(null);

  // ============================================
  // INIT
  // ============================================

  useEffect(() => {
    const saved = localStorage.getItem('gencraft_v4_history');
    if (saved) {
      try { setHistory(JSON.parse(saved)); } catch (_) { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          const subsRes = await fetch(
            `/api/subscriptions/user/${data.user.id}?status=active`,
            { credentials: 'include' }
          );
          const subsData = await subsRes.json();
          if (subsData.success && subsData.subscriptions) {
            setHasValidPlan(
              subsData.subscriptions.some(
                (sub: any) => sub.plan === 'weekly' || sub.plan === 'monthly'
              )
            );
          }
        }
      } catch {
        console.log('[Canvas] Not authenticated');
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modelSelectorRef.current && !modelSelectorRef.current.contains(e.target as Node)) {
        setShowModelSelector(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ============================================
  // HISTORY
  // ============================================

  const saveHistory = (h: GeneratedApp[]) => {
    setHistory(h);
    localStorage.setItem('gencraft_v4_history', JSON.stringify(h));
  };

  // ============================================
  // GENERATION (SSE STREAMING + FALLBACK)
  // ============================================

  const handleGenerate = useCallback(
    async (instruction: string, isInitial: boolean = false) => {
      if (!instruction.trim() || genState.isGenerating) return;
      if (!user) {
        setGenState({
          isGenerating: false,
          error: 'Please log in at https://onelastai.co/auth/login',
          progressMessage: '',
        });
        return;
      }
      if (!hasValidPlan) {
        setGenState({
          isGenerating: false,
          error: 'GenCraft requires a Weekly or Monthly subscription. Upgrade at https://onelastai.co/pricing',
          progressMessage: '',
        });
        return;
      }

      setGenState({
        isGenerating: true,
        error: null,
        progressMessage: `Generating with ${selectedModel.name}...`,
      });
      setStreamingCode('');

      try {
        // Try SSE streaming first
        const response = await fetch('/api/canvas/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            prompt: instruction,
            provider: selectedModel.provider,
            modelId: selectedModel.id,
            currentCode: isInitial ? undefined : currentApp?.code,
            history: isInitial
              ? []
              : (currentApp?.history || []).map((m) => ({
                  role: m.role === 'user' ? 'user' : 'assistant',
                  content: m.text,
                })),
            mode: 'html-single',
          }),
        });

        if (!response.ok) {
          const errBody = await response.json().catch(() => ({ error: 'Failed' }));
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
              const chunk = decoder.decode(value, { stream: true });
              for (const line of chunk.split('\n')) {
                if (line.startsWith('data: ')) {
                  const d = line.slice(6);
                  if (d === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(d);
                    if (parsed.content) {
                      acc += parsed.content;
                      setStreamingCode(acc);
                    }
                    if (parsed.error) throw new Error(parsed.error);
                  } catch {
                    if (d !== '[DONE]') {
                      acc += d;
                      setStreamingCode(acc);
                    }
                  }
                }
              }
            }
          }
          finishGeneration(extractCode(acc), instruction, isInitial);
        } else {
          const data = await response.json();
          if (!data.success) throw new Error(data.error || 'Failed');
          finishGeneration(data.code || extractCode(data.content || ''), instruction, isInitial);
        }
      } catch (err: any) {
        // Fallback to non-streaming endpoint
        try {
          const r = await fetch('/api/canvas/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              prompt: instruction,
              provider: selectedModel.provider,
              modelId: selectedModel.id,
              currentCode: isInitial ? undefined : currentApp?.code,
              history: isInitial ? [] : currentApp?.history,
            }),
          });
          const d = await r.json();
          if (!r.ok || !d.success) throw new Error(d.error || 'Failed');
          finishGeneration(d.code, instruction, isInitial);
        } catch (e2: any) {
          setGenState({
            isGenerating: false,
            error: e2.message || err.message,
            progressMessage: '',
          });
        }
      }
    },
    [genState.isGenerating, user, hasValidPlan, selectedModel, currentApp, history]
  );

  function extractCode(text: string): string {
    const m = text.match(/```html\n?([\s\S]*?)```/) || text.match(/```\n?([\s\S]*?)```/);
    if (m) return m[1].trim();
    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) return text.trim();
    return text.trim();
  }

  function finishGeneration(code: string, instruction: string, isInitial: boolean) {
    const userMsg: ChatMessage = { role: 'user', text: instruction, timestamp: Date.now() };
    const modelMsg: ChatMessage = {
      role: 'model',
      text: isInitial ? 'Application built successfully!' : 'Changes applied.',
      timestamp: Date.now(),
    };

    if (isInitial) {
      const app: GeneratedApp = {
        id: Date.now().toString(),
        name: instruction.substring(0, 40) + (instruction.length > 40 ? '...' : ''),
        code,
        prompt: instruction,
        timestamp: Date.now(),
        history: [modelMsg],
      };
      setCurrentApp(app);
      saveHistory([app, ...history].slice(0, 20));
    } else if (currentApp) {
      const updated = { ...currentApp, code, history: [...currentApp.history, userMsg, modelMsg] };
      setCurrentApp(updated);
      saveHistory(history.map((a) => (a.id === updated.id ? updated : a)));
    }

    setStreamingCode('');
    setGenState({ isGenerating: false, error: null, progressMessage: '' });
    setActiveView('preview');
  }

  // ============================================
  // DEPLOY
  // ============================================

  const checkSubdomain = useCallback(async (sub: string) => {
    if (!sub || sub.length < 3) return;
    setDeployState((p) => ({ ...p, checking: true, available: null }));
    try {
      const r = await fetch(
        `/api/canvas-builder/subdomains/check?subdomain=${encodeURIComponent(sub)}`,
        { credentials: 'include' }
      );
      const d = await r.json();
      setDeployState((p) => ({
        ...p,
        checking: false,
        available: d.available ?? false,
        suggestion: d.suggestion || '',
      }));
    } catch {
      setDeployState((p) => ({ ...p, checking: false, available: null }));
    }
  }, []);

  const handleDeploy = useCallback(async () => {
    if (!currentApp?.code || !deployState.subdomain) return;
    setDeployState((p) => ({ ...p, deploying: true, error: null }));
    try {
      // Step 1: Create project
      const cr = await fetch('/api/canvas-builder/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: currentApp.name || 'GenCraft App',
          description: currentApp.prompt || '',
          framework: 'html',
          files: [{
            path: 'index.html',
            name: 'index.html',
            content: currentApp.code,
            language: 'html',
            isGenerated: true,
            isModified: false,
          }],
          pages: [],
          routes: [],
          languages: ['en'],
          defaultLanguage: 'en',
          translations: {},
          hasBackend: false,
          apiRoutes: [],
          status: 'draft',
        }),
      });
      const cd = await cr.json();
      if (!cd.success) throw new Error(cd.error || 'Failed to create project');

      const pid = cd.project?.id || cd.id;

      // Step 2: Deploy to subdomain
      const dr = await fetch(`/api/canvas-builder/deploy/${pid}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ subdomain: deployState.subdomain }),
      });
      const dd = await dr.json();
      if (!dd.success) throw new Error(dd.error || 'Deployment failed');

      setDeployState((p) => ({
        ...p,
        deploying: false,
        deployedUrl: dd.deployment?.url || `https://${deployState.subdomain}.onelastai.co`,
      }));
    } catch (e: any) {
      setDeployState((p) => ({ ...p, deploying: false, error: e.message }));
    }
  }, [currentApp, deployState.subdomain]);

  // ============================================
  // HELPERS
  // ============================================

  const togglePanel = (p: ActivePanel) => setActivePanel(activePanel === p ? null : p);

  const handleCopyCode = () => {
    if (currentApp?.code) navigator.clipboard.writeText(currentApp.code);
  };

  const handleDownloadCode = () => {
    if (!currentApp?.code) return;
    const blob = new Blob([currentApp.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(currentApp.name || 'app').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayCode = streamingCode || currentApp?.code || '';

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="flex h-screen bg-[#0f0f17] text-white overflow-hidden">

      {/* ===== LEFT SIDEBAR ===== */}
      <nav className="w-16 bg-[#13131d] flex flex-col items-center py-4 gap-1.5 shrink-0 border-r border-white/5">
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/20">
          <BoltIcon />
        </div>
        <SidebarBtn icon="workspace" label="Workspace" active={activePanel === 'workspace'} onClick={() => togglePanel('workspace')} />
        <SidebarBtn icon="chat" label="AI Chat" active={activePanel === 'assistant'} onClick={() => togglePanel('assistant')} />
        <SidebarBtn icon="history" label="History" active={activePanel === 'history'} onClick={() => togglePanel('history')} />
        <SidebarBtn icon="deploy" label="Deploy" active={activePanel === 'deploy'} onClick={() => togglePanel('deploy')} />
        <SidebarBtn icon="video" label="Video AI" active={activePanel === 'video'} onClick={() => togglePanel('video')} />
        <div className="mt-auto flex flex-col items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-pulse" />
          {user && (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-xs font-bold">
              {(user.name || user.email)?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
        </div>
      </nav>

      {/* ===== SIDE PANEL ===== */}
      <div className={`shrink-0 bg-[#16161f] border-r border-white/5 transition-all duration-300 overflow-hidden ${activePanel ? 'w-80' : 'w-0'}`}>
        <div className="w-80 h-full flex flex-col">

          {/* WORKSPACE PANEL */}
          {activePanel === 'workspace' && (
            <div className="flex-1 flex flex-col">
              <PanelHeader title="Workspace" onClose={() => setActivePanel(null)} />
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {/* Prompt Input */}
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Describe your app
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="E.g. A modern dashboard with charts..."
                    className="w-full p-3 text-sm bg-[#1e1e2e] border border-white/10 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-gray-200 placeholder-gray-500 min-h-[120px] resize-none transition-all"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        handleGenerate(prompt, !currentApp);
                      }
                    }}
                  />
                  <button
                    onClick={() => handleGenerate(prompt, !currentApp)}
                    disabled={genState.isGenerating || !prompt.trim()}
                    className="w-full mt-2 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-500 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    {genState.isGenerating ? (
                      <><Spinner /> Generating...</>
                    ) : (
                      <><BoltIcon /> {currentApp ? 'Regenerate' : 'Generate App'}</>
                    )}
                  </button>
                  <p className="text-[10px] text-gray-500 mt-1.5 text-center">
                    {'\u2318'} + Enter to generate
                  </p>
                </div>

                {/* Quick Start Templates */}
                <div>
                  <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Quick Start</h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PRESET_TEMPLATES.map((t) => (
                      <button
                        key={t.name}
                        onClick={() => setPrompt(t.prompt)}
                        className="text-left px-3 py-2.5 text-xs text-gray-400 bg-[#1e1e2e] hover:bg-[#252535] hover:text-gray-200 rounded-lg border border-white/5 hover:border-indigo-500/30 transition-all"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Current App Info */}
                {currentApp && (
                  <div className="p-3 bg-[#1e1e2e] rounded-xl border border-white/5">
                    <h4 className="text-xs font-semibold text-gray-300 truncate">{currentApp.name}</h4>
                    <p className="text-[10px] text-gray-500 mt-1">{new Date(currentApp.timestamp).toLocaleString()}</p>
                    <p className="text-[10px] text-gray-500">{currentApp.code.length.toLocaleString()} chars</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI CHAT PANEL */}
          {activePanel === 'assistant' && (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              <PanelHeader title="AI Assistant" onClose={() => setActivePanel(null)} />
              {currentApp ? (
                <ChatBox
                  messages={currentApp.history}
                  onSendMessage={(t) => handleGenerate(t, false)}
                  isGenerating={genState.isGenerating}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center p-6 text-center">
                  <div>
                    <div className="text-4xl mb-3">{'\u{1F4AC}'}</div>
                    <p className="text-sm text-gray-400">Generate an app first, then chat to refine.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* HISTORY PANEL */}
          {activePanel === 'history' && (
            <div className="flex-1 flex flex-col">
              <PanelHeader title="History" onClose={() => setActivePanel(null)} />
              <div className="flex-1 overflow-y-auto p-4 space-y-1.5 custom-scrollbar">
                {history.length > 0 ? (
                  history.map((app) => (
                    <button
                      key={app.id}
                      onClick={() => setCurrentApp(app)}
                      className={`w-full text-left px-3 py-3 text-xs rounded-lg transition-all border ${
                        currentApp?.id === app.id
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                          : 'border-white/5 text-gray-400 hover:bg-[#1e1e2e] hover:text-gray-200'
                      }`}
                    >
                      <div className="font-medium truncate">{app.name}</div>
                      <div className="text-[10px] opacity-50 mt-1">
                        {new Date(app.timestamp).toLocaleString()}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-12 text-gray-500 text-xs">No history yet</div>
                )}
              </div>
            </div>
          )}

          {/* DEPLOY PANEL */}
          {activePanel === 'deploy' && (
            <div className="flex-1 flex flex-col">
              <PanelHeader title="Deploy to Subdomain" onClose={() => setActivePanel(null)} />
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {!currentApp ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-3">{'\u{1F680}'}</div>
                    <p className="text-sm text-gray-400">Generate an app first.</p>
                  </div>
                ) : (
                  <>
                    {/* Live URL badge */}
                    {deployState.deployedUrl && (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-xs font-semibold text-emerald-400">Live</span>
                        </div>
                        <a
                          href={deployState.deployedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-emerald-300 hover:text-emerald-200 underline break-all"
                        >
                          {deployState.deployedUrl}
                        </a>
                      </div>
                    )}

                    {/* Subdomain Input */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                        Choose Subdomain
                      </label>
                      <div className="flex items-center bg-[#1e1e2e] rounded-xl border border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500">
                        <input
                          type="text"
                          value={deployState.subdomain}
                          onChange={(e) => {
                            const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
                            setDeployState((p) => ({
                              ...p,
                              subdomain: v,
                              available: null,
                              deployedUrl: null,
                            }));
                          }}
                          onBlur={() => checkSubdomain(deployState.subdomain)}
                          placeholder="my-app"
                          className="flex-1 px-3 py-2.5 text-sm bg-transparent outline-none text-gray-200 placeholder-gray-500"
                        />
                        <span className="text-xs text-gray-500 pr-3 whitespace-nowrap">.onelastai.co</span>
                      </div>
                      {deployState.checking && (
                        <p className="text-[10px] text-gray-500 mt-1.5 animate-pulse">Checking...</p>
                      )}
                      {deployState.available === true && (
                        <p className="text-[10px] text-emerald-400 mt-1.5">{'\u2713'} Available!</p>
                      )}
                      {deployState.available === false && (
                        <p className="text-[10px] text-red-400 mt-1.5">
                          {'\u2717'} Taken.{deployState.suggestion ? ` Try: ${deployState.suggestion}` : ''}
                        </p>
                      )}
                    </div>

                    {/* Deploy Button */}
                    <button
                      onClick={handleDeploy}
                      disabled={deployState.deploying || !deployState.subdomain || deployState.available === false}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold rounded-xl hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                    >
                      {deployState.deploying ? (
                        <><Spinner /> Deploying...</>
                      ) : (
                        <><CloudUpIcon /> Deploy to {deployState.subdomain || '...'}.onelastai.co</>
                      )}
                    </button>
                    {deployState.error && (
                      <p className="text-xs text-red-400 p-2 bg-red-500/10 rounded-lg">{deployState.error}</p>
                    )}

                    {/* Download / Copy */}
                    <div className="pt-2 space-y-2 border-t border-white/5">
                      <button
                        onClick={handleDownloadCode}
                        className="w-full py-2 text-xs text-gray-400 hover:text-gray-200 bg-[#1e1e2e] rounded-lg hover:bg-[#252535] transition-all flex items-center justify-center gap-2"
                      >
                        <DownloadIcon /> Download HTML
                      </button>
                      <button
                        onClick={handleCopyCode}
                        className="w-full py-2 text-xs text-gray-400 hover:text-gray-200 bg-[#1e1e2e] rounded-lg hover:bg-[#252535] transition-all flex items-center justify-center gap-2"
                      >
                        <CopyIcon /> Copy Code
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* VIDEO PANEL */}
          {activePanel === 'video' && (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              <VideoGenerator isAuthenticated={!!user} hasValidPlan={hasValidPlan} />
            </div>
          )}
        </div>
      </div>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top Bar */}
        <header className="flex items-center justify-between px-4 py-2 bg-[#16161f] border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-bold">
              GenCraft <span className="text-indigo-400">Pro</span>
            </h1>

            {/* Model Selector */}
            <div className="relative" ref={modelSelectorRef}>
              <button
                onClick={() => setShowModelSelector(!showModelSelector)}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#1e1e2e] border border-white/10 rounded-lg text-xs font-medium text-gray-300 hover:border-indigo-500/30 transition-all"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {selectedModel.name}
                <ChevronIcon open={showModelSelector} />
              </button>
              {showModelSelector && (
                <div className="absolute top-full left-0 mt-1 w-60 bg-[#1e1e2e] border border-white/10 rounded-xl shadow-2xl shadow-black/50 z-50 p-1.5">
                  <p className="px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Models</p>
                  {MODELS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setSelectedModel(m); setShowModelSelector(false); }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-white/5 transition-all ${
                        selectedModel.id === m.id ? 'bg-indigo-500/10 ring-1 ring-indigo-500/30' : ''
                      }`}
                    >
                      <p className="text-xs font-semibold text-gray-200">{m.name}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">{m.description}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex bg-[#1e1e2e] p-0.5 rounded-lg border border-white/5">
              {(['preview', 'code', 'split'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setActiveView(v)}
                  className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                    activeView === v
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            {currentApp && (
              <button
                onClick={handleDownloadCode}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                title="Download"
              >
                <DownloadIcon />
              </button>
            )}
            <button
              onClick={() => setActivePanel('deploy')}
              className="px-4 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold rounded-lg hover:from-emerald-500 hover:to-teal-500 transition-all shadow-md shadow-emerald-500/20 active:scale-95"
            >
              DEPLOY
            </button>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 relative flex overflow-hidden">
          {/* Loading Overlay */}
          {genState.isGenerating && (
            <div className="absolute inset-0 z-50 bg-[#0f0f17]/90 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="max-w-sm w-full px-6 text-center">
                <div className="relative w-16 h-16 mx-auto mb-6">
                  <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-indigo-500" />
                  <div className="absolute inset-0 border-4 border-indigo-200/20 border-t-indigo-500 rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center text-2xl">{'\u26A1'}</div>
                </div>
                <p className="text-lg font-semibold text-gray-200 mb-1">
                  {genState.progressMessage || 'Building...'}
                </p>
                <p className="text-xs text-gray-500">{selectedModel.name}</p>
                {streamingCode && (
                  <div className="mt-4 p-3 bg-[#1e1e2e] rounded-lg border border-white/5 text-left max-h-32 overflow-hidden relative">
                    <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">
                      {streamingCode.slice(-400)}
                    </pre>
                    <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-[#1e1e2e]" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Content Views */}
          {activeView === 'split' ? (
            <div className="flex-1 flex">
              <div className="flex-1 border-r border-white/5">
                <Preview code={displayCode} />
              </div>
              <div className="flex-1">
                <CodeEditor code={displayCode} onCopy={handleCopyCode} />
              </div>
            </div>
          ) : activeView === 'code' ? (
            <div className="flex-1">
              <CodeEditor code={displayCode} onCopy={handleCopyCode} />
            </div>
          ) : (
            <div className="flex-1">
              <Preview code={displayCode} />
            </div>
          )}
        </main>

        {/* Status Bar */}
        <footer className="flex items-center justify-between px-4 py-1.5 bg-[#13131d] border-t border-white/5 text-[10px] text-gray-500 shrink-0">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${genState.isGenerating ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-400'}`} />
              {genState.isGenerating ? 'GENERATING' : 'READY'}
            </span>
            {currentApp && <span>{currentApp.code.length.toLocaleString()} chars</span>}
          </div>
          <span>GenCraft Pro &bull; AWS EC2</span>
        </footer>
      </div>

      {/* Error Toast */}
      {genState.error && (
        <div className="fixed bottom-4 right-4 z-[100] max-w-sm p-4 bg-[#1e1e2e] border border-red-500/20 rounded-xl shadow-2xl shadow-black/50">
          <div className="flex gap-3 items-start">
            <div className="p-1.5 bg-red-500/10 text-red-400 rounded-lg shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-200">Error</p>
              <p className="text-xs text-gray-400 mt-1 break-words">{genState.error}</p>
            </div>
            <button
              onClick={() => setGenState((s) => ({ ...s, error: null }))}
              className="text-gray-500 hover:text-gray-300 shrink-0"
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
