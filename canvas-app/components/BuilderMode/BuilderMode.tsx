/**
 * BUILDER MODE LAYOUT
 * Full-featured app builder with file tree, multi-tab editor, and preview
 * Dark theme matching GenCraft Pro's design language
 */

import React, { useState, useCallback, useEffect } from 'react';
import { FileTree } from '../FileTree';
import { EditorTabs } from '../Editor';
import MonacoEditorWrapper from '../MonacoEditor';
import { PreviewFrame } from './PreviewFrame';
import { PageManager } from './PageManager';
import { SubdomainPicker } from './SubdomainPicker';
import { TemplateGallery } from './TemplateGallery';
import { useProject } from '../../hooks/useProject';
import { useFiles, useEditorTabs, EditorTab } from '../../hooks/useFiles';
import { usePreview, type PreviewLayout } from '../../hooks/usePreview';
import { CanvasProject, ProjectFile, ProjectStatus, FileLanguage, GenerationMode } from '../../types/project';
import { projectService } from '../../services/projectService';

interface BuilderModeProps {
  projectId?: string;
  onBack?: () => void;
  onPreview?: (code: string) => void;
  user?: { id: string; email: string; name?: string };
}

// Language extension map
const LANG_MAP: Record<string, FileLanguage> = {
  ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
  css: 'css', html: 'html', json: 'json', md: 'markdown',
};

// Map our FileLanguage to Monaco language IDs
const MONACO_LANG: Record<string, string> = {
  typescript: 'typescript', javascript: 'javascript', css: 'css',
  html: 'html', json: 'json', python: 'python', markdown: 'markdown', prisma: 'prisma',
};

