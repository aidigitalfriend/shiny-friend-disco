/**
 * useCanvasBuildPipeline — Build pipeline hook for universal-canvas (universal-chat)
 * Calls /api/canvas/builds/* endpoints
 */
import { useState, useCallback, useRef, useEffect } from 'react';

export interface BuildRecord {
  id: string;
  version: number;
  status: 'pending' | 'building' | 'success' | 'failed' | 'cancelled';
  duration?: number | null;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  errorMessage?: string | null;
  logs?: string | null;
}

export function useCanvasBuildPipeline(userId: string | null) {
  const [builds, setBuilds] = useState<BuildRecord[]>([]);
  const [activeBuild, setActiveBuild] = useState<BuildRecord | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Cleanup SSE on unmount
  useEffect(() => () => eventSourceRef.current?.close(), []);

  // Load build history for a project
  const loadBuilds = useCallback(async (projectId: string) => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/canvas/builds/${projectId}`, { credentials: 'include' });
      const data = await res.json();
      if (data.success) setBuilds(data.builds || []);
    } catch (err) {
      console.error('[BuildPipeline] Load builds error:', err);
    }
  }, []);

  // Stream logs via SSE
  const streamLogs = useCallback((buildId: string, onComplete?: (status: string) => void) => {
    eventSourceRef.current?.close();
    setLogs([]);

    const es = new EventSource(`/api/canvas/builds/${buildId}/logs`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'log') {
          setLogs((prev) => [...prev, data.message]);
        } else if (data.type === 'complete') {
          setActiveBuild((prev) =>
            prev ? { ...prev, status: data.status, duration: data.duration } : prev
          );
          setIsBuilding(false);
          onComplete?.(data.status);
          es.close();
        }
      } catch {}
    };

    es.onerror = () => {
      es.close();
      setIsBuilding(false);
    };
  }, []);

  // Start a new build
  const startBuild = useCallback(async (projectId: string) => {
    if (!projectId || !userId) return null;
    setIsBuilding(true);
    setBuildError(null);
    setLogs([]);

    try {
      const res = await fetch('/api/canvas/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ projectId }),
      });
      const data = await res.json();

      if (data.success && data.build) {
        setActiveBuild(data.build);

        // If build completed synchronously (queue unavailable)
        if (data.build.status === 'success' || data.build.status === 'failed') {
          setIsBuilding(false);
          // Load logs
          try {
            const logsRes = await fetch(`/api/canvas/builds/${data.build.id}/logs`, { credentials: 'include' });
            const logsData = await logsRes.json();
            if (logsData.success) setLogs(logsData.logs || []);
          } catch {}
          loadBuilds(projectId);
          return data.build;
        }

        // Build is running — stream logs via SSE
        streamLogs(data.build.id, () => loadBuilds(projectId));
        return data.build;
      } else {
        setBuildError(data.error || 'Failed to start build');
        setIsBuilding(false);
        return null;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Build error';
      setBuildError(msg);
      setIsBuilding(false);
      return null;
    }
  }, [userId, loadBuilds, streamLogs]);

  // Cancel a running build
  const cancelBuild = useCallback(async (buildId: string, projectId?: string) => {
    try {
      await fetch(`/api/canvas/builds/${buildId}/cancel`, {
        method: 'POST',
        credentials: 'include',
      });
      eventSourceRef.current?.close();
      setActiveBuild((prev) =>
        prev?.id === buildId ? { ...prev, status: 'cancelled' } : prev
      );
      setIsBuilding(false);
      if (projectId) loadBuilds(projectId);
    } catch (err) {
      console.error('[BuildPipeline] Cancel error:', err);
    }
  }, [loadBuilds]);

  // Clear error
  const clearError = useCallback(() => setBuildError(null), []);

  return {
    builds,
    activeBuild,
    logs,
    isBuilding,
    buildError,
    loadBuilds,
    startBuild,
    cancelBuild,
    clearError,
  };
}
