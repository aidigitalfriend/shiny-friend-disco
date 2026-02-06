'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import {
  Rocket,
  Sparkles,
  Globe,
  Database,
  Server,
  ArrowRight,
  Settings,
  Layers,
  ExternalLink,
  BadgeCheck,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';

type AppStatus = 'live' | 'draft' | 'deploying' | 'failed';

interface DeployedApp {
  deploymentId: string;
  appId: string;
  name: string;
  subdomain: string;
  fullUrl: string;
  status: AppStatus;
  hostingType: 'static' | 'fullstack';
  deployedAt: number;
  lastUpdated: number;
  enableBackend?: boolean;
}

const statusStyles: Record<AppStatus, string> = {
  live: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  draft: 'bg-amber-100 text-amber-700 border-amber-200',
  deploying: 'bg-blue-100 text-blue-700 border-blue-200',
  failed: 'bg-red-100 text-red-700 border-red-200',
};

const quickActions = [
  {
    title: 'Create with AI',
    description: 'Describe your app and let the agent build the first version.',
    icon: Sparkles,
    href: '/canvas-app',
    cta: 'Open AI Builder',
  },
  {
    title: 'Launch a New App',
    description: 'Deploy a new project with hosting, SSL, and subdomain ready.',
    icon: Rocket,
    href: '/canvas-app',
    cta: 'Launch App',
  },
  {
    title: 'Domains & Subdomains',
    description: 'Manage custom domains and instant onelastai.co subdomains.',
    icon: Globe,
    href: '/dashboard/apps',
    cta: 'Manage Domains',
  },
  {
    title: 'Backend & Storage',
    description: 'Provision serverless APIs, databases, and file storage.',
    icon: Database,
    href: '/dashboard/apps',
    cta: 'Configure Backend',
  },
];

const capabilities = [
  {
    title: 'AI App Builder',
    description: 'Agents generate layouts, routes, and APIs in minutes.',
    icon: Sparkles,
  },
  {
    title: 'Managed Hosting',
    description: 'Static + backend hosting with autoscaling infrastructure.',
    icon: Server,
  },
  {
    title: 'Custom Domains',
    description: 'Get shareable links and subdomains under onelastai.co.',
    icon: Globe,
  },
  {
    title: 'Editor Bridge',
    description: 'Seamless jump between canvas editor and production apps.',
    icon: Layers,
  },
];

export default function AppsDashboardPage() {
  const { state } = useAuth();
  const [apps, setApps] = useState<DeployedApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch deployed apps from API
  const fetchApps = async () => {
    try {
      const response = await fetch('/api/apps/deployments');
      if (response.ok) {
        const data = await response.json();
        setApps(data.deployments || []);
      }
    } catch (err) {
      console.error('Failed to fetch apps:', err);
      // Try loading from localStorage as fallback
      const userId = state.user?.id;
      const key = userId ? `deployed_apps_${userId}` : 'deployed_apps_guest';
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setApps(parsed);
        } catch (e) {
          console.error('Failed to parse localStorage apps:', e);
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchApps();
  };

  const handleUnpublish = async (deploymentId: string) => {
    if (!confirm('Are you sure you want to take down this app?')) return;
    
    try {
      await fetch('/api/apps/unpublish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deploymentId }),
      });
      setApps(apps.filter(app => app.deploymentId !== deploymentId));
    } catch (err) {
      console.error('Failed to unpublish:', err);
      alert('Failed to unpublish app');
    }
  };

  const formatDate = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <section className="bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-700 text-white">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3 text-sm text-white/80">
                <BadgeCheck className="h-4 w-4" />
                <span>AI Hosting Platform (Beta)</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold leading-tight">
                Build, launch, and host AI-generated apps instantly.
              </h1>
              <p className="text-lg text-white/90 max-w-2xl">
                Turn agent-built projects into live apps with managed hosting, subdomains,
                and backend services — all from one workspace.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/canvas-app"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-brand-700 font-semibold rounded-xl shadow-lg shadow-brand-900/20 hover:bg-slate-100"
                >
                  Open AI Builder
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 border border-white/30 text-white font-semibold rounded-xl hover:bg-white/20"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {quickActions.map((action) => (
              <div
                key={action.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <action.icon className="h-6 w-6 text-brand-600" />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {action.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {action.description}
                </p>
                <Link
                  href={action.href}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-600"
                >
                  {action.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm mb-12">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  Your hosted apps
                </h2>
                <p className="text-slate-600 mt-2">
                  Track deployments, open the editor bridge, and share live links.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-slate-600 border border-slate-200 font-semibold rounded-xl hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <Link
                  href="/canvas-app"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700"
                >
                  New App
                  <Sparkles className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 text-brand-600 animate-spin" />
                </div>
              ) : apps.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
                  <Rocket className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-600">No apps deployed yet</h3>
                  <p className="text-slate-500 mt-2 mb-4">Create your first app with AI and deploy it instantly</p>
                  <Link
                    href="/canvas-app"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700"
                  >
                    Create with AI
                    <Sparkles className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                apps.map((app) => (
                <div
                  key={app.deploymentId || app.appId}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-slate-900">
                        {app.name}
                      </h3>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full border ${statusStyles[app.status] || statusStyles.draft}`}
                      >
                        {app.status?.toUpperCase() || 'DRAFT'}
                      </span>
                    </div>
                    <div className="mt-2 text-sm text-slate-600">
                      {app.subdomain}.onelastai.co · {app.hostingType === 'fullstack' ? 'Fullstack' : 'Static'}{app.enableBackend ? ' + Backend' : ''} · Updated {formatDate(app.lastUpdated || app.deployedAt)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/canvas-app"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-brand-600 border border-brand-200 rounded-lg hover:bg-brand-50"
                    >
                      Open Editor
                      <Layers className="h-4 w-4" />
                    </Link>
                    <a
                      href={app.fullUrl || `https://${app.subdomain}.onelastai.co`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      View Live
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      onClick={() => handleUnpublish(app.deploymentId)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      title="Take down this app"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {capabilities.map((capability) => (
              <div
                key={capability.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
              >
                <capability.icon className="h-6 w-6 text-brand-600" />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {capability.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {capability.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-slate-900 rounded-2xl p-8 text-white">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h3 className="text-2xl font-semibold">
                  Ready to ship your next AI app?
                </h3>
                <p className="text-white/80 mt-2">
                  Launch now and instantly get a shareable subdomain under onelastai.co.
                </p>
              </div>
              <Link
                href="/canvas-app"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-900 font-semibold rounded-xl"
              >
                Start Building
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </ProtectedRoute>
  );
}
