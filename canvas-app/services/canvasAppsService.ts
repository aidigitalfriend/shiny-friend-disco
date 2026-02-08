// Canvas Apps Database Service
// All data persisted in PostgreSQL via backend API — NO localStorage

import { GeneratedApp } from '../types';

const API_BASE = '/api/canvas-projects';

interface ApiResponse<T> {
  success: boolean;
  error?: string;
  app?: T;
  apps?: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface CanvasAppData {
  id: string;
  name: string;
  prompt: string;
  code: string;
  language: string;
  provider?: string | null;
  modelId?: string | null;
  thumbnail?: string | null;
  history?: any[];
  isFavorite: boolean;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

// Convert database app to frontend GeneratedApp format
function toGeneratedApp(dbApp: CanvasAppData): GeneratedApp {
  return {
    id: dbApp.id,
    name: dbApp.name,
    code: dbApp.code,
    prompt: dbApp.prompt,
    timestamp: new Date(dbApp.createdAt).getTime(),
    history: dbApp.history || [],
    language: dbApp.language as any,
    provider: dbApp.provider || undefined,
    modelId: dbApp.modelId || undefined,
  };
}

// Convert frontend GeneratedApp to database format
function toDbFormat(app: GeneratedApp): Partial<CanvasAppData> {
  return {
    name: app.name,
    prompt: app.prompt,
    code: app.code,
    language: app.language || 'html',
    provider: app.provider || null,
    modelId: app.modelId || null,
    history: app.history || [],
  };
}

export const canvasAppsService = {
  // Fetch all apps for the user from database
  async getApps(page = 1, limit = 50): Promise<GeneratedApp[]> {
    try {
      const response = await fetch(`${API_BASE}?page=${page}&limit=${limit}`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn('[CanvasApps] Not logged in — login required to access apps');
          return [];
        }
        throw new Error('Failed to fetch apps');
      }
      
      const data: ApiResponse<CanvasAppData> = await response.json();
      
      if (data.success && data.apps) {
        return data.apps.map(toGeneratedApp);
      }
      
      return [];
    } catch (error) {
      console.error('[CanvasApps] Fetch error:', error);
      return [];
    }
  },

  // Save a new app to database
  async saveApp(app: GeneratedApp): Promise<GeneratedApp | null> {
    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(toDbFormat(app)),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn('[CanvasApps] Not logged in — login required to save apps');
          return null;
        }
        throw new Error('Failed to save app');
      }
      
      const data: ApiResponse<CanvasAppData> = await response.json();
      
      if (data.success && data.app) {
        return toGeneratedApp(data.app);
      }
      
      return null;
    } catch (error) {
      console.error('[CanvasApps] Save error:', error);
      return null;
    }
  },

  // Update an existing app in database
  async updateApp(id: string, updates: Partial<GeneratedApp>): Promise<GeneratedApp | null> {
    try {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: updates.name,
          prompt: updates.prompt,
          code: updates.code,
          language: updates.language,
          history: updates.history,
        }),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn('[CanvasApps] Not logged in — login required to update apps');
          return null;
        }
        throw new Error('Failed to update app');
      }
      
      const data: ApiResponse<CanvasAppData> = await response.json();
      
      if (data.success && data.app) {
        return toGeneratedApp(data.app);
      }
      
      return null;
    } catch (error) {
      console.error('[CanvasApps] Update error:', error);
      return null;
    }
  },

  // Delete an app from database
  async deleteApp(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn('[CanvasApps] Not logged in — login required to delete apps');
          return false;
        }
        throw new Error('Failed to delete app');
      }
      
      return true;
    } catch (error) {
      console.error('[CanvasApps] Delete error:', error);
      return false;
    }
  },

  // Delete all apps from database
  async clearAll(): Promise<boolean> {
    try {
      const response = await fetch(API_BASE, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      return response.ok;
    } catch (error) {
      console.error('[CanvasApps] Clear error:', error);
      return false;
    }
  },
};

export default canvasAppsService;
