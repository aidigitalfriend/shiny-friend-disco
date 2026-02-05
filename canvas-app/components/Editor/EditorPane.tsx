/**
 * EditorPane Component
 * Code editor with syntax highlighting (basic implementation)
 * For production, integrate Monaco Editor
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { FileLanguage } from '../../types/project';

// ============================================
// TYPES
// ============================================

interface EditorPaneProps {
  content: string;
  language: FileLanguage;
  filePath: string;
  onChange: (content: string) => void;
  onSave?: () => void;
  readOnly?: boolean;
}

// ============================================
// SYNTAX HIGHLIGHTING (Basic)
// ============================================

const KEYWORDS = {
  typescript: [
    'import', 'export', 'from', 'const', 'let', 'var', 'function', 'return',
    'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue',
    'class', 'extends', 'implements', 'interface', 'type', 'enum',
    'async', 'await', 'try', 'catch', 'finally', 'throw', 'new',
    'true', 'false', 'null', 'undefined', 'this', 'super',
    'public', 'private', 'protected', 'readonly', 'static',
    'default', 'as', 'typeof', 'instanceof', 'in', 'of',
  ],
  javascript: [
    'import', 'export', 'from', 'const', 'let', 'var', 'function', 'return',
    'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue',
    'class', 'extends', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'new',
    'true', 'false', 'null', 'undefined', 'this', 'super', 'default',
  ],
  html: ['html', 'head', 'body', 'div', 'span', 'a', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  css: ['color', 'background', 'margin', 'padding', 'border', 'display', 'flex', 'grid'],
  json: [],
  python: ['def', 'class', 'import', 'from', 'return', 'if', 'else', 'elif', 'for', 'while', 'try', 'except', 'finally', 'with', 'as', 'lambda', 'True', 'False', 'None'],
  markdown: [],
  prisma: ['model', 'enum', 'generator', 'datasource', 'provider', 'String', 'Int', 'Boolean', 'DateTime', 'Float'],
};

// ============================================
// MAIN COMPONENT
// ============================================

export const EditorPane: React.FC<EditorPaneProps> = ({
  content,
  language,
  filePath,
  onChange,
  onSave,
  readOnly = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [localContent, setLocalContent] = useState(content);
  const [lineCount, setLineCount] = useState(1);
  
  // Sync content from props
  useEffect(() => {
    setLocalContent(content);
  }, [content]);
  
  // Calculate line count
  useEffect(() => {
    const lines = localContent.split('\n').length;
    setLineCount(lines);
  }, [localContent]);
  
  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Save: Cmd/Ctrl + S
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      onSave?.();
    }
    
    // Tab handling
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newContent = 
          localContent.substring(0, start) + 
          '  ' + 
          localContent.substring(end);
        setLocalContent(newContent);
        onChange(newContent);
        
        // Set cursor position
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
        }, 0);
      }
    }
  }, [localContent, onChange, onSave]);
  
  // Handle content change
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setLocalContent(newContent);
    onChange(newContent);
  };
  
  return (
    <div className="h-full flex flex-col bg-[#1e1e2e]">
      {/* File path header */}
      <div className="flex items-center px-4 py-2 bg-[#181825] text-gray-400 text-xs border-b border-gray-800">
        <span className="truncate">{filePath}</span>
        <span className="ml-auto text-gray-500">{language}</span>
      </div>
      
      {/* Editor area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Line numbers */}
        <div className="w-12 bg-[#181825] text-gray-500 text-xs font-mono py-4 text-right pr-3 select-none overflow-hidden">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1} className="leading-6">
              {i + 1}
            </div>
          ))}
        </div>
        
        {/* Code editor */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={localContent}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            readOnly={readOnly}
            className={`
              absolute inset-0 w-full h-full
              bg-transparent text-gray-200 font-mono text-sm
              p-4 leading-6 resize-none outline-none
              caret-indigo-400
              ${readOnly ? 'cursor-default' : ''}
            `}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            style={{
              tabSize: 2,
            }}
          />
        </div>
      </div>
      
      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-[#181825] border-t border-gray-800 text-xs text-gray-500">
        <div className="flex items-center gap-4">
          <span>Ln {lineCount}</span>
          <span>UTF-8</span>
        </div>
        <div className="flex items-center gap-2">
          {!readOnly && (
            <span className="text-indigo-400">⌘S to save</span>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// EMPTY STATE
// ============================================

export const EditorEmptyState: React.FC = () => {
  return (
    <div className="h-full flex items-center justify-center bg-[#1e1e2e] text-gray-500">
      <div className="text-center">
        <div className="text-6xl mb-4 opacity-20">📝</div>
        <h3 className="text-lg font-medium text-gray-400 mb-2">No file selected</h3>
        <p className="text-sm">Select a file from the tree to start editing</p>
      </div>
    </div>
  );
};

export default EditorPane;
