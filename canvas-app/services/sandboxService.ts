/**
 * sandboxService — CodeSandbox / StackBlitz sandbox management
 * Create, fork, and manage sandboxes for live preview
 */
const API_BASE = '/api/sandbox';

export interface SandboxConfig {
  files: Record<string, string>;
  template?: 'react' | 'vue' | 'vanilla' | 'node';
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  entry?: string;
}

export interface Sandbox {
  id: string;
  url: string;
  previewUrl: string;
  editorUrl: string;
  createdAt: string;
  status: 'creating' | 'ready' | 'error';
}

export const sandboxService = {
  async create(config: SandboxConfig): Promise<Sandbox> {
    const res = await fetch(`${API_BASE}/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error(`Failed to create sandbox: ${res.statusText}`);
    return res.json();
  },

  async fork(sandboxId: string): Promise<Sandbox> {
    const res = await fetch(`${API_BASE}/${sandboxId}/fork`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to fork sandbox: ${res.statusText}`);
    return res.json();
  },

  async update(sandboxId: string, files: Record<string, string>): Promise<void> {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ files }),
    });
    if (!res.ok) throw new Error(`Failed to update sandbox: ${res.statusText}`);
  },

  async delete(sandboxId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to delete sandbox: ${res.statusText}`);
  },

  async get(sandboxId: string): Promise<Sandbox> {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get sandbox: ${res.statusText}`);
    return res.json();
  },

  async list(): Promise<Sandbox[]> {
    const res = await fetch(API_BASE, { credentials: 'include' });
    if (!res.ok) throw new Error(`Failed to list sandboxes: ${res.statusText}`);
    return res.json();
  },

  /** Generate an embeddable preview URL */
  getPreviewUrl(sandboxId: string): string {
    return `${API_BASE}/${sandboxId}/preview`;
  },
};

export default sandboxService;
