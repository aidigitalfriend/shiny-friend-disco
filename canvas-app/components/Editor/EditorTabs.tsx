/**
 * EditorTabs Component
 * Tab bar for multi-file editing — dark theme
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
  tab, isActive, onSelect, onClose, onContextMenu,
}) => {
  const icon = getFileIcon(tab.fileName, false);
  
  return (
    <div
      className={`
        group flex items-center gap-2 px-3 py-2 border-r border-white/[0.04]
        cursor-pointer transition-all duration-150 min-w-[120px] max-w-[200px]
        ${isActive 
          ? 'bg-[#12121e] border-b-2 border-b-violet-500 text-gray-200' 
          : 'bg-[#0a0a12] hover:bg-[#12121e] text-gray-500 hover:text-gray-300'
        }
      `}
      onClick={onSelect}
      onContextMenu={onContextMenu}
    >
      <span className="text-sm flex-shrink-0">{icon}</span>
      <span className={`text-sm truncate flex-1 ${isActive ? 'text-gray-200' : 'text-gray-500'}`}>
        {tab.fileName}
        {tab.isDirty && <span className="text-violet-400 ml-1">●</span>}
      </span>
      <button
        className={`
          p-0.5 rounded transition-all flex-shrink-0
          ${isActive || tab.isDirty ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}
          hover:bg-white/[0.08]
        `}
        onClick={onClose}
      >
        <svg className="w-3.5 h-3.5 text-gray-500 hover:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
  tabs, activeTabId, onSelectTab, onCloseTab, onCloseOtherTabs, onCloseAllTabs,
}) => {
  const [contextMenu, setContextMenu] = React.useState<{
    x: number; y: number; tabId: string;
  } | null>(null);
  
  const handleContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, tabId });
  };
  
  const closeContextMenu = () => setContextMenu(null);
  
  if (tabs.length === 0) return null;
  
  return (
    <div className="flex items-center bg-[#0a0a12] border-b border-white/[0.06] overflow-x-auto">
      <div className="flex">
        {tabs.map(tab => (
          <Tab
            key={tab.id}
            tab={tab}
            isActive={tab.id === activeTabId}
            onSelect={() => onSelectTab(tab.id)}
            onClose={(e) => { e.stopPropagation(); onCloseTab(tab.id); }}
            onContextMenu={(e) => handleContextMenu(e, tab.id)}
          />
        ))}
      </div>
      
      <div className="flex-1" />
      
      {tabs.length > 1 && onCloseAllTabs && (
        <button className="px-2 py-1 mr-2 text-xs text-gray-600 hover:text-gray-400 transition-colors" onClick={onCloseAllTabs}>
          Close All
        </button>
      )}
      
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={closeContextMenu} />
          <div
            className="fixed z-50 bg-[#1a1a2e] rounded-lg shadow-2xl border border-white/[0.08] py-1 min-w-[140px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/[0.06]"
              onClick={() => { onCloseTab(contextMenu.tabId); closeContextMenu(); }}
            >
              Close
            </button>
            {onCloseOtherTabs && tabs.length > 1 && (
              <button
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/[0.06]"
                onClick={() => { onCloseOtherTabs(contextMenu.tabId); closeContextMenu(); }}
              >
                Close Others
              </button>
            )}
            {onCloseAllTabs && tabs.length > 1 && (
              <button
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/[0.06]"
                onClick={() => { onCloseAllTabs(); closeContextMenu(); }}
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
