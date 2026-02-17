/**
 * Canvas Apps Service — App CRUD via /api/canvas-projects
 *
 * Provides getApps(), saveApp(), updateApp() with backend persistence
 * and localStorage fallback for offline/guest usage.
 */
import { GeneratedApp } from '../types';

const API_BASE = '/api/canvas-projects';
const LS_KEY = 'canvas_apps_cache';

/** Safe localStorage read */
function readCache(): GeneratedApp[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Safe localStorage write (keep last 50) */
function writeCache(apps: GeneratedApp[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(apps.slice(0, 50)));
  } catch { /* quota exceeded — ignore */ }
}

const canvasAppsService = {
  /**
   * Fetch all apps for the authenticated user.
   * Falls back to localStorage cache on network error.
   */
  async getApps(): Promise<GeneratedApp[]> {
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        credentials: 'include',
      });

      if (!res.ok) {
        console.warn('[canvasAppsService] GET failed, using cache');
        return readCache();
      }

      const data = await res.json();
      const apps: GeneratedApp[] = (data.projects || data.data || data || []).map(
        (p: any) => normalizeApp(p)
      );

      // Update local cache
      writeCache(apps);
      return apps;
    } catch (err) {
      console.warn('[canvasAppsService] Network error, using cache:', err);
      return readCache();
    }
  },

  /**
   * Save a new app to the backend.
   * Returns the saved app with server-assigned ID.
   */
  async saveApp(app: GeneratedApp): Promise<GeneratedApp | null> {
    try {
      const res = await fetch(`${API_BASE}/projects`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: app.name || 'Untitled',
          code: app.code,
          prompt: app.prompt,
          language: app.language || 'html',
          provider: app.provider,
          modelId: app.modelId,
          files: app.files,
          history: app.history,
        }),
      });

      if (!res.ok) {
        console.error('[canvasAppsService] saveApp failed:', res.status);
        return fallbackSave(app);
      }

      const data = await res.json();
      const saved = normalizeApp(data.project || data.data || data);

      // Update cache
      const cache = readCache();
      writeCache([saved, ...cache.filter((a) => a.id !== saved.id)]);

      return saved;
    } catch (err) {
      console.error('[canvasAppsService] saveApp error:', err);
      return fallbackSave(app);
    }
  },

  /**
   * Update an existing app by ID.
   * Returns the updated app.
   */
  async updateApp(
    id: string,
    updates: Partial<GeneratedApp>
  ): Promise<GeneratedApp | null> {
    try {
      const res = await fetch(`${API_BASE}/projects/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updates.name,
          code: updates.code,
          prompt: updates.prompt,
          language: updates.language,
          provider: updates.provider,
          modelId: updates.modelId,
          files: updates.files,
          history: updates.history,
          isFavorite: updates.isFavorite,
        }),
      });

      if (!res.ok) {
        console.error('[canvasAppsService] updateApp failed:', res.status);
        return fallbackUpdate(id, updates);
      }

      const data = await res.json();
      const updated = normalizeApp(data.project || data.data || data);

      // Update cache
      const cache = readCache();
      writeCache(cache.map((a) => (a.id === id ? updated : a)));

      return updated;
    } catch (err) {
      console.error('[canvasAppsService] updateApp error:', err);
      return fallbackUpdate(id, updates);
    }
  },

  /**
   * Delete an app by ID.
   */
  async deleteApp(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/projects/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      // Remove from cache regardless
      const cache = readCache();
      writeCache(cache.filter((a) => a.id !== id));

      return res.ok;
    } catch {
      const cache = readCache();
      writeCache(cache.filter((a) => a.id !== id));
      return false;
    }
  },
};

/** Normalize backend project shape → GeneratedApp */
function normalizeApp(raw: any): GeneratedApp {
  return {
    id: raw.id || raw._id || `local_${Date.now()}`,
    name: raw.name || raw.projectName || 'Untitled',
    code: raw.code || raw.content || '',
    prompt: raw.prompt || raw.description || '',
    timestamp: raw.timestamp || Date.parse(raw.createdAt) || Date.now(),
    history: raw.history || raw.chatHistory || [],
    language: raw.language || 'html',
    provider: raw.provider,
    modelId: raw.modelId,
    files: raw.files,
    thumbnail: raw.thumbnail,
    isFavorite: raw.isFavorite || false,
  };
}

/** localStorage-only save fallback for offline/guest */
function fallbackSave(app: GeneratedApp): GeneratedApp {
  const saved = {
    ...app,
    id: app.id || `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: app.timestamp || Date.now(),
  };
  const cache = readCache();
  writeCache([saved, ...cache.filter((a) => a.id !== saved.id)]);
  return saved;
}

/** localStorage-only update fallback */
function fallbackUpdate(
  id: string,
  updates: Partial<GeneratedApp>
): GeneratedApp | null {
  const cache = readCache();
  const existing = cache.find((a) => a.id === id);
  if (!existing) return null;
  const updated = { ...existing, ...updates };
  writeCache(cache.map((a) => (a.id === id ? updated : a)));
  return updated;
}

export default canvasAppsService;
