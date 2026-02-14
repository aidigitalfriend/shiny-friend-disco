/**
 * monitoringService — App monitoring, error tracking, performance metrics
 * Capture errors, performance data, and user analytics
 */
const API_BASE = '/api/canvas/monitoring';

export const monitoringService = {
  async getErrors(projectId, limit = 50): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/errors?limit=${limit}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get errors: ${res.statusText}`);
    return res.json();
  },

  async getPerformance(projectId, timeRange = '24h'): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/performance?range=${timeRange}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get performance: ${res.statusText}`);
    return res.json();
  },

  async getHealth(projectId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/health`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get health: ${res.statusText}`);
    return res.json();
  },

  async resolveError(projectId, errorId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/errors/${errorId}/resolve`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to resolve error: ${res.statusText}`);
  },

  /** Client-side error capture */
  captureError(error, context?: Record): ErrorEvent {
    return {
      id: crypto.randomUUID(),
      message: error.message,
      stack: error.stack,
      timestamp: Date.now(),
      count,
      ...context,
    };
  },

  /** Client-side performance measurement */
  measurePerformance(name, fn: () => void): PerformanceMetric {
    const start = performance.now();
    fn();
    const duration = performance.now() - start;
    return {
      name,
      value,
      unit: 'ms',
      timestamp: Date.now(),
    };
  },

  /** Collect Web Vitals */
  async collectWebVitals(): Promise> {
    const metrics: Record = {};

    if (typeof window !== 'undefined' && window.performance) {
      const entries = performance.getEntriesByType('navigation');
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
  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  },
};

export default monitoringService;
