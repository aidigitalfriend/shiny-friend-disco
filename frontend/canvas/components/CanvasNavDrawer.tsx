import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';

const API_BASE = '/api';

// Usage tracking - no-op since the backend logs all usage to the UsageLog table automatically.
export const trackCanvasUsage = (_record: {
  type: 'generation' | 'edit' | 'chat';
  model: string;
  provider: string;
  credits: number;
  description: string;
}) => {
  return { id: Date.now().toString(), ..._record, timestamp: Date.now(), app: 'canvas' as const };
};

// Track project - no-op, projects are persisted in the DB via workspace routes
export const trackCanvasProject = (_project: { name: string; creditsUsed: number }) => {
  return { id: 'p' + Date.now(), ..._project, type: 'canvas' as const, createdAt: Date.now(), lastModified: Date.now(), status: 'active' as const };
};

interface UsageRecord {
  id: string;
  type: 'generation' | 'edit' | 'api_call' | 'chat';
  model: string;
  provider: string;
  credits: number;
  timestamp: number;
  description: string;
  app: 'canvas' | 'main';
}

interface ProjectRecord {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  status: string;
}

interface ModelUsage {
  model: string;
  provider: string;
  requests: number;
  color: string;
}

interface DailyActivity {
  day: string;
  date: string;
  generations: number;
  edits: number;
  chats: number;
  total: number;
}

interface UserProfile {
  id: string;
  email: string;
  name: string;
}

interface CanvasNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (action: string) => void;
  isDarkMode: boolean;
}

const PROVIDER_COLORS: Record<string, { icon: string; color: string }> = {
  openai: { icon: '🤖', color: '#10b981' },
  anthropic: { icon: '🧠', color: '#ec4899' },
  gemini: { icon: '✨', color: '#3b82f6' },
  groq: { icon: '⚡', color: '#f59e0b' },
  mistral: { icon: '🌊', color: '#8b5cf6' },
  cerebras: { icon: '🚀', color: '#ef4444' },
  cohere: { icon: '🔗', color: '#06b6d4' },
  xai: { icon: '🔬', color: '#f97316' },
};

const TYPE_COLORS: Record<string, string> = {
  generation: '#22d3ee',
  edit: '#a78bfa',
  chat: '#34d399',
  api_call: '#fbbf24',
};

type DashboardTab = 'overview' | 'analytics' | 'history' | 'usage' | 'subscription';

