'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback, useRef } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import {
  ArrowRight,
  ArrowLeft,
  Activity,
  Zap,
  Palette,
  MessageSquare,
  Pencil,
  Code,
  ExternalLink,
  RefreshCw,
  Tag,
} from 'lucide-react';

interface UsageRecord {
  id: string;
  type: string;
  model: string;
  provider: string;
  credits: number;
  timestamp: number;
  description: string;
}

const PROVIDER_COLORS: Record<string, { icon: string; color: string }> = {
  openai: { icon: '🟢', color: '#10a37f' },
  anthropic: { icon: '🟠', color: '#d97706' },
  gemini: { icon: '🔵', color: '#4285f4' },
  groq: { icon: '⚡', color: '#f55036' },
  mistral: { icon: '🟣', color: '#7c3aed' },
  cerebras: { icon: '🧠', color: '#06b6d4' },
  cohere: { icon: '🔶', color: '#39d353' },
  xai: { icon: '✖️', color: '#1d9bf0' },
};

const TYPE_COLORS: Record<string, string> = {
  generation: '#06b6d4',
  edit: '#8b5cf6',
  api_call: '#f59e0b',
  chat: '#10b981',
};

export default function CanvasAppDashboard() {
  const { state } = useAuth();
  const [usageHistory, setUsageHistory] = useState<UsageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasLoadedRef = useRef(false);

  const userId = state.user?.id;

  const fetchUsage = useCallback(async () => {
    if (!userId) return;

    setError(null);
    if (!hasLoadedRef.current) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }

    const controller = new AbortController();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/billing/usage', {
        credentials: 'include',
        signal: controller.signal,
      });
      if (!res.ok) {
        // Endpoint may not exist yet — treat as empty data
        return;
      }
      const data = await res.json();
      setUsageHistory(Array.isArray(data) ? data : data.usage || []);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      // Don't show error for missing endpoint — just show empty state
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [userId]);

  // TODO: Enable when /api/billing/usage endpoint is implemented
  // useEffect(() => {
  //   if (!userId) return;
  //   fetchUsage();
  //   const interval = setInterval(fetchUsage, 60000);
  //   return () => {
  //     clearInterval(interval);
  //     abortControllerRef.current?.abort();
  //   };
  // }, [userId, fetchUsage]);

  // Computed stats
  const now = Date.now();
  const todayStart = new Date().setHours(0, 0, 0, 0);
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;

  const totalRequests = usageHistory.length;
  const todayRequests = usageHistory.filter(u => u.timestamp >= todayStart).length;
  const weekRequests = usageHistory.filter(u => u.timestamp >= weekStart).length;
  const generationCount = usageHistory.filter(u => u.type === 'generation').length;
  const editCount = usageHistory.filter(u => u.type === 'edit').length;
  const chatCount = usageHistory.filter(u => u.type === 'chat').length;
  const apiCallCount = usageHistory.filter(u => u.type === 'api_call').length;

  const providerBreakdown = Object.entries(
    usageHistory.reduce((acc, u) => {
      const p = (u.provider || 'unknown').toLowerCase();
      acc[p] = (acc[p] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  )
    .map(([provider, requests]) => ({
      provider,
      requests,
      ...(PROVIDER_COLORS[provider] || { icon: '?', color: '#6b7280' }),
    }))
    .sort((a, b) => b.requests - a.requests);

  const fmtTime = (ts: number) => {
    const h = Math.floor((Date.now() - ts) / 3600000);
    const d = Math.floor((Date.now() - ts) / 86400000);
    if (h < 1) return 'Just now';
    if (h < 24) return `${h}h ago`;
    if (d < 7) return `${d}d ago`;
    return new Date(ts).toLocaleDateString();
  };

  const typeIcon = (type: string) => {
    const m: Record<string, typeof Zap> = {
      generation: Zap,
      edit: Pencil,
      api_call: Code,
      chat: MessageSquare,
    };
    return m[type] || Activity;
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-indigo-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading Canvas App dashboard...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <section className="relative py-16 md:py-24 bg-gradient-to-r from-cyan-600 via-teal-600 to-emerald-600 text-white overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="canvas-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <circle cx="20" cy="20" r="1.5" fill="currentColor" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#canvas-grid)" />
            </svg>
          </div>
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-6">
              <Palette className="w-10 h-10" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Canvas App Dashboard
            </h1>
            <p className="text-xl text-white/90 max-w-2xl mx-auto mb-4">
              AI-powered code generation with live preview — track your builds, usage, and activity.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <a
                href="https://build.onelastai.co"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
              >
                Open Canvas App
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                href="/overview/canvas-pricing"
                className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
              >
                <Tag className="w-4 h-4" />
                View Pricing
              </Link>
              <button
                onClick={fetchUsage}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm px-4 py-2.5 rounded-lg text-sm font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </section>

        {/* Dashboard Content */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex items-center justify-between">
              <p>{error}</p>
              <button onClick={fetchUsage} className="text-sm font-semibold hover:underline" disabled={isRefreshing}>
                {isRefreshing ? 'Refreshing…' : 'Retry'}
              </button>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { label: 'Total Requests', value: totalRequests, icon: Activity, color: 'cyan' },
              { label: 'Today', value: todayRequests, icon: Zap, color: 'emerald' },
              { label: 'This Week', value: weekRequests, icon: Activity, color: 'blue' },
              { label: 'Generations', value: generationCount, icon: Palette, color: 'purple' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-lg bg-${stat.color}-50`}>
                      <Icon className={`w-5 h-5 text-${stat.color}-600`} />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                </div>
              );
            })}
          </div>

          {/* Type Breakdown + Provider Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
            {/* Usage by Type */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 mb-5">Usage by Type</h2>
              <div className="space-y-4">
                {[
                  { label: 'Generations', count: generationCount, color: TYPE_COLORS.generation, icon: Zap },
                  { label: 'Edits', count: editCount, color: TYPE_COLORS.edit, icon: Pencil },
                  { label: 'AI Chat', count: chatCount, color: TYPE_COLORS.chat, icon: MessageSquare },
                  { label: 'API Calls', count: apiCallCount, color: TYPE_COLORS.api_call, icon: Code },
                ].map((item) => {
                  const Icon = item.icon;
                  const pct = totalRequests > 0 ? (item.count / totalRequests) * 100 : 0;
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between items-center mb-1.5">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" style={{ color: item.color }} />
                          <span className="text-sm font-medium text-gray-700">{item.label}</span>
                        </div>
                        <span className="text-sm font-semibold text-gray-800">{item.count}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Provider Breakdown */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 mb-5">AI Providers</h2>
              {providerBreakdown.length > 0 ? (
                <div className="space-y-3">
                  {providerBreakdown.map((p) => {
                    const pct = totalRequests > 0 ? (p.requests / totalRequests) * 100 : 0;
                    return (
                      <div key={p.provider}>
                        <div className="flex justify-between items-center mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{p.icon}</span>
                            <span className="text-sm font-medium text-gray-700 capitalize">{p.provider}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-gray-800">{p.requests}</span>
                            <span className="text-xs text-gray-500">({pct.toFixed(0)}%)</span>
                          </div>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-2 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, backgroundColor: p.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-sm">No provider data yet.</p>
                  <p className="text-xs mt-1">Start building in Canvas to see AI provider usage.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 mb-10">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-800">Recent Activity</h2>
              <span className="text-sm text-gray-500">{usageHistory.length} total</span>
            </div>
            {usageHistory.length > 0 ? (
              <div className="space-y-3">
                {usageHistory.slice(0, 10).map((record) => {
                  const Icon = typeIcon(record.type);
                  return (
                    <div
                      key={record.id}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-100"
                    >
                      <div
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: (TYPE_COLORS[record.type] || '#6b7280') + '15' }}
                      >
                        <Icon className="w-4 h-4" style={{ color: TYPE_COLORS[record.type] || '#6b7280' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {record.description || record.type.replace('_', ' ')}
                        </p>
                        <p className="text-xs text-gray-500">
                          {record.model} · {record.provider} · {fmtTime(record.timestamp)}
                        </p>
                      </div>
                      <span
                        className="text-xs px-2 py-1 rounded-full font-semibold capitalize whitespace-nowrap"
                        style={{
                          color: TYPE_COLORS[record.type] || '#6b7280',
                          backgroundColor: (TYPE_COLORS[record.type] || '#6b7280') + '15',
                        }}
                      >
                        {record.type.replace('_', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Palette className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-sm font-medium">No activity yet</p>
                <p className="text-xs mt-1 mb-4">Start building in Canvas App to see your activity here.</p>
                <a
                  href="https://build.onelastai.co"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-cyan-600 hover:text-cyan-700 font-semibold text-sm"
                >
                  Open Canvas App <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold text-gray-800 mb-5">Quick Links</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <a
                href="https://build.onelastai.co"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center p-4 bg-cyan-50 rounded-lg hover:bg-cyan-100 transition-colors group"
              >
                <span className="text-2xl mr-3">🎨</span>
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-cyan-600">
                    Canvas App
                  </div>
                  <div className="text-sm text-gray-600">Open the builder</div>
                </div>
              </a>
              <Link
                href="/dashboard/billing"
                className="flex items-center p-4 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors group"
              >
                <span className="text-2xl mr-3">💎</span>
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-emerald-600">
                    Manage Plan
                  </div>
                  <div className="text-sm text-gray-600">View billing, cancel, or get a new plan</div>
                </div>
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors group"
              >
                <span className="text-2xl mr-3">📊</span>
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-purple-600">
                    Main Dashboard
                  </div>
                  <div className="text-sm text-gray-600">All analytics</div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
