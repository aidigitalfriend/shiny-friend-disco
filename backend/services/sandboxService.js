/**
 * sandboxService — CodeSandbox / StackBlitz sandbox management
 * Create, fork, and manage sandboxes for live preview
 */
const API_BASE = '/api/sandbox';

export const sandboxService = {
  async create(config): Promise {
    const res = await fetch(`${API_BASE}/create`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error(`Failed to create sandbox: ${res.statusText}`);
    return res.json();
  },

  async fork(sandboxId): Promise {
    const res = await fetch(`${API_BASE}/${sandboxId}/fork`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to fork sandbox: ${res.statusText}`);
    return res.json();
  },

  async update(sandboxId, files: Record): Promise {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: JSON.stringify({ files }),
    });
    if (!res.ok) throw new Error(`Failed to update sandbox: ${res.statusText}`);
  },

  async delete(sandboxId): Promise {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to delete sandbox: ${res.statusText}`);
  },

  async get(sandboxId): Promise {
    const res = await fetch(`${API_BASE}/${sandboxId}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get sandbox: ${res.statusText}`);
    return res.json();
  },

  async list(): Promise {
    const res = await fetch(API_BASE, { credentials: 'include' });
    if (!res.ok) throw new Error(`Failed to list sandboxes: ${res.statusText}`);
    return res.json();
  },

  /** Generate an embeddable preview URL */
  getPreviewUrl(sandboxId) {
    return `${API_BASE}/${sandboxId}/preview`;
  },
};

export default sandboxService;
