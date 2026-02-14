/**
 * Agent Service — Frontend client for the Phase 7 AI Agent Orchestrator API
 *
 * Maps to backend/routes/agent-routes.js endpoints (mounted at /api/agent-ops):
 *   POST /api/agent-ops/:projectId/execute
 *   GET  /api/agent-ops/:projectId/status
 *   POST /api/agent-ops/:projectId/cancel
 *   POST /api/agent-ops/:projectId/diagnose
 *   POST /api/agent-ops/:projectId/deploy
 *   POST /api/agent-ops/:projectId/rollback
 *   GET  /api/agent-ops/:projectId/infra
 *   POST /api/agent-ops/:projectId/setup
 *   DELETE /api/agent-ops/:projectId/infra
 *   GET  /api/agent-ops/:projectId/performance
 *   GET  /api/agent-ops/:projectId/costs
 *   POST /api/agent-ops/:projectId/optimize-db
 *   POST /api/agent-ops/:projectId/analyze-error
 *   POST /api/agent-ops/:projectId/backup
 */

// ── Types ──────────────────────────────────────────────────────────

// ── API Helper ─────────────────────────────────────────────────────

const BASE = '/api/agent-ops';

async function agentFetch(path, options?): Promise {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers,
    ...options,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Agent request failed (${res.status})`);
  }
  return data;
}

// ── Agent Service ──────────────────────────────────────────────────

const agentService = {
  /**
   * Execute a natural language command
   * "make it live", "fix the errors", "check status"
   */
  async execute(projectId, command): Promise {
    return agentFetch(`/${projectId}/execute`, {
      method: 'POST',
      body: JSON.stringify({ command }),
    });
  },

  /**
   * Check if an execution is currently running for this project
   */
  async getStatus(projectId): Promise {
    return agentFetch(`/${projectId}/status`);
  },

  /**
   * Cancel a running execution
   */
  async cancel(projectId): Promise {
    return agentFetch(`/${projectId}/cancel`, { method: 'POST' });
  },

  /**
   * Run full diagnostic analysis
   */
  async diagnose(projectId): Promise {
    return agentFetch(`/${projectId}/diagnose`, { method: 'POST' });
  },

  /**
   * Analyze a specific error message
   */
  async analyzeError(projectId, errorMessage): Promise {
    return agentFetch(`/${projectId}/analyze-error`, {
      method: 'POST',
      body: JSON.stringify({ errorMessage }),
    });
  },

  /**
   * Agent-managed deploy (build → deploy → health check)
   */
  async deploy(projectId, options: { environment?: string; branch?: string } = {}): Promise {
    return agentFetch(`/${projectId}/deploy`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
  },

  /**
   * Agent-managed rollback
   */
  async rollback(projectId, version?): Promise {
    return agentFetch(`/${projectId}/rollback`, {
      method: 'POST',
      body: JSON.stringify({ version }),
    });
  },

  /**
   * Get full infrastructure status
   */
  async getInfraStatus(projectId): Promise {
    return agentFetch(`/${projectId}/infra`);
  },

  /**
   * Setup project infrastructure (sandbox + database + config)
   */
  async setupProject(projectId, options: { template?: string; database?: boolean } = {}): Promise {
    return agentFetch(`/${projectId}/setup`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
  },

  /**
   * Tear down all project infrastructure
   */
  async teardownProject(projectId): Promise {
    return agentFetch(`/${projectId}/infra`, { method: 'DELETE' });
  },

  /**
   * Get performance analysis
   */
  async getPerformance(projectId): Promise {
    return agentFetch(`/${projectId}/performance`);
  },

  /**
   * Get cost analysis
   */
  async getCosts(projectId): Promise {
    return agentFetch(`/${projectId}/costs`);
  },

  /**
   * Database optimization suggestions
   */
  async optimizeDatabase(projectId): Promise {
    return agentFetch(`/${projectId}/optimize-db`, { method: 'POST' });
  },

  /**
   * Backup all project resources
   */
  async backupAll(projectId): Promise {
    return agentFetch(`/${projectId}/backup`, { method: 'POST' });
  },
};

export default agentService;
