/**
 * useProject Hook
 * Main state management for canvas projects
 */

import { useState, useCallback, useEffect } from 'react';
import {
  CanvasProject,
  ProjectFile,
  PageDefinition,
  RouteConfig,
  APIRoute,
  Framework,
  ProjectStatus,
  TranslationMap,
} from '../types/project';
import { projectService } from '../services/projectService';

// ============================================
// TYPES
// ============================================

interface UseProjectState {
  project: CanvasProject | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  isDirty: boolean;
  buildStatus: 'idle' | 'building' | 'success' | 'error';
  deploymentStatus: 'idle' | 'deploying' | 'success' | 'error';
}

interface UseProjectActions {
  // Project CRUD
  createProject: (name: string, framework: Framework) => Promise<CanvasProject>;
  loadProject: (projectId: string) => Promise<void>;
  saveProject: () => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  
  // Project updates
  updateProject: (updates: Partial<CanvasProject>) => void;
  updateProjectName: (name: string) => void;
  updateProjectDescription: (description: string) => void;
  updateFramework: (framework: Framework) => void;
  setSubdomain: (subdomain: string) => void;
  
  // Files
  addFile: (file: Omit<ProjectFile, 'id' | 'createdAt' | 'updatedAt'>) => ProjectFile;
  updateFile: (fileId: string, content: string) => void;
  deleteFile: (fileId: string) => void;
  renameFile: (fileId: string, newPath: string) => void;
  
  // Pages
  addPage: (page: Omit<PageDefinition, 'id'>) => PageDefinition;
  updatePage: (pageId: string, updates: Partial<PageDefinition>) => void;
  deletePage: (pageId: string) => void;
  
  // Routes
  addRoute: (route: RouteConfig) => void;
  updateRoute: (path: string, updates: Partial<RouteConfig>) => void;
  deleteRoute: (path: string) => void;
  
  // i18n
  addLanguage: (locale: string) => void;
  removeLanguage: (locale: string) => void;
  setDefaultLanguage: (locale: string) => void;
  updateTranslations: (locale: string, translations: Record<string, string>) => void;
  
  // API Routes (Backend)
  addApiRoute: (route: APIRoute) => void;
  updateApiRoute: (routeId: string, updates: Partial<APIRoute>) => void;
  deleteApiRoute: (routeId: string) => void;
  
  // Build & Deploy
  triggerBuild: () => Promise<string>;
  deploy: (subdomain: string) => Promise<void>;
  deployProject: (subdomain: string) => Promise<void>;
  
  // Utilities
  resetProject: () => void;
  importProject: (projectData: CanvasProject) => void;
  exportProject: () => CanvasProject | null;
}

type UseProjectReturn = UseProjectState & UseProjectActions;

// ============================================
// INITIAL STATE
// ============================================

