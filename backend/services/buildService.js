/**
 * buildService — Build pipeline management
 * Trigger builds, get build status, logs, artifacts
 */
const API_BASE = '/api/canvas/build';

export const buildService = {
  async startBuild(config): Promise {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error(`Build failed to start: ${res.statusText}`);
    return res.json();
  },

  async getBuild(buildId): Promise {
    const res = await fetch(`${API_BASE}/${buildId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get build: ${res.statusText}`);
    return res.json();
  },

  async getBuildLogs(buildId): Promise {
    const res = await fetch(`${API_BASE}/${buildId}/logs`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get build logs: ${res.statusText}`);
    return res.json();
  },

  async cancelBuild(buildId): Promise {
    const res = await fetch(`${API_BASE}/${buildId}/cancel`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to cancel build: ${res.statusText}`);
  },

  async listBuilds(projectId): Promise {
    const res = await fetch(`${API_BASE}?projectId=${projectId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to list builds: ${res.statusText}`);
    return res.json();
  },

  /** Poll build status until complete */
  async pollBuild(
    buildId,
    onUpdate: (result) => void,
    intervalMs = 2000,
    maxAttempts = 150
  ): Promise {
    let attempts = 0;
    while (attempts  setTimeout(r, intervalMs));
      attempts++;
    }
    throw new Error('Build polling timeout');
  },

  /** Client-side lint check (basic) */
  lintFiles(files: Record): BuildError[] {
    const errors: BuildError[] = [];
    for (const [path, content] of Object.entries(files)) {
      if (path.endsWith('.tsx') || path.endsWith('.ts') || path.endsWith('.jsx') || path.endsWith('.js')) {
        // Check for basic syntax issues
        const lines = content.split('\n');
        lines.forEach((line, i) => {
          if (line.includes('console.log') && !path.includes('test')) {
            errors.push({
              file,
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
