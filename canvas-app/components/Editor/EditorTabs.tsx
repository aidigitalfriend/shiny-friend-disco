/**
 * EditorTabs Component
 * Tab bar for multi-file editing
 */

import React from 'react';
import { getFileIcon } from '../../types/file';

// ============================================
// TYPES
// ============================================

export interface EditorTab {
  id: string;
  fileId: string;
  fileName: string;
  filePath: string;
  isDirty: boolean;
}

interface EditorTabsProps {
  tabs: EditorTab[];
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onCloseOtherTabs?: (tabId: string) => void;
  onCloseAllTabs?: () => void;
}

// ============================================
// TAB COMPONENT
// ============================================

interface TabProps {
  tab: EditorTab;
  isActive: boolean;
  onSelect: () => void;
  onClose: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const Tab: React.FC<TabProps> = ({
  tab,
  isActive,
  onSelect,
  onClose,
  onContextMenu,
}) => {
  const icon = getFileIcon(tab.fileName, false);
  
  return (
    <div
      className={`
        group flex items-center gap-2 px-3 py-2 border-r border-gray-100
        cursor-pointer transition-all duration-150 min-w-[120px] max-w-[200px]
        ${isActive 
          ? 'bg-white border-b-2 border-b-indigo-500' 
          : 'bg-gray-50 hover:bg-gray-100'
        }
      `}
      onClick={onSelect}
      onContextMenu={onContextMenu}
    >
      {/* Icon */}
      <span className="text-sm flex-shrink-0">{icon}</span>
      
      {/* File name */}
      <span className={`text-sm truncate flex-1 ${isActive ? 'text-gray-900' : 'text-gray-600'}`}>
        {tab.fileName}
        {tab.isDirty && <span className="text-indigo-500 ml-1">●</span>}
      </span>
      
      {/* Close button */}
      <button
        className={`
          p-0.5 rounded transition-all flex-shrink-0
          ${isActive || tab.isDirty
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100'
          }
          hover:bg-gray-200
        `}
        onClick={onClose}
      >
        <svg className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export const EditorTabs: React.FC<EditorTabsProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
}) => {
  const [contextMenu, setContextMenu] = React.useState<{
    x: number;
    y: number;
    tabId: string;
  } | null>(null);
  
  const handleContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, tabId });
  };
  
  const closeContextMenu = () => setContextMenu(null);
  
  if (tabs.length === 0) {
    return null;
  }
  
  return (
    <div className="flex items-center bg-gray-50 border-b border-gray-200 overflow-x-auto">
      {/* Tabs */}
      <div className="flex">
        {tabs.map(tab => (
          <Tab
            key={tab.id}
            tab={tab}
            isActive={tab.id === activeTabId}
            onSelect={() => onSelectTab(tab.id)}
            onClose={(e) => {
              e.stopPropagation();
              onCloseTab(tab.id);
            }}
            onContextMenu={(e) => handleContextMenu(e, tab.id)}
          />
        ))}
      </div>
      
      {/* Spacer */}
      <div className="flex-1" />
      
      {/* Actions */}
      {tabs.length > 1 && onCloseAllTabs && (
        <button
          className="px-2 py-1 mr-2 text-xs text-gray-400 hover:text-gray-600"
          onClick={onCloseAllTabs}
        >
          Close All
        </button>
      )}
      
      {/* Context Menu */}
      {contextMenu && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={closeContextMenu}
          />
          <div
            className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[140px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
              onClick={() => {
                onCloseTab(contextMenu.tabId);
                closeContextMenu();
              }}
            >
              Close
            </button>
            {onCloseOtherTabs && tabs.length > 1 && (
              <button
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
                onClick={() => {
                  onCloseOtherTabs(contextMenu.tabId);
                  closeContextMenu();
                }}
              >
                Close Others
              </button>
            )}
            {onCloseAllTabs && tabs.length > 1 && (
              <button
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
                onClick={() => {
                  onCloseAllTabs();
                  closeContextMenu();
                }}
              >
                Close All
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default EditorTabs;