const initialState: UseProjectState = {
  project: null,
  isLoading: false,
  isSaving: false,
  error: null,
  isDirty: false,
  buildStatus: 'idle',
  deploymentStatus: 'idle',
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function createDefaultProject(name: string, framework: Framework): CanvasProject {
  const now = new Date().toISOString();
  
  return {
    id: generateId(),
    userId: '',
    name,
    description: '',
    framework,
    files: [],
    pages: [],
    routes: [],
    languages: ['en'],
    defaultLanguage: 'en',
    translations: {},
    hasBackend: false,
    apiRoutes: [],
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useProject(projectId?: string): UseProjectReturn {
  const [state, setState] = useState<UseProjectState>(initialState);
  
  // Load project if projectId provided
  useEffect(() => {
    if (projectId) {
      loadProjectById(projectId);
    }
  }, [projectId]);
  
  const loadProjectById = async (id: string) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const project = await projectService.getProject(id);
      setState(prev => ({ ...prev, project, isLoading: false, isDirty: false }));
    } catch (error) {
      const stored = localStorage.getItem(`canvas_project_${id}`);
      if (stored) {
        setState(prev => ({ ...prev, project: JSON.parse(stored), isLoading: false, isDirty: false }));
      } else {
        setState(prev => ({ ...prev, isLoading: false, error: 'Project not found' }));
      }
    }
  };
  
  // Auto-save to localStorage when project changes
  useEffect(() => {
    if (state.project && state.isDirty) {
      const timeoutId = setTimeout(() => {
        localStorage.setItem(`canvas_project_${state.project!.id}`, JSON.stringify(state.project));
      }, 1000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [state.project, state.isDirty]);
  
  // ==========================================
  // PROJECT CRUD
  // ==========================================
  
  const createProject = useCallback(async (name: string, framework: Framework): Promise<CanvasProject> => {
    const newProject = createDefaultProject(name, framework);
    
    setState(prev => ({
      ...prev,
      project: newProject,
      isDirty: true,
      error: null,
    }));
    
    // Try to save to backend
    try {
      const saved = await projectService.createProject(newProject);
      setState(prev => ({
        ...prev,
        project: saved,
        isDirty: false,
      }));
      return saved;
    } catch (error) {
      // Keep local project even if backend fails
      console.warn('Failed to save project to backend:', error);
      return newProject;
    }
  }, []);
  
  const loadProject = useCallback(async (projectId: string): Promise<void> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      // Try backend first
      const project = await projectService.getProject(projectId);
      setState(prev => ({
        ...prev,
        project,
        isLoading: false,
        isDirty: false,
      }));
    } catch (error) {
      // Fallback to localStorage
      const stored = localStorage.getItem(`canvas_project_${projectId}`);
      if (stored) {
        setState(prev => ({
          ...prev,
          project: JSON.parse(stored),
          isLoading: false,
          isDirty: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Project not found',
        }));
      }
    }
  }, []);
  
  const saveProject = useCallback(async (): Promise<void> => {
    if (!state.project) return;
    
    setState(prev => ({ ...prev, isSaving: true }));
    
    try {
      const saved = await projectService.updateProject(state.project.id, state.project);
      setState(prev => ({
        ...prev,
        project: saved,
        isSaving: false,
        isDirty: false,
      }));
    } catch (error) {
      // Save to localStorage as fallback
      localStorage.setItem(`canvas_project_${state.project.id}`, JSON.stringify(state.project));
      setState(prev => ({ ...prev, isSaving: false, isDirty: false }));
    }
  }, [state.project]);
  
  const deleteProject = useCallback(async (projectId: string): Promise<void> => {
    try {
      await projectService.deleteProject(projectId);
      localStorage.removeItem(`canvas_project_${projectId}`);
      
      if (state.project?.id === projectId) {
        setState(initialState);
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
      throw error;
    }
  }, [state.project?.id]);
  
  // ==========================================
  // PROJECT UPDATES
  // ==========================================
  
  const updateProject = useCallback((updates: Partial<CanvasProject>) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          ...updates,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const updateProjectName = useCallback((name: string) => {
    updateProject({ name });
  }, [updateProject]);
  
  const updateProjectDescription = useCallback((description: string) => {
    updateProject({ description });
  }, [updateProject]);
  
  const updateFramework = useCallback((framework: Framework) => {
    updateProject({ framework });
  }, [updateProject]);
  
  const setSubdomain = useCallback((subdomain: string) => {
    updateProject({ subdomain });
  }, [updateProject]);
  
  // ==========================================
  // FILES
  // ==========================================
  
  const addFile = useCallback((fileData: Omit<ProjectFile, 'id' | 'createdAt' | 'updatedAt'>): ProjectFile => {
    const now = new Date().toISOString();
    const newFile: ProjectFile = {
      ...fileData,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          files: [...prev.project.files, newFile],
          updatedAt: now,
        },
        isDirty: true,
      };
    });
    
    return newFile;
  }, []);
  
  const updateFile = useCallback((fileId: string, content: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      const now = new Date().toISOString();
      return {
        ...prev,
        project: {
          ...prev.project,
          files: prev.project.files.map(f =>
            f.id === fileId
              ? { ...f, content, isModified: true, updatedAt: now }
              : f
          ),
          updatedAt: now,
        },
        isDirty: true,
      };
    });
  }, []);
  
  const deleteFile = useCallback((fileId: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          files: prev.project.files.filter(f => f.id !== fileId),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const renameFile = useCallback((fileId: string, newPath: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      const newName = newPath.split('/').pop() || newPath;
      return {
        ...prev,
        project: {
          ...prev.project,
          files: prev.project.files.map(f =>
            f.id === fileId
              ? { ...f, path: newPath, name: newName, updatedAt: new Date().toISOString() }
              : f
          ),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  // ==========================================
  // PAGES
  // ==========================================
  
  const addPage = useCallback((pageData: Omit<PageDefinition, 'id'>): PageDefinition => {
    const newPage: PageDefinition = {
      ...pageData,
      id: generateId(),
    };
    
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          pages: [...prev.project.pages, newPage],
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
    
    return newPage;
  }, []);
  
  const updatePage = useCallback((pageId: string, updates: Partial<PageDefinition>) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          pages: prev.project.pages.map(p =>
            p.id === pageId ? { ...p, ...updates } : p
          ),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const deletePage = useCallback((pageId: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          pages: prev.project.pages.filter(p => p.id !== pageId),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  // ==========================================
  // ROUTES
  // ==========================================
  
  const addRoute = useCallback((route: RouteConfig) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          routes: [...prev.project.routes, route],
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const updateRoute = useCallback((path: string, updates: Partial<RouteConfig>) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          routes: prev.project.routes.map(r =>
            r.path === path ? { ...r, ...updates } : r
          ),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const deleteRoute = useCallback((path: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          routes: prev.project.routes.filter(r => r.path !== path),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  // ==========================================
  // i18n
  // ==========================================
  
  const addLanguage = useCallback((locale: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      if (prev.project.languages.includes(locale)) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          languages: [...prev.project.languages, locale],
          translations: {
            ...prev.project.translations,
            [locale]: {},
          },
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const removeLanguage = useCallback((locale: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      const { [locale]: removed, ...restTranslations } = prev.project.translations;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          languages: prev.project.languages.filter(l => l !== locale),
          translations: restTranslations,
          defaultLanguage: prev.project.defaultLanguage === locale
            ? prev.project.languages.find(l => l !== locale) || 'en'
            : prev.project.defaultLanguage,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const setDefaultLanguage = useCallback((locale: string) => {
    updateProject({ defaultLanguage: locale });
  }, [updateProject]);
  
  const updateTranslations = useCallback((locale: string, translations: Record<string, string>) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          translations: {
            ...prev.project.translations,
            [locale]: {
              ...prev.project.translations[locale],
              ...translations,
            },
          },
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  // ==========================================
  // API ROUTES
  // ==========================================
  
  const addApiRoute = useCallback((route: APIRoute) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          apiRoutes: [...prev.project.apiRoutes, route],
          hasBackend: true,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const updateApiRoute = useCallback((routeId: string, updates: Partial<APIRoute>) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      return {
        ...prev,
        project: {
          ...prev.project,
          apiRoutes: prev.project.apiRoutes.map(r =>
            r.id === routeId ? { ...r, ...updates } : r
          ),
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  const deleteApiRoute = useCallback((routeId: string) => {
    setState(prev => {
      if (!prev.project) return prev;
      
      const newRoutes = prev.project.apiRoutes.filter(r => r.id !== routeId);
      
      return {
        ...prev,
        project: {
          ...prev.project,
          apiRoutes: newRoutes,
          hasBackend: newRoutes.length > 0,
          updatedAt: new Date().toISOString(),
        },
        isDirty: true,
      };
    });
  }, []);
  
  // ==========================================
  // BUILD & DEPLOY
  // ==========================================
  
  const triggerBuild = useCallback(async (): Promise<string> => {
    if (!state.project) throw new Error('No project loaded');
    
    setState(prev => ({ ...prev, buildStatus: 'building' }));
    
    try {
      const buildId = await projectService.triggerBuild(state.project.id);
      
      updateProject({
        lastBuildId: buildId,
        lastBuildStatus: 'building',
        status: 'building',
      });
      
      setState(prev => ({ ...prev, buildStatus: 'success' }));
      return buildId;
    } catch (error) {
      setState(prev => ({ ...prev, buildStatus: 'error' }));
      throw error;
    }
  }, [state.project, updateProject]);
  
  const deploy = useCallback(async (subdomain: string): Promise<void> => {
    if (!state.project) throw new Error('No project loaded');
    
    setState(prev => ({ ...prev, deploymentStatus: 'deploying' }));
    
    try {
      await projectService.deployProject(state.project.id, subdomain);
      
      updateProject({
        subdomain,
        deploymentUrl: `https://${subdomain}.apps.onelastai.co`,
        status: 'deployed',
      });
      
      setState(prev => ({ ...prev, deploymentStatus: 'success' }));
    } catch (error) {
      setState(prev => ({ ...prev, deploymentStatus: 'error' }));
      throw error;
    }
  }, [state.project, updateProject]);
  
  // Alias for deployProject
  const deployProject = deploy;
  
  // ==========================================
  // UTILITIES
  // ==========================================
  
  const resetProject = useCallback(() => {
    setState(initialState);
  }, []);
  
  const importProject = useCallback((projectData: CanvasProject) => {
    setState(prev => ({
      ...prev,
      project: {
        ...projectData,
        id: generateId(), // New ID for imported project
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    }));
  }, []);
  
  const exportProject = useCallback((): CanvasProject | null => {
    return state.project;
  }, [state.project]);
  
  // ==========================================
  // RETURN
  // ==========================================
  
  return {
    // State
    ...state,
    
    // Actions
    createProject,
    loadProject,
    saveProject,
    deleteProject,
    updateProjectName,
    updateProjectDescription,
    updateFramework,
    setSubdomain,
    addFile,
    updateFile,
    deleteFile,
    renameFile,
    addPage,
    updatePage,
    deletePage,
    addRoute,
    updateRoute,
    deleteRoute,
    addLanguage,
    removeLanguage,
    setDefaultLanguage,
    updateTranslations,
    addApiRoute,
    updateApiRoute,
    deleteApiRoute,
    triggerBuild,
    deploy,
    deployProject,
    updateProject,
    resetProject,
    importProject,
    exportProject,
  };
}

export default useProject;
