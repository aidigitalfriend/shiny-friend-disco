/**
 * SandpackPreview - Live Code Preview with Sandpack
 * Supports multiple view modes: Desktop, Tablet, Mobile, Split
 */

import React, { Component, useCallback, useRef, useEffect, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import {
  SandpackProvider,
  SandpackPreview as SandpackPreviewPane,
  SandpackCodeEditor,
  SandpackLayout,
} from '@codesandbox/sandpack-react';
import { atomDark } from '@codesandbox/sandpack-themes';
import CodeRunner from './CodeRunner';

// ─── Sandpack Error Boundary ─────────────────────────────────────
// Catches Sandpack internal crashes (e.g. r.split is not a function)
// and falls back to a raw iframe-based preview.
interface SandpackErrorBoundaryProps {
  children: ReactNode;
  code: string;
}
interface SandpackErrorBoundaryState {
  hasError: boolean;
}
class SandpackErrorBoundary extends Component<SandpackErrorBoundaryProps, SandpackErrorBoundaryState> {
  state: SandpackErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): Partial<SandpackErrorBoundaryState> {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[SandpackPreview] Sandpack crashed, falling back to iframe preview:', error.message);
  }
  componentDidUpdate(prevProps: SandpackErrorBoundaryProps) {
    // Reset error state when code changes so Sandpack can retry
    if (prevProps.code !== this.props.code && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
    try {
      return (
        <SandpackErrorBoundary code={code}>
        <SandpackProvider
          template={template}
          files={files}
          theme={atomDark}
          options={{
            externalResources: [
              'https://cdn.tailwindcss.com',
              'https://unpkg.com/lucide@latest',
            ],
          }}
        >
          <div className="flex flex-col h-full bg-canvas-darker">
            {/* Preview Area */}
            <div className="flex-1 overflow-hidden">
              {viewMode === 'code' ? (
                <SandpackCodeEditor
                  style={{ height: '100%' }}
                  showLineNumbers
                  showInlineErrors
                  wrapContent
                />
              ) : viewMode === 'split' ? (
                <SandpackLayout>
                  <SandpackCodeEditor
                    style={{ height: '100%', minWidth: '50%' }}
                    showLineNumbers
                    showInlineErrors
                  />
                  <SandpackPreviewPane
                    style={{ height: '100%' }}
                    showOpenInCodeSandbox={false}
                    showRefreshButton={false}
                  />
                </SandpackLayout>
              ) : (
                <div className="h-full flex items-center justify-center p-4 bg-[#1a1a2e]">
                  <div
                    className={`bg-canvas-dark rounded-lg overflow-hidden shadow-2xl transition-all duration-300 ${
                      viewMode === 'mobile' ? 'rounded-[2rem] border-8 border-gray-800' : ''
                    } ${viewMode === 'tablet' ? 'rounded-2xl border-4 border-gray-700' : ''}`}
                    style={{
                      width: deviceStyle.width,
                      height: deviceStyle.height,
                      maxWidth: '100%',
                      maxHeight: '100%',
                    }}
                  >
                    {viewMode === 'mobile' && (
                      <div className="h-6 bg-gray-800 flex items-center justify-center">
                        <div className="w-20 h-4 bg-black rounded-full" />
                      </div>
                    )}
                    <SandpackPreviewPane
                      style={{ height: viewMode === 'mobile' ? 'calc(100% - 24px)' : '100%' }}
                      showOpenInCodeSandbox={false}
                      showRefreshButton={false}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </SandpackProvider>
        </SandpackErrorBoundary>
      );
    } catch (err) {
      console.warn('[SandpackPreview] Render failed, falling back to iframe preview:', err?.message || err);
      return <IframeFallbackPreview code={code} />;
    }
=%%%%%%%%%%%%%%%%@@%%%%%%@@=@@%%@@@@@@@@%#@@@@%=@@%**=@=@@%+@@@@@*@@@@@@@@@#@@*#@%%%%%%@@@%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%@@@%%@#=+%=##+@@@%%@%==#@%**+@@=++@%%%@@%*@=++=+@@%%@@%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@@%=+@+%@+#@@@%@@@@@@@@@@@@@@@%@@@=@@+*%=+@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@@@=+@+@=@++@@@@@%%%%%%%%%@@@@%=@#+#@*=#@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@@%%@=##=%%=+#%@@@@@@@@@#*=#@++@++@=@@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@@@@@@@%@%+**++@@=@+@@+@=#@%+**+*@@%@@@@@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=%%%=%@@@@@@*@+%=#@++@@++@*#@@@@@@@=%%@=#%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@@@%%*@%%%%@@@=@*+@*+++@#+@+#@%@%%%@##%@@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%@@@%%%%@@@@%%%%#+@@@@@@%###@@@@@@@=@%%%%@@@@%%%%@@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%#=%%%%%#=%%%%%%#+@%%%%%@@@@@%%%%%%=@%%%%%+=%%%%%+=@%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%@@@%%%%@@@%%%%%@@%%%%%%@*+@%%%%%%@@@%%%%%@@@%%%%@@@%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%@%#@%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
=%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%=
.==========================================================================================================.`;

const ART_COLS = 108;
const ART_ROWS = 57;

const AsciiIdleScreen: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(8);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const calc = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const byWidth = w / (ART_COLS * 0.602);
      const byHeight = h / (ART_ROWS * 1.1);
      setFontSize(Math.floor(Math.min(byWidth, byHeight) * 100) / 100);
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="flex items-center justify-center h-full w-full bg-[#0a0a0a] overflow-hidden">
      <style>{`
        @keyframes rainbow-ascii {
          0% { color: #06b6d4; }
          14% { color: #8b5cf6; }
          28% { color: #ec4899; }
          42% { color: #f97316; }
          57% { color: #eab308; }
          71% { color: #22c55e; }
          85% { color: #3b82f6; }
          100% { color: #06b6d4; }
        }
        .ascii-rainbow-sp {
          animation: rainbow-ascii 8s ease-in-out infinite;
          opacity: 0.5;
        }
      `}</style>
      <pre
        className="ascii-rainbow-sp select-none font-mono whitespace-pre"
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.1 }}
      >{ASCII_ART}</pre>
    </div>
  );
};

export type ViewMode = 'desktop' | 'tablet' | 'mobile' | 'code' | 'split';

// Languages that can run in Sandpack browser preview
const BROWSER_LANGUAGES = new Set(['html', 'react', 'nextjs', 'vanilla', 'css', 'tailwind', 'sass', 'vue', 'svelte', 'angular']);

// Languages that need server-side execution
const SERVER_LANGUAGES = new Set([
  'python', 'java', 'go', 'rust', 'c', 'cpp', 'c++', 'php', 'ruby', 'swift',
  'kotlin', 'csharp', 'c#', 'javascript', 'typescript', 'sql', 'bash', 'shell',
  'nodejs', 'express', 'fastapi', 'django', 'flask', 'spring', 'dotnet', 'laravel', 'rails',
  'r', 'jupyter', 'perl', 'lua', 'powershell',
]);

interface SandpackPreviewProps {
  code: string;
  language?: string;
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  onCodeChange?: (code: string) => void;
  files?: Record<string, string>;
}

// Device dimensions
const DEVICE_SIZES = {
  desktop: { width: '100%', height: '100%' },
  tablet: { width: '768px', height: '1024px' },
  mobile: { width: '375px', height: '812px' },
};



// Convert HTML to Sandpack-compatible format
function htmlToSandpackFiles(code: string) {
  // Extract CSS from style tags
  const styleMatch = code.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
  const styles = styleMatch 
    ? styleMatch.map(s => s.replace(/<\/?style[^>]*>/gi, '')).join('\n')
    : '';

  // Extract JS from script tags (excluding CDN scripts)
  const scriptMatch = code.match(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi);
  const scripts = scriptMatch
    ? scriptMatch.map(s => s.replace(/<\/?script[^>]*>/gi, '')).join('\n')
    : '';

  return {
    '/index.html': code,
    '/styles.css': String(styles || '/* No embedded styles */'),
    '/index.js': String(scripts || '// No embedded scripts'),
  };
}

// Convert React code to Sandpack format
function reactToSandpackFiles(code: string) {
  return {
    '/App.tsx': code,
    '/index.tsx': `
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
    `.trim(),
  };
}

// Ensure files object values are strings; coerce and log any unexpected types
function sanitizeFilesObj(files: Record<string, any>) {
  const sanitized: Record<string, string> = {};
  Object.keys(files || {}).forEach((k) => {
    const v = files[k];
    if (typeof v !== 'string') {
      try {
        sanitized[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
        // Keep a dev console warning so we can trace what produced a bad payload
        // eslint-disable-next-line no-console
        console.warn(`[SandpackPreview] Coerced non-string file content for ${k}`, v);
        // Send a non-blocking telemetry event so production issues can be investigated
        try {
          fetch('/api/analytics/error', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              source: 'canvas-studio-sandpack',
              message: `Coerced non-string file content for ${k}`,
              details: { key: k, valueType: typeof v, sample: typeof v === 'object' ? JSON.stringify(Object.keys(v).slice(0,5)) : String(v).slice(0,200) },
              timestamp: Date.now(),
            }),
          }).catch(() => {});
        } catch {}
      } catch (e) {
        sanitized[k] = String(v);
        // eslint-disable-next-line no-console
        console.warn(`[SandpackPreview] Failed to stringify file ${k}, coerced with String()`, v, e);
        try {
          fetch('/api/analytics/error', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              source: 'canvas-studio-sandpack',
              message: `Failed to stringify file ${k}`,
              details: { key: k, valueType: typeof v, error: String(e) },
              timestamp: Date.now(),
            }),
          }).catch(() => {});
        } catch {}
      }
    } else {
      sanitized[k] = v;
    }
  });
  return sanitized;
}

const SandpackPreviewComponent: React.FC<SandpackPreviewProps> = ({
  code,
  language = 'html',
  viewMode = 'desktop',
  onViewModeChange,
  onCodeChange,
  files: externalFiles,
}) => {

  // Map language to execution language key for server-side runner
  const getExecutionLanguage = (lang: string): string => {
    const map: Record<string, string> = {
      nodejs: 'javascript', express: 'javascript',
      fastapi: 'python', django: 'python', flask: 'python',
      spring: 'java',
      dotnet: 'csharp', 'c#': 'csharp',
      laravel: 'php',
      rails: 'ruby',
      'c++': 'cpp',
      shell: 'bash',
      jupyter: 'python',
      r: 'r',
    };
    return map[lang] || lang;
  };

  // Check if this is a server-side language
  const isServerLanguage = SERVER_LANGUAGES.has(language) && !BROWSER_LANGUAGES.has(language);

  // Determine template and files based on language
  const getTemplateConfig = useCallback(() => {
    switch (language) {
      case 'react':
      case 'nextjs':
        return {
          template: 'react-ts' as const,
          files: reactToSandpackFiles(code),
        };
      case 'vanilla':
        return {
          template: 'vanilla' as const,
          files: { '/index.js': code, '/index.html': '<div id="app"></div>' },
        };
      case 'html':
      default:
        return {
          template: 'static' as const,
          files: htmlToSandpackFiles(code),
        };
    }
  }, [code, language]);

  const { template, files } = getTemplateConfig();
  // Sanitize inputs: ensure code and files are strings to avoid Sandpack internal errors
  const safeCode = typeof code === 'string' ? code : String(code || '');
  const safeFiles = sanitizeFilesObj(files || {});

  // Empty state — ASCII art idle screen (fills entire container)
  if (!code) {
    return <AsciiIdleScreen />;
  }

  // Server-side language — show CodeRunner instead of Sandpack
  if (isServerLanguage) {
    return (
      <CodeRunner
        code={code}
        language={getExecutionLanguage(language)}
        files={externalFiles}
      />
    );
  }

  const deviceStyle = DEVICE_SIZES[viewMode as keyof typeof DEVICE_SIZES] || DEVICE_SIZES.desktop;

  return (
    <SandpackErrorBoundary code={safeCode}>
      <SandpackProvider
        template={template}
        files={safeFiles}
      theme={atomDark}
      options={{
        externalResources: [
          'https://cdn.tailwindcss.com',
          'https://unpkg.com/lucide@latest',
        ],
      }}
    >
      <div className="flex flex-col h-full bg-canvas-darker">
        {/* Preview Area */}
        <div className="flex-1 overflow-hidden">
          {viewMode === 'code' ? (
                  <SandpackCodeEditor
                    style={{ height: '100%' }}
                    showLineNumbers
                    showInlineErrors
                    wrapContent
                  />
          ) : viewMode === 'split' ? (
            <SandpackLayout>
              <SandpackCodeEditor
                style={{ height: '100%', minWidth: '50%' }}
                showLineNumbers
                showInlineErrors
              />
              <SandpackPreviewPane
                style={{ height: '100%' }}
                showOpenInCodeSandbox={false}
                showRefreshButton={false}
              />
            </SandpackLayout>
          ) : (
            <div className="h-full flex items-center justify-center p-4 bg-[#1a1a2e]">
              <div
                className={`bg-canvas-dark rounded-lg overflow-hidden shadow-2xl transition-all duration-300 ${
                  viewMode === 'mobile' ? 'rounded-[2rem] border-8 border-gray-800' : ''
                } ${viewMode === 'tablet' ? 'rounded-2xl border-4 border-gray-700' : ''}`}
                style={{
                  width: deviceStyle.width,
                  height: deviceStyle.height,
                  maxWidth: '100%',
                  maxHeight: '100%',
                }}
              >
                {viewMode === 'mobile' && (
                  <div className="h-6 bg-gray-800 flex items-center justify-center">
                    <div className="w-20 h-4 bg-black rounded-full" />
                  </div>
                )}
                <SandpackPreviewPane
                  style={{ height: viewMode === 'mobile' ? 'calc(100% - 24px)' : '100%' }}
                  showOpenInCodeSandbox={false}
                  showRefreshButton={false}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </SandpackProvider>
    </SandpackErrorBoundary>
  );
};

export default SandpackPreviewComponent;
