'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import {
  Rocket,
  Sparkles,
  Globe,
  Code2,
  Cloud,
  ArrowRight,
  Layers,
  ExternalLink,
  BadgeCheck,
  Loader2,
  RefreshCw,
  Trash2,
  Clock,
  Eye,
  Copy,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

type ProjectStatus = 'draft' | 'building' | 'deployed' | 'error' | 'stopped';

interface CanvasProject {
  id: string;
  name: string;
  description?: string;
  framework: string;
  status: ProjectStatus;
  subdomain?: string | null;
  deploymentUrl?: string | null;
  tags: string[];
  isPublic: boolean;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

// ── Helpers ────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; cls: string; spinning?: boolean }> = {
  live: { label: 'LIVE', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  deployed: { label: 'DEPLOYED', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  draft: { label: 'DRAFT', cls: 'bg-amber-100 text-amber-700 border-amber-200' },
  building: { label: 'BUILDING', cls: 'bg-blue-100 text-blue-700 border-blue-200', spinning: true },
  deploying: { label: 'DEPLOYING', cls: 'bg-blue-100 text-blue-700 border-blue-200', spinning: true },
  error: { label: 'ERROR', cls: 'bg-red-100 text-red-700 border-red-200' },
  failed: { label: 'FAILED', cls: 'bg-red-100 text-red-700 border-red-200' },
  stopped: { label: 'STOPPED', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const frameworkLabels: Record<string, string> = {
  html: 'HTML/CSS/JS',
  vite_react: 'React (Vite)',
  nextjs: 'Next.js',
  vue: 'Vue',
  svelte: 'Svelte',
  astro: 'Astro',
  express: 'Express',
  fastapi: 'FastAPI',
};

const quickActions = [
  {
    title: 'Create with AI Agent',
    description: 'Open the canvas builder — describe what you want and the agent builds it.',
    icon: Sparkles,
    href: '/agents/mrs-boss',
    cta: 'Open AI Builder',
    accent: 'from-violet-500 to-purple-600',
  },
  {
    title: 'Launch a New App',
    description: 'Deploy your project to Vercel, Netlify, Cloudflare, or host on OneLast AI.',
    icon: Rocket,
    href: '/agents/mrs-boss',
    cta: 'Start Building',
    accent: 'from-blue-500 to-cyan-500',
  },
  {
    title: 'OneLast AI Hosting',
    description: 'Get instant shareable links with your-app.apps.onelastai.co subdomains.',
    icon: Globe,
    href: '/dashboard/apps',
    cta: 'View Hosting',
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    title: 'External Deploys',
    description: 'Connect Vercel, Railway, Netlify, or Cloudflare credentials to deploy anywhere.',
    icon: Cloud,
    href: '/agents/mrs-boss',
    cta: 'Manage Credentials',
    accent: 'from-orange-500 to-amber-500',
  },
];

function formatRelativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// ── Component ──────────────────────────────────────────────

export default function AppsDashboardPage() {
  const { state } = useAuth();
  const [projects, setProjects] = useState<CanvasProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    try {
      // Fetch from canvas-builder API (Prisma-backed)
      const res = await fetch('/api/canvas-builder/projects', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.success ? (data.projects || []) : []);
      } else {
        // Fallback: try legacy apps endpoint
        const legacyRes = await fetch('/api/apps/deployments', { credentials: 'include' });
        if (legacyRes.ok) {
          const legacyData = await legacyRes.json();
          const mapped = (legacyData.deployments || []).map((d: Record<string, unknown>) => ({
            id: d.deploymentId || d.appId || String(d.id),
            name: (d.name as string) || 'Untitled',
            status: d.status === 'live' ? 'deployed' as const : ((d.status as ProjectStatus) || 'draft'),
            subdomain: d.subdomain as string | null,
            deploymentUrl: (d.fullUrl as string) || (d.subdomain ? `https://${d.subdomain}.apps.onelastai.co` : null),
            framework: d.hostingType === 'fullstack' ? 'express' : 'html',
            tags: [] as string[],
            isPublic: false,
            viewCount: 0,
            createdAt: d.deployedAt ? new Date(d.deployedAt as number).toISOString() : new Date().toISOString(),
            updatedAt: d.lastUpdated ? new Date(d.lastUpdated as number).toISOString() : new Date().toISOString(),
          }));
          setProjects(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleRefresh = () => { setRefreshing(true); fetchProjects(); };

  const handleDelete = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project and all its deployments?')) return;
    try {
      const res = await fetch(`/api/canvas-builder/projects/${projectId}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) setProjects(prev => prev.filter(p => p.id !== projectId));
      else alert('Failed to delete project');
    } catch { alert('Failed to delete project'); }
  };

  const copyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url).then(() => { setCopiedId(id); setTimeout(() => setCopiedId(null), 2000); });
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        {/* Hero */}
        <section className="bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-700 text-white">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-3 text-sm text-white/80">
                <BadgeCheck className="h-4 w-4" />
                <span>AI App Builder &amp; Hosting Platform</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold leading-tight">
                Build &amp; deploy apps with AI agents
              </h1>
              <p className="text-lg text-white/90 max-w-2xl">
                The AI agent builds multi-page, multi-language projects in the canvas IDE.
                Deploy to Vercel, Railway, Netlify, Cloudflare, or host instantly
                on <span className="font-semibold">your-app.apps.onelastai.co</span>.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/agents/mrs-boss"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-brand-700 font-semibold rounded-xl shadow-lg shadow-brand-900/20 hover:bg-slate-100 transition"
                >
                  <Sparkles className="h-4 w-4" />
                  Open AI Builder
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 border border-white/30 text-white font-semibold rounded-xl hover:bg-white/20 transition"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-12">
          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all"
              >
                <div className={`inline-flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-to-br ${action.accent} text-white`}>
                  <action.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
                  {action.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
                  {action.description}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
                  {action.cta}
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>

          {/* Projects List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm mb-12">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Your projects</h2>
                <p className="text-slate-500 mt-1">
                  {projects.length} project{projects.length !== 1 ? 's' : ''}
                  {projects.filter(p => p.status === 'deployed' || p.deploymentUrl).length > 0 &&
                    ` · ${projects.filter(p => p.status === 'deployed' || p.deploymentUrl).length} deployed`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-slate-600 border border-slate-200 font-medium rounded-xl hover:bg-slate-50 disabled:opacity-50 transition"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <Link
                  href="/agents/mrs-boss"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 transition"
                >
                  New Project
                  <Sparkles className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-8 w-8 text-brand-600 animate-spin" />
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-16 border border-dashed border-slate-200 rounded-xl">
                  <Code2 className="h-14 w-14 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-600">No projects yet</h3>
                  <p className="text-slate-400 mt-2 mb-6 max-w-md mx-auto">
                    Open the AI canvas builder, describe your app, and the agent will create,
                    edit, and deploy it for you.
                  </p>
                  <Link
                    href="/agents/mrs-boss"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 transition"
                  >
                    <Sparkles className="h-4 w-4" />
                    Create with AI
                  </Link>
                </div>
              ) : (
                projects.map((project) => {
                  const cfg = statusConfig[project.status] || statusConfig.draft;
                  const url = project.deploymentUrl || (project.subdomain ? `https://${project.subdomain}.apps.onelastai.co` : null);

                  return (
                    <div
                      key={project.id}
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-lg font-semibold text-slate-900 truncate">
                            {project.name}
                          </h3>
                          <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${cfg.cls}`}>
                            {cfg.spinning && <Loader2 className="h-3 w-3 animate-spin" />}
                            {cfg.label}
                          </span>
                          <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                            {frameworkLabels[project.framework] || project.framework}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-4 text-sm text-slate-500 flex-wrap">
                          {url && (
                            <span className="flex items-center gap-1.5 truncate">
                              <Globe className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="truncate">{url.replace('https://', '')}</span>
                            </span>
                          )}
                          {project.viewCount > 0 && (
                            <span className="flex items-center gap-1">
                              <Eye className="h-3.5 w-3.5" />
                              {project.viewCount}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatRelativeTime(project.updatedAt)}
                          </span>
                        </div>
                        {project.description && (
                          <p className="mt-1 text-sm text-slate-400 truncate max-w-xl">{project.description}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <Link
                          href="/agents/mrs-boss"
                          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-brand-600 border border-brand-200 rounded-lg hover:bg-brand-50 transition"
                        >
                          <Layers className="h-4 w-4" />
                          Open Editor
                        </Link>
                        {url && (
                          <>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
                            >
                              <ExternalLink className="h-4 w-4" />
                              Visit
                            </a>
                            <button
                              onClick={() => copyUrl(url, project.id)}
                              className="inline-flex items-center gap-2 px-3 py-2 text-sm text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
                              title="Copy URL"
                            >
                              {copiedId === project.id ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(project.id)}
                          className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition"
                          title="Delete project"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Platform Capabilities */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <Sparkles className="h-6 w-6 text-violet-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">AI Agent Builder</h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                The agent creates multi-file projects with structured commands — HTML, CSS, JS,
                React, Next.js, and more. Edit, fix errors, and iterate through chat.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <Cloud className="h-6 w-6 text-blue-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Deploy Anywhere</h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                Add your Vercel, Netlify, Railway, or Cloudflare credentials in the canvas
                deploy panel. The agent handles deployment, error fixing, and rebuilds.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <Globe className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">OneLast AI Hosting</h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                Get instant shareable links at <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">your-app.apps.onelastai.co</code>.
                Static hosting managed for you — track deploys right here.
              </p>
            </div>
          </div>

          {/* CTA */}
          <div className="bg-slate-900 rounded-2xl p-8 text-white">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h3 className="text-2xl font-semibold">Ready to ship?</h3>
                <p className="text-white/80 mt-2">
                  Open the canvas in any agent chat, build your app, and deploy in minutes.
                </p>
              </div>
              <Link
                href="/agents/mrs-boss"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-900 font-semibold rounded-xl hover:bg-slate-100 transition"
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