const CanvasNavDrawer: React.FC<CanvasNavDrawerProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [usageHistory, setUsageHistory] = useState<UsageRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchUserProfile();
      fetchUsageHistory();
      fetchProjects();
    }
  }, [isOpen]);

  const fetchUserProfile = async () => {
    setIsLoading(true);
    try {
      const res = await fetchWithCredentials(`${API_BASE}/auth/me`);
      if (res.status === 401 || res.status === 403) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }
      const data = await res.json();
      if (data.success && data.user) {
        setUserProfile(data.user);
        setIsAuthenticated(true);
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUsageHistory = async () => {
    try {
      const res = await fetchWithCredentials(`${API_BASE}/billing/usage`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.usage) setUsageHistory(data.usage);
      }
    } catch { /* noop */ }
  };

  const fetchProjects = async () => {
    try {
      const res = await fetchWithCredentials(`${API_BASE}/workspace/projects?limit=50&sourceApp=canvas-build`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.projects) setProjects(data.projects);
      }
    } catch { /* noop */ }
  };

  const totalRequests = usageHistory.length;
  const todayRequests = usageHistory.filter(u => Date.now() - u.timestamp < 86400000).length;
  const weekRequests = usageHistory.filter(u => Date.now() - u.timestamp < 7 * 86400000).length;
  const generationCount = usageHistory.filter(u => u.type === 'generation').length;
  const editCount = usageHistory.filter(u => u.type === 'edit').length;
  const chatCount = usageHistory.filter(u => u.type === 'chat').length;
  const apiCallCount = usageHistory.filter(u => u.type === 'api_call').length;

  const providerBreakdown = Object.entries(
    usageHistory.reduce((acc, u) => {
      const key = (u.provider || 'unknown').toLowerCase();
      if (!acc[key]) acc[key] = 0;
      acc[key]++;
      return acc;
    }, {} as Record<string, number>)
  ).map(([provider, requests]) => ({
    provider, requests,
    ...(PROVIDER_COLORS[provider] || { icon: '?', color: '#6b7280' }),
  })).sort((a, b) => b.requests - a.requests);

  const modelBreakdown: ModelUsage[] = Object.entries(
    usageHistory.reduce((acc, u) => {
      if (!acc[u.model]) acc[u.model] = { requests: 0, provider: u.provider };
      acc[u.model].requests++;
      return acc;
    }, {} as Record<string, { requests: number; provider: string }>)
  ).map(([model, data]) => ({
    model, provider: data.provider, requests: data.requests,
    color: PROVIDER_COLORS[(data.provider || '').toLowerCase()]?.color || '#6b7280',
  })).sort((a, b) => b.requests - a.requests);

  const getLast7Days = (): DailyActivity[] => {
    const days: DailyActivity[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const dayEnd = dayStart + 86400000 - 1;
      const recs = usageHistory.filter(u => u.timestamp >= dayStart && u.timestamp <= dayEnd);
      days.push({
        day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(dayStart).getDay()],
        date: new Date(dayStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        generations: recs.filter(u => u.type === 'generation').length,
        edits: recs.filter(u => u.type === 'edit').length,
        chats: recs.filter(u => u.type === 'chat' || u.type === 'api_call').length,
        total: recs.length,
      });
    }
    return days;
  };
  const last7Days = getLast7Days();
  const maxDaily = Math.max(...last7Days.map(d => d.total), 1);
  const pct = (v: number, t: number) => t > 0 ? (v / t) * 100 : 0;

  const typeIcon = (type: string) => {
    const m: Record<string,string> = { generation: '🚀', edit: '✏️', api_call: '⚡', chat: '💬' };
    return m[type] || '📊';
  };

  const fmtTime = (ts: number) => {
    const h = Math.floor((Date.now() - ts) / 3600000);
    const d = Math.floor((Date.now() - ts) / 86400000);
    if (h < 1) return 'Just now';
    if (h < 24) return `${h}h ago`;
    if (d < 7) return `${d}d ago`;
    return new Date(ts).toLocaleDateString();
  };

  const fmtDate = (s: string) => {
    const d = Math.floor((Date.now() - new Date(s).getTime()) / 86400000);
    if (d < 1) return 'Today';
    if (d < 7) return `${d}d ago`;
    return new Date(s).toLocaleDateString();
  };

  return (
    <div className={`fixed inset-0 bg-[#050505]/98 backdrop-blur-3xl z-[200] transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] flex flex-col ${isOpen ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-5">
        <div className="w-full h-full bg-[linear-gradient(rgba(34,211,238,0.1)_1px,transparent_1px)] bg-[length:100%_4px] animate-pulse" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between p-4 sm:p-6 relative z-10 border-b border-gray-800/50">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 rounded-xl border border-cyan-500/30 shadow-[0_0_30px_rgba(34,211,238,0.2)]">
            <span className="text-2xl sm:text-3xl">📊</span>
          </div>
          <div>
            <h3 className="text-cyan-400 font-bold text-lg sm:text-2xl tracking-[0.15em] font-mono leading-none">CANVAS_DASHBOARD</h3>
            <p className="text-[9px] sm:text-xs text-cyan-600/60 uppercase font-mono tracking-[0.2em] mt-1 font-bold flex items-center gap-2 sm:gap-4">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {userProfile?.name || 'ACTIVE'}
              </span>
              <span className="text-gray-800">|</span>
              PLAN: <span className="text-cyan-400">SUBSCRIPTION</span>
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-black/40 border border-gray-800/50 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-emerald-400 text-xs font-bold">🎨 Canvas Build</span>
          </div>
          <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-cyan-900/30 to-emerald-900/30 border border-cyan-500/30 rounded-lg">
            <span className="text-xl">📈</span>
            <div>
              <div className="text-[8px] text-cyan-400/60 uppercase tracking-widest font-bold">Requests</div>
              <div className="text-lg font-black text-cyan-400">{isLoading ? <span className="animate-pulse">...</span> : totalRequests.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 sm:px-6 py-3 border-b border-gray-800/50 relative z-10 overflow-x-auto">
        <div className="flex gap-1 sm:gap-2 min-w-max">
          {[
            { id: 'overview', label: 'Overview', icon: '📈' },
            { id: 'analytics', label: 'Analytics', icon: '📊' },
            { id: 'history', label: 'Projects', icon: '📁' },
            { id: 'usage', label: 'Activity', icon: '⚡' },
            { id: 'subscription', label: 'Subscription', icon: '✨' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as DashboardTab)}
              className={`group relative px-3 sm:px-5 py-2 sm:py-3 rounded-lg transition-all flex items-center gap-2 border ${activeTab === tab.id ? 'bg-cyan-500/10 border-cyan-500/40 shadow-[0_0_20px_rgba(34,211,238,0.15)]' : 'border-transparent hover:border-cyan-500/30 hover:bg-cyan-500/5'}`}>
              <span className={`text-lg sm:text-xl transition-transform ${activeTab === tab.id ? 'scale-110' : 'group-hover:scale-105'}`}>{tab.icon}</span>
              <div className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${activeTab === tab.id ? 'text-cyan-400' : 'text-gray-400 group-hover:text-cyan-400'} transition-colors`}>{tab.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-6 py-4 sm:py-6 relative z-10">

        {/* Sign-in prompt */}
        {isAuthenticated === false && (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-20 h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6"><span className="text-4xl">🎨</span></div>
            <h3 className="text-xl font-bold text-white mb-2">Welcome to Canvas Build</h3>
            <p className="text-sm text-gray-400 text-center mb-8 max-w-md">Sign in to access your dashboard, track usage, manage projects, and view analytics.</p>
            <div className="flex gap-3 mb-8">
              <a href="https://onelastai.co/sign-in" className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm rounded-lg transition-all">Sign In</a>
              <a href="https://onelastai.co/sign-up" className="px-6 py-3 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold text-sm rounded-lg transition-all">Create Account</a>
            </div>
          </div>
        )}

        {/* OVERVIEW */}
        {isAuthenticated !== false && activeTab === 'overview' && (
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            <div className="p-4 rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-900/20 to-emerald-900/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🎨</span>
                  <span className="text-sm font-bold text-white">Canvas Build</span>
                  {userProfile && <span className="text-xs text-gray-500 ml-2">({userProfile.email})</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-emerald-400 font-bold uppercase">Active</span>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div><div className="text-2xl font-black text-cyan-400">{totalRequests}</div><div className="text-[10px] text-gray-500">total requests</div></div>
                <div className="text-center"><div className="text-lg font-bold text-white">{projects.length}</div><div className="text-[10px] text-gray-500">projects</div></div>
                <div className="text-center"><div className="text-lg font-bold text-emerald-400">{generationCount}</div><div className="text-[10px] text-gray-500">generations</div></div>
                <div className="text-right"><div className="text-lg font-bold text-purple-400">{modelBreakdown.length}</div><div className="text-[10px] text-gray-500">models used</div></div>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { icon: '📅', label: 'Today', value: todayRequests, sub: 'requests' },
                { icon: '📆', label: 'This Week', value: weekRequests, sub: 'requests' },
                { icon: '🚀', label: 'Generations', value: generationCount, sub: 'apps built' },
                { icon: '💬', label: 'AI Chats', value: chatCount + apiCallCount, sub: 'conversations' },
              ].map(s => (
                <div key={s.label} className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/30 transition-all">
                  <div className="flex items-center gap-2 mb-2"><span className="text-xl">{s.icon}</span><span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">{s.label}</span></div>
                  <div className="text-2xl font-black text-white">{s.value}</div>
                  <div className="text-[10px] text-gray-600">{s.sub}</div>
                </div>
              ))}
            </div>

            {/* 7-Day Chart */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>📊</span> 7-Day Activity</h4>
              <div className="flex items-end justify-between gap-2 h-32">
                {last7Days.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                    <div className="w-full flex flex-col items-center justify-end h-24 gap-0.5">
                      <div className="w-full rounded-t transition-all" style={{ height: `${(day.generations / maxDaily) * 100}%`, minHeight: day.generations > 0 ? '3px' : '0', backgroundColor: TYPE_COLORS.generation }} />
                      <div className="w-full transition-all" style={{ height: `${(day.edits / maxDaily) * 100}%`, minHeight: day.edits > 0 ? '3px' : '0', backgroundColor: TYPE_COLORS.edit }} />
                      <div className="w-full rounded-b transition-all" style={{ height: `${(day.chats / maxDaily) * 100}%`, minHeight: day.chats > 0 ? '3px' : '0', backgroundColor: TYPE_COLORS.chat }} />
                    </div>
                    <div className="text-[9px] text-gray-500 font-bold">{day.day}</div>
                    <div className="text-[8px] text-gray-600">{day.total}</div>
                    <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-gray-900 border border-gray-700 rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      <div className="text-[9px] text-cyan-400">Builds: {day.generations}</div>
                      <div className="text-[9px] text-purple-400">Edits: {day.edits}</div>
                      <div className="text-[9px] text-emerald-400">Chats: {day.chats}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-gray-800/50">
                {[{ label: 'Generations', color: TYPE_COLORS.generation }, { label: 'Edits', color: TYPE_COLORS.edit }, { label: 'Chats', color: TYPE_COLORS.chat }].map(l => (
                  <div key={l.label} className="flex items-center gap-1.5"><div className="w-3 h-3 rounded" style={{ backgroundColor: l.color }} /><span className="text-[10px] text-gray-500">{l.label}</span></div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>⚡</span> Recent Activity</h4>
              {usageHistory.length === 0 ? (
                <div className="text-center py-8"><span className="text-4xl mb-3 block">🎨</span><p className="text-gray-500 text-sm">No activity yet</p><p className="text-gray-600 text-xs mt-1">Start building apps to see your usage here</p></div>
              ) : (
                <div className="space-y-2">
                  {usageHistory.slice(0, 5).map(r => (
                    <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg bg-black/30 border border-gray-800/50 hover:border-cyan-500/20 transition-all">
                      <span className="text-lg">{typeIcon(r.type)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-300 truncate">{r.description}</div>
                        <div className="text-[10px] text-gray-600">{r.model} &middot; {(r.provider || '').toLowerCase()} &middot; {fmtTime(r.timestamp)}</div>
                      </div>
                      <span className="text-[10px] px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-bold uppercase">{r.type.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {isAuthenticated !== false && activeTab === 'analytics' && (
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Type Distribution */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>🎯</span> Request Type Distribution</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { type: 'generation', label: 'Generations', icon: '🚀', count: generationCount },
                  { type: 'edit', label: 'Edits', icon: '✏️', count: editCount },
                  { type: 'chat', label: 'Chats', icon: '💬', count: chatCount },
                  { type: 'api_call', label: 'API Calls', icon: '⚡', count: apiCallCount },
                ].map(t => (
                  <div key={t.type} className="p-4 rounded-lg bg-black/40 border border-gray-800/50 hover:border-cyan-500/30 transition-all">
                    <span className="text-2xl mb-2 block">{t.icon}</span>
                    <div className="text-2xl font-black text-white">{t.count}</div>
                    <div className="text-[10px] text-gray-500 mb-2">{t.label}</div>
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct(t.count, totalRequests)}%`, backgroundColor: TYPE_COLORS[t.type] }} />
                    </div>
                    <div className="text-[9px] text-gray-600 mt-1">{pct(t.count, totalRequests).toFixed(0)}% of total</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Provider Usage */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>🤖</span> AI Provider Usage</h4>
              {providerBreakdown.length === 0 ? (
                <div className="text-center py-6 text-gray-600 text-sm">No provider usage data yet</div>
              ) : (
                <div className="space-y-3">
                  {providerBreakdown.map(p => (
                    <div key={p.provider}>
                      <div className="flex justify-between mb-1">
                        <div className="flex items-center gap-2"><span className="text-lg">{p.icon}</span><span className="text-xs font-bold text-gray-300 capitalize">{p.provider}</span></div>
                        <span className="text-xs text-gray-500">{p.requests} requests ({pct(p.requests, totalRequests).toFixed(0)}%)</span>
                      </div>
                      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct(p.requests, totalRequests)}%`, backgroundColor: p.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Model Breakdown + Pie */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>🧠</span> Model Usage Breakdown</h4>
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  {modelBreakdown.slice(0, 8).map(m => (
                    <div key={m.model}>
                      <div className="flex justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: m.color }} />
                          <span className="text-xs font-bold text-gray-300">{m.model}</span>
                          <span className="text-[9px] text-gray-600 px-1.5 py-0.5 bg-gray-800 rounded capitalize">{m.provider}</span>
                        </div>
                        <span className="text-xs text-gray-500">{m.requests} ({pct(m.requests, totalRequests).toFixed(0)}%)</span>
                      </div>
                      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct(m.requests, totalRequests)}%`, backgroundColor: m.color }} />
                      </div>
                    </div>
                  ))}
                  {modelBreakdown.length === 0 && <div className="text-center py-6 text-gray-600 text-sm">No model data yet</div>}
                </div>
                <div className="flex flex-col items-center justify-center">
                  {modelBreakdown.length > 0 ? (
                    <>
                      <div className="relative w-48 h-48">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          {(() => { let cum = 0; return modelBreakdown.slice(0,8).map(m => { const p = pct(m.requests, totalRequests); const da = `${p} ${100-p}`; const off = -cum; cum += p; return <circle key={m.model} cx="50" cy="50" r="40" fill="transparent" stroke={m.color} strokeWidth="20" strokeDasharray={da} strokeDashoffset={off} className="transition-all duration-500" />; }); })()}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-2xl font-black text-white">{totalRequests}</div><div className="text-[10px] text-gray-500">Total Requests</div></div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-4">
                        {modelBreakdown.slice(0,6).map(m => (
                          <div key={m.model} className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} /><span className="text-[9px] text-gray-500 truncate">{m.model}</span></div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12"><span className="text-5xl block mb-3">📊</span><p className="text-gray-600 text-sm">Charts appear after your first build</p></div>
                  )}
                </div>
              </div>
            </div>

            {/* 7-Day Trend */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2"><span>📈</span> 7-Day Usage Trend</h4>
              <div className="flex items-end justify-between gap-1 sm:gap-2 h-40">
                {last7Days.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex flex-col items-center justify-end h-32 relative group">
                      <div className="w-full flex flex-col justify-end h-full">
                        <div className="w-full rounded-t-sm transition-all" style={{ height: `${(day.generations / maxDaily) * 100}%`, minHeight: day.generations > 0 ? '2px' : '0', backgroundColor: TYPE_COLORS.generation + 'cc' }} />
                        <div className="w-full transition-all" style={{ height: `${(day.edits / maxDaily) * 100}%`, minHeight: day.edits > 0 ? '2px' : '0', backgroundColor: TYPE_COLORS.edit + 'cc' }} />
                        <div className="w-full rounded-b-sm transition-all" style={{ height: `${(day.chats / maxDaily) * 100}%`, minHeight: day.chats > 0 ? '2px' : '0', backgroundColor: TYPE_COLORS.chat + 'cc' }} />
                      </div>
                      <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-gray-900 border border-gray-700 rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                        <div className="text-[9px] text-cyan-400">Builds: {day.generations}</div>
                        <div className="text-[9px] text-purple-400">Edits: {day.edits}</div>
                        <div className="text-[9px] text-emerald-400">Chats: {day.chats}</div>
                      </div>
                    </div>
                    <div className="text-center"><div className="text-[10px] text-gray-400 font-bold">{day.day}</div><div className="text-[9px] text-gray-600">{day.date}</div></div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-gray-800/50">
                {[{ label: 'Generations', color: TYPE_COLORS.generation }, { label: 'Edits', color: TYPE_COLORS.edit }, { label: 'Chats/API', color: TYPE_COLORS.chat }].map(l => (
                  <div key={l.label} className="flex items-center gap-2"><div className="w-4 h-3 rounded" style={{ backgroundColor: l.color }} /><span className="text-xs text-gray-400">{l.label}</span></div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {isAuthenticated !== false && activeTab === 'history' && (
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2"><span>📁</span> Your Projects</h4>
              <span className="text-[10px] text-gray-600">{projects.length} projects</span>
            </div>
            {projects.length === 0 ? (
              <div className="text-center py-12"><span className="text-5xl block mb-3">🚀</span><p className="text-gray-400 text-sm font-bold">No projects yet</p><p className="text-gray-600 text-xs mt-1">Generate your first app to see it here</p></div>
            ) : (
              <div className="space-y-3">
                {projects.map(p => (
                  <div key={p.id} className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30"><span className="text-2xl">🎨</span></div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-gray-300">{p.name}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-bold ${p.status === 'active' || !p.status ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'}`}>{p.status || 'active'}</span>
                        </div>
                        <div className="text-[10px] text-gray-600 mt-1 flex items-center gap-3">
                          <span>📅 Created: {fmtDate(p.createdAt)}</span>
                          <span>🔄 Modified: {fmtDate(p.updatedAt)}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-600 font-mono">{p.slug}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTIVITY LOG */}
        {isAuthenticated !== false && activeTab === 'usage' && (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2"><span>📋</span> Request Activity Log</h4>
              <span className="text-[10px] text-gray-600">{usageHistory.length} requests</span>
            </div>
            {usageHistory.length === 0 ? (
              <div className="text-center py-12"><span className="text-5xl block mb-3">⚡</span><p className="text-gray-400 text-sm font-bold">No activity yet</p><p className="text-gray-600 text-xs mt-1">Your AI requests will appear here</p></div>
            ) : (
              <div className="space-y-2">
                {usageHistory.map(r => (
                  <div key={r.id} className="p-3 sm:p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{typeIcon(r.type)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-300">{r.description}</div>
                        <div className="text-[10px] text-gray-600 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1 px-1.5 py-0.5 bg-gray-800 rounded capitalize">{PROVIDER_COLORS[(r.provider || '').toLowerCase()]?.icon || '🤖'} {r.model}</span>
                          <span>🕐 {fmtTime(r.timestamp)}</span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-1 rounded-lg border font-bold uppercase" style={{
                        borderColor: TYPE_COLORS[r.type] ? TYPE_COLORS[r.type] + '50' : '#374151',
                        color: TYPE_COLORS[r.type] || '#9ca3af',
                        backgroundColor: TYPE_COLORS[r.type] ? TYPE_COLORS[r.type] + '15' : 'transparent',
                      }}>{r.type.replace('_', ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUBSCRIPTION */}
        {isAuthenticated !== false && activeTab === 'subscription' && (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            <div className="p-5 sm:p-6 rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-900/20 to-emerald-900/20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">✨</span>
                  <div><h4 className="text-lg font-bold text-white">Canvas Build Subscription</h4><p className="text-[10px] text-gray-500 uppercase tracking-widest">Included with your One Last AI plan</p></div>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-emerald-400 uppercase">Active</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[{ l: 'AI Models', v: '7+ Providers' },{ l: 'Builds', v: 'Unlimited' },{ l: 'Projects', v: 'Unlimited' }].map(c => (
                  <div key={c.l} className="p-3 rounded-lg bg-black/30 border border-gray-800/50"><div className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">{c.l}</div><div className="text-lg font-bold text-white">{c.v}</div></div>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4">What's Included</h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { icon: '🚀', title: 'App Generation', desc: 'Build full apps from prompts with AI' },
                  { icon: '✏️', title: 'AI Edits', desc: 'Iterate and refine with AI assistance' },
                  { icon: '💬', title: 'AI Chat', desc: 'Chat with AI about your code and projects' },
                  { icon: '🎨', title: 'Live Preview', desc: 'Real-time preview of your generated apps' },
                  { icon: '📦', title: 'Project Management', desc: 'Save, organize, and manage all your builds' },
                  { icon: '🌐', title: 'Deploy & Host', desc: 'Deploy your apps with one click' },
                  { icon: '🧠', title: '7+ AI Providers', desc: 'OpenAI, Anthropic, Gemini, Groq, and more' },
                  { icon: '📊', title: 'Usage Analytics', desc: 'Track your builds, edits, and AI usage' },
                ].map(f => (
                  <div key={f.title} className="flex items-start gap-3 p-3 rounded-lg bg-black/30 border border-gray-800/50 hover:border-cyan-500/20 transition-all">
                    <span className="text-xl mt-0.5">{f.icon}</span>
                    <div><div className="text-sm font-bold text-gray-300">{f.title}</div><div className="text-[10px] text-gray-600 mt-0.5">{f.desc}</div></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4">Manage Subscription</h4>
              <div className="flex flex-col sm:flex-row gap-3">
                <a href="https://onelastai.co/dashboard/overview" className="flex-1 p-4 rounded-xl border border-cyan-500/30 hover:border-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/10 transition-all flex items-center gap-3">
                  <span className="text-2xl">📋</span>
                  <div><div className="text-sm font-bold text-cyan-400">Go to Dashboard</div><div className="text-[10px] text-gray-600">Manage plan, billing & account</div></div>
                </a>
                <a href="https://onelastai.co/overview" className="flex-1 p-4 rounded-xl border border-gray-800/50 hover:border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all flex items-center gap-3">
                  <span className="text-2xl">🚀</span>
                  <div><div className="text-sm font-bold text-emerald-400">View Plans</div><div className="text-[10px] text-gray-600">Compare plans & upgrade</div></div>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 sm:p-4 bg-[#080808]/80 border-t border-gray-800/50 flex justify-between items-center relative z-10">
        <div className="hidden sm:flex items-center gap-2 text-[9px] text-gray-600">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> 🎨 Canvas Build
        </div>
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="px-4 py-2 bg-gradient-to-r from-cyan-600/20 to-emerald-600/20 hover:from-cyan-600/40 hover:to-emerald-600/40 border border-cyan-500/50 hover:border-cyan-400 rounded-lg flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-all group">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            <span className="text-xs font-bold uppercase tracking-wider">Back</span>
          </button>
          <button onClick={() => { window.location.href = 'https://onelastai.co/'; }} className="px-4 py-2 bg-gradient-to-r from-red-600/20 to-orange-600/20 hover:from-red-600/40 hover:to-orange-600/40 border border-red-500/50 hover:border-red-400 rounded-lg flex items-center gap-2 text-red-400 hover:text-red-300 transition-all group">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            <span className="text-xs font-bold uppercase tracking-wider">Exit</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(34, 211, 238, 0.2); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(34, 211, 238, 0.4); }
      `}</style>
    </div>
  );
};

export default CanvasNavDrawer;
