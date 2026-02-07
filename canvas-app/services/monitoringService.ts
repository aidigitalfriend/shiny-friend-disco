/**
 * monitoringService — App monitoring, error tracking, performance metrics
 * Capture errors, performance data, and user analytics
 */
const API_BASE = '/api/canvas/monitoring';

export interface ErrorEvent {
  id: string;
  message: string;
  stack?: string;
  file?: string;
  line?: number;
  column?: number;
  timestamp: number;
  userAgent?: string;
  url?: string;
  count: number;
}

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: 'ms' | 'bytes' | 'count';
  timestamp: number;
}

export interface HealthCheck {
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  responseTime: number;
  lastChecked: string;
  services: {
    name: string;
    status: 'up' | 'down';
    latency?: number;
  }[];
}

export const monitoringService = {
  async getErrors(projectId: string, limit = 50): Promise<ErrorEvent[]> {
    const res = await fetch(`${API_BASE}/${projectId}/errors?limit=${limit}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get errors: ${res.statusText}`);
    return res.json();
  },

  async getPerformance(projectId: string, timeRange = '24h'): Promise<PerformanceMetric[]> {
    const res = await fetch(`${API_BASE}/${projectId}/performance?range=${timeRange}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get performance: ${res.statusText}`);
    return res.json();
  },

  async getHealth(projectId: string): Promise<HealthCheck> {
    const res = await fetch(`${API_BASE}/${projectId}/health`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get health: ${res.statusText}`);
    return res.json();
  },

  async resolveError(projectId: string, errorId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${projectId}/errors/${errorId}/resolve`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to resolve error: ${res.statusText}`);
  },

  /** Client-side error capture */
  captureError(error: Error, context?: Record<string, any>): ErrorEvent {
    return {
      id: crypto.randomUUID(),
      message: error.message,
      stack: error.stack,
      timestamp: Date.now(),
      count: 1,
      ...context,
    };
  },

  /** Client-side performance measurement */
  measurePerformance(name: string, fn: () => void): PerformanceMetric {
    const start = performance.now();
    fn();
    const duration = performance.now() - start;
    return {
      name,
      value: duration,
      unit: 'ms',
      timestamp: Date.now(),
    };
  },

  /** Collect Web Vitals */
  async collectWebVitals(): Promise<Record<string, number>> {
    const metrics: Record<string, number> = {};

    if (typeof window !== 'undefined' && window.performance) {
      const entries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (entries.length > 0) {
        const nav = entries[0];
        metrics.ttfb = nav.responseStart - nav.requestStart;
        metrics.domContentLoaded = nav.domContentLoadedEventEnd - nav.fetchStart;
        metrics.loadComplete = nav.loadEventEnd - nav.fetchStart;
      }

      // FCP
      const paintEntries = performance.getEntriesByType('paint');
      const fcp = paintEntries.find((e) => e.name === 'first-contentful-paint');
      if (fcp) metrics.fcp = fcp.startTime;
    }

    return metrics;
  },

  /** Format uptime */
  formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  },
};

export default monitoringService;
