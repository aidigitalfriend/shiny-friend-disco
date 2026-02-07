import React, { useState, useEffect, useCallback } from 'react';
import {
  GeneratedApp,
  GenerationState,
  ChatMessage,
  ModelOption,
} from './types';
import ChatPanel from './components/ChatPanel';
import PreviewPanel from './components/PreviewPanel';
import { DeployState } from './components/DeployDrawer';
import { BuilderMode } from './components/BuilderMode';

// ============================================
// CONSTANTS
// ============================================

const MODELS: ModelOption[] = [
  { id: 'auto', name: 'Master Coder', provider: 'mistral', description: 'Code specialist (Primary)' },
  { id: 'auto', name: 'Code Expert Pro', provider: 'anthropic', description: 'Best for complex apps' },
  { id: 'auto', name: 'Creative Studio', provider: 'xai', description: 'Strong reasoning' },
  { id: 'auto', name: 'Vision Master', provider: 'openai', description: 'Multimodal power' },
  { id: 'auto', name: 'Ultra Fast', provider: 'groq', description: 'Lightning fast' },
];

interface User { id: string; email: string; name?: string; }

type AppMode = 'quick' | 'builder';

// ============================================
// MAIN APP SHELL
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
  const [selectedModel, setSelectedModel] = useState<ModelOption>(MODELS[0]);
  const [appMode, setAppMode] = useState<AppMode>('quick');

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [hasValidPlan, setHasValidPlan] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Deploy state
  const [deploy, setDeploy] = useState<DeployState>({
    subdomain: '', checking: false, available: null,
    suggestion: '', deploying: false, deployedUrl: null, error: null,
  });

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
              setHasValidPlan(sd.subscriptions.some((s: any) =>
                (s.agentId === 'gencraft-pro' || s.plan === 'weekly' || s.plan === 'monthly' || s.plan === 'yearly')
              ));
            }
          } catch {
            setHasValidPlan(false);
          }
        }
      } catch {}
      setAuthChecked(true);
    })();
  }, []);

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
                  const text = p.chunk || p.content;
                  if (text) { acc += text; setStreamingCode(acc); }
                  if (p.error) throw new Error(p.error);
                  if (p.done) continue;
                } catch {
                  // Only accumulate if it looks like actual content, not JSON errors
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
    const aiMsg: ChatMessage = { role: 'model', text: getSuccessMessage(isInitial), timestamp: Date.now() };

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

  function getSuccessMessage(isInitial: boolean): string {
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

  const handleNewSession = () => {
    setCurrentApp(null);
    setStreamingCode('');
    setChatInput('');
    setShowHistory(false);
    setActiveView('preview');
    setGenState({ isGenerating: false, error: null, progressMessage: '' });
  };

  const handleDeleteHistory = (appId: string) => {
    const updated = history.filter(a => a.id !== appId);
    saveHistory(updated);
    if (currentApp?.id === appId) {
      setCurrentApp(null);
      setStreamingCode('');
    }
  };

  const handleShare = async () => {
    if (!currentApp?.code) return;
    // If deployed, copy deployed URL
    if (deploy.deployedUrl) {
      await navigator.clipboard.writeText(deploy.deployedUrl);
      return;
    }
    // Otherwise copy a data-URI encoded share (basic)
    const encoded = btoa(unescape(encodeURIComponent(currentApp.code)));
    const shareUrl = `${window.location.origin}/canvas-app/?shared=${encoded.slice(0, 100)}`;
    await navigator.clipboard.writeText(deploy.deployedUrl || shareUrl);
  };

  const displayCode = streamingCode || currentApp?.code || '';
  const hasApp = !!(currentApp && currentApp.code);

  // ============================================
  // RENDER
  // ============================================

  // Builder Mode — full-screen multi-file editor
  if (appMode === 'builder') {
    return (
      <div className="flex h-screen bg-[#0a0a12] text-white overflow-hidden">
        <BuilderMode
          user={user || undefined}
          onBack={() => setAppMode('quick')}
          onPreview={(code) => {
            // Switch back to quick mode with the preview code loaded
            setCurrentApp({
              id: Date.now().toString(),
              name: 'Builder Preview',
              code,
              prompt: 'Builder project preview',
              timestamp: Date.now(),
              history: [],
            });
            setAppMode('quick');
            setActiveView('preview');
          }}
        />
      </div>
    );
  }

  // Quick Generate Mode — chat + preview (default)
  return (
    <div className="flex h-screen bg-[#0a0a12] text-white overflow-hidden">
      {/* Left: Chat Panel */}
      <ChatPanel
        user={user}
        hasValidPlan={hasValidPlan}
        authChecked={authChecked}
        currentApp={currentApp}
        genState={genState}
        streamingCode={streamingCode}
        chatInput={chatInput}
        onChatInputChange={setChatInput}
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        models={MODELS}
        selectedModel={selectedModel}
        onModelSelect={setSelectedModel}
        history={history}
        showHistory={showHistory}
        onToggleHistory={() => { setShowHistory(!showHistory); setShowDeploy(false); }}
        onSelectHistory={(app) => { setCurrentApp(app); setShowHistory(false); }}
        onStarterClick={setChatInput}
        onDismissError={() => setGenState(s => ({ ...s, error: null }))}
        onNewSession={handleNewSession}
        onDeleteHistory={handleDeleteHistory}
      >
        {/* Mode toggle injected into ChatPanel bottom */}
        {user && hasValidPlan && (
          <button
            onClick={() => setAppMode('builder')}
            className="w-full mt-2 px-4 py-2.5 rounded-xl text-sm font-medium
              bg-gradient-to-r from-violet-600/20 to-purple-600/20
              border border-violet-500/20 text-violet-300
              hover:from-violet-600/30 hover:to-purple-600/30 hover:text-violet-200
              flex items-center justify-center gap-2 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            Open Builder Mode
          </button>
        )}
      </ChatPanel>

      {/* Right: Preview Panel */}
      <PreviewPanel
        activeView={activeView}
        onViewChange={setActiveView}
        displayCode={displayCode}
        hasApp={hasApp}
        onCopy={handleCopy}
        onDownload={handleDownload}
        onShare={handleShare}
        showDeploy={showDeploy}
        onToggleDeploy={() => { setShowDeploy(!showDeploy); setShowHistory(false); }}
        deploy={deploy}
        onSubdomainChange={(v) => setDeploy(p => ({ ...p, subdomain: v, available: null, deployedUrl: null, error: null }))}
        onCheckSubdomain={checkSubdomain}
        onDeploy={handleDeploy}
        isGenerating={genState.isGenerating}
        codeLength={currentApp?.code?.length || 0}
        modelName={selectedModel.name}
      />
    </div>
  );
};

export default App;
