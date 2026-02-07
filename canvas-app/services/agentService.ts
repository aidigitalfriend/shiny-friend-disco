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

export interface AgentStep {
  action: string;
  label: string;
  service: string;
  method: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: unknown;
  error?: string;
}

export interface AgentExecution {
  executionId: string;
  intent: string;
  plan: AgentStep[];
  results: Array<{ action: string; status: string; result?: unknown; error?: string }>;
  summary: string;
}

export interface AgentRunningStatus {
  running: boolean;
  execution: {
    id: string;
    intent: string;
    status: string;
    plan: AgentStep[];
    startedAt: string;
  } | null;
}

export interface DiagnosisReport {
  projectId: string;
  timestamp: string;
  logs: { total: number; errors: number; warnings: number };
  errors: { groups: unknown[]; topError: unknown | null; trend: string };
  health: { status: string; checks: unknown[] };
  suggestions: Array<{ priority: string; message: string; action: string }>;
  severity: string;
}

export interface ErrorAnalysis {
  category: string;
  fix: string;
  autoFixable: boolean;
  autoFixAction: string | null;
  confidence: number;
}

export interface InfraStatus {
  projectId: string;
  sandboxes: unknown[];
  databases: unknown[];
  deployments: unknown[];
  domains: unknown[];
  summary: {
    activeSandboxes: number;
    activeDatabases: number;
    liveDeployments: number;
    configuredDomains: number;
  };
}

export interface PerformanceAnalysis {
  projectId: string;
  scores: { overall: number; cpu: number; memory: number; latency: number; storage: number };
  bottlenecks: Array<{ resource: string; usage: string; severity: string }>;
  recommendations: Array<{ category: string; message: string; impact: string; effort: string }>;
}

export interface CostAnalysis {
  projectId: string;
  period: string;
  costs: Record<string, { count: number; unitCost: number; total: number }>;
  totalMonthly: string;
  savings: Array<{ suggestion: string; potentialSaving: number }>;
  totalPotentialSavings: string;
}

// ── API Helper ─────────────────────────────────────────────────────

const BASE = '/api/agent-ops';

async function agentFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Agent request failed (${res.status})`);
  }
  return data as T;
}

// ── Agent Service ──────────────────────────────────────────────────

const agentService = {
  /**
   * Execute a natural language command
   * "make it live", "fix the errors", "check status"
   */
  async execute(projectId: string, command: string): Promise<AgentExecution> {
    return agentFetch(`/${projectId}/execute`, {
      method: 'POST',
      body: JSON.stringify({ command }),
    });
  },

  /**
   * Check if an execution is currently running for this project
   */
  async getStatus(projectId: string): Promise<AgentRunningStatus> {
    return agentFetch(`/${projectId}/status`);
  },

  /**
   * Cancel a running execution
   */
  async cancel(projectId: string): Promise<{ cancelled: boolean }> {
    return agentFetch(`/${projectId}/cancel`, { method: 'POST' });
  },

  /**
   * Run full diagnostic analysis
   */
  async diagnose(projectId: string): Promise<{ report: DiagnosisReport }> {
    return agentFetch(`/${projectId}/diagnose`, { method: 'POST' });
  },

  /**
   * Analyze a specific error message
   */
  async analyzeError(projectId: string, errorMessage: string): Promise<{ analysis: ErrorAnalysis }> {
    return agentFetch(`/${projectId}/analyze-error`, {
      method: 'POST',
      body: JSON.stringify({ errorMessage }),
    });
  },

  /**
   * Agent-managed deploy (build → deploy → health check)
   */
  async deploy(projectId: string, options: { environment?: string; branch?: string } = {}): Promise<unknown> {
    return agentFetch(`/${projectId}/deploy`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
  },

  /**
   * Agent-managed rollback
   */
  async rollback(projectId: string, version?: string): Promise<unknown> {
    return agentFetch(`/${projectId}/rollback`, {
      method: 'POST',
      body: JSON.stringify({ version }),
    });
  },

  /**
   * Get full infrastructure status
   */
  async getInfraStatus(projectId: string): Promise<InfraStatus> {
    return agentFetch(`/${projectId}/infra`);
  },

  /**
   * Setup project infrastructure (sandbox + database + config)
   */
  async setupProject(projectId: string, options: { template?: string; database?: boolean } = {}): Promise<unknown> {
    return agentFetch(`/${projectId}/setup`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
  },

  /**
   * Tear down all project infrastructure
   */
  async teardownProject(projectId: string): Promise<unknown> {
    return agentFetch(`/${projectId}/infra`, { method: 'DELETE' });
  },

  /**
   * Get performance analysis
   */
  async getPerformance(projectId: string): Promise<PerformanceAnalysis> {
    return agentFetch(`/${projectId}/performance`);
  },

  /**
   * Get cost analysis
   */
  async getCosts(projectId: string): Promise<CostAnalysis> {
    return agentFetch(`/${projectId}/costs`);
  },

  /**
   * Database optimization suggestions
   */
  async optimizeDatabase(projectId: string): Promise<unknown> {
    return agentFetch(`/${projectId}/optimize-db`, { method: 'POST' });
  },

  /**
   * Backup all project resources
   */
  async backupAll(projectId: string): Promise<unknown> {
    return agentFetch(`/${projectId}/backup`, { method: 'POST' });
  },
};

export default agentService;
