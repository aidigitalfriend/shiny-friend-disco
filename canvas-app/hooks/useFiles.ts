/**
 * useFiles Hook
 * File tree state management and operations
 */

import { useState, useCallback, useMemo } from 'react';
import { ProjectFile } from '../types/project';
import {
  FileTreeNode,
  FileTreeState,
  filesToTree,
  findNodeById,
  getFileLanguage,
  getFileIcon,
} from '../types/file';

// ============================================
// TYPES
// ============================================

interface UseFilesState {
  selectedFileId: string | null;
  expandedFolders: Set<string>;
  searchQuery: string;
  renamingId: string | null;
}

interface UseFilesActions {
  // Selection
  selectFile: (fileId: string | null) => void;
  
  // Folders
  toggleFolder: (folderId: string) => void;
  expandFolder: (folderId: string) => void;
  collapseFolder: (folderId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  
  // Search
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
  
  // Rename
  startRenaming: (fileId: string) => void;
  cancelRenaming: () => void;
  
  // Tree helpers
  getFileTree: (files: ProjectFile[]) => FileTreeNode[];
  getFilteredTree: (files: ProjectFile[]) => FileTreeNode[];
  findFileByPath: (files: ProjectFile[], path: string) => ProjectFile | undefined;
  getSelectedFile: (files: ProjectFile[]) => ProjectFile | undefined;
}

type UseFilesReturn = UseFilesState & UseFilesActions;

// ============================================
// INITIAL STATE
// ============================================

const initialState: UseFilesState = {
  selectedFileId: null,
  expandedFolders: new Set(['src', 'src/pages', 'src/components']),
  searchQuery: '',
  renamingId: null,
};

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useFiles(): UseFilesReturn {
  const [state, setState] = useState<UseFilesState>(initialState);
  
  // ==========================================
  // SELECTION
  // ==========================================
  
  const selectFile = useCallback((fileId: string | null) => {
    setState(prev => ({
      ...prev,
      selectedFileId: fileId,
    }));
  }, []);
  
  // ==========================================
  // FOLDERS
  // ==========================================
  
  const toggleFolder = useCallback((folderId: string) => {
    setState(prev => {
      const newExpanded = new Set(prev.expandedFolders);
      if (newExpanded.has(folderId)) {
        newExpanded.delete(folderId);
      } else {
        newExpanded.add(folderId);
      }
      return {
        ...prev,
        expandedFolders: newExpanded,
      };
    });
  }, []);
  
  const expandFolder = useCallback((folderId: string) => {
    setState(prev => ({
      ...prev,
      expandedFolders: new Set([...prev.expandedFolders, folderId]),
    }));
  }, []);
  
  const collapseFolder = useCallback((folderId: string) => {
    setState(prev => {
      const newExpanded = new Set(prev.expandedFolders);
      newExpanded.delete(folderId);
      return {
        ...prev,
        expandedFolders: newExpanded,
      };
    });
  }, []);
  
  const expandAll = useCallback(() => {
    // This will be populated when we have the tree
    // For now, just add common folders
    setState(prev => ({
      ...prev,
      expandedFolders: new Set([
        'src',
        'src/pages',
        'src/components',
        'src/hooks',
        'src/lib',
        'src/locales',
        'src/styles',
        'src/api',
        'public',
      ]),
    }));
  }, []);
  
  const collapseAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      expandedFolders: new Set(),
    }));
  }, []);
  
  // ==========================================
  // SEARCH
  // ==========================================
  
  const setSearchQuery = useCallback((query: string) => {
    setState(prev => ({
      ...prev,
      searchQuery: query,
    }));
  }, []);
  
  const clearSearch = useCallback(() => {
    setState(prev => ({
      ...prev,
      searchQuery: '',
    }));
  }, []);
  
  // ==========================================
  // RENAME
  // ==========================================
  
  const startRenaming = useCallback((fileId: string) => {
    setState(prev => ({
      ...prev,
      renamingId: fileId,
    }));
  }, []);
  
  const cancelRenaming = useCallback(() => {
    setState(prev => ({
      ...prev,
      renamingId: null,
    }));
  }, []);
  
  // ==========================================
  // TREE HELPERS
  // ==========================================
  
  const getFileTree = useCallback((files: ProjectFile[]): FileTreeNode[] => {
    return filesToTree(files);
  }, []);
  
  const getFilteredTree = useCallback((files: ProjectFile[]): FileTreeNode[] => {
    if (!state.searchQuery.trim()) {
      return filesToTree(files);
    }
    
    const query = state.searchQuery.toLowerCase();
    const filteredFiles = files.filter(f => 
      f.name.toLowerCase().includes(query) ||
      f.path.toLowerCase().includes(query)
    );
    
    return filesToTree(filteredFiles);
  }, [state.searchQuery]);
  
  const findFileByPath = useCallback((files: ProjectFile[], path: string): ProjectFile | undefined => {
    return files.find(f => f.path === path);
  }, []);
  
  const getSelectedFile = useCallback((files: ProjectFile[]): ProjectFile | undefined => {
    if (!state.selectedFileId) return undefined;
    return files.find(f => f.id === state.selectedFileId);
  }, [state.selectedFileId]);
  
  // ==========================================
  // RETURN
  // ==========================================
  
  return {
    // State
    ...state,
    
    // Actions
    selectFile,
    toggleFolder,
    expandFolder,
    collapseFolder,
    expandAll,
    collapseAll,
    setSearchQuery,
    clearSearch,
    startRenaming,
    cancelRenaming,
    getFileTree,
    getFilteredTree,
    findFileByPath,
    getSelectedFile,
  };
}

