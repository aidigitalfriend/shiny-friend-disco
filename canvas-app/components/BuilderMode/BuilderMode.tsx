/**
 * BUILDER MODE LAYOUT
 * Full-featured app builder with file tree, multi-tab editor, and preview
 * Integrates with existing canvas-app functionality
 */

import React, { useState, useCallback } from 'react';
import { FileTree } from '../FileTree';
import { EditorPane, EditorTabs } from '../Editor';
import { useProject } from '../../hooks/useProject';
import { useFiles, useEditorTabs, EditorTab } from '../../hooks/useFiles';
import { CanvasProject, ProjectFile, ProjectStatus, FileLanguage } from '../../types/project';

interface BuilderModeProps {
  projectId?: string;
  onBack?: () => void;
  onPreview?: (code: string) => void;
  user?: { id: string; email: string; name?: string };
}

export const BuilderMode: React.FC<BuilderModeProps> = ({
  projectId,
  onBack,
  onPreview,
  user,
}) => {
  const {
    project,
    isLoading,
    error,
    createProject,
    updateProject,
    addFile,
    updateFile,
    deleteFile,
    addPage,
    triggerBuild,
    deployProject,
    buildStatus,
    deploymentStatus,
  } = useProject(projectId);

  const {
    selectedFileId,
    expandedFolders,
    searchQuery,
    isCreatingFile,
    isCreatingFolder,
    setSelectedFileId,
    toggleFolder,
    setSearchQuery,
    setIsCreatingFile,
    setIsCreatingFolder,
    startRename,
    confirmRename,
    cancelRename,
  } = useFiles();

  const {
    tabs,
    activeTabId,
    openFile,
    closeTab,
    closeOtherTabs,
    closeTabsToRight,
    setActiveTab,
    markTabDirty,
    reorderTabs,
  } = useEditorTabs();

  // Local state for editor content changes
  const [pendingChanges, setPendingChanges] = useState<Map<string, string>>(new Map());

  // Create new project if none exists
  const handleCreateProject = useCallback(async () => {
    await createProject('New Project', 'vite-react');
  }, [createProject]);

  // Handle file selection
  const handleFileSelect = useCallback((fileId: string) => {
    setSelectedFileId(fileId);
    
    // Find the file in project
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

  // Handle editor content change
  const handleCodeChange = useCallback((content: string) => {
    if (!activeTabId) return;
    
    const originalFile = project?.files.find(f => f.id === activeTabId);
    const isDirty = originalFile?.content !== content;
    
    if (isDirty) {
      setPendingChanges(prev => new Map(prev).set(activeTabId, content));
      markTabDirty(activeTabId, true);
    } else {
      setPendingChanges(prev => {
        const next = new Map(prev);
        next.delete(activeTabId);
        return next;
      });
      markTabDirty(activeTabId, false);
    }
  }, [activeTabId, project, markTabDirty]);

  // Save current file
  const handleSave = useCallback(async () => {
    if (!activeTabId || !pendingChanges.has(activeTabId)) return;
    
    const content = pendingChanges.get(activeTabId)!;
    updateFile(activeTabId, content);
    
    setPendingChanges(prev => {
      const next = new Map(prev);
      next.delete(activeTabId);
      return next;
    });
    markTabDirty(activeTabId, false);
  }, [activeTabId, pendingChanges, updateFile, markTabDirty]);

  // Save all files
  const handleSaveAll = useCallback(async () => {
    const updates = Array.from(pendingChanges.entries()).map(([fileId, content]) => 
      updateFile(fileId, content)
    );
    await Promise.all(updates);
    setPendingChanges(new Map());
    tabs.forEach(tab => {
      if (tab.isDirty) markTabDirty(tab.id, false);
    });
  }, [pendingChanges, updateFile, tabs, markTabDirty]);

  // Create new file
  const handleCreateFile = useCallback(async (name: string, parentPath: string = '') => {
    const path = parentPath ? `${parentPath}/${name}` : name;
    const extension = name.split('.').pop() || 'txt';
    
    const languageMap: Record<string, FileLanguage> = {
      'ts': 'typescript',
      'tsx': 'typescript',
      'js': 'javascript',
      'jsx': 'javascript',
      'css': 'css',
      'html': 'html',
      'json': 'json',
      'md': 'markdown',
    };
    
    addFile({
      name,
      path,
      language: languageMap[extension] || 'typescript',
      content: '',
      isGenerated: false,
      isModified: false,
    });
    
    setIsCreatingFile(false);
  }, [addFile, setIsCreatingFile]);

  // Create new folder - we store folders as placeholder files
  const handleCreateFolder = useCallback((name: string, parentPath: string = '') => {
    const path = parentPath ? `${parentPath}/${name}` : name;
    
    // Add a .gitkeep file to represent the folder
    addFile({
      name: '.gitkeep',
      path: `${path}/.gitkeep`,
      language: 'markdown',
      content: '',
      isGenerated: false,
      isModified: false,
    });
    
    setIsCreatingFolder(false);
  }, [addFile, setIsCreatingFolder]);

  // Delete file
  const handleDeleteFile = useCallback(async (fileId: string) => {
    await deleteFile(fileId);
    closeTab(fileId);
    if (selectedFileId === fileId) {
      setSelectedFileId(null);
    }
  }, [deleteFile, closeTab, selectedFileId, setSelectedFileId]);

  // Get current tab content
  const activeTab = tabs.find(t => t.id === activeTabId);
  const activeContent = activeTab 
    ? (pendingChanges.get(activeTab.fileId) || activeTab.content || '') 
    : '';

  // Build project
  const handleBuild = useCallback(async () => {
    if (!project) return;
    await handleSaveAll();
    await triggerBuild();
  }, [project, handleSaveAll, triggerBuild]);

  // Deploy project
  const handleDeploy = useCallback(async (subdomain: string) => {
    if (!project) return;
    await handleSaveAll();
    await deployProject(subdomain);
  }, [project, handleSaveAll, deployProject]);

  // Preview current state
  const handlePreview = useCallback(() => {
    // Find index.html or generate combined preview
    const indexFile = project?.files.find(f => f.name === 'index.html');
    if (indexFile && onPreview) {
      onPreview(pendingChanges.get(indexFile.id) || indexFile.content);
    }
  }, [project, pendingChanges, onPreview]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">🚀</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Start Building</h2>
          <p className="text-gray-600 mb-6">
            Create a new project to start building with AI assistance.
          </p>
          <button
            onClick={handleCreateProject}
            className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 shadow-lg"
          >
            Create New Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
      {/* Builder Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h2 className="font-semibold text-gray-800">{project.name}</h2>
            <p className="text-xs text-gray-500">{project.framework}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status indicator */}
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            project.status === 'deployed' ? 'bg-green-100 text-green-700' :
            project.status === 'building' ? 'bg-yellow-100 text-yellow-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            {project.status}
          </span>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={!activeTabId || !pendingChanges.has(activeTabId)}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save
          </button>

          {/* Save All button */}
          {pendingChanges.size > 0 && (
            <button
              onClick={handleSaveAll}
              className="px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
            >
              Save All ({pendingChanges.size})
            </button>
          )}

          {/* Preview button */}
          <button
            onClick={handlePreview}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Preview
          </button>

          {/* Build button */}
          <button
            onClick={handleBuild}
            disabled={buildStatus === 'building'}
            className="px-4 py-1.5 text-sm font-medium bg-gray-800 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-1"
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

          {/* Deploy button */}
          <button
            onClick={() => {
              const subdomain = prompt('Enter subdomain (e.g., my-app):');
              if (subdomain) handleDeploy(subdomain);
            }}
            disabled={deploymentStatus === 'deploying'}
            className="px-4 py-1.5 text-sm font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            Deploy
          </button>
        </div>
      </div>

      {/* Build/Deploy status bar */}
      {(buildStatus !== 'idle' || deploymentStatus !== 'idle') && (
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center gap-4 text-sm">
          {buildStatus !== 'idle' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-600">Build:</span>
              <span className={
                buildStatus === 'success' ? 'text-green-600' :
                buildStatus === 'error' ? 'text-red-600' :
                'text-yellow-600'
              }>
                {buildStatus}
              </span>
            </div>
          )}
          {deploymentStatus !== 'idle' && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-600">Deploy:</span>
              <span className={
                deploymentStatus === 'success' ? 'text-green-600' :
                deploymentStatus === 'error' ? 'text-red-600' :
                'text-yellow-600'
              }>
                {deploymentStatus}
              </span>
              {deploymentStatus === 'success' && project?.deploymentUrl && (
                <a 
                  href={project.deploymentUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:underline"
                >
                  {project.deploymentUrl}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex min-h-0">
        {/* File Tree Sidebar */}
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-1.5 pl-8 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <svg className="w-4 h-4 text-gray-400 absolute left-2 top-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              onCreateFile={(parentPath) => {
                setIsCreatingFile(true);
                // Handle creation in parent path
              }}
              onCreateFolder={(parentPath) => {
                setIsCreatingFolder(true);
                // Handle creation in parent path  
              }}
              onDeleteFile={handleDeleteFile}
              onRenameFile={(fileId, newName) => {
                const file = project.files.find(f => f.id === fileId);
                if (file) {
                  // Use renameFile from useProject hook
                  const newPath = file.path.replace(file.name, newName);
                  // For now just log - renameFile would be: renameFile(fileId, newPath)
                  console.log('Rename:', fileId, 'to', newName, 'path:', newPath);
                }
              }}
            />
          </div>

          {/* Quick actions */}
          <div className="p-2 border-t border-gray-100 flex gap-1">
            <button
              onClick={() => setIsCreatingFile(true)}
              className="flex-1 px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded flex items-center justify-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              File
            </button>
            <button
              onClick={() => setIsCreatingFolder(true)}
              className="flex-1 px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded flex items-center justify-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
              Folder
            </button>
          </div>
        </div>

        {/* Editor Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Editor Tabs */}
          <EditorTabs
            tabs={tabs}
            activeTabId={activeTabId || undefined}
            onSelectTab={setActiveTab}
            onCloseTab={closeTab}
            onCloseOtherTabs={closeOtherTabs}
          />

          {/* Editor Content */}
          <div className="flex-1 min-h-0">
            {activeTab ? (
              <EditorPane
                content={activeContent}
                language={(activeTab.language || 'typescript') as any}
                filePath={activeTab.filePath}
                readOnly={false}
                onChange={handleCodeChange}
                onSave={handleSave}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-gray-50">
                <div className="text-center text-gray-500">
                  <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="font-medium">No file selected</p>
                  <p className="text-sm mt-1">Select a file from the sidebar to edit</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuilderMode;
