/**
 * MONITOR PANEL
 * Real-time deployment monitoring, logs, and analytics
 */

import React, { useState, useEffect } from 'react';
import type { ProjectStatus } from '../../../types/project';

interface DeployLog {
  id: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  timestamp: number;
}

interface MonitorStats {
  requests: number;
  errors: number;
  avgResponseTime: number;
  uptime: number;
  lastDeployAt?: number;
  buildDuration?: number;
}

interface MonitorPanelProps {
  projectStatus: ProjectStatus;
  deploymentUrl?: string;
  buildStatus: string;
  deployStatus: string;
  logs: DeployLog[];
  stats: MonitorStats;
}

const LEVEL_STYLES: Record<string, { dot: string; text: string }> = {
  info: { dot: 'bg-blue-400', text: 'text-blue-300' },
  warn: { dot: 'bg-amber-400', text: 'text-amber-300' },
  error: { dot: 'bg-red-400', text: 'text-red-300' },
  success: { dot: 'bg-emerald-400', text: 'text-emerald-300' },
};

export const MonitorPanel: React.FC<MonitorPanelProps> = ({
  projectStatus,
  deploymentUrl,
  buildStatus,
  deployStatus,
  logs,
  stats,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'logs'>('overview');
  const [isLive, setIsLive] = useState(true);

  // Pulse animation for live indicator
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => setPulse(p => !p), 2000);
    return () => clearInterval(interval);
  }, [isLive]);

  const statusColor = (status: string) => {
    if (['deployed', 'live', 'success'].includes(status)) return 'text-emerald-400';
    if (['building', 'deploying', 'pending'].includes(status)) return 'text-amber-400';
    if (['error', 'failed'].includes(status)) return 'text-red-400';
    return 'text-gray-400';
  };

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div className="flex items-center justify-between p-3 border-b border-white/[0.04]">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-colors ${
              activeTab === 'overview'
                ? 'bg-violet-500/15 text-violet-300'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-colors ${
              activeTab === 'logs'
                ? 'bg-violet-500/15 text-violet-300'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Logs
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-1.5 h-1.5 rounded-full transition-opacity ${
            projectStatus === 'deployed'
              ? `bg-emerald-400 ${pulse ? 'opacity-100' : 'opacity-60'}`
              : 'bg-gray-600'
          }`} />
          <span className="text-[10px] text-gray-500">{isLive ? 'Live' : 'Paused'}</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'overview' ? (
          <div className="p-3 space-y-3">
            {/* Status cards */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Status</p>
                <p className={`text-lg font-semibold mt-1 capitalize ${statusColor(projectStatus)}`}>
                  {projectStatus}
                </p>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Uptime</p>
                <p className="text-lg font-semibold mt-1 text-emerald-400">
                  {stats.uptime > 0 ? `${stats.uptime.toFixed(1)}%` : '—'}
                </p>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Requests</p>
                <p className="text-lg font-semibold mt-1 text-blue-400">
                  {stats.requests.toLocaleString()}
                </p>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Avg Response</p>
                <p className="text-lg font-semibold mt-1 text-purple-400">
                  {stats.avgResponseTime > 0 ? `${stats.avgResponseTime}ms` : '—'}
                </p>
              </div>
            </div>

            {/* Build & Deploy status */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3 space-y-2">
              <h3 className="text-xs font-medium text-gray-300">Pipeline</h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    buildStatus === 'success' ? 'bg-emerald-400' :
                    buildStatus === 'building' ? 'bg-amber-400 animate-pulse' :
                    buildStatus === 'error' ? 'bg-red-400' :
                    'bg-gray-600'
                  }`} />
                  <span className="text-xs text-gray-400">Build</span>
                  <span className={`text-xs capitalize ${statusColor(buildStatus)}`}>{buildStatus}</span>
                </div>
                <svg className="w-3 h-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    deployStatus === 'success' ? 'bg-emerald-400' :
                    deployStatus === 'deploying' ? 'bg-amber-400 animate-pulse' :
                    deployStatus === 'error' ? 'bg-red-400' :
                    'bg-gray-600'
                  }`} />
                  <span className="text-xs text-gray-400">Deploy</span>
                  <span className={`text-xs capitalize ${statusColor(deployStatus)}`}>{deployStatus}</span>
                </div>
              </div>
              {stats.buildDuration && (
                <p className="text-[10px] text-gray-600">
                  Last build: {stats.buildDuration}s
                </p>
              )}
            </div>

            {/* Deployment URL */}
            {deploymentUrl && (
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                <h3 className="text-xs font-medium text-gray-300 mb-1.5">Live URL</h3>
                <a
                  href={deploymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-violet-400 hover:text-violet-300 hover:underline break-all"
                >
                  {deploymentUrl}
                </a>
              </div>
            )}

            {/* Error count */}
            {stats.errors > 0 && (
              <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-3 flex items-center gap-2">
                <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-sm text-red-300">{stats.errors} error{stats.errors !== 1 ? 's' : ''} detected</span>
              </div>
            )}
          </div>
        ) : (
          /* Logs view */
          <div className="font-mono text-[11px]">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
                <svg className="w-10 h-10 text-gray-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-xs text-gray-500">No logs yet</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.02]">
                {logs.map((log) => {
                  const style = LEVEL_STYLES[log.level] || LEVEL_STYLES.info;
                  return (
                    <div key={log.id} className="flex gap-2 px-3 py-1.5 hover:bg-white/[0.02]">
                      <span className="text-gray-600 shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${style.dot}`} />
                      <span className={style.text}>{log.message}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-gray-500">
        <span>{logs.length} log entries</span>
        {stats.lastDeployAt && (
          <span>
            Last deploy: {new Date(stats.lastDeployAt).toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
};
