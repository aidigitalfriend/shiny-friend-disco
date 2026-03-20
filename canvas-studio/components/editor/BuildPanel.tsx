/**
 * BuildPanel — Full-screen build & automation dashboard
 * Comprehensive build pipeline, history, artifacts, settings, sharing
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Square,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ChevronDown,
  ChevronRight,
  Trash2,
  RefreshCw,
  Zap,
  Package,
  Shield,
  TestTube,
  FileSearch,
  Download,
  AlertTriangle,
  Settings,
  Share2,
  Copy,
  ExternalLink,
  FolderOpen,
  Code2,
  HardDrive,
  Layers,
  Terminal,
  BarChart3,
  Globe,
  Archive,
  Eye,
  RotateCcw,
  Rocket,
  Cpu,
  Timer,
  Hash,
  GitBranch,
  Check,
  X,
  ChevronUp,
  CircleDot,
  Link,
  FileCode,
  Box,
  Gauge,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────

type BuildStatus = 'queued' | 'building' | 'testing' | 'optimizing' | 'success' | 'failed' | 'cancelled';
type BuildTarget = 'production' | 'staging' | 'preview' | 'development';
type BuildTab = 'pipeline' | 'history' | 'artifacts' | 'settings' | 'share';

interface BuildStage {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'failed' | 'skipped';
  duration?: number;
  logs?: string[];
}

interface BuildArtifact {
  id: string;
  name: string;
  size: number;
  type: 'bundle' | 'sourcemap' | 'assets' | 'report' | 'archive';
  url?: string;
  createdAt: string;
}

interface Build {
  id: string;
  number: number;
  projectId: string;
  status: BuildStatus;
  target: BuildTarget;
  stages: BuildStage[];
  logs: string[];
  duration?: number;
  triggeredBy: string;
  createdAt: string;
  finishedAt?: string;
  artifacts: BuildArtifact[];
  commit?: string;
  branch?: string;
  outputSize?: number;
  fileCount?: number;
  warnings?: number;
  errors?: number;
}

interface BuildConfig {
  target: BuildTarget;
  minify: boolean;
  sourceMaps: boolean;
  treeshake: boolean;
  analyze: boolean;
  autoTest: boolean;
  autoLint: boolean;
  autoDeploy: boolean;
  outputDir: string;
  envFile: string;
}

interface ShareLink {
  id: string;
  url: string;
  expiresAt: string;
  accessCount: number;
  isPublic: boolean;
}

interface BuildPanelProps {
  projectId: string;
  onDeployReady?: (buildId: string) => void;
  className?: string;
}

// ── Helpers ────────────────────────────────────────────────────────

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDuration = (ms: number): string => {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
};

const timeAgo = (date: string): string => {
  const diff = Date.now() - new Date(date).getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

const STATUS_STYLES: Record<BuildStatus, { bg: string; text: string; dot: string }> = {
  queued: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', dot: 'bg-yellow-400' },
  building: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
  testing: { bg: 'bg-purple-500/10', text: 'text-purple-400', dot: 'bg-purple-400' },
  optimizing: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', dot: 'bg-cyan-400' },
  success: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' },
  cancelled: { bg: 'bg-zinc-500/10', text: 'text-zinc-400', dot: 'bg-zinc-500' },
};

const TARGET_STYLES: Record<BuildTarget, { bg: string; text: string; label: string }> = {
  production: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', label: 'Production' },
  staging: { bg: 'bg-amber-500/15', text: 'text-amber-400', label: 'Staging' },
  preview: { bg: 'bg-blue-500/15', text: 'text-blue-400', label: 'Preview' },
  development: { bg: 'bg-violet-500/15', text: 'text-violet-400', label: 'Development' },
};

const DEFAULT_STAGES: BuildStage[] = [
  { id: 'detect', name: 'Detect', status: 'pending' },
  { id: 'install', name: 'Install', status: 'pending' },
  { id: 'lint', name: 'Lint', status: 'pending' },
  { id: 'test', name: 'Test', status: 'pending' },
  { id: 'build', name: 'Build', status: 'pending' },
  { id: 'optimize', name: 'Optimize', status: 'pending' },
  { id: 'package', name: 'Package', status: 'pending' },
];

const STAGE_ICONS: Record<string, React.ReactNode> = {
  detect: <FileSearch size={14} />,
  install: <Download size={14} />,
  lint: <AlertTriangle size={14} />,
  test: <TestTube size={14} />,
  build: <Package size={14} />,
  optimize: <Gauge size={14} />,
  security: <Shield size={14} />,
  package: <Zap size={14} />,
};

// ── Default data for demo ──────────────────────────────────────────

const createDemoBuild = (num: number, status: BuildStatus, target: BuildTarget, minutesAgo: number): Build => ({
  id: `build-${num}-${Math.random().toString(36).slice(2, 8)}`,
  number: num,
  projectId: 'demo',
  status,
  target,
  stages: DEFAULT_STAGES.map(s => ({
    ...s,
    status: status === 'success' ? 'success' as const :
            status === 'failed' && s.id === 'build' ? 'failed' as const :
            status === 'failed' && ['detect', 'install', 'lint', 'test'].includes(s.id) ? 'success' as const :
            'pending' as const,
    duration: status === 'success' ? Math.floor(Math.random() * 3000) + 500 : undefined,
  })),
  logs: [],
  duration: status === 'success' ? Math.floor(Math.random() * 30000) + 5000 :
            status === 'failed' ? Math.floor(Math.random() * 15000) + 3000 : undefined,
  triggeredBy: 'manual',
  createdAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
  finishedAt: ['success', 'failed'].includes(status) ? new Date(Date.now() - (minutesAgo - 1) * 60000).toISOString() : undefined,
  artifacts: status === 'success' ? [
    { id: `art-${num}-1`, name: `build-${num}.zip`, size: Math.floor(Math.random() * 2000000) + 500000, type: 'archive', createdAt: new Date().toISOString() },
    { id: `art-${num}-2`, name: 'bundle-report.html', size: 45000, type: 'report', createdAt: new Date().toISOString() },
  ] : [],
  commit: `${Math.random().toString(36).slice(2, 9)}`,
  branch: target === 'production' ? 'main' : target === 'staging' ? 'staging' : 'feature/dev',
  outputSize: status === 'success' ? Math.floor(Math.random() * 3000000) + 800000 : undefined,
  fileCount: status === 'success' ? Math.floor(Math.random() * 200) + 30 : undefined,
  warnings: status === 'success' ? Math.floor(Math.random() * 5) : undefined,
  errors: status === 'failed' ? Math.floor(Math.random() * 3) + 1 : 0,
});

// ── Component ──────────────────────────────────────────────────────

const BuildPanel: React.FC<BuildPanelProps> = ({ projectId, onDeployReady, className = '' }) => {
  const [activeTab, setActiveTab] = useState<BuildTab>('pipeline');
  const [builds, setBuilds] = useState<Build[]>(() => [
    createDemoBuild(3, 'success', 'production', 10),
    createDemoBuild(2, 'failed', 'staging', 45),
    createDemoBuild(1, 'success', 'preview', 120),
  ]);
  const [activeBuild, setActiveBuild] = useState<Build | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [expandedHistoryBuild, setExpandedHistoryBuild] = useState<string | null>(null);
  const [config, setConfig] = useState<BuildConfig>({
    target: 'production',
    minify: true,
    sourceMaps: false,
    treeshake: true,
    analyze: true,
    autoTest: true,
    autoLint: true,
    autoDeploy: false,
    outputDir: 'dist',
    envFile: '.env.production',
  });
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const buildTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Cleanup timer
  useEffect(() => () => {
    if (buildTimerRef.current) clearInterval(buildTimerRef.current);
  }, []);

  // Simulate build process
  const handleStartBuild = useCallback(() => {
    if (isBuilding) return;
    setIsBuilding(true);
    setActiveTab('pipeline');
    setLogs([]);

    const buildNumber = builds.length > 0 ? Math.max(...builds.map(b => b.number)) + 1 : 1;
    const newBuild: Build = {
      id: `build-${buildNumber}-${Math.random().toString(36).slice(2, 8)}`,
      number: buildNumber,
      projectId,
      status: 'queued',
      target: config.target,
      stages: DEFAULT_STAGES.map(s => ({ ...s, status: 'pending' as const })),
      logs: [],
      triggeredBy: 'manual',
      createdAt: new Date().toISOString(),
      artifacts: [],
      branch: config.target === 'production' ? 'main' : 'dev',
      commit: Math.random().toString(36).slice(2, 9),
      warnings: 0,
      errors: 0,
    };

    setActiveBuild(newBuild);

    const stageNames = DEFAULT_STAGES.map(s => s.id);
    let stageIndex = 0;
    const stageOrder = config.autoLint && config.autoTest ? stageNames :
      stageNames.filter(s => (s !== 'lint' || config.autoLint) && (s !== 'test' || config.autoTest));

    const appendLog = (msg: string) => setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

    appendLog(`Build #${buildNumber} started → ${config.target}`);
    appendLog(`Output: ${config.outputDir} | Minify: ${config.minify} | Treeshake: ${config.treeshake}`);

    buildTimerRef.current = setInterval(() => {
      if (stageIndex >= stageOrder.length) {
        // Build complete
        if (buildTimerRef.current) clearInterval(buildTimerRef.current);
        const duration = Math.floor(Math.random() * 20000) + 8000;
        const outputSize = Math.floor(Math.random() * 2500000) + 600000;
        const fileCount = Math.floor(Math.random() * 150) + 25;
        const warnings = Math.floor(Math.random() * 4);

        setActiveBuild(prev => prev ? {
          ...prev,
          status: 'success',
          duration,
          finishedAt: new Date().toISOString(),
          outputSize,
          fileCount,
          warnings,
          artifacts: [
            { id: `art-${buildNumber}-1`, name: `build-${buildNumber}.zip`, size: outputSize, type: 'archive', createdAt: new Date().toISOString() },
            { id: `art-${buildNumber}-2`, name: 'bundle-analysis.html', size: 52000, type: 'report', createdAt: new Date().toISOString() },
            { id: `art-${buildNumber}-3`, name: `${config.outputDir}/`, size: outputSize, type: 'bundle', createdAt: new Date().toISOString() },
          ],
        } : prev);

        appendLog(`✓ Build #${buildNumber} completed in ${formatDuration(duration)}`);
        appendLog(`  Output: ${formatSize(outputSize)} (${fileCount} files, ${warnings} warnings)`);

        setBuilds(prev => {
          const completed: Build = {
            ...newBuild,
            status: 'success',
            duration,
            finishedAt: new Date().toISOString(),
            outputSize,
            fileCount,
            warnings,
            stages: DEFAULT_STAGES.map(s => ({ ...s, status: 'success' as const, duration: Math.floor(Math.random() * 3000) + 500 })),
            artifacts: [
              { id: `art-${buildNumber}-1`, name: `build-${buildNumber}.zip`, size: outputSize, type: 'archive', createdAt: new Date().toISOString() },
              { id: `art-${buildNumber}-2`, name: 'bundle-analysis.html', size: 52000, type: 'report', createdAt: new Date().toISOString() },
            ],
          };
          return [completed, ...prev];
        });

        setIsBuilding(false);
        onDeployReady?.(newBuild.id);
        return;
      }

      const currentStageId = stageOrder[stageIndex];
      const stage = DEFAULT_STAGES.find(s => s.id === currentStageId)!;

      // Mark current stage as running
      setActiveBuild(prev => prev ? {
        ...prev,
        status: currentStageId === 'test' ? 'testing' : currentStageId === 'optimize' ? 'optimizing' : 'building',
        stages: prev.stages.map(s =>
          s.id === currentStageId ? { ...s, status: 'running' as const } :
          stageOrder.indexOf(s.id) < stageIndex ? { ...s, status: 'success' as const, duration: Math.floor(Math.random() * 2000) + 300 } : s
        ),
      } : prev);

      appendLog(`▸ ${stage.name}...`);

      // After a delay, mark as success
      setTimeout(() => {
        setActiveBuild(prev => prev ? {
          ...prev,
          stages: prev.stages.map(s =>
            s.id === currentStageId ? { ...s, status: 'success' as const, duration: Math.floor(Math.random() * 2000) + 300 } : s
          ),
        } : prev);
        appendLog(`  ✓ ${stage.name} passed`);
      }, 600);

      stageIndex++;
    }, 1200);
  }, [isBuilding, builds, projectId, config, onDeployReady]);

  // Cancel build
  const handleCancel = useCallback(() => {
    if (buildTimerRef.current) clearInterval(buildTimerRef.current);
    setActiveBuild(prev => prev ? { ...prev, status: 'cancelled' } : prev);
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ✕ Build cancelled by user`]);
    setIsBuilding(false);
  }, []);

  // Delete build from history
  const handleDeleteBuild = useCallback((buildId: string) => {
    setBuilds(prev => prev.filter(b => b.id !== buildId));
    if (expandedHistoryBuild === buildId) setExpandedHistoryBuild(null);
  }, [expandedHistoryBuild]);

  // Create share link
  const handleCreateShareLink = useCallback((_buildId: string, isPublic: boolean) => {
    const link: ShareLink = {
      id: Math.random().toString(36).slice(2, 10),
      url: `https://studio.onelastai.co/builds/share/${Math.random().toString(36).slice(2, 14)}`,
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      accessCount: 0,
      isPublic,
    };
    setShareLinks(prev => [link, ...prev]);
  }, []);

  // Copy to clipboard
  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // ── Tab: Pipeline ──────────────────────────────────────────────

  const renderPipeline = () => (
    <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 overflow-auto">
      {/* Left — Pipeline visualization */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Quick Actions Bar */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleStartBuild}
            disabled={isBuilding}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-sm font-bold text-white transition-all shadow-lg shadow-violet-500/20 active:scale-95"
          >
            {isBuilding ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {isBuilding ? 'Building...' : 'Start Build'}
          </button>
          {isBuilding && (
            <button onClick={handleCancel} className="flex items-center gap-1.5 px-3 py-2 bg-red-500/15 hover:bg-red-500/25 rounded-lg text-xs font-medium text-red-400 transition-colors">
              <Square size={12} /> Cancel
            </button>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <select
              value={config.target}
              onChange={e => setConfig(prev => ({ ...prev, target: e.target.value as BuildTarget }))}
              className="px-3 py-2 bg-white/[0.04] border border-white/[0.08] rounded-lg text-xs text-gray-300 outline-none focus:border-violet-500/40"
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="preview">Preview</option>
              <option value="development">Development</option>
            </select>
            <div className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${TARGET_STYLES[config.target].bg} ${TARGET_STYLES[config.target].text}`}>
              {TARGET_STYLES[config.target].label}
            </div>
          </div>
        </div>

        {/* Pipeline Stages — Horizontal Flow */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {(activeBuild?.stages || DEFAULT_STAGES).map((stage, i, arr) => {
              const style = stage.status === 'running' ? 'bg-blue-500/20 border-blue-500/40 text-blue-300' :
                            stage.status === 'success' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' :
                            stage.status === 'failed' ? 'bg-red-500/15 border-red-500/30 text-red-300' :
                            stage.status === 'skipped' ? 'bg-zinc-500/10 border-zinc-500/20 text-zinc-500 line-through' :
                            'bg-white/[0.03] border-white/[0.08] text-zinc-500';
              return (
                <React.Fragment key={stage.id}>
                  <button
                    onClick={() => setExpandedStage(expandedStage === stage.id ? null : stage.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all hover:scale-[1.02] ${style}`}
                  >
                    {stage.status === 'running' ? <Loader2 size={12} className="animate-spin" /> :
                     stage.status === 'success' ? <CheckCircle2 size={12} /> :
                     stage.status === 'failed' ? <XCircle size={12} /> :
                     STAGE_ICONS[stage.id] || <CircleDot size={12} />}
                    <span>{stage.name}</span>
                    {stage.duration != null && (
                      <span className="text-[10px] opacity-60">{formatDuration(stage.duration)}</span>
                    )}
                  </button>
                  {i < arr.length - 1 && <ChevronRight size={12} className="text-zinc-600 shrink-0" />}
                </React.Fragment>
              );
            })}
          </div>

          {/* Expanded stage details */}
          {expandedStage && (
            <div className="mt-3 p-3 bg-black/20 rounded-lg border border-white/[0.04]">
              <div className="flex items-center gap-2 mb-2">
                {STAGE_ICONS[expandedStage]}
                <span className="text-xs font-semibold text-white capitalize">{expandedStage} Stage</span>
              </div>
              <div className="text-[11px] text-zinc-400 space-y-1 font-mono">
                <div>Status: {(activeBuild?.stages || DEFAULT_STAGES).find(s => s.id === expandedStage)?.status || 'pending'}</div>
                <div>Duration: {(activeBuild?.stages || DEFAULT_STAGES).find(s => s.id === expandedStage)?.duration ? formatDuration((activeBuild?.stages || DEFAULT_STAGES).find(s => s.id === expandedStage)!.duration!) : '—'}</div>
              </div>
            </div>
          )}
        </div>

        {/* Build Logs */}
        <div className="bg-black/30 border border-white/[0.06] rounded-xl overflow-hidden flex-1 min-h-[200px]">
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Terminal size={12} className="text-zinc-500" />
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">Build Output</span>
            </div>
            {logs.length > 0 && (
              <button onClick={() => setLogs([])} className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors">Clear</button>
            )}
          </div>
          <div className="p-3 max-h-[300px] overflow-y-auto font-mono text-[11px] space-y-0.5 custom-scrollbar">
            {logs.length === 0 ? (
              <div className="text-zinc-600 py-8 text-center text-xs">No build output yet. Click &quot;Start Build&quot; to begin.</div>
            ) : logs.map((line, i) => (
              <div key={i} className={`leading-5 ${
                line.includes('✕') || line.includes('ERROR') || line.includes('error') ? 'text-red-400' :
                line.includes('warn') || line.includes('WARN') ? 'text-yellow-400' :
                line.includes('✓') || line.includes('completed') ? 'text-emerald-400' :
                line.includes('▸') ? 'text-blue-400' :
                'text-zinc-400'
              }`}>{line}</div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>

      {/* Right — Build Stats Sidebar */}
      <div className="w-full lg:w-72 shrink-0 space-y-4">
        {/* Current / Last Build Overview */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <BarChart3 size={12} className="text-violet-400" /> Build Overview
          </h3>
          {(() => {
            const b = activeBuild || builds[0];
            if (!b) return <div className="text-xs text-zinc-500">No builds yet</div>;
            const style = STATUS_STYLES[b.status];
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500">Status</span>
                  <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${style.bg} ${style.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot} ${b.status === 'building' || b.status === 'testing' ? 'animate-pulse' : ''}`} />
                    {b.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500">Build</span>
                  <span className="text-[10px] text-white font-mono">#{b.number}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500">Target</span>
                  <span className={`text-[10px] font-medium ${TARGET_STYLES[b.target].text}`}>{TARGET_STYLES[b.target].label}</span>
                </div>
                {b.duration && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Duration</span>
                    <span className="text-[10px] text-white font-mono">{formatDuration(b.duration)}</span>
                  </div>
                )}
                {b.outputSize && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Output</span>
                    <span className="text-[10px] text-white font-mono">{formatSize(b.outputSize)}</span>
                  </div>
                )}
                {b.fileCount && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Files</span>
                    <span className="text-[10px] text-white font-mono">{b.fileCount}</span>
                  </div>
                )}
                {b.commit && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Commit</span>
                    <span className="text-[10px] text-cyan-400 font-mono">{b.commit}</span>
                  </div>
                )}
                {b.branch && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Branch</span>
                    <span className="text-[10px] text-violet-400 font-mono flex items-center gap-1"><GitBranch size={10} />{b.branch}</span>
                  </div>
                )}
                {(b.warnings ?? 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Warnings</span>
                    <span className="text-[10px] text-yellow-400 font-mono">{b.warnings}</span>
                  </div>
                )}
                {(b.errors ?? 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Errors</span>
                    <span className="text-[10px] text-red-400 font-mono">{b.errors}</span>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Quick Config Toggles */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Settings size={12} className="text-emerald-400" /> Quick Config
          </h3>
          {([
            { key: 'minify' as const, label: 'Minify', icon: <Zap size={12} /> },
            { key: 'treeshake' as const, label: 'Tree Shake', icon: <Layers size={12} /> },
            { key: 'sourceMaps' as const, label: 'Source Maps', icon: <FileCode size={12} /> },
            { key: 'autoTest' as const, label: 'Auto Test', icon: <TestTube size={12} /> },
            { key: 'autoLint' as const, label: 'Auto Lint', icon: <AlertTriangle size={12} /> },
            { key: 'analyze' as const, label: 'Bundle Analyze', icon: <BarChart3 size={12} /> },
            { key: 'autoDeploy' as const, label: 'Auto Deploy', icon: <Rocket size={12} /> },
          ]).map(opt => (
            <button
              key={opt.key}
              onClick={() => setConfig(prev => ({ ...prev, [opt.key]: !prev[opt.key] }))}
              className="flex items-center justify-between w-full px-2 py-1.5 rounded-lg hover:bg-white/[0.04] transition-colors group"
            >
              <div className="flex items-center gap-2 text-zinc-400 group-hover:text-zinc-300">
                {opt.icon}
                <span className="text-[11px]">{opt.label}</span>
              </div>
              <div className={`w-7 h-4 rounded-full transition-colors ${config[opt.key] ? 'bg-violet-500' : 'bg-zinc-700'}`}>
                <div className={`w-3 h-3 rounded-full bg-white shadow-sm transform transition-transform mt-0.5 ${config[opt.key] ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
              </div>
            </button>
          ))}
        </div>

        {/* Artifact download if available */}
        {activeBuild?.artifacts && activeBuild.artifacts.length > 0 && activeBuild.status === 'success' && (
          <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-xl p-4 space-y-2">
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
              <Archive size={12} /> Artifacts
            </h3>
            {activeBuild.artifacts.map(a => (
              <button key={a.id} className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg hover:bg-emerald-500/10 transition-colors text-left">
                <Download size={12} className="text-emerald-400" />
                <span className="text-[11px] text-emerald-300 truncate flex-1">{a.name}</span>
                <span className="text-[10px] text-zinc-500">{formatSize(a.size)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ── Tab: History ──────────────────────────────────────────────

  const renderHistory = () => (
    <div className="flex-1 overflow-auto p-4">
      <div className="max-w-4xl mx-auto space-y-2">
        {builds.length === 0 ? (
          <div className="text-center py-16">
            <Archive size={32} className="mx-auto text-zinc-600 mb-3" />
            <p className="text-sm text-zinc-500">No build history</p>
            <p className="text-xs text-zinc-600 mt-1">Start a build to see it here</p>
          </div>
        ) : builds.map(build => {
          const style = STATUS_STYLES[build.status];
          const isExpanded = expandedHistoryBuild === build.id;
          return (
            <div key={build.id} className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden transition-colors hover:border-white/[0.1]">
              <button onClick={() => setExpandedHistoryBuild(isExpanded ? null : build.id)} className="flex items-center w-full px-4 py-3 text-left gap-3">
                {/* Status indicator */}
                <div className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
                {/* Build number */}
                <span className="text-xs font-bold text-white w-12 shrink-0">#{build.number}</span>
                {/* Target badge */}
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${TARGET_STYLES[build.target].bg} ${TARGET_STYLES[build.target].text} shrink-0`}>
                  {TARGET_STYLES[build.target].label}
                </span>
                {/* Status */}
                <span className={`text-[10px] font-semibold ${style.text} shrink-0`}>{build.status}</span>
                {/* Spacer */}
                <div className="flex-1" />
                {/* Branch */}
                {build.branch && (
                  <span className="text-[10px] text-zinc-500 flex items-center gap-1 shrink-0"><GitBranch size={10} />{build.branch}</span>
                )}
                {/* Duration */}
                {build.duration && (
                  <span className="text-[10px] text-zinc-500 flex items-center gap-1 shrink-0"><Timer size={10} />{formatDuration(build.duration)}</span>
                )}
                {/* Size */}
                {build.outputSize && (
                  <span className="text-[10px] text-zinc-500 flex items-center gap-1 shrink-0"><HardDrive size={10} />{formatSize(build.outputSize)}</span>
                )}
                {/* Time ago */}
                <span className="text-[10px] text-zinc-600 shrink-0">{timeAgo(build.createdAt)}</span>
                {/* Expand chevron */}
                {isExpanded ? <ChevronUp size={14} className="text-zinc-500" /> : <ChevronDown size={14} className="text-zinc-500" />}
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 border-t border-white/[0.04] pt-3 space-y-3">
                  {/* Stages */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {build.stages.map((stage, i) => (
                      <React.Fragment key={stage.id}>
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium ${
                          stage.status === 'success' ? 'bg-emerald-500/15 text-emerald-300' :
                          stage.status === 'failed' ? 'bg-red-500/15 text-red-300' :
                          'bg-white/[0.04] text-zinc-500'
                        }`}>
                          {stage.status === 'success' ? <CheckCircle2 size={10} /> : stage.status === 'failed' ? <XCircle size={10} /> : STAGE_ICONS[stage.id]}
                          {stage.name}
                          {stage.duration && <span className="opacity-60 ml-1">{formatDuration(stage.duration)}</span>}
                        </div>
                        {i < build.stages.length - 1 && <ChevronRight size={8} className="text-zinc-700" />}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Artifacts */}
                  {build.artifacts.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase">Artifacts</span>
                      {build.artifacts.map(a => (
                        <div key={a.id} className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/[0.02] text-[11px]">
                          <Archive size={11} className="text-zinc-500" />
                          <span className="text-zinc-300 truncate flex-1">{a.name}</span>
                          <span className="text-zinc-500">{formatSize(a.size)}</span>
                          <button className="text-zinc-500 hover:text-emerald-400 transition-colors"><Download size={12} /></button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <button className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-500/10 hover:bg-violet-500/20 rounded-lg text-[10px] font-medium text-violet-300 transition-colors">
                      <RotateCcw size={10} /> Rebuild
                    </button>
                    <button
                      onClick={() => handleCreateShareLink(build.id, true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg text-[10px] font-medium text-blue-300 transition-colors"
                    >
                      <Share2 size={10} /> Share
                    </button>
                    {build.artifacts.length > 0 && (
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] font-medium text-emerald-300 transition-colors">
                        <Download size={10} /> Download All
                      </button>
                    )}
                    <div className="flex-1" />
                    <button
                      onClick={() => handleDeleteBuild(build.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-[10px] font-medium text-red-400 transition-colors"
                    >
                      <Trash2 size={10} /> Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── Tab: Artifacts ──────────────────────────────────────────────

  const allArtifacts = builds.flatMap(b => b.artifacts.map(a => ({ ...a, buildNumber: b.number, buildStatus: b.status })));

  const renderArtifacts = () => (
    <div className="flex-1 overflow-auto p-4">
      <div className="max-w-4xl mx-auto">
        {allArtifacts.length === 0 ? (
          <div className="text-center py-16">
            <FolderOpen size={32} className="mx-auto text-zinc-600 mb-3" />
            <p className="text-sm text-zinc-500">No artifacts</p>
            <p className="text-xs text-zinc-600 mt-1">Build artifacts will appear here after successful builds</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allArtifacts.map(a => (
              <div key={a.id} className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 hover:border-white/[0.1] transition-colors group">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    a.type === 'archive' ? 'bg-violet-500/15 text-violet-400' :
                    a.type === 'report' ? 'bg-cyan-500/15 text-cyan-400' :
                    a.type === 'bundle' ? 'bg-emerald-500/15 text-emerald-400' :
                    'bg-zinc-500/15 text-zinc-400'
                  }`}>
                    {a.type === 'archive' ? <Archive size={18} /> :
                     a.type === 'report' ? <BarChart3 size={18} /> :
                     a.type === 'bundle' ? <Box size={18} /> :
                     <FileCode size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{a.name}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Build #{a.buildNumber} · {formatSize(a.size)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-violet-500/10 hover:bg-violet-500/20 rounded-lg text-[10px] font-medium text-violet-300 transition-colors">
                    <Download size={10} /> Download
                  </button>
                  <button className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-lg text-[10px] font-medium text-zinc-400 transition-colors">
                    <Share2 size={10} />
                  </button>
                  <button className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-lg text-[10px] font-medium text-zinc-400 hover:text-red-400 transition-colors">
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ── Tab: Settings ──────────────────────────────────────────────

  const renderSettings = () => (
    <div className="flex-1 overflow-auto p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Build Configuration */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><Settings size={14} className="text-violet-400" /> Build Configuration</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Output Directory</label>
              <input
                value={config.outputDir}
                onChange={e => setConfig(prev => ({ ...prev, outputDir: e.target.value }))}
                className="w-full px-3 py-2 bg-black/30 border border-white/[0.08] rounded-lg text-xs text-white outline-none focus:border-violet-500/40"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Environment File</label>
              <input
                value={config.envFile}
                onChange={e => setConfig(prev => ({ ...prev, envFile: e.target.value }))}
                className="w-full px-3 py-2 bg-black/30 border border-white/[0.08] rounded-lg text-xs text-white outline-none focus:border-violet-500/40"
              />
            </div>
          </div>
        </div>

        {/* Pipeline Steps */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><Layers size={14} className="text-cyan-400" /> Pipeline Steps</h3>
          <div className="space-y-2">
            {([
              { key: 'autoLint' as const, label: 'Lint Check', desc: 'Run eslint before build', icon: <AlertTriangle size={14} className="text-yellow-400" /> },
              { key: 'autoTest' as const, label: 'Run Tests', desc: 'Execute test suite', icon: <TestTube size={14} className="text-purple-400" /> },
              { key: 'minify' as const, label: 'Minify Output', desc: 'Compress JS/CSS for production', icon: <Zap size={14} className="text-amber-400" /> },
              { key: 'treeshake' as const, label: 'Tree Shaking', desc: 'Remove unused code', icon: <Layers size={14} className="text-emerald-400" /> },
              { key: 'sourceMaps' as const, label: 'Source Maps', desc: 'Generate .map files for debugging', icon: <FileCode size={14} className="text-blue-400" /> },
              { key: 'analyze' as const, label: 'Bundle Analysis', desc: 'Generate size report', icon: <BarChart3 size={14} className="text-cyan-400" /> },
              { key: 'autoDeploy' as const, label: 'Auto Deploy', desc: 'Deploy after successful build', icon: <Rocket size={14} className="text-violet-400" /> },
            ]).map(opt => (
              <div key={opt.key} className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.08] transition-colors">
                <div className="flex items-center gap-3">
                  {opt.icon}
                  <div>
                    <p className="text-xs font-medium text-white">{opt.label}</p>
                    <p className="text-[10px] text-zinc-500">{opt.desc}</p>
                  </div>
                </div>
                <button
                  onClick={() => setConfig(prev => ({ ...prev, [opt.key]: !prev[opt.key] }))}
                  className={`w-9 h-5 rounded-full transition-colors ${config[opt.key] ? 'bg-violet-500' : 'bg-zinc-700'}`}
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform mt-[3px] ${config[opt.key] ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-red-500/5 border border-red-500/15 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-red-400 flex items-center gap-2"><AlertTriangle size={14} /> Danger Zone</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-white">Clear Build History</p>
              <p className="text-[10px] text-zinc-500">Remove all build records and artifacts</p>
            </div>
            <button
              onClick={() => { setBuilds([]); setActiveBuild(null); setLogs([]); }}
              className="px-4 py-1.5 bg-red-500/15 hover:bg-red-500/25 rounded-lg text-[10px] font-semibold text-red-400 transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Tab: Share ──────────────────────────────────────────────

  const renderShare = () => (
    <div className="flex-1 overflow-auto p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Share Controls */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><Share2 size={14} className="text-blue-400" /> Share Build</h3>
          <p className="text-xs text-zinc-400">Create shareable links to your build artifacts and reports.</p>
          <div className="flex gap-2">
            <button
              onClick={() => handleCreateShareLink('latest', true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500/15 hover:bg-blue-500/25 rounded-lg text-xs font-medium text-blue-300 transition-colors"
            >
              <Globe size={12} /> Public Link
            </button>
            <button
              onClick={() => handleCreateShareLink('latest', false)}
              className="flex items-center gap-2 px-4 py-2 bg-violet-500/15 hover:bg-violet-500/25 rounded-lg text-xs font-medium text-violet-300 transition-colors"
            >
              <Link size={12} /> Private Link
            </button>
          </div>
        </div>

        {/* Active Links */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 space-y-3">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Active Links</h3>
          {shareLinks.length === 0 ? (
            <div className="text-center py-8">
              <Link size={24} className="mx-auto text-zinc-600 mb-2" />
              <p className="text-xs text-zinc-500">No share links created yet</p>
            </div>
          ) : shareLinks.map(link => (
            <div key={link.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${link.isPublic ? 'bg-blue-500/15 text-blue-400' : 'bg-violet-500/15 text-violet-400'}`}>
                {link.isPublic ? <Globe size={14} /> : <Link size={14} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-white font-mono truncate">{link.url}</p>
                <p className="text-[10px] text-zinc-500">{link.isPublic ? 'Public' : 'Private'} · Expires {timeAgo(link.expiresAt)}</p>
              </div>
              <button
                onClick={() => handleCopy(link.url, link.id)}
                className="p-1.5 rounded-md hover:bg-white/[0.06] text-zinc-400 hover:text-white transition-colors"
              >
                {copiedId === link.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              </button>
              <button
                onClick={() => setShareLinks(prev => prev.filter(l => l.id !== link.id))}
                className="p-1.5 rounded-md hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Tab Buttons Config ──────────────────────────────────────────

  const tabs: { id: BuildTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'pipeline', label: 'Pipeline', icon: <Cpu size={14} /> },
    { id: 'history', label: 'History', icon: <Clock size={14} />, count: builds.length },
    { id: 'artifacts', label: 'Artifacts', icon: <Archive size={14} />, count: allArtifacts.length },
    { id: 'settings', label: 'Settings', icon: <Settings size={14} /> },
    { id: 'share', label: 'Share', icon: <Share2 size={14} />, count: shareLinks.length },
  ];

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0a] ${className}`}>
      {/* Tab Bar */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-white/[0.06] shrink-0 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/25'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.count != null && tab.count > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${activeTab === tab.id ? 'bg-violet-500/30 text-violet-200' : 'bg-white/[0.06] text-zinc-500'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}

        {/* Right side — build count */}
        <div className="ml-auto flex items-center gap-3">
          {isBuilding && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/15 rounded-full text-[10px] text-blue-300 font-semibold">
              <Loader2 size={10} className="animate-spin" /> Building...
            </span>
          )}
          <span className="text-[10px] text-zinc-600">{builds.length} builds</span>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'pipeline' && renderPipeline()}
      {activeTab === 'history' && renderHistory()}
      {activeTab === 'artifacts' && renderArtifacts()}
      {activeTab === 'settings' && renderSettings()}
      {activeTab === 'share' && renderShare()}
    </div>
  );
};

export default BuildPanel;
