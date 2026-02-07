/**
 * Project Service
 * API calls and local storage operations for canvas projects
 */

import { CanvasProject, BuildConfig, DeploymentConfig } from '../types/project';

// ============================================
// CONFIGURATION
// ============================================

const API_BASE = '/api/canvas-builder';
const LOCAL_STORAGE_KEY = 'canvas_projects';

// ============================================
// API HELPER
// ============================================

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// ============================================
// LOCAL STORAGE HELPER
// ============================================

function getLocalProjects(): Record<string, CanvasProject> {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function setLocalProjects(projects: Record<string, CanvasProject>): void {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(projects));
}

function getLocalProject(id: string): CanvasProject | null {
  const projects = getLocalProjects();
  return projects[id] || null;
}

function setLocalProject(project: CanvasProject): void {
  const projects = getLocalProjects();
  projects[project.id] = project;
  setLocalProjects(projects);
}

function deleteLocalProject(id: string): void {
  const projects = getLocalProjects();
  delete projects[id];
  setLocalProjects(projects);
}

// ============================================
// PROJECT SERVICE
// ============================================

export const projectService = {
  // ==========================================
  // PROJECT CRUD
  // ==========================================
  
  /**
   * Create a new project
   */
  async createProject(project: CanvasProject): Promise<CanvasProject> {
    try {
      const response = await apiCall<{ success: boolean; project: CanvasProject }>(
        '/projects',
        {
          method: 'POST',
          body: JSON.stringify(project),
        }
      );
      
      if (response.success && response.project) {
        setLocalProject(response.project); // Cache locally
        return response.project;
      }
      throw new Error('Failed to create project');
    } catch (error) {
      // Fallback to local storage
      console.warn('API unavailable, using local storage:', error);
      setLocalProject(project);
      return project;
    }
  },
  
  /**
   * Get a project by ID
   */
  async getProject(projectId: string): Promise<CanvasProject> {
    try {
      const response = await apiCall<{ success: boolean; project: CanvasProject }>(
        `/projects/${projectId}`
      );
      
      if (response.success && response.project) {
        setLocalProject(response.project); // Cache locally
        return response.project;
      }
      throw new Error('Project not found');
    } catch (error) {
      // Fallback to local storage
      const local = getLocalProject(projectId);
      if (local) return local;
      throw new Error('Project not found');
    }
  },
  
  /**
   * Update a project
   */
  async updateProject(projectId: string, updates: Partial<CanvasProject>): Promise<CanvasProject> {
    try {
      const response = await apiCall<{ success: boolean; project: CanvasProject }>(
        `/projects/${projectId}`,
        {
          method: 'PUT',
          body: JSON.stringify(updates),
        }
      );
      
      if (response.success && response.project) {
        setLocalProject(response.project);
        return response.project;
      }
      throw new Error('Failed to update project');
    } catch (error) {
      // Fallback: Update local storage
      const local = getLocalProject(projectId);
      if (local) {
        const updated = { ...local, ...updates, updatedAt: new Date().toISOString() };
        setLocalProject(updated);
        return updated;
      }
      throw error;
    }
  },
  
  /**
   * Delete a project
   */
  async deleteProject(projectId: string): Promise<void> {
    try {
      await apiCall(`/projects/${projectId}`, { method: 'DELETE' });
    } catch (error) {
      console.warn('API delete failed, removing local:', error);
    }
    deleteLocalProject(projectId);
  },
  
  /**
   * List all projects for the user
   */
  async listProjects(): Promise<CanvasProject[]> {
    try {
      const response = await apiCall<{ success: boolean; projects: CanvasProject[] }>(
        '/projects'
      );
      
      if (response.success && response.projects) {
        // Cache all projects locally
        response.projects.forEach(p => setLocalProject(p));
        return response.projects;
      }
      return [];
    } catch (error) {
      // Fallback to local storage
      const projects = getLocalProjects();
      return Object.values(projects).sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }
  },
  
  // ==========================================
  // GENERATION
  // ==========================================
  
  /**
   * Generate code with AI
   */
  async generate(request: {
    projectId?: string;
    prompt: string;
    mode: string;
    model: string;
    context: any;
  }): Promise<{
    success: boolean;
    files?: any[];
    pages?: any[];
    translations?: any;
    generated?: number;
    edited?: number;
    message?: string;
    error?: string;
  }> {
    return apiCall('/generate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },
  
  /**
   * Generate translations
   */
  async generateTranslations(
    projectId: string,
    sourceLocale: string,
    targetLocales: string[],
    content: Record<string, string>
  ): Promise<Record<string, Record<string, string>>> {
    const response = await apiCall<{
      success: boolean;
      translations: Record<string, Record<string, string>>;
    }>('/generate/translations', {
      method: 'POST',
      body: JSON.stringify({
        projectId,
        sourceLocale,
        targetLocales,
        content,
      }),
    });
    
    return response.translations;
  },
  
  // ==========================================
  // BUILD
  // ==========================================
  
  /**
   * Trigger a project build
   */
  async triggerBuild(projectId: string): Promise<string> {
    const response = await apiCall<{ success: boolean; buildId: string }>(
      `/build/${projectId}`,
      { method: 'POST' }
    );
    
    return response.buildId;
  },
  
  /**
   * Get build status
   */
  async getBuildStatus(buildId: string): Promise<BuildConfig> {
    const response = await apiCall<{ success: boolean; build: BuildConfig }>(
      `/build/${buildId}/status`
    );
    
    return response.build;
  },
  
  /**
   * Get build logs
   */
  async getBuildLogs(buildId: string): Promise<string[]> {
    const response = await apiCall<{ success: boolean; logs: string[] }>(
      `/build/${buildId}/logs`
    );
    
    return response.logs;
  },
  
  /**
   * Stream build logs (returns EventSource)
   */
  streamBuildLogs(buildId: string): EventSource {
    return new EventSource(`${API_BASE}/build/${buildId}/logs/stream`);
  },
  
  // ==========================================
  // DEPLOYMENT
  // ==========================================
  
  /**
   * Check subdomain availability
   */
  async checkSubdomain(subdomain: string): Promise<{ available: boolean; suggestion?: string }> {
    const response = await apiCall<{
      success: boolean;
      available: boolean;
      suggestion?: string;
    }>(`/subdomains/check?subdomain=${encodeURIComponent(subdomain)}`);
    
    return {
      available: response.available,
      suggestion: response.suggestion,
    };
  },
  
  /**
   * Deploy a project
   */
  async deployProject(projectId: string, subdomain: string): Promise<DeploymentConfig> {
    const response = await apiCall<{ success: boolean; deployment: DeploymentConfig }>(
      `/deploy/${projectId}`,
      {
        method: 'POST',
        body: JSON.stringify({ subdomain }),
      }
    );
    
    return response.deployment;
  },
  
  /**
   * Get deployment status
   */
  async getDeploymentStatus(projectId: string): Promise<DeploymentConfig | null> {
    try {
      const response = await apiCall<{ success: boolean; deployment: DeploymentConfig }>(
        `/deploy/${projectId}/status`
      );
      
      return response.deployment;
    } catch {
      return null;
    }
  },
  
  /**
   * Undeploy a project
   */
  async undeployProject(projectId: string): Promise<void> {
    await apiCall(`/deploy/${projectId}`, { method: 'DELETE' });
  },
  
  // ==========================================
  // EXPORT/IMPORT
  // ==========================================
  
  /**
   * Export project as downloadable file
   */
  async exportProject(projectId: string, format: 'zip' | 'json' = 'zip'): Promise<Blob> {
    const response = await fetch(
      `${API_BASE}/projects/${projectId}/export?format=${format}`,
      { credentials: 'include' }
    );
    
    if (!response.ok) {
      throw new Error('Failed to export project');
    }
    
    return response.blob();
  },
  
  /**
   * Import project from file
   */
  async importProject(file: File): Promise<CanvasProject> {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE}/projects/import`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    
    if (!response.ok) {
      throw new Error('Failed to import project');
    }
    
    const data = await response.json();
    return data.project;
  },
  
  // ==========================================
  // TEMPLATES
  // ==========================================
  
  /**
   * List available templates
   */
  async listTemplates(): Promise<any[]> {
    const response = await apiCall<{ success: boolean; templates: any[] }>('/templates');
    return response.templates;
  },
  
  /**
   * Create project from template
   */
  async createFromTemplate(templateId: string, name: string): Promise<CanvasProject> {
    const response = await apiCall<{ success: boolean; project: CanvasProject }>(
      '/projects/from-template',
      {
        method: 'POST',
        body: JSON.stringify({ templateId, name }),
      }
    );
    
    return response.project;
  },
};

export default projectService;
