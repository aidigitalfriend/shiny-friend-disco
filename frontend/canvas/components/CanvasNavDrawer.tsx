
import React, { useState, useEffect } from 'react';
import { fetchWithCredentials } from '../fetchUtil';

const API_BASE = '/api';

// Usage tracking - now a no-op since the backend logs all usage to the UsageLog table automatically.
// Kept as an exported function so callers (useGeneration.ts, useAgent.ts) don't break.
export const trackCanvasUsage = (_record: {
  type: 'generation' | 'edit' | 'chat';
  model: string;
  provider: string;
  credits: number;
  description: string;
}) => {
  // No-op: backend records all usage in UsageLog via aiService.deductCredits()
  return { id: Date.now().toString(), ..._record, timestamp: Date.now(), app: 'canvas' as const };
};

// Track project - no-op, projects are persisted in the DB via workspace routes
export const trackCanvasProject = (_project: { name: string; creditsUsed: number }) => {
  // No-op: projects are saved server-side via /api/workspace/projects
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

interface BillingRecord {
  id: string;
  amount: number;
  credits: number;
  status: 'completed' | 'pending' | 'failed';
  date: number;
  method: string;
}

interface ProjectHistory {
  id: string;
  name: string;
  type: 'canvas' | 'main';
  createdAt: number;
  lastModified: number;
  status: 'active' | 'archived' | 'deleted';
  creditsUsed: number;
}

interface ChatHistory {
  id: string;
  title: string;
  app: 'canvas' | 'main';
  model: string;
  provider: string;
  messages: number;
  timestamp: number;
  creditsUsed: number;
}

interface ModelUsage {
  model: string;
  provider: string;
  credits: number;
  calls: number;
  color: string;
}

interface DailyActivity {
  day: string;
  date: string;
  canvas: number;
  main: number;
  total: number;
}

interface CanvasNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (action: string) => void;
  isDarkMode: boolean;
}

// LLM Providers with their models
const LLM_PROVIDERS = {
  'Code Expert': {
    icon: '🧠',
    color: '#ec4899',
    models: ['Expert v4', 'Expert Pro']
  },
  'Smart Engine': {
    icon: '🤖',
    color: '#10b981',
    models: ['Smart v4', 'Smart Mini']
  },
  'Reasoning Engine': {
    icon: '⚡',
    color: '#f59e0b',
    models: ['Reasoning v3']
  },
  'Speed Engine': {
    icon: '🚀',
    color: '#8b5cf6',
    models: ['Speed 70B']
  }
};

const CREDIT_PACKAGES = [
  { credits: 50, price: 5.00, popular: false, savings: null },
  { credits: 250, price: 25.00, popular: false, savings: null },
  { credits: 1000, price: 100.00, popular: true, savings: null },
  { credits: 2500, price: 250.00, popular: false, savings: null },
  { credits: 5000, price: 500.00, popular: false, savings: null },
];

// Model colors for charts
const MODEL_COLORS: Record<string, string> = {
  'Expert v4': '#ec4899',
  'Expert Pro': '#db2777',
  'Smart v4': '#10b981',
  'Smart Mini': '#059669',
  'Reasoning v3': '#f59e0b',
  'Speed 70B': '#ef4444',
};

type DashboardTab = 'overview' | 'analytics' | 'history' | 'usage' | 'billing' | 'credits';

