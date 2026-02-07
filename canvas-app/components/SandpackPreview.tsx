import React, { useMemo, useState } from 'react';
import {
  SandpackProvider,
  SandpackPreview as SandpackPreviewComponent,
  SandpackConsole,
  SandpackLayout,
} from '@codesandbox/sandpack-react';

// ============================================
// TYPES
// ============================================

interface SandpackPreviewProps {
  code: string;
  showConsole?: boolean;
}

// ============================================
// HELPERS
// ============================================

/**
 * Detect if code is a full HTML document or a React/JS snippet
 */
function detectCodeType(code: string): 'html' | 'react' {
  const trimmed = code.trim();
  if (
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<HTML') ||
    (trimmed.startsWith('<') && !trimmed.includes('import ') && !trimmed.includes('export '))
  ) {
    return 'html';
  }
  if (
    trimmed.includes('import React') ||
    trimmed.includes('from "react"') ||
    trimmed.includes("from 'react'") ||
    trimmed.includes('useState') ||
    trimmed.includes('useEffect') ||
    trimmed.includes('export default')
  ) {
    return 'react';
  }
  return 'html';
}

/**
 * For HTML mode — wrap in a static template so Sandpack can render it
 */
function buildHtmlFiles(code: string) {
  return {
    '/index.html': code,
  };
}

/**
 * For React mode — set up proper entry files
 */
function buildReactFiles(code: string) {
  // Check if it already has an App component export
  const hasDefaultExport = code.includes('export default');

  const appCode = hasDefaultExport
    ? code
    : `${code}\n\nexport default function App() { return <div>App</div>; }`;

  return {
    '/App.js': appCode,
    '/index.js': `import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);`,
  };
}

// ============================================
// COMPONENT
// ============================================

const SandpackPreview: React.FC<SandpackPreviewProps> = ({ code, showConsole = false }) => {
  const [consoleOpen, setConsoleOpen] = useState(showConsole);

  const { codeType, files, template } = useMemo(() => {
    const type = detectCodeType(code);
    if (type === 'react') {
      return {
        codeType: type,
        files: buildReactFiles(code),
        template: 'react' as const,
      };
    }
    return {
      codeType: type,
      files: buildHtmlFiles(code),
      template: 'static' as const,
    };
  }, [code]);

  if (!code.trim()) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a12]">
        <p className="text-xs text-gray-600">No code to preview</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a12]">
      {/* Console toggle */}
      <div className="flex items-center justify-end px-2 py-1 bg-[#0c0c16] border-b border-white/[0.04]">
        <button
          onClick={() => setConsoleOpen(!consoleOpen)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium transition-all ${
            consoleOpen
              ? 'bg-violet-500/15 text-violet-400'
              : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
          }`}
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Console
        </button>
      </div>

      {/* Sandpack */}
      <div className="flex-1 overflow-hidden">
        <SandpackProvider
          template={template}
          files={files}
          theme="dark"
          options={{
            recompileMode: 'delayed',
            recompileDelay: 500,
          }}
        >
          <SandpackLayout
            style={{
              border: 'none',
              borderRadius: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ flex: consoleOpen ? '1 1 60%' : '1 1 100%', overflow: 'hidden' }}>
              <SandpackPreviewComponent
                showNavigator={false}
                showOpenInCodeSandbox={false}
                showRefreshButton={true}
                style={{ height: '100%' }}
              />
            </div>
            {consoleOpen && (
              <div
                style={{
                  flex: '0 0 200px',
                  borderTop: '1px solid rgba(255,255,255,0.06)',
                  overflow: 'auto',
                }}
              >
                <SandpackConsole
                  showHeader={false}
                  style={{ height: '100%' }}
                />
              </div>
            )}
          </SandpackLayout>
        </SandpackProvider>
      </div>
    </div>
  );
};

export default SandpackPreview;
