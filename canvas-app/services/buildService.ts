/**
 * buildService — Build pipeline management
 * Trigger builds, get build status, logs, artifacts
 */
const API_BASE = '/api/canvas/build';

export interface BuildConfig {
  projectId: string;
  files: Record<string, string>;
  framework?: string;
  nodeVersion?: string;
  buildCommand?: string;
  installCommand?: string;
  outputDir?: string;
  envVars?: Record<string, string>;
}

export interface BuildResult {
  id: string;
  status: 'queued' | 'building' | 'success' | 'error';
  startedAt?: string;
  finishedAt?: string;
  duration?: number;
  logs: string[];
  errors: BuildError[];
  warnings: string[];
  outputSize?: number;
  artifactUrl?: string;
}

export interface BuildError {
  file: string;
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning';
}

export const buildService = {
  async startBuild(config: BuildConfig): Promise<BuildResult> {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error(`Build failed to start: ${res.statusText}`);
    return res.json();
  },

  async getBuild(buildId: string): Promise<BuildResult> {
    const res = await fetch(`${API_BASE}/${buildId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get build: ${res.statusText}`);
    return res.json();
  },

  async getBuildLogs(buildId: string): Promise<string[]> {
    const res = await fetch(`${API_BASE}/${buildId}/logs`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get build logs: ${res.statusText}`);
    return res.json();
  },

  async cancelBuild(buildId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${buildId}/cancel`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to cancel build: ${res.statusText}`);
  },

  async listBuilds(projectId: string): Promise<BuildResult[]> {
    const res = await fetch(`${API_BASE}?projectId=${projectId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to list builds: ${res.statusText}`);
    return res.json();
  },

  /** Poll build status until complete */
  async pollBuild(
    buildId: string,
    onUpdate: (result: BuildResult) => void,
    intervalMs = 2000,
    maxAttempts = 150
  ): Promise<BuildResult> {
    let attempts = 0;
    while (attempts < maxAttempts) {
      const result = await this.getBuild(buildId);
      onUpdate(result);
      if (result.status === 'success' || result.status === 'error') return result;
      await new Promise((r) => setTimeout(r, intervalMs));
      attempts++;
    }
    throw new Error('Build polling timeout');
  },

  /** Client-side lint check (basic) */
  lintFiles(files: Record<string, string>): BuildError[] {
    const errors: BuildError[] = [];
    for (const [path, content] of Object.entries(files)) {
      if (path.endsWith('.tsx') || path.endsWith('.ts') || path.endsWith('.jsx') || path.endsWith('.js')) {
        // Check for basic syntax issues
        const lines = content.split('\n');
        lines.forEach((line, i) => {
          if (line.includes('console.log') && !path.includes('test')) {
            errors.push({
              file: path,
              line: i + 1,
              column: line.indexOf('console.log') + 1,
              message: 'Unexpected console.log statement',
              severity: 'warning',
            });
          }
        });
      }
    }
    return errors;
  },
};

export default buildService;
