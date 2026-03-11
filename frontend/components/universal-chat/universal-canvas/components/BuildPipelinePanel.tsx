/**
 * BuildPipelinePanel
 *
 * Build pipeline UI for universal-chat universal-canvas projects.
 * - Start new builds (server-side validation + linting)
 * - View build history with status badges
 * - Stream/view build logs
 * - Cancel running builds
 */
'use client';

import { useState, useEffect, useRef } from 'react';
import type { BuildRecord } from '../hooks/useCanvasBuildPipeline';

// =============================================================================
// STATUS HELPERS
// =============================================================================

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  pending:   { label: 'Pending',   color: 'text-yellow-400', bg: 'bg-yellow-500/20', icon: '⏳' },
  building:  { label: 'Building',  color: 'text-blue-400',   bg: 'bg-blue-500/20',   icon: '🔄' },
  success:   { label: 'Success',   color: 'text-green-400',  bg: 'bg-green-500/20',  icon: '✓' },
  failed:    { label: 'Failed',    color: 'text-red-400',    bg: 'bg-red-500/20',    icon: '✗' },
  cancelled: { label: 'Cancelled', color: 'text-zinc-400',   bg: 'bg-zinc-500/20',   icon: '⊘' },
};

// =============================================================================
// PROPS
// =============================================================================

interface BuildPipelinePanelProps {
  projectId: string | null;
  builds: BuildRecord[];
  activeBuild: BuildRecord | null;
  logs: string[];
  isBuilding: boolean;
  buildError: string | null;
  onStartBuild: (projectId: string) => Promise<BuildRecord | null>;
  onCancelBuild: (buildId: string, projectId?: string) => Promise<void>;
  onLoadBuilds: (projectId: string) => void;
  onClearError: () => void;
  onClose?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export default function BuildPipelinePanel({
  projectId,
  builds,
  activeBuild,
  logs,
  isBuilding,
  buildError,
  onStartBuild,
  onCancelBuild,
  onLoadBuilds,
  onClearError,
  onClose,
}: BuildPipelinePanelProps) {
  const [expandedBuild, setExpandedBuild] = useState<string | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Load builds on mount / project change
  useEffect(() => {
    if (projectId) onLoadBuilds(projectId);
  }, [projectId, onLoadBuilds]);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Auto-expand active build
  useEffect(() => {
    if (activeBuild) setExpandedBuild(activeBuild.id);
  }, [activeBuild?.id]);

  const isRunning = activeBuild && ['pending', 'building'].includes(activeBuild.status);

  const handleStart = async () => {
    if (!projectId) return;
    onClearError();
    await onStartBuild(projectId);
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch { return iso; }
  };

  if (!projectId) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-sm text-zinc-500">Save your project first to enable builds.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header / Actions */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/10">
        <button
          onClick={handleStart}
          disabled={!!isRunning || isBuilding}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-md text-xs font-medium text-white transition-colors"
        >
          {isBuilding ? (
            <>
              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Building...
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 010 1.972l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z" />
              </svg>
              Start Build
            </>
          )}
        </button>
        {isRunning && activeBuild && (
          <button
            onClick={() => onCancelBuild(activeBuild.id, projectId)}
            className="px-2 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-md transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          onClick={() => projectId && onLoadBuilds(projectId)}
          className="ml-auto p-1.5 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          title="Refresh"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
          </svg>
        </button>
      </div>

      {/* Error banner */}
      {buildError && (
        <div className="mx-3 mt-2 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400 flex items-start gap-2">
          <span className="shrink-0 mt-0.5">✗</span>
          <span className="flex-1">{buildError}</span>
          <button onClick={onClearError} className="shrink-0 text-red-500 hover:text-red-300">✕</button>
        </div>
      )}

      {/* Active build logs */}
      {(isRunning || (activeBuild && logs.length > 0)) && (
        <div className="mx-3 mt-2 max-h-48 overflow-y-auto bg-zinc-950 border border-white/10 rounded-lg">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/5">
            <span className="text-[10px] font-mono text-zinc-500">
              Build v{activeBuild?.version} — {STATUS_CONFIG[activeBuild?.status || 'pending']?.label}
            </span>
            {activeBuild && (
              <span className={`text-[10px] ${STATUS_CONFIG[activeBuild.status]?.color}`}>
                {STATUS_CONFIG[activeBuild.status]?.icon}
              </span>
            )}
          </div>
          <div className="p-2 font-mono text-[11px] leading-relaxed text-zinc-300 space-y-0.5">
            {logs.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith('✓') ? 'text-green-400'
                    : line.startsWith('✗') ? 'text-red-400'
                    : line.startsWith('⚠') ? 'text-yellow-400'
                    : ''
                }
              >
                {line || '\u00A0'}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      )}

      {/* Build history */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 custom-scrollbar">
        {builds.length === 0 && !isBuilding && (
          <div className="text-center py-6 text-sm text-zinc-500">
            No builds yet. Click &ldquo;Start Build&rdquo; to validate your project.
          </div>
        )}
        {builds.map((build) => {
          const cfg = STATUS_CONFIG[build.status] || STATUS_CONFIG.pending;
          const isExpanded = expandedBuild === build.id;
          return (
            <div
              key={build.id}
              className="border border-white/10 rounded-lg overflow-hidden"
            >
              <button
                onClick={() => setExpandedBuild(isExpanded ? null : build.id)}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/5 transition-colors text-left"
              >
                <span className={`text-xs ${cfg.color}`}>{cfg.icon}</span>
                <span className="text-xs font-medium text-white">v{build.version}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                  {cfg.label}
                </span>
                <span className="ml-auto text-[10px] text-zinc-500">
                  {formatTime(build.createdAt)}
                </span>
                <svg
                  className={`w-3 h-3 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>
              {isExpanded && (
                <div className="px-3 py-2 border-t border-white/5 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 space-y-0.5 max-h-32 overflow-y-auto">
                  {build.logs ? (
                    build.logs.split('\n').map((line: string, i: number) => (
                      <div
                        key={i}
                        className={
                          line.startsWith('✓') ? 'text-green-400'
                            : line.startsWith('✗') ? 'text-red-400'
                            : line.startsWith('⚠') ? 'text-yellow-400'
                            : ''
                        }
                      >
                        {line || '\u00A0'}
                      </div>
                    ))
                  ) : build.errorMessage ? (
                    <div className="text-red-400">{build.errorMessage}</div>
                  ) : (
                    <div className="text-zinc-500 italic">No logs available</div>
                  )}
                  {build.duration != null && (
                    <div className="pt-1 text-zinc-500">Duration: {build.duration}s</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
