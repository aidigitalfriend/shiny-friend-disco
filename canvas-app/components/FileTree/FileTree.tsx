/**
 * FileTree Component
 * Displays project file structure as a navigable tree
 */

import React, { useState, useCallback } from 'react';
import { FileTreeNode, getFileIcon } from '../../types/file';
import { ProjectFile } from '../../types/project';

// ============================================
// TYPES
// ============================================

interface FileTreeProps {
  files: ProjectFile[];
  selectedFileId: string | null;
  expandedFolders: Set<string>;
  onSelectFile: (fileId: string) => void;
  onToggleFolder: (folderId: string) => void;
  onCreateFile?: (path: string) => void;
  onCreateFolder?: (path: string) => void;
  onRenameFile?: (fileId: string, newName: string) => void;
  onDeleteFile?: (fileId: string) => void;
  searchQuery?: string;
}

interface FileTreeItemProps {
  node: FileTreeNode;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onToggle: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

// ============================================
// FILE TREE ITEM COMPONENT
// ============================================

const FileTreeItem: React.FC<FileTreeItemProps> = ({
  node,
  isSelected,
  isExpanded,
  onSelect,
  onToggle,
  onContextMenu,
}) => {
  const isFolder = node.type === 'folder';
  const icon = getFileIcon(node.name, isFolder);
  
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isFolder) {
      onToggle();
    } else {
      onSelect();
    }
  };
  
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isFolder) {
      onSelect();
    }
  };
  
  return (
    <div
      className={`
        flex items-center gap-2 px-2 py-1.5 cursor-pointer rounded-lg
        transition-all duration-150 text-sm
        ${isSelected 
          ? 'bg-indigo-100 text-indigo-900' 
          : 'hover:bg-gray-100 text-gray-700'
        }
      `}
      style={{ paddingLeft: `${node.depth * 16 + 8}px` }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={onContextMenu}
    >
      {/* Expand/Collapse Arrow for Folders */}
      {isFolder && (
        <span 
          className={`
            text-gray-400 transition-transform duration-200 text-xs
            ${isExpanded ? 'rotate-90' : ''}
          `}
        >
          ▶
        </span>
      )}
      
      {/* File/Folder Icon */}
      <span className="flex-shrink-0 w-5 text-center">{icon}</span>
      
      {/* Name */}
      <span className="truncate flex-1">{node.name}</span>
    </div>
  );
};

// ============================================
// CONTEXT MENU COMPONENT
// ============================================

interface ContextMenuProps {
  x: number;
  y: number;
  isFolder: boolean;
  onNewFile: () => void;
  onNewFolder: () => void;
  onRename: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  isFolder,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
  onClose,
}) => {
  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40" 
        onClick={onClose}
      />
      
      {/* Menu */}
      <div
        className="fixed z-50 bg-white rounded-xl shadow-xl border border-gray-200 py-2 min-w-[160px]"
        style={{ left: x, top: y }}
      >
        {isFolder && (
          <>
            <button
              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              onClick={onNewFile}
            >
              <span>📄</span> New File
            </button>
            <button
              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              onClick={onNewFolder}
            >
              <span>📁</span> New Folder
            </button>
            <div className="border-t border-gray-100 my-1" />
          </>
        )}
        <button
          className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
          onClick={onRename}
        >
          <span>✏️</span> Rename
        </button>
        <button
          className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center gap-2"
          onClick={onDelete}
        >
          <span>🗑️</span> Delete
        </button>
      </div>
    </>
  );
};

// ============================================
// MAIN FILE TREE COMPONENT
// ============================================

