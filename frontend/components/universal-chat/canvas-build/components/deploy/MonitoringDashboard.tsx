'use client';
/**
 * MonitoringDashboard — Real-time logs, metrics, errors, health status
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity, AlertTriangle, BarChart3, Bug, CheckCircle2, Clock,
  Cpu, Heart, MemoryStick, RefreshCw, Search, Server,
  XCircle, TrendingUp, FileText,
} from 'lucide-react';

interface LogEntry {
  id: string;
  severity: 'critical' | 'error' | 'warning' | 'info' | 'debug';
  message: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

interface ErrorGroup {
  fingerprint: string;
  message: string;
  severity: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
  resolved: boolean;
}

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  sandboxes: { id: string; healthy: boolean }[];
  deployments: { id: string; url?: string; healthy: boolean }[];
  recentEvents: LogEntry[];
}

type MonitoringTab = 'logs' | 'metrics' | 'errors' | 'health';

interface MonitoringDashboardProps {
  projectId: string;
  className?: string;
}

const SEVERITY_STYLES: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  critical: { bg: 'bg-red-600/20', text: 'text-red-300', icon: <XCircle size={12} /> },
  error:    { bg: 'bg-red-500/15', text: 'text-red-400', icon: <Bug size={12} /> },
  warning:  { bg: 'bg-yellow-500/15', text: 'text-yellow-400', icon: <AlertTriangle size={12} /> },
  info:     { bg: 'bg-blue-500/10', text: 'text-blue-400', icon: <Activity size={12} /> },
  debug:    { bg: 'bg-zinc-500/10', text: 'text-zinc-500', icon: <FileText size={12} /> },
};

const MonitoringDashboard: React.FC<MonitoringDashboardProps> = ({ projectId, className = '' }) => {
  const [activeTab, setActiveTab] = useState<MonitoringTab>('logs');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [errors, setErrors] = useState<ErrorGroup[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [logLevel, setLogLevel] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);

  const fetchData = useCallback(async () => {
    if (!apiAvailable) return;
    setIsLoading(true);
    try {
      let res: Response;
      if (activeTab === 'logs') {
        const params = new URLSearchParams({ limit: '100' });
        if (logLevel !== 'all') params.set('level', logLevel);
        if (searchQuery) params.set('search', searchQuery);
        res = await fetch(`/api/monitoring/logs/${projectId}?${params}`, { credentials: 'include' });
      } else if (activeTab === 'errors') {
        res = await fetch(`/api/monitoring/errors/${projectId}?resolved=false`, { credentials: 'include' });
      } else if (activeTab === 'health') {
        res = await fetch(`/api/monitoring/health/${projectId}`, { credentials: 'include' });
      } else { setIsLoading(false); return; }
      if (!res!.ok) {
        if (res!.status === 404) setApiAvailable(false);
        setIsLoading(false);
        return;
      }
      const data = await res!.json();
      if (activeTab === 'logs' && data.success) setLogs(data.logs || []);
      else if (activeTab === 'errors' && data.success) setErrors(data.groups || []);
      else if (activeTab === 'health' && data.success) setHealth(data);
    } catch {
      setApiAvailable(false);
    } finally { setIsLoading(false); }
  }, [activeTab, projectId, logLevel, searchQuery, apiAvailable]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    if (!apiAvailable) return;
    const t = setInterval(fetchData, 30000);
    return () => clearInterval(t);
  }, [fetchData, apiAvailable]);

  const resolveError = async (fingerprint: string) => {
    try {
      const res = await fetch(`/api/monitoring/errors/${projectId}/resolve`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ fingerprint }),
      });
      if (res.ok) setErrors(prev => prev.filter(e => e.fingerprint !== fingerprint));
    } catch { /* silent */ }
  };

  const tabs: { id: MonitoringTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'logs', label: 'Logs', icon: <FileText size={14} /> },
    { id: 'metrics', label: 'Metrics', icon: <BarChart3 size={14} /> },
    { id: 'errors', label: 'Errors', icon: <Bug size={14} />, badge: errors.filter(e => !e.resolved).length || undefined },
    { id: 'health', label: 'Health', icon: <Heart size={14} /> },
  ];

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-emerald-400" />
          <span className="text-sm font-semibold text-white">Monitoring</span>
        </div>
        <button onClick={fetchData} disabled={isLoading} className="p-1.5 rounded-md hover:bg-white/[0.06] text-gray-500 hover:text-white transition-colors">
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/[0.04]">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors relative ${activeTab === tab.id ? 'text-white border-b-2 border-violet-500' : 'text-gray-500 hover:text-gray-300'}`}>
            {tab.icon}{tab.label}
            {tab.badge && tab.badge > 0 && <span className="px-1 py-0.5 bg-red-500 rounded-full text-[9px] text-white min-w-[16px] text-center">{tab.badge}</span>}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {!apiAvailable ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 px-4">
            <Activity size={28} className="text-gray-600/40" />
            <p className="text-xs text-gray-500 text-center">Monitoring is not available yet.</p>
            <p className="text-[10px] text-gray-600 text-center">Deploy your project to enable real-time monitoring, logs, and error tracking.</p>
            <button onClick={() => { setApiAvailable(true); fetchData(); }} className="mt-2 text-[10px] text-violet-400 hover:text-violet-300">Retry</button>
          </div>
        ) : (
          <>
        {activeTab === 'logs' && (
          <div>
            <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.04]">
              <div className="flex items-center gap-1 flex-1 bg-white/[0.04] rounded-md px-2">
                <Search size={12} className="text-gray-600" />
                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search logs..."
                  className="bg-transparent text-xs text-white w-full py-1.5 outline-none placeholder:text-gray-600" />
              </div>
              <select value={logLevel} onChange={e => setLogLevel(e.target.value)}
                className="bg-white/[0.04] text-xs text-gray-300 rounded-md px-2 py-1.5 outline-none border border-white/[0.06]">
                <option value="all">All</option>
                <option value="error">Error</option>
                <option value="warning">Warning</option>
                <option value="info">Info</option>
                <option value="debug">Debug</option>
              </select>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {logs.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-gray-600">No logs found</div>
              ) : logs.map(log => {
                const s = SEVERITY_STYLES[log.severity] || SEVERITY_STYLES.info;
                return (
                  <div key={log.id} className="flex items-start gap-2 px-3 py-2 hover:bg-white/[0.02]">
                    <span className={`mt-0.5 ${s.text}`}>{s.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-300 break-words">{log.message}</p>
                      <span className="text-[10px] text-gray-600">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <span className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-medium ${s.bg} ${s.text}`}>{log.severity}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'metrics' && (
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'CPU Usage', value: '—', icon: <Cpu size={16} />, color: 'text-blue-400' },
                { label: 'Memory', value: '—', icon: <MemoryStick size={16} />, color: 'text-purple-400' },
                { label: 'Requests', value: '—', icon: <TrendingUp size={16} />, color: 'text-emerald-400' },
                { label: 'Uptime', value: '—', icon: <Clock size={16} />, color: 'text-cyan-400' },
              ].map(m => (
                <div key={m.label} className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.04]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={m.color}>{m.icon}</span>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wide">{m.label}</span>
                  </div>
                  <span className="text-lg font-bold text-white">{m.value}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-[10px] text-gray-600 mt-4">Metrics update every 30 seconds when a sandbox is running</p>
          </div>
        )}

        {activeTab === 'errors' && (
          <div>
            {errors.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <CheckCircle2 size={24} className="text-emerald-400 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No unresolved errors</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {errors.map(err => (
                  <div key={err.fingerprint} className="px-3 py-3 hover:bg-white/[0.02]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-red-300 font-medium truncate">{err.message}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-gray-500">{err.count} occurrences</span>
                          <span className="text-[10px] text-gray-600">Last: {new Date(err.lastSeen).toLocaleString()}</span>
                        </div>
                      </div>
                      <button onClick={() => resolveError(err.fingerprint)} className="shrink-0 px-2 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 rounded text-[10px] text-emerald-300 transition-colors">Resolve</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'health' && (
          <div className="p-4 space-y-4">
            <div className={`flex items-center gap-3 p-4 rounded-xl border ${health?.status === 'healthy' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
              {health?.status === 'healthy' ? <CheckCircle2 size={24} className="text-emerald-400" /> : <XCircle size={24} className="text-red-400" />}
              <div>
                <p className="text-sm font-semibold text-white capitalize">{health?.status || 'Unknown'}</p>
                <p className="text-[10px] text-gray-400">{health?.sandboxes?.length || 0} sandbox(es) · {health?.deployments?.length || 0} deployment(s)</p>
              </div>
            </div>
            {health?.sandboxes && health.sandboxes.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2">Sandboxes</p>
                <div className="space-y-1">
                  {health.sandboxes.map(sb => (
                    <div key={sb.id} className="flex items-center gap-2 px-3 py-2 bg-white/[0.03] rounded-lg">
                      <Server size={12} className={sb.healthy ? 'text-emerald-400' : 'text-red-400'} />
                      <span className="text-xs text-gray-300">{sb.id.slice(0, 12)}</span>
                      <span className={`ml-auto text-[10px] ${sb.healthy ? 'text-emerald-400' : 'text-red-400'}`}>{sb.healthy ? 'Healthy' : 'Unhealthy'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {health?.deployments && health.deployments.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2">Deployments</p>
                <div className="space-y-1">
                  {health.deployments.map(dep => (
                    <div key={dep.id} className="flex items-center gap-2 px-3 py-2 bg-white/[0.03] rounded-lg">
                      <Heart size={12} className={dep.healthy ? 'text-emerald-400' : 'text-red-400'} />
                      <span className="text-xs text-gray-300 truncate">{dep.url || dep.id.slice(0, 12)}</span>
                      <span className={`ml-auto text-[10px] ${dep.healthy ? 'text-emerald-400' : 'text-red-400'}`}>{dep.healthy ? 'Live' : 'Down'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
};

export default MonitoringDashboard;