const CanvasNavDrawer: React.FC<CanvasNavDrawerProps> = ({ isOpen, onClose, onNavigate, isDarkMode }) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [historyTab, setHistoryTab] = useState<'projects' | 'chats'>('projects');
  const [creditBalance, setCreditBalance] = useState(0);
  const [isLoadingCredits, setIsLoadingCredits] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [usageHistory, setUsageHistory] = useState<UsageRecord[]>([]);
  const [billingHistory, setBillingHistory] = useState<BillingRecord[]>([]);
  const [projectHistory, setProjectHistory] = useState<ProjectHistory[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatHistory[]>([]);

  // Fetch real data on mount
  useEffect(() => {
    if (isOpen) {
      fetchCredits();
      fetchUsageHistory();
      fetchBillingHistory();
      loadLocalUsageData(); // Keep local for projects/chats
    }
  }, [isOpen]);

  const fetchCredits = async () => {
    setIsLoadingCredits(true);
    try {
      const res = await fetchWithCredentials(`${API_BASE}/billing/credits`, {
        credentials: 'include', // Send cookies for auth
      });
      if (res.status === 401 || res.status === 403) {
        setIsAuthenticated(false);
        setIsLoadingCredits(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        const raw = data.credits;
        const value = typeof raw === 'object' && raw !== null ? Number(raw.balance) : Number(raw);
        setCreditBalance(Number.isFinite(value) ? value : 0);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Failed to fetch credits:', error);
      setIsAuthenticated(false);
    } finally {
      setIsLoadingCredits(false);
    }
  };

  // Fetch REAL usage history from database
  const fetchUsageHistory = async () => {
    try {
      const res = await fetchWithCredentials(`${API_BASE}/billing/usage`, {
        credentials: 'include', // Send cookies for auth
      });
      const data = await res.json();
      if (data.success && data.usage) {
        setUsageHistory(data.usage);
      }
    } catch (error) {
      console.error('Failed to fetch usage history:', error);
    }
  };

  // Fetch REAL billing history from database  
  const fetchBillingHistory = async () => {
    try {
      const res = await fetchWithCredentials(`${API_BASE}/billing/billing-history`, {
        credentials: 'include', // Send cookies for auth
      });
      const data = await res.json();
      if (data.success && data.billing) {
        setBillingHistory(data.billing);
      }
    } catch (error) {
      console.error('Failed to fetch billing history:', error);
    }
  };

  const loadLocalUsageData = () => {
    // Projects and chats are now fetched from DB via usage/billing APIs
    // No more client-side dependency for usage data
  };

  // Calculate usage stats
  const totalUsedToday = usageHistory
    .filter(u => Date.now() - u.timestamp < 86400000)
    .reduce((sum, u) => sum + u.credits, 0);

  const totalUsedThisMonth = usageHistory.reduce((sum, u) => sum + u.credits, 0);

  // Calculate canvas and main app credits
  const canvasCredits = usageHistory
    .filter(u => u.app === 'canvas')
    .reduce((sum, u) => sum + u.credits, 0);

  const mainCredits = usageHistory
    .filter(u => u.app === 'main')
    .reduce((sum, u) => sum + u.credits, 0);

  // Safe percentage calculation to avoid division by zero
  const safePercent = (value: number, total: number) => total > 0 ? (value / total) * 100 : 0;

  // Provider usage breakdown
  const providerUsage = Object.entries(
    usageHistory.reduce((acc, u) => {
      if (!acc[u.provider]) {
        acc[u.provider] = { credits: 0, calls: 0 };
      }
      acc[u.provider].credits += u.credits;
      acc[u.provider].calls += 1;
      return acc;
    }, {} as Record<string, { credits: number; calls: number }>)
  ).map(([provider, data]) => ({
    provider,
    ...data,
    ...(LLM_PROVIDERS[provider as keyof typeof LLM_PROVIDERS] || { icon: '🤖', color: '#6b7280', models: [] })
  })).sort((a, b) => b.credits - a.credits);

  // Model usage breakdown
  const modelUsage: ModelUsage[] = Object.entries(
    usageHistory.reduce((acc, u) => {
      if (!acc[u.model]) {
        acc[u.model] = { credits: 0, calls: 0, provider: u.provider };
      }
      acc[u.model].credits += u.credits;
      acc[u.model].calls += 1;
      return acc;
    }, {} as Record<string, { credits: number; calls: number; provider: string }>)
  ).map(([model, data]) => ({
    model,
    provider: data.provider,
    credits: data.credits,
    calls: data.calls,
    color: MODEL_COLORS[model] || '#6b7280',
  })).sort((a, b) => b.credits - a.credits);

  // 7-day activity
  const getLast7Days = (): DailyActivity[] => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0)).getTime();
      const dayEnd = new Date(date.setHours(23, 59, 59, 999)).getTime();

      const canvasCreditsDay = usageHistory
        .filter(u => u.app === 'canvas' && u.timestamp >= dayStart && u.timestamp <= dayEnd)
        .reduce((sum, u) => sum + u.credits, 0);

      const mainCreditsDay = usageHistory
        .filter(u => u.app === 'main' && u.timestamp >= dayStart && u.timestamp <= dayEnd)
        .reduce((sum, u) => sum + u.credits, 0);

      days.push({
        day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(dayStart).getDay()],
        date: new Date(dayStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        canvas: canvasCreditsDay,
        main: mainCreditsDay,
        total: canvasCreditsDay + mainCreditsDay,
      });
    }
    return days;
  };

  const last7Days = getLast7Days();
  const maxDailyCredits = Math.max(...last7Days.map(d => d.total), 1);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'generation': return '🚀';
      case 'edit': return '✏️';
      case 'api_call': return '⚡';
      case 'chat': return '💬';
      default: return '📊';
    }
  };

  const getAppIcon = (app: string) => {
    return app === 'canvas' ? '🎨' : '🧠';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      case 'pending': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      case 'failed': return 'text-red-400 bg-red-500/10 border-red-500/30';
      default: return 'text-gray-400';
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const [purchaseLoading, setPurchaseLoading] = useState<number | null>(null);

  const handlePurchase = async (pkg: typeof CREDIT_PACKAGES[0]) => {
    setPurchaseLoading(pkg.credits);

    try {
      // Map credits to package ID
      const packageMap: Record<number, string> = {
        50: 'cs-50',
        100: 'cs-100',
        350: 'cs-350',
        600: 'cs-600',
        1500: 'cs-1500'
      };

      const res = await fetchWithCredentials(`${API_BASE}/billing/checkout/canvas-build`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          packageId: packageMap[pkg.credits]
        })
      });

      const data = await res.json();
      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to create checkout session');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to process checkout');
    } finally {
      setPurchaseLoading(null);
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-[#050505]/98 backdrop-blur-3xl z-[200] transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] flex flex-col ${isOpen ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}
    >
      {/* Decorative Scan Lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-5">
        <div className="w-full h-full bg-[linear-gradient(rgba(34,211,238,0.1)_1px,transparent_1px)] bg-[length:100%_4px] animate-pulse"></div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between p-4 sm:p-6 relative z-10 border-b border-gray-800/50">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 rounded-xl border border-cyan-500/30 shadow-[0_0_30px_rgba(34,211,238,0.2)]">
            <span className="text-2xl sm:text-3xl">📊</span>
          </div>
          <div>
            <h3 className="text-cyan-400 font-bold text-lg sm:text-2xl tracking-[0.15em] font-mono leading-none">
              CANVAS_DASHBOARD
            </h3>
            <p className="text-[9px] sm:text-xs text-cyan-600/60 uppercase font-mono tracking-[0.2em] mt-1 font-bold flex items-center gap-2 sm:gap-4">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                ACTIVE
              </span>
              <span className="text-gray-800">|</span>
              PLAN: <span className="text-cyan-400">PRO</span>
            </p>
          </div>
        </div>

        {/* Connected Apps + Credits */}
        <div className="hidden md:flex items-center gap-4">
          {/* Connected Apps */}
          <div className="flex items-center gap-2 px-4 py-2 bg-black/40 border border-gray-800/50 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-emerald-400 text-xs font-bold">🎨 Canvas Studio</span>
              </div>
            </div>
          </div>

          {/* Credit Balance */}
          <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-cyan-900/30 to-emerald-900/30 border border-cyan-500/30 rounded-lg">
            <span className="text-xl">🪙</span>
            <div>
              <div className="text-[8px] text-cyan-400/60 uppercase tracking-widest font-bold">Credits</div>
              <div className="text-lg font-black text-cyan-400">
                {isLoadingCredits ? (
                  <span className="animate-pulse">...</span>
                ) : (
                  (creditBalance ?? 0).toLocaleString()
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="px-4 sm:px-6 py-3 border-b border-gray-800/50 relative z-10 overflow-x-auto">
        <div className="flex gap-1 sm:gap-2 min-w-max">
          {[
            { id: 'overview', label: 'Overview', icon: '📈', desc: 'Summary' },
            { id: 'analytics', label: 'Analytics', icon: '📊', desc: 'Charts & Graphs' },
            { id: 'history', label: 'History', icon: '📁', desc: 'Projects & Chats' },
            { id: 'usage', label: 'Usage', icon: '⚡', desc: 'Logs' },
            { id: 'billing', label: 'Billing', icon: '💳', desc: 'Transactions' },
            { id: 'credits', label: 'Buy Credits', icon: '🪙', desc: 'Top Up' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as DashboardTab)}
              className={`group relative px-3 sm:px-5 py-2 sm:py-3 rounded-lg transition-all flex items-center gap-2 border ${activeTab === tab.id
                ? 'bg-cyan-500/10 border-cyan-500/40 shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                : 'border-transparent hover:border-cyan-500/30 hover:bg-cyan-500/5'
                }`}
            >
              <span className={`text-lg sm:text-xl transition-transform ${activeTab === tab.id ? 'scale-110' : 'group-hover:scale-105'}`}>{tab.icon}</span>
              <div className="text-left">
                <div className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${activeTab === tab.id ? 'text-cyan-400' : 'text-gray-400 group-hover:text-cyan-400'} transition-colors`}>
                  {tab.label}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-6 py-4 sm:py-6 relative z-10">
        {/* Sign-in prompt when not authenticated */}
        {isAuthenticated === false && (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="w-20 h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6">
              <span className="text-4xl">🎨</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Welcome to Canvas Studio</h3>
            <p className="text-sm text-gray-400 text-center mb-8 max-w-md">
              Sign in to access your dashboard, track usage, manage credits, and view analytics.
            </p>
            <div className="flex gap-3 mb-8">
              <a href="/signin" className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm rounded-lg transition-all">
                Sign In
              </a>
              <a href="/signup" className="px-6 py-3 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 font-bold text-sm rounded-lg transition-all">
                Create Account
              </a>
            </div>
            <div className="grid grid-cols-3 gap-4 max-w-sm">
              {[
                { icon: '🤖', label: 'AI Engines', desc: 'Multiple providers' },
                { icon: '📊', label: 'Real-time Analytics', desc: 'Track usage' },
                { icon: '🪙', label: 'Pay-as-you-go', desc: 'Flexible credits' },
              ].map(f => (
                <div key={f.label} className="flex flex-col items-center p-4 rounded-xl bg-white/5 border border-gray-800/50">
                  <span className="text-2xl mb-2">{f.icon}</span>
                  <span className="text-[10px] font-bold text-gray-300 text-center">{f.label}</span>
                  <span className="text-[9px] text-gray-600 text-center mt-0.5">{f.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {isAuthenticated !== false && activeTab === 'overview' && (
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Canvas Studio Status - Full Width */}
            <div className="p-4 rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-900/20 to-emerald-900/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🎨</span>
                  <span className="text-sm font-bold text-white">Canvas Studio</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase">Active</span>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-black text-cyan-400">{totalUsedThisMonth}</div>
                  <div className="text-[10px] text-gray-500">total credits used</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-white">{usageHistory.length}</div>
                  <div className="text-[10px] text-gray-500">requests</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-purple-400">{projectHistory.filter(p => p.status === 'active').length}</div>
                  <div className="text-[10px] text-gray-500">active projects</div>
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🪙</span>
                  <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Balance</span>
                </div>
                <div className="text-2xl font-black text-cyan-400">
                  {isLoadingCredits ? <span className="animate-pulse">...</span> : creditBalance}
                </div>
                <div className="mt-2 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full" style={{ width: `${Math.min((creditBalance / 500) * 100, 100)}%` }}></div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">📅</span>
                  <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Today</span>
                </div>
                <div className="text-2xl font-black text-white">{totalUsedToday}</div>
                <div className="text-[10px] text-gray-600">credits used</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🚀</span>
                  <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Generations</span>
                </div>
                <div className="text-2xl font-black text-white">{usageHistory.filter(u => u.type === 'generation').length}</div>
                <div className="text-[10px] text-gray-600">apps created</div>
              </div>

              <div className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/30 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">🤖</span>
                  <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Models</span>
                </div>
                <div className="text-2xl font-black text-white">{modelUsage.length}</div>
                <div className="text-[10px] text-gray-600">AI models used</div>
              </div>
            </div>

            {/* 7-Day Activity Chart */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>📊</span> 7-Day Activity
              </h4>
              <div className="flex items-end justify-between gap-2 h-32">
                {last7Days.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex flex-col items-center justify-end h-24 gap-0.5">
                      {/* Canvas Studio credits */}
                      <div
                        className="w-full bg-gradient-to-t from-cyan-600 to-cyan-400 rounded transition-all hover:from-cyan-500 hover:to-cyan-300"
                        style={{ height: `${(day.total / maxDailyCredits) * 100}%`, minHeight: day.total > 0 ? '4px' : '0' }}
                        title={`${day.total} credits`}
                      ></div>
                    </div>
                    <div className="text-[9px] text-gray-500 font-bold">{day.day}</div>
                    <div className="text-[8px] text-gray-600">{day.total}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-4 mt-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-gradient-to-r from-cyan-600 to-cyan-400"></div>
                  <span className="text-[10px] text-gray-500">Canvas Studio Credits</span>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>⚡</span> Recent Activity
              </h4>
              {usageHistory.length === 0 ? (
                <div className="text-center py-8">
                  <span className="text-4xl mb-3 block">🎨</span>
                  <p className="text-gray-500 text-sm">No activity yet</p>
                  <p className="text-gray-600 text-xs mt-1">Start generating apps to see your usage here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {usageHistory.slice(0, 5).map(record => (
                    <div key={record.id} className="flex items-center gap-3 p-3 rounded-lg bg-black/30 border border-gray-800/50 hover:border-cyan-500/20 transition-all">
                      <span className="text-lg">{getTypeIcon(record.type)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-300 truncate">{record.description}</div>
                        <div className="text-[10px] text-gray-600">{record.model} • {formatDate(record.timestamp)}</div>
                      </div>
                      <span className="text-sm font-bold text-cyan-400 whitespace-nowrap">-{record.credits}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {isAuthenticated !== false && activeTab === 'analytics' && (
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Provider Usage Grid */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>🏢</span> Provider Usage (API-Connected LLMs)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {Object.entries(LLM_PROVIDERS).map(([provider, info]) => {
                  const usage = providerUsage.find(p => p.provider === provider);
                  return (
                    <div key={provider} className="p-3 rounded-lg bg-black/40 border border-gray-800/50 hover:border-cyan-500/30 transition-all group">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{info.icon}</span>
                        <span className="text-[10px] font-bold text-gray-400 group-hover:text-white transition-colors">{provider}</span>
                      </div>
                      <div className="text-lg font-black" style={{ color: info.color }}>{usage?.credits || 0}</div>
                      <div className="text-[9px] text-gray-600">{usage?.calls || 0} calls</div>
                      <div className="mt-2 text-[8px] text-gray-700 truncate" title={info.models.join(', ')}>
                        {info.models.slice(0, 2).join(', ')}...
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Model Usage Chart */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>🤖</span> Model Usage Breakdown
              </h4>
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Bar Chart */}
                <div className="space-y-3">
                  {modelUsage.slice(0, 8).map(model => {
                    const percentage = safePercent(model.credits, totalUsedThisMonth);
                    const providerInfo = LLM_PROVIDERS[model.provider as keyof typeof LLM_PROVIDERS];
                    return (
                      <div key={model.model}>
                        <div className="flex justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: model.color }}></div>
                            <span className="text-xs font-bold text-gray-300">{model.model}</span>
                            <span className="text-[9px] text-gray-600 px-1.5 py-0.5 bg-gray-800 rounded flex items-center gap-1">
                              {providerInfo?.icon} {model.provider}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">{model.credits} ({percentage.toFixed(0)}%)</span>
                        </div>
                        <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${percentage}%`, backgroundColor: model.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pie Chart Visualization */}
                <div className="flex flex-col items-center justify-center">
                  <div className="relative w-48 h-48">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      {(() => {
                        let cumulativePercent = 0;
                        return modelUsage.slice(0, 8).map((model, i) => {
                          const percent = safePercent(model.credits, totalUsedThisMonth);
                          const dashArray = `${percent} ${100 - percent}`;
                          const dashOffset = -cumulativePercent;
                          cumulativePercent += percent;
                          return (
                            <circle
                              key={model.model}
                              cx="50"
                              cy="50"
                              r="40"
                              fill="transparent"
                              stroke={model.color}
                              strokeWidth="20"
                              strokeDasharray={dashArray}
                              strokeDashoffset={dashOffset}
                              className="transition-all duration-500"
                            />
                          );
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="text-2xl font-black text-white">{totalUsedThisMonth}</div>
                      <div className="text-[10px] text-gray-500">Total Credits</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {modelUsage.slice(0, 4).map(model => (
                      <div key={model.model} className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: model.color }}></div>
                        <span className="text-[9px] text-gray-500 truncate">{model.model.split(' ').slice(-1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* App Comparison */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
                <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <span>📱</span> App Usage Comparison
                </h4>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-bold text-gray-300 flex items-center gap-2">🎨 Canvas App</span>
                      <span className="text-sm text-cyan-400">{canvasCredits} credits ({safePercent(canvasCredits, totalUsedThisMonth).toFixed(0)}%)</span>
                    </div>
                    <div className="h-4 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full" style={{ width: `${safePercent(canvasCredits, totalUsedThisMonth)}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-bold text-gray-300 flex items-center gap-2">🧠 Main App</span>
                      <span className="text-sm text-purple-400">{mainCredits} credits ({safePercent(mainCredits, totalUsedThisMonth).toFixed(0)}%)</span>
                    </div>
                    <div className="h-4 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full" style={{ width: `${safePercent(mainCredits, totalUsedThisMonth)}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
                <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <span>🎯</span> Request Types
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {['generation', 'edit', 'chat', 'api_call'].map(type => {
                    const count = usageHistory.filter(u => u.type === type).length;
                    const credits = usageHistory.filter(u => u.type === type).reduce((sum, u) => sum + u.credits, 0);
                    return (
                      <div key={type} className="p-3 rounded-lg bg-black/40 border border-gray-800/50">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{getTypeIcon(type)}</span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase">{type.replace('_', ' ')}</span>
                        </div>
                        <div className="text-lg font-black text-white">{count}</div>
                        <div className="text-[9px] text-gray-600">{credits} credits</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 7-Day Trend */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>📈</span> 7-Day Usage Trend
              </h4>
              <div className="flex items-end justify-between gap-1 sm:gap-2 h-40">
                {last7Days.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex flex-col items-center justify-end h-32 relative group">
                      {/* Stacked bar */}
                      <div className="w-full flex flex-col justify-end h-full">
                        <div
                          className="w-full bg-gradient-to-t from-cyan-600/80 to-cyan-400/80 rounded-t-sm transition-all"
                          style={{ height: `${(day.canvas / maxDailyCredits) * 100}%`, minHeight: day.canvas > 0 ? '2px' : '0' }}
                        ></div>
                        <div
                          className="w-full bg-gradient-to-t from-purple-600/80 to-purple-400/80 transition-all"
                          style={{ height: `${(day.main / maxDailyCredits) * 100}%`, minHeight: day.main > 0 ? '2px' : '0' }}
                        ></div>
                      </div>
                      {/* Tooltip */}
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-900 border border-gray-700 rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                        <div className="text-[9px] text-cyan-400">Canvas: {day.canvas}</div>
                        <div className="text-[9px] text-purple-400">Main: {day.main}</div>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-[10px] text-gray-400 font-bold">{day.day}</div>
                      <div className="text-[9px] text-gray-600">{day.date}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-gray-800/50">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded bg-gradient-to-r from-cyan-600 to-cyan-400"></div>
                  <span className="text-xs text-gray-400">Canvas App</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded bg-gradient-to-r from-purple-600 to-purple-400"></div>
                  <span className="text-xs text-gray-400">Main App</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {isAuthenticated !== false && activeTab === 'history' && (
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Sub-tabs */}
            <div className="flex gap-2">
              <button
                onClick={() => setHistoryTab('projects')}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${historyTab === 'projects'
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                  : 'text-gray-500 border-transparent hover:text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-500/30'
                  }`}
              >
                <span>📁</span> Project History
              </button>
              <button
                onClick={() => setHistoryTab('chats')}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${historyTab === 'chats'
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                  : 'text-gray-500 border-transparent hover:text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-500/30'
                  }`}
              >
                <span>💬</span> Chat History
              </button>
            </div>

            {/* Project History */}
            {historyTab === 'projects' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2">
                    <span>📁</span> Project History Logs
                  </h4>
                  <span className="text-[10px] text-gray-600">{projectHistory.length} projects</span>
                </div>
                {projectHistory.map(project => (
                  <div key={project.id} className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${project.type === 'canvas' ? 'bg-cyan-500/10 border border-cyan-500/30' : 'bg-purple-500/10 border border-purple-500/30'}`}>
                        <span className="text-2xl">{project.type === 'canvas' ? '🎨' : '🧠'}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-gray-300">{project.name}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-bold ${project.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            project.status === 'archived' ? 'bg-gray-500/20 text-gray-400 border border-gray-500/30' :
                              'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}>{project.status}</span>
                        </div>
                        <div className="text-[10px] text-gray-600 mt-1 flex items-center gap-3">
                          <span>📅 Created: {formatDate(project.createdAt)}</span>
                          <span>🔄 Modified: {formatDate(project.lastModified)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-cyan-400">{project.creditsUsed}</div>
                        <div className="text-[9px] text-gray-600">credits used</div>
                      </div>
                      <button className="p-2 rounded-lg hover:bg-cyan-500/10 transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 hover:text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Chat History */}
            {historyTab === 'chats' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2">
                    <span>💬</span> Chat History Logs
                  </h4>
                  <span className="text-[10px] text-gray-600">{chatHistory.length} conversations</span>
                </div>
                {chatHistory.map(chat => {
                  const providerInfo = LLM_PROVIDERS[chat.provider as keyof typeof LLM_PROVIDERS];
                  return (
                    <div key={chat.id} className="p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${chat.app === 'canvas' ? 'bg-cyan-500/10 border border-cyan-500/30' : 'bg-purple-500/10 border border-purple-500/30'}`}>
                          <span className="text-2xl">💬</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-gray-300">{chat.title}</div>
                          <div className="text-[10px] text-gray-600 mt-1 flex flex-wrap items-center gap-2">
                            <span className={`px-1.5 py-0.5 rounded ${chat.app === 'canvas' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-purple-500/20 text-purple-400'}`}>
                              {chat.app === 'canvas' ? '🎨 Canvas' : '🧠 Main'}
                            </span>
                            <span className="flex items-center gap-1 px-1.5 py-0.5 bg-gray-800 rounded">
                              {providerInfo?.icon} {chat.model}
                            </span>
                            <span>💬 {chat.messages} messages</span>
                            <span>🕐 {formatDate(chat.timestamp)}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-cyan-400">{chat.creditsUsed}</div>
                          <div className="text-[9px] text-gray-600">credits</div>
                        </div>
                        <button className="p-2 rounded-lg hover:bg-cyan-500/10 transition-all">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 hover:text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* USAGE TAB */}
        {isAuthenticated !== false && activeTab === 'usage' && (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Filter by App */}
            <div className="flex gap-2">
              <button className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                All Apps
              </button>
              <button className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/30 transition-all">
                🎨 Canvas
              </button>
              <button className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/30 transition-all">
                🧠 Main
              </button>
            </div>

            {/* Usage Logs Header */}
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest flex items-center gap-2">
                <span>📋</span> Complete Usage Logs
              </h4>
              <span className="text-[10px] text-gray-600">{usageHistory.length} records</span>
            </div>

            {/* Usage History List */}
            <div className="space-y-2">
              {usageHistory.map(record => {
                const providerInfo = LLM_PROVIDERS[record.provider as keyof typeof LLM_PROVIDERS];
                return (
                  <div key={record.id} className="p-3 sm:p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <span className="text-lg">{getAppIcon(record.app)}</span>
                        <span className="text-xl">{getTypeIcon(record.type)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-gray-300">{record.description}</div>
                        <div className="text-[10px] text-gray-600 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1 px-1.5 py-0.5 bg-gray-800 rounded">
                            {providerInfo?.icon} {record.model}
                          </span>
                          <span className="flex items-center gap-1">🕐 {formatDate(record.timestamp)}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${record.app === 'canvas' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-purple-500/20 text-purple-400'}`}>
                            {record.app === 'canvas' ? 'Canvas' : 'Main'}
                          </span>
                        </div>
                      </div>
                      <div className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                        <span className="text-sm font-bold text-cyan-400">-{record.credits}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BILLING TAB */}
        {isAuthenticated !== false && activeTab === 'billing' && (
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Payment Method */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4">Payment Method</h4>
              <div className="flex items-center gap-4">
                <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700">
                  <span className="text-2xl sm:text-3xl">💳</span>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-gray-300">Visa •••• 4242</div>
                  <div className="text-[10px] text-gray-600">Expires 12/27</div>
                </div>
                <button className="px-3 sm:px-4 py-2 text-xs font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-wider border border-cyan-500/30 rounded-lg hover:bg-cyan-500/10 transition-all">
                  Change
                </button>
              </div>
            </div>

            {/* Transaction History */}
            <div>
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4">Transaction History</h4>
              <div className="space-y-2 sm:space-y-3">
                {billingHistory.map(record => (
                  <div key={record.id} className="p-3 sm:p-4 rounded-xl border border-gray-800/50 bg-black/30 hover:border-cyan-500/20 transition-all">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="p-2 sm:p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <span className="text-xl sm:text-2xl">🪙</span>
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-gray-300">{(record.credits ?? 0).toLocaleString()} Credits</div>
                        <div className="text-[10px] text-gray-600">{record.method || 'N/A'} • {record.date ? new Date(record.date).toLocaleDateString() : 'N/A'}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-white">${Number(record.amount || 0).toFixed(2)}</div>
                        <span className={`text-[9px] px-2 py-0.5 rounded border ${getStatusColor(record.status || 'pending')} capitalize`}>{record.status || 'pending'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Download Invoices */}
            <button className="w-full p-4 rounded-xl border border-gray-800/50 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all flex items-center justify-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Download All Invoices</span>
            </button>
          </div>
        )}

        {/* BUY CREDITS TAB */}
        {isAuthenticated !== false && activeTab === 'credits' && (
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
            {/* Current Balance */}
            <div className="p-4 sm:p-5 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-900/20 to-emerald-900/20 flex items-center gap-4">
              <span className="text-3xl sm:text-4xl">🪙</span>
              <div>
                <div className="text-[10px] text-cyan-400/60 uppercase tracking-widest font-bold">Current Balance</div>
                <div className="text-xl sm:text-2xl font-black text-cyan-400">
                  {isLoadingCredits ? <span className="animate-pulse">Loading...</span> : `${creditBalance} credits`}
                </div>
              </div>
            </div>

            {/* Credit Packages */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest">Select Package</h4>
                <span className="text-[10px] text-gray-600">Minimum: $5.00</span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {CREDIT_PACKAGES.map(pkg => (
                  <button
                    key={pkg.credits}
                    onClick={() => handlePurchase(pkg)}
                    className={`p-4 sm:p-5 rounded-xl border transition-all text-left relative overflow-hidden group ${pkg.popular
                      ? 'bg-gradient-to-br from-cyan-900/30 to-emerald-900/30 border-cyan-500/50 hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.2)]'
                      : 'bg-black/30 border-gray-800/50 hover:border-cyan-500/30 hover:bg-cyan-500/5'
                      }`}
                  >
                    {pkg.popular && (
                      <div className="absolute top-0 right-0 px-2 sm:px-3 py-1 bg-gradient-to-r from-cyan-500 to-emerald-500 text-[8px] sm:text-[9px] font-bold text-white uppercase tracking-wider rounded-bl-lg">
                        Most Popular
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 sm:p-3 rounded-xl ${pkg.popular ? 'bg-cyan-500/20' : 'bg-gray-800'}`}>
                          <span className="text-xl sm:text-2xl">🪙</span>
                        </div>
                        <div>
                          <div className="text-base sm:text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">{pkg.credits.toLocaleString()} Credits</div>
                          {pkg.savings && (
                            <div className="text-[10px] font-bold text-emerald-400">{pkg.savings}</div>
                          )}
                        </div>
                      </div>
                      <div className="text-xl sm:text-2xl font-black text-cyan-400">${pkg.price.toFixed(2)}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Supported LLM Providers */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span>🤖</span> Supported AI Providers & Models
              </h4>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(LLM_PROVIDERS).map(([provider, info]) => (
                  <div key={provider} className="p-3 rounded-lg bg-black/40 border border-gray-800/50 hover:border-cyan-500/30 transition-all">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg">{info.icon}</span>
                      <span className="text-xs font-bold" style={{ color: info.color }}>{provider}</span>
                    </div>
                    <div className="text-[9px] text-gray-500 leading-relaxed">
                      {info.models.slice(0, 3).map((model, i) => (
                        <span key={model}>
                          {model}{i < Math.min(info.models.length - 1, 2) ? ', ' : ''}
                        </span>
                      ))}
                      {info.models.length > 3 && <span className="text-gray-600"> +{info.models.length - 3} more</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Credit Guide */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-800/50 bg-black/30">
              <h4 className="text-xs font-bold text-cyan-500/80 uppercase tracking-widest mb-4">Credit Usage Guide</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-black/30 border border-gray-800/50">
                  <span className="text-xl sm:text-2xl mb-2 block">🚀</span>
                  <div className="text-xs sm:text-sm font-bold text-gray-300">Generation</div>
                  <div className="text-lg sm:text-xl font-black text-cyan-400 mt-1">8-15</div>
                  <div className="text-[9px] text-gray-600">per app</div>
                </div>
                <div className="p-3 rounded-lg bg-black/30 border border-gray-800/50">
                  <span className="text-xl sm:text-2xl mb-2 block">✏️</span>
                  <div className="text-xs sm:text-sm font-bold text-gray-300">Edit</div>
                  <div className="text-lg sm:text-xl font-black text-cyan-400 mt-1">3-8</div>
                  <div className="text-[9px] text-gray-600">per edit</div>
                </div>
                <div className="p-3 rounded-lg bg-black/30 border border-gray-800/50">
                  <span className="text-xl sm:text-2xl mb-2 block">💬</span>
                  <div className="text-xs sm:text-sm font-bold text-gray-300">Chat</div>
                  <div className="text-lg sm:text-xl font-black text-cyan-400 mt-1">2-5</div>
                  <div className="text-[9px] text-gray-600">per chat</div>
                </div>
                <div className="p-3 rounded-lg bg-black/30 border border-gray-800/50">
                  <span className="text-xl sm:text-2xl mb-2 block">⚡</span>
                  <div className="text-xs sm:text-sm font-bold text-gray-300">API</div>
                  <div className="text-lg sm:text-xl font-black text-cyan-400 mt-1">1-3</div>
                  <div className="text-[9px] text-gray-600">per call</div>
                </div>
              </div>
            </div>

            {/* Secure Payment */}
            <div className="text-center py-4 text-[10px] text-gray-600 flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Secure payment powered by Stripe
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 sm:p-4 bg-[#080808]/80 border-t border-gray-800/50 flex justify-between items-center relative z-10">
        <div className="flex gap-4 items-center">
          <div className="hidden sm:flex items-center gap-2 text-[9px] text-gray-600">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> 🎨 Canvas Studio</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Back to Canvas Studio Button */}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gradient-to-r from-cyan-600/20 to-emerald-600/20 hover:from-cyan-600/40 hover:to-emerald-600/40 border border-cyan-500/50 hover:border-cyan-400 rounded-lg flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-all group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="text-xs font-bold uppercase tracking-wider">Back</span>
          </button>

          <button
            onClick={() => {
              window.location.href = 'https://maula.onelastai.co/';
            }}
            className="px-4 py-2 bg-gradient-to-r from-red-600/20 to-orange-600/20 hover:from-red-600/40 hover:to-orange-600/40 border border-red-500/50 hover:border-red-400 rounded-lg flex items-center gap-2 text-red-400 hover:text-red-300 transition-all group"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="text-xs font-bold uppercase tracking-wider">Exit</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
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