export default useFiles;

// ============================================
// ADDITIONAL HOOKS
// ============================================

/**
 * Hook for editor tabs management
 */
export interface EditorTab {
  id: string;
  fileId: string;
  fileName: string;
  filePath: string;
  isDirty: boolean;
}

interface UseEditorTabsState {
  tabs: EditorTab[];
  activeTabId: string | null;
}

interface UseEditorTabsActions {
  openFile: (file: ProjectFile) => void;
  closeTab: (tabId: string) => void;
  closeOtherTabs: (tabId: string) => void;
  closeAllTabs: () => void;
  setActiveTab: (tabId: string) => void;
  markTabDirty: (tabId: string, isDirty: boolean) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
}

type UseEditorTabsReturn = UseEditorTabsState & UseEditorTabsActions;

export function useEditorTabs(): UseEditorTabsReturn {
  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  
  const openFile = useCallback((file: ProjectFile) => {
    setTabs(prev => {
      // Check if already open
      const existing = prev.find(t => t.fileId === file.id);
      if (existing) {
        setActiveTabId(existing.id);
        return prev;
      }
      
      // Add new tab
      const newTab: EditorTab = {
        id: `tab_${Date.now()}`,
        fileId: file.id,
        fileName: file.name,
        filePath: file.path,
        isDirty: false,
      };
      
      setActiveTabId(newTab.id);
      return [...prev, newTab];
    });
  }, []);
  
  const closeTab = useCallback((tabId: string) => {
    setTabs(prev => {
      const index = prev.findIndex(t => t.id === tabId);
      const newTabs = prev.filter(t => t.id !== tabId);
      
      // Update active tab if we're closing the active one
      if (activeTabId === tabId && newTabs.length > 0) {
        const newIndex = Math.min(index, newTabs.length - 1);
        setActiveTabId(newTabs[newIndex].id);
      } else if (newTabs.length === 0) {
        setActiveTabId(null);
      }
      
      return newTabs;
    });
  }, [activeTabId]);
  
  const closeOtherTabs = useCallback((tabId: string) => {
    setTabs(prev => prev.filter(t => t.id === tabId));
    setActiveTabId(tabId);
  }, []);
  
  const closeAllTabs = useCallback(() => {
    setTabs([]);
    setActiveTabId(null);
  }, []);
  
  const setActiveTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
  }, []);
  
  const markTabDirty = useCallback((tabId: string, isDirty: boolean) => {
    setTabs(prev => prev.map(t =>
      t.id === tabId ? { ...t, isDirty } : t
    ));
  }, []);
  
  const reorderTabs = useCallback((fromIndex: number, toIndex: number) => {
    setTabs(prev => {
      const newTabs = [...prev];
      const [removed] = newTabs.splice(fromIndex, 1);
      newTabs.splice(toIndex, 0, removed);
      return newTabs;
    });
  }, []);
  
  return {
    tabs,
    activeTabId,
    openFile,
    closeTab,
    closeOtherTabs,
    closeAllTabs,
    setActiveTab,
    markTabDirty,
    reorderTabs,
  };
}