export const FileTree: React.FC<FileTreeProps> = ({
  files,
  selectedFileId,
  expandedFolders,
  onSelectFile,
  onToggleFolder,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onDeleteFile,
  searchQuery = '',
}) => {
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    nodeId: string;
    isFolder: boolean;
    path: string;
  } | null>(null);
  
  const [newItemInput, setNewItemInput] = useState<{
    parentPath: string;
    type: 'file' | 'folder';
    name: string;
  } | null>(null);
  
  // Convert flat files to tree structure
  const buildTree = useCallback((files: ProjectFile[]): FileTreeNode[] => {
    const root: FileTreeNode[] = [];
    const pathMap = new Map<string, FileTreeNode>();
    
    // Filter by search query
    let filteredFiles = files;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filteredFiles = files.filter(f => 
        f.name.toLowerCase().includes(query) ||
        f.path.toLowerCase().includes(query)
      );
    }
    
    // Sort files by path
    const sortedFiles = [...filteredFiles].sort((a, b) => a.path.localeCompare(b.path));
    
    for (const file of sortedFiles) {
      const parts = file.path.split('/');
      let currentPath = '';
      let currentLevel = root;
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isLast = i === parts.length - 1;
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        
        let node = pathMap.get(currentPath);
        
        if (!node) {
          node = {
            id: isLast ? file.id : `folder-${currentPath}`,
            name: part,
            path: currentPath,
            type: isLast ? 'file' : 'folder',
            language: isLast ? file.language : undefined,
            children: isLast ? undefined : [],
            depth: i,
          };
          
          pathMap.set(currentPath, node);
          currentLevel.push(node);
        }
        
        if (!isLast && node.children) {
          currentLevel = node.children;
        }
      }
    }
    
    return root;
  }, [searchQuery]);
  
  const tree = buildTree(files);
  
  // Handle context menu
  const handleContextMenu = useCallback((
    e: React.MouseEvent,
    node: FileTreeNode
  ) => {
    e.preventDefault();
    e.stopPropagation();
    
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      nodeId: node.id,
      isFolder: node.type === 'folder',
      path: node.path,
    });
  }, []);
  
  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);
  
  // Handle new file/folder input
  const handleNewItem = useCallback((type: 'file' | 'folder') => {
    if (!contextMenu) return;
    
    setNewItemInput({
      parentPath: contextMenu.path,
      type,
      name: '',
    });
    closeContextMenu();
  }, [contextMenu, closeContextMenu]);
  
  const handleNewItemSubmit = useCallback(() => {
    if (!newItemInput || !newItemInput.name.trim()) {
      setNewItemInput(null);
      return;
    }
    
    const newPath = `${newItemInput.parentPath}/${newItemInput.name}`;
    
    if (newItemInput.type === 'file') {
      onCreateFile?.(newPath);
    } else {
      onCreateFolder?.(newPath);
    }
    
    setNewItemInput(null);
  }, [newItemInput, onCreateFile, onCreateFolder]);
  
  // Recursive tree renderer
  const renderNode = (node: FileTreeNode): React.ReactNode => {
    const isExpanded = expandedFolders.has(node.path);
    const isSelected = node.id === selectedFileId;
    
    return (
      <div key={node.id}>
        <FileTreeItem
          node={node}
          isSelected={isSelected}
          isExpanded={isExpanded}
          onSelect={() => onSelectFile(node.id)}
          onToggle={() => onToggleFolder(node.path)}
          onContextMenu={(e) => handleContextMenu(e, node)}
        />
        
        {/* Children */}
        {node.type === 'folder' && isExpanded && node.children && (
          <div>
            {node.children.map(child => renderNode(child))}
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Files
        </h3>
        <div className="flex items-center gap-1">
          <button
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"
            title="New File"
            onClick={() => onCreateFile?.('src/untitled.tsx')}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
          <button
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"
            title="New Folder"
            onClick={() => onCreateFolder?.('src/new-folder')}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
          </button>
        </div>
      </div>
      
      {/* Tree */}
      <div className="flex-1 overflow-y-auto py-2">
        {tree.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-400 text-sm">
            <p>No files yet</p>
            <p className="mt-1 text-xs">Generate your first app!</p>
          </div>
        ) : (
          tree.map(node => renderNode(node))
        )}
      </div>
      
      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          isFolder={contextMenu.isFolder}
          onNewFile={() => handleNewItem('file')}
          onNewFolder={() => handleNewItem('folder')}
          onRename={() => {
            // TODO: Implement rename UI
            closeContextMenu();
          }}
          onDelete={() => {
            onDeleteFile?.(contextMenu.nodeId);
            closeContextMenu();
          }}
          onClose={closeContextMenu}
        />
      )}
      
      {/* New Item Input Modal */}
      {newItemInput && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-80 shadow-2xl">
            <h3 className="text-lg font-bold mb-4">
              New {newItemInput.type === 'file' ? 'File' : 'Folder'}
            </h3>
            <input
              type="text"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder={newItemInput.type === 'file' ? 'filename.tsx' : 'folder-name'}
              value={newItemInput.name}
              onChange={(e) => setNewItemInput({ ...newItemInput, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNewItemSubmit();
                if (e.key === 'Escape') setNewItemInput(null);
              }}
              autoFocus
            />
            <p className="text-xs text-gray-400 mt-2">
              Path: {newItemInput.parentPath}/{newItemInput.name || '...'}
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl"
                onClick={() => setNewItemInput(null)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                onClick={handleNewItemSubmit}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileTree;