export const BuilderMode: React.FC<BuilderModeProps> = ({
  projectId,
  onBack,
  onPreview,
  user,
}) => {
  const {
    project, isLoading, error,
    createProject, loadProject, updateProject, saveProject,
    addFile, updateFile, deleteFile,
    addPage, triggerBuild, deployProject, buildStatus, deploymentStatus,
  } = useProject(projectId);

  const {
    selectedFileId, expandedFolders, searchQuery,
    isCreatingFile, isCreatingFolder,
    setSelectedFileId, toggleFolder, setSearchQuery,
    setIsCreatingFile, setIsCreatingFolder,
    startRename, confirmRename, cancelRename,
  } = useFiles();

  const {
    tabs, activeTabId,
    openFile, closeTab, closeOtherTabs, closeTabsToRight,
    setActiveTab, markTabDirty, reorderTabs,
  } = useEditorTabs();

  const [pendingChanges, setPendingChanges] = useState<Map<string, string>>(new Map());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState('');
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [recentProjects, setRecentProjects] = useState<CanvasProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [activePage, setActivePage] = useState<string | undefined>(undefined);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);

  // Live preview hook
  const {
    preview,
    setLayout,
    setDeviceSize,
    refreshPreview,
    isPreviewVisible,
  } = usePreview(project?.files || [], project?.framework || 'html', pendingChanges);

  // Load recent projects for the project list
  useEffect(() => {
    const loadProjects = async () => {
      setLoadingProjects(true);
      try {
        const projects = await projectService.listProjects();
        setRecentProjects(projects);
      } catch {
        // localStorage fallback handled by projectService
      } finally {
        setLoadingProjects(false);
      }
    };
    if (!project) {
      loadProjects();
    }
  }, [project]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleCreateProject = useCallback(async () => {
    await createProject('New Project', 'vite-react');
  }, [createProject]);

  const handleCreateAndGenerate = useCallback(async () => {
    if (!aiPrompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setGenMessage('');

    try {
      // Create project first
      const newProject = await createProject('AI Project', 'vite-react');

      // Then generate files for it
      const result = await projectService.generate({
        projectId: newProject.id,
        prompt: aiPrompt.trim(),
        mode: 'create',
        model: 'mistral/codestral-latest',
        context: {
          framework: 'vite-react',
          existingFiles: [],
          languages: ['en'],
        },
      });

      if (result.success && result.files) {
        updateProject({ files: result.files as ProjectFile[] });
        setGenMessage(result.message || `Generated ${result.files.length} file(s)!`);
        setAiPrompt('');
        // Switch to split view to show the result
        setLayout('split');
        setTimeout(refreshPreview, 100);

        // Auto-open first file
        if (result.files.length > 0) {
          const firstFile = result.files[0] as ProjectFile;
          setSelectedFileId(firstFile.id);
          openFile({
            id: `tab_${firstFile.id}`,
            fileId: firstFile.id,
            filePath: firstFile.path,
            fileName: firstFile.name,
            language: firstFile.language,
            content: firstFile.content,
            isDirty: false,
          });
        }
      } else {
        setGenMessage(result.error || 'Generation failed — try rephrasing');
      }
    } catch (err: any) {
      console.error('[BuilderMode] Create+Generate error:', err);
      setGenMessage(err.message || 'Failed to generate project');
    } finally {
      setIsGenerating(false);
    }
  }, [aiPrompt, isGenerating, createProject, updateProject, setSelectedFileId, openFile]);

  const handleFileSelect = useCallback((fileId: string) => {
    setSelectedFileId(fileId);
    const file = project?.files.find(f => f.id === fileId);
    if (file) {
      openFile({
        id: `tab_${file.id}`,
        fileId: file.id,
        filePath: file.path,
        fileName: file.name,
        language: file.language,
        content: pendingChanges.get(file.id) || file.content,
        isDirty: pendingChanges.has(file.id),
      });
    }
  }, [project, setSelectedFileId, openFile, pendingChanges]);

  const handleCodeChange = useCallback((content: string) => {
    if (!activeTabId) return;
    const tab = tabs.find(t => t.id === activeTabId);
    if (!tab) return;
    const originalFile = project?.files.find(f => f.id === tab.fileId);
    const isDirty = originalFile?.content !== content;
    if (isDirty) {
      setPendingChanges(prev => new Map(prev).set(tab.fileId, content));
      markTabDirty(activeTabId, true);
    } else {
      setPendingChanges(prev => { const n = new Map(prev); n.delete(tab.fileId); return n; });
      markTabDirty(activeTabId, false);
    }
  }, [activeTabId, tabs, project, markTabDirty]);

  const handleSave = useCallback(async () => {
    if (!activeTabId) return;
    const tab = tabs.find(t => t.id === activeTabId);
    if (!tab || !pendingChanges.has(tab.fileId)) return;
    updateFile(tab.fileId, pendingChanges.get(tab.fileId)!);
    setPendingChanges(prev => { const n = new Map(prev); n.delete(tab.fileId); return n; });
    markTabDirty(activeTabId, false);
    // Persist to backend
    try { await saveProject(); } catch { /* localStorage fallback in useProject */ }
  }, [activeTabId, tabs, pendingChanges, updateFile, markTabDirty, saveProject]);

  const handleSaveAll = useCallback(async () => {
    const updates = Array.from(pendingChanges.entries()).map(([fileId, content]) =>
      updateFile(fileId, content)
    );
    await Promise.all(updates);
    setPendingChanges(new Map());
    tabs.forEach(tab => { if (tab.isDirty) markTabDirty(tab.id, false); });
  }, [pendingChanges, updateFile, tabs, markTabDirty]);

  const handleCreateFile = useCallback(async (name: string, parentPath: string = '') => {
    const path = parentPath ? `${parentPath}/${name}` : name;
    const ext = name.split('.').pop() || 'txt';
    addFile({ name, path, language: LANG_MAP[ext] || 'typescript', content: '', isGenerated: false, isModified: false });
    setIsCreatingFile(false);
  }, [addFile, setIsCreatingFile]);

  const handleCreateFolder = useCallback((name: string, parentPath: string = '') => {
    const path = parentPath ? `${parentPath}/${name}` : name;
    addFile({ name: '.gitkeep', path: `${path}/.gitkeep`, language: 'markdown', content: '', isGenerated: false, isModified: false });
    setIsCreatingFolder(false);
  }, [addFile, setIsCreatingFolder]);

  const handleDeleteFile = useCallback(async (fileId: string) => {
    await deleteFile(fileId);
    closeTab(fileId);
    if (selectedFileId === fileId) setSelectedFileId(null);
  }, [deleteFile, closeTab, selectedFileId, setSelectedFileId]);

  const activeTab = tabs.find(t => t.id === activeTabId);
  const activeContent = activeTab
    ? (pendingChanges.get(activeTab.fileId) || activeTab.content || '')
    : '';

  const handleBuild = useCallback(async () => {
    if (!project) return;
    await handleSaveAll();
    await triggerBuild();
  }, [project, handleSaveAll, triggerBuild]);

  const handleDeploy = useCallback(async (subdomain: string) => {
    if (!project) return;
    await handleSaveAll();
    await deployProject(subdomain);
  }, [project, handleSaveAll, deployProject]);

  const handlePreview = useCallback(() => {
    // Toggle between editor-only and split view
    setLayout(preview.layout === 'split' ? 'editor' : 'split');
  }, [preview.layout, setLayout]);

  // ── Page AI Generation ──
  const handleGeneratePage = useCallback(async (pageName: string, route: string, prompt: string) => {
    if (isGenerating || !project) return;

    setIsGenerating(true);
    setGenMessage(`Generating ${pageName} page...`);

    try {
      const result = await projectService.generate({
        projectId: project.id,
        prompt: `${prompt}\n\nIMPORTANT: This is a new page "${pageName}" at route "${route}". Match the existing project's design system. Include the page component and update any shared navigation to include a link to "${route}".`,
        mode: 'add-page',
        model: 'mistral/codestral-latest',
        context: {
          framework: project.framework,
          existingFiles: project.files,
          languages: project.languages,
        },
      });

      if (result.success && result.files) {
        // Merge new files with existing (add new, update existing by path)
        const existingPaths = new Set(project.files.map(f => f.path));
        const newFiles: ProjectFile[] = [];
        const updatedFiles = [...project.files];

        for (const file of result.files as ProjectFile[]) {
          if (existingPaths.has(file.path)) {
            // Update existing file (e.g., nav component)
            const idx = updatedFiles.findIndex(f => f.path === file.path);
            if (idx >= 0) updatedFiles[idx] = { ...updatedFiles[idx], content: file.content, isModified: true };
          } else {
            newFiles.push(file);
          }
        }

        updateProject({ files: [...updatedFiles, ...newFiles] });
        setGenMessage(`✓ ${pageName} page created with ${result.files.length} file(s)`);
        setLayout('split');
        setTimeout(refreshPreview, 100);

        // Open the new page file
        const pageFile = (result.files as ProjectFile[]).find(
          f => f.path.includes(pageName.toLowerCase().replace(/\s+/g, '-')) ||
               f.path.includes(pageName.toLowerCase().replace(/\s+/g, ''))
        ) || result.files[0] as ProjectFile;

        if (pageFile) {
          setSelectedFileId(pageFile.id);
          openFile({
            id: `tab_${pageFile.id}`,
            fileId: pageFile.id,
            filePath: pageFile.path,
            fileName: pageFile.name,
            language: pageFile.language,
            content: pageFile.content,
            isDirty: false,
          });
        }
      } else {
        setGenMessage(result.error || `Failed to generate ${pageName} page`);
      }
    } catch (err: any) {
      console.error('[BuilderMode] Page generation error:', err);
      setGenMessage(err.message || `Failed to generate ${pageName} page`);
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating, project, updateProject, setLayout, refreshPreview, setSelectedFileId, openFile]);

  // ── Select page → open its file ──
  const handleSelectPage = useCallback((pageId: string) => {
    setActivePage(pageId);
    const page = project?.pages.find(p => p.id === pageId);
    if (page) {
      const file = project?.files.find(f => f.path === page.filePath);
      if (file) handleFileSelect(file.id);
    }
  }, [project, handleFileSelect]);

  // ── Download project as client-side ZIP ──
  const handleDownload = useCallback(async () => {
    if (!project || project.files.length === 0) return;

    try {
      // Build a simple downloadable HTML file containing all project code
      const fileContents = project.files.map(f =>
        `<!-- FILE: ${f.path} -->\n${f.content}`
      ).join('\n\n');

      const blob = new Blob([fileContents], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, '-').toLowerCase()}-export.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setGenMessage('✓ Project exported');
    } catch (err: any) {
      setGenMessage('Export failed: ' + (err.message || 'Unknown error'));
    }
  }, [project]);

  // ── Create from template ──
  const handleCreateFromTemplate = useCallback(async (preset: { id: string; name: string; prompt: string; framework: string; pages: string[] }) => {
    setShowTemplateGallery(false);
    setIsGenerating(true);
    setGenMessage(`Creating ${preset.name}...`);

    try {
      const fw = (preset.framework as any) || 'vite-react';
      const newProject = await createProject(preset.name, fw);

      // Generate multi-page app from preset
      const result = await projectService.generate({
        projectId: newProject.id,
        prompt: `${preset.prompt}\n\nPages to include: ${preset.pages.join(', ')}. Create a complete multi-page application with routing/navigation between all pages.`,
        mode: 'create',
        model: 'mistral/codestral-latest',
        context: {
          framework: fw,
          existingFiles: [],
          languages: ['en'],
        },
      });

      if (result.success && result.files) {
        updateProject({ files: result.files as ProjectFile[] });
        
        // Auto-create page definitions from preset
        preset.pages.forEach((pageName, i) => {
          const slug = pageName.toLowerCase().replace(/\s+/g, '-');
          const route = i === 0 ? '/' : `/${slug}`;
          addPage({
            name: pageName,
            route,
            filePath: `src/pages/${i === 0 ? 'index' : slug}.tsx`,
            title: pageName,
            description: '',
            components: [],
            hasI18n: false,
            isDynamic: false,
          });
        });

        setGenMessage(`✓ ${preset.name} created with ${result.files.length} files!`);
        setLayout('split');
        setTimeout(refreshPreview, 100);

        if (result.files.length > 0) {
          const f = result.files[0] as ProjectFile;
          setSelectedFileId(f.id);
          openFile({
            id: `tab_${f.id}`,
            fileId: f.id,
            filePath: f.path,
            fileName: f.name,
            language: f.language,
            content: f.content,
            isDirty: false,
          });
        }
      } else {
        setGenMessage(result.error || 'Template generation failed');
      }
    } catch (err: any) {
      console.error('[BuilderMode] Template create error:', err);
      setGenMessage(err.message || 'Failed to create from template');
    } finally {
      setIsGenerating(false);
    }
  }, [createProject, updateProject, addPage, setLayout, refreshPreview, setSelectedFileId, openFile]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  // ============================================
  // AI GENERATION
  // ============================================

  const handleGenerate = useCallback(async () => {
    if (!aiPrompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setGenMessage('');

    try {
      const mode: GenerationMode = project && project.files.length > 0 ? 'modify' : 'create';

      const result = await projectService.generate({
        projectId: project?.id,
        prompt: aiPrompt.trim(),
        mode,
        model: 'mistral/codestral-latest',
        context: {
          framework: project?.framework || 'vite-react',
          existingFiles: project?.files || [],
          languages: project?.languages || ['en'],
        },
      });

      if (result.success && result.files) {
        // Update project with generated files
        updateProject({ files: result.files as ProjectFile[] });
        setGenMessage(result.message || `Generated ${result.generated || result.files.length} file(s)`);
        setAiPrompt('');
        // Refresh preview to show changes
        setTimeout(refreshPreview, 100);

        // Auto-open the first generated file
        if (result.files.length > 0) {
          const firstFile = result.files[0] as ProjectFile;
          setSelectedFileId(firstFile.id);
          openFile({
            id: `tab_${firstFile.id}`,
            fileId: firstFile.id,
            filePath: firstFile.path,
            fileName: firstFile.name,
            language: firstFile.language,
            content: firstFile.content,
            isDirty: false,
          });
        }
      } else {
        setGenMessage(result.error || 'Generation failed');
      }
    } catch (err: any) {
      console.error('[BuilderMode] Generation error:', err);
      setGenMessage(err.message || 'Failed to generate files');
    } finally {
      setIsGenerating(false);
    }
  }, [aiPrompt, isGenerating, project, updateProject, setSelectedFileId, openFile]);

  // ============================================
  // LOADING / ERROR / EMPTY STATES
  // ============================================

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a12]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-violet-900/40 border-t-violet-400 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a12]">
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-200 mb-2">Error</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button onClick={onBack} className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a12]">
        <div className="text-center max-w-xl w-full px-6">
          <div className="text-6xl mb-4">🚀</div>
          <h2 className="text-2xl font-bold text-white mb-2">Start Building</h2>
          <p className="text-gray-400 mb-6">Create a new project or describe what you want to build.</p>

          {/* AI Prompt for new project */}
          <div className="mb-4">
            <div className="relative">
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleCreateAndGenerate();
                  }
                }}
                placeholder="Describe your app... e.g. 'A modern SaaS landing page with pricing section, testimonials, and dark mode toggle'"
                className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-transparent resize-none"
                rows={3}
              />
            </div>
            {genMessage && (
              <p className={`mt-2 text-sm ${genMessage.includes('fail') || genMessage.includes('error') ? 'text-red-400' : 'text-emerald-400'}`}>
                {genMessage}
              </p>
            )}
          </div>

          <div className="flex gap-3 justify-center">
            <button
              onClick={handleCreateProject}
              className="px-5 py-2.5 bg-white/[0.06] text-gray-300 font-medium rounded-xl hover:bg-white/[0.1] border border-white/[0.08] transition-all"
            >
              Empty Project
            </button>
            <button
              onClick={() => setShowTemplateGallery(true)}
              className="px-5 py-2.5 bg-white/[0.06] text-gray-300 font-medium rounded-xl hover:bg-white/[0.1] border border-white/[0.08] transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
              Templates
            </button>
            <button
              onClick={handleCreateAndGenerate}
              disabled={!aiPrompt.trim() || isGenerating}
              className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold rounded-xl hover:from-violet-500 hover:to-purple-500 shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isGenerating ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Generate with AI
                </>
              )}
            </button>
          </div>

          {/* Recent Projects */}
          {recentProjects.length > 0 && (
            <div className="mt-8 text-left">
              <h3 className="text-sm font-medium text-gray-400 mb-3">Recent Projects</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentProjects.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => loadProject(p.id)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] rounded-lg transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg">
                        {p.framework === 'vite-react' ? '⚛️' : p.framework === 'nextjs' ? '▲' : p.framework === 'html' ? '🌐' : '📦'}
                      </span>
                      <div className="text-left min-w-0">
                        <p className="text-sm font-medium text-gray-200 truncate">{p.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {p.framework} · {new Date(p.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        p.status === 'deployed' ? 'bg-emerald-500/10 text-emerald-400' :
                        p.status === 'building' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-white/[0.04] text-gray-500'
                      }`}>
                        {p.status}
                      </span>
                      <svg className="w-4 h-4 text-gray-600 group-hover:text-gray-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loadingProjects && (
            <div className="mt-6 flex items-center justify-center gap-2 text-gray-500 text-sm">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading projects...
            </div>
          )}

          {onBack && (
            <button onClick={onBack} className="mt-6 text-sm text-gray-500 hover:text-gray-300 transition-colors">
              ← Back to Quick Mode
            </button>
          )}

          {/* Template Gallery Modal */}
          {showTemplateGallery && (
            <TemplateGallery
              onSelect={handleCreateFromTemplate}
              onClose={() => setShowTemplateGallery(false)}
              isLoading={isGenerating}
            />
          )}
        </div>
      </div>
    );
  }

  // ============================================
  // MAIN BUILDER RENDER
  // ============================================

  return (
    <div className="flex-1 flex flex-col bg-[#0a0a12] text-white">
      {/* ── Builder Toolbar ── */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f19] border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 text-gray-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
            title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </button>
          <div>
            <h2 className="font-semibold text-gray-200">{project.name}</h2>
            <p className="text-xs text-gray-500">{project.framework}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status */}
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            project.status === 'deployed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
            project.status === 'building' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
            'bg-white/[0.04] text-gray-400 border border-white/[0.06]'
          }`}>
            {project.status}
          </span>

          {/* Save */}
          <button
            onClick={handleSave}
            disabled={!activeTabId || !activeTab || !pendingChanges.has(activeTab?.fileId || '')}
            className="px-3 py-1.5 text-sm font-medium text-gray-300 hover:bg-white/[0.06] rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Save
          </button>

          {pendingChanges.size > 0 && (
            <button onClick={handleSaveAll} className="px-3 py-1.5 text-sm font-medium text-violet-400 hover:bg-violet-500/10 rounded-lg transition-colors">
              Save All ({pendingChanges.size})
            </button>
          )}

          {/* Layout toggle: Editor / Split / Preview */}
          <div className="flex items-center bg-white/[0.04] rounded-lg border border-white/[0.06] p-0.5">
            <button
              onClick={() => setLayout('editor')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                preview.layout === 'editor'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              title="Editor only"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </button>
            <button
              onClick={() => setLayout('split')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                preview.layout === 'split'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              title="Split view"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7" />
              </svg>
            </button>
            <button
              onClick={() => setLayout('preview')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                preview.layout === 'preview'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              title="Preview only"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </button>
          </div>

          {/* AI Generate */}
          <button
            onClick={() => setShowAiPanel(!showAiPanel)}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
              showAiPanel 
                ? 'bg-violet-600/20 text-violet-300 ring-1 ring-violet-500/30'
                : 'text-violet-400 hover:bg-violet-500/10'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            AI
          </button>

          {/* Build */}
          <button
            onClick={handleBuild}
            disabled={buildStatus === 'building'}
            className="px-4 py-1.5 text-sm font-medium bg-white/[0.08] text-white rounded-lg hover:bg-white/[0.12] disabled:opacity-50 flex items-center gap-1.5 transition-colors"
          >
            {buildStatus === 'building' ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Building...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                Build
              </>
            )}
          </button>

          {/* Deploy */}
          <button
            onClick={() => setShowDeployModal(true)}
            disabled={deploymentStatus === 'deploying'}
            className="px-4 py-1.5 text-sm font-semibold bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-lg hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 flex items-center gap-1.5 shadow-lg shadow-violet-500/20 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            Deploy
          </button>

          {/* Download / Export */}
          <button
            onClick={handleDownload}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
            title="Export project"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Build/Deploy status bar ── */}
      {(buildStatus !== 'idle' || deploymentStatus !== 'idle') && (
        <div className="px-4 py-2 bg-[#0f0f19]/60 border-b border-white/[0.04] flex items-center gap-4 text-sm">
          {buildStatus !== 'idle' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-500">Build:</span>
              <span className={
                buildStatus === 'success' ? 'text-emerald-400' :
                buildStatus === 'error' ? 'text-red-400' :
                'text-amber-400'
              }>
                {buildStatus}
              </span>
            </div>
          )}
          {deploymentStatus !== 'idle' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-500">Deploy:</span>
              <span className={
                deploymentStatus === 'success' ? 'text-emerald-400' :
                deploymentStatus === 'error' ? 'text-red-400' :
                'text-amber-400'
              }>
                {deploymentStatus}
              </span>
              {deploymentStatus === 'success' && project?.deploymentUrl && (
                <a href={project.deploymentUrl} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:text-violet-300 hover:underline">
                  {project.deploymentUrl}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Main content area ── */}
      <div className="flex-1 flex min-h-0">
        {/* File Tree Sidebar */}
        {!sidebarCollapsed && preview.layout !== 'preview' && (
          <div className="w-64 bg-[#0f0f19] border-r border-white/[0.06] flex flex-col">
            <div className="p-3 border-b border-white/[0.04]">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3 py-1.5 pl-8 text-sm bg-white/[0.04] border border-white/[0.06] rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-transparent"
                />
                <svg className="w-4 h-4 text-gray-500 absolute left-2 top-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <FileTree
                files={project.files}
                selectedFileId={selectedFileId || undefined}
                expandedFolders={expandedFolders}
                onSelectFile={handleFileSelect}
                onToggleFolder={toggleFolder}
                onCreateFile={() => setIsCreatingFile(true)}
                onCreateFolder={() => setIsCreatingFolder(true)}
                onDeleteFile={handleDeleteFile}
                onRenameFile={(fileId, newName) => {
                  const file = project.files.find(f => f.id === fileId);
                  if (file) console.log('Rename:', fileId, 'to', newName);
                }}
              />
            </div>

            {/* Quick actions */}
            <div className="p-2 border-t border-white/[0.04] flex gap-1">
              <button
                onClick={() => setIsCreatingFile(true)}
                className="flex-1 px-2 py-1.5 text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.06] rounded flex items-center justify-center gap-1 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                File
              </button>
              <button
                onClick={() => setIsCreatingFolder(true)}
                className="flex-1 px-2 py-1.5 text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.06] rounded flex items-center justify-center gap-1 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                </svg>
                Folder
              </button>
            </div>

            {/* ── Page Manager ── */}
            <PageManager
              pages={project.pages}
              onAddPage={addPage}
              onDeletePage={(pageId) => {
                const page = project.pages.find(p => p.id === pageId);
                if (page) {
                  // Also delete the page's file
                  const file = project.files.find(f => f.path === page.filePath);
                  if (file) deleteFile(file.id);
                }
                // deletePage from useProject
                updateProject({ pages: project.pages.filter(p => p.id !== pageId) });
              }}
              onUpdatePage={(pageId, updates) => {
                updateProject({
                  pages: project.pages.map(p => p.id === pageId ? { ...p, ...updates } : p),
                });
              }}
              onGeneratePage={handleGeneratePage}
              isGenerating={isGenerating}
              activePage={activePage}
              onSelectPage={handleSelectPage}
            />
          </div>
        )}

        {/* Editor Area — hidden when preview-only */}
        {preview.layout !== 'preview' && (
        <div className={`flex flex-col min-w-0 ${preview.layout === 'split' ? 'flex-1' : 'flex-1'}`}>
          {/* Editor Tabs */}
          <EditorTabs
            tabs={tabs}
            activeTabId={activeTabId || undefined}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
            onCloseOtherTabs={closeOtherTabs}
          />

          {/* Editor Content — Monaco */}
          <div className="flex-1 min-h-0">
            {activeTab ? (
              <MonacoEditorWrapper
                code={activeContent}
                language={MONACO_LANG[activeTab.language] || 'typescript'}
                readOnly={false}
                onChange={handleCodeChange}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-[#12121e]">
                <div className="text-center text-gray-500">
                  <svg className="w-16 h-16 mx-auto mb-4 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="font-medium text-gray-400">No file selected</p>
                  <p className="text-sm mt-1 text-gray-600">Select a file from the sidebar to edit</p>
                </div>
              </div>
            )}
          </div>

          {/* AI Generation Panel */}
          {showAiPanel && (
            <div className="border-t border-white/[0.06] bg-[#0f0f19]">
              <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.04]">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-300">AI Assistant</span>
                  {project.files.length > 0 && (
                    <span className="text-xs text-gray-500">({project.files.length} files)</span>
                  )}
                </div>
                <button onClick={() => setShowAiPanel(false)} className="p-1 text-gray-500 hover:text-gray-300 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-3 flex gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleGenerate();
                    }
                  }}
                  placeholder={project.files.length > 0
                    ? 'Add a feature, fix a bug, or modify the project...'
                    : 'Describe what to build...'
                  }
                  className="flex-1 px-3 py-2 bg-white/[0.04] border border-white/[0.08] rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                  disabled={isGenerating}
                />
                <button
                  onClick={handleGenerate}
                  disabled={!aiPrompt.trim() || isGenerating}
                  className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-sm font-medium rounded-lg hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-violet-500/20 transition-all"
                >
                  {isGenerating ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Generating...
                    </>
                  ) : (
                    'Generate'
                  )}
                </button>
              </div>
              {genMessage && (
                <div className={`mx-3 mb-3 px-3 py-2 rounded-lg text-sm ${
                  genMessage.toLowerCase().includes('fail') || genMessage.toLowerCase().includes('error')
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}>
                  {genMessage}
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Live Preview Panel */}
        {(preview.layout === 'split' || preview.layout === 'preview') && (
          <div className={`flex flex-col border-l border-white/[0.06] ${preview.layout === 'preview' ? 'flex-1' : 'flex-1'}`}>
            <PreviewFrame
              html={preview.html}
              isLoading={preview.isBundling}
              errors={preview.errors}
              warnings={preview.warnings}
              deviceSize={preview.deviceSize}
              onDeviceChange={setDeviceSize}
            />
          </div>
        )}
      </div>

      {/* ── Subdomain Picker Modal ── */}
      {showDeployModal && (
        <SubdomainPicker
          projectName={project.name}
          currentSubdomain={project.subdomain}
          isDeploying={deploymentStatus === 'deploying'}
          onDeploy={(subdomain) => {
            handleDeploy(subdomain);
            setShowDeployModal(false);
          }}
          onClose={() => setShowDeployModal(false)}
        />
      )}
    </div>
  );
};

export default BuilderMode;
