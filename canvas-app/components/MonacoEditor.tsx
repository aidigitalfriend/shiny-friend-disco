import React, { useCallback } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';

// ============================================
// LANGUAGE DETECTION
// ============================================

function detectLanguage(code: string): string {
  const trimmed = code.trim();
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html') || /<\/[a-z]+>/i.test(trimmed)) return 'html';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (/^(import |export |const |let |var |function |class |interface |type )/.test(trimmed)) return 'typescript';
  if (/^(def |class |import |from |print\()/.test(trimmed)) return 'python';
  if (/<style|@media|\.[\w-]+\s*\{/.test(trimmed)) return 'css';
  return 'html';
}

// ============================================
// COMPONENT
// ============================================

interface MonacoEditorProps {
  code: string;
  language?: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
}

const MonacoEditorWrapper: React.FC<MonacoEditorProps> = ({
  code,
  language,
  readOnly = true,
  onChange,
}) => {
  const lang = language || detectLanguage(code);

  const handleMount: OnMount = useCallback((editor, monaco) => {
    // Configure the dark theme to match GenCraft's color scheme
    monaco.editor.defineTheme('gencraft-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6A737D', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C792EA' },
        { token: 'string', foreground: 'C3E88D' },
        { token: 'number', foreground: 'F78C6C' },
        { token: 'tag', foreground: 'F07178' },
        { token: 'attribute.name', foreground: 'FFCB6B' },
        { token: 'attribute.value', foreground: 'C3E88D' },
        { token: 'delimiter.html', foreground: '89DDFF' },
        { token: 'type', foreground: '82AAFF' },
        { token: 'variable', foreground: 'EEFFFF' },
      ],
      colors: {
        'editor.background': '#12121e',
        'editor.foreground': '#EEFFFF',
        'editor.lineHighlightBackground': '#1a1a2e',
        'editor.selectionBackground': '#3d3d6640',
        'editorLineNumber.foreground': '#3d3d5c',
        'editorLineNumber.activeForeground': '#7c7caa',
        'editorCursor.foreground': '#a78bfa',
        'editor.selectionHighlightBackground': '#5c5c8a20',
        'editorIndentGuide.background': '#1e1e35',
        'editorIndentGuide.activeBackground': '#2d2d50',
        'editorBracketMatch.background': '#3d3d6640',
        'editorBracketMatch.border': '#5c5c8a',
        'scrollbarSlider.background': '#2d2d5040',
        'scrollbarSlider.hoverBackground': '#3d3d6060',
        'scrollbarSlider.activeBackground': '#4d4d7080',
      },
    });
    monaco.editor.setTheme('gencraft-dark');

    // Minimap off for cleaner look
    editor.updateOptions({
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 13,
      lineHeight: 20,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
      fontLigatures: true,
      padding: { top: 12, bottom: 12 },
      renderLineHighlight: 'gutter',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: 'on',
      bracketPairColorization: { enabled: true },
      guides: { bracketPairs: true },
      wordWrap: 'on',
    });
  }, []);

  if (!code) {
    return (
      <div className="flex items-center justify-center h-full bg-[#12121e] text-gray-600">
        <p className="text-sm">No code yet</p>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#12121e]">
      <Editor
        height="100%"
        language={lang}
        value={code}
        theme="vs-dark"
        onMount={handleMount}
        onChange={(value) => onChange?.(value || '')}
        options={{
          readOnly,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontSize: 13,
          lineHeight: 20,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
          padding: { top: 12, bottom: 12 },
          wordWrap: 'on',
          domReadOnly: readOnly,
        }}
        loading={
          <div className="flex items-center justify-center h-full bg-[#12121e]">
            <div className="text-center space-y-3">
              <svg className="w-6 h-6 animate-spin text-violet-400 mx-auto" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-xs text-gray-500">Loading editor...</p>
            </div>
          </div>
        }
      />
    </div>
  );
};

export default MonacoEditorWrapper;
