/**
 * SandpackPreview - Live Code Preview with Sandpack
 * Supports multiple view modes: Desktop, Tablet, Mobile, Split
 */

import React, { useState, useCallback } from 'react';
import {
  SandpackProvider,
  SandpackPreview as SandpackPreviewPane,
  SandpackCodeEditor,
  SandpackLayout,
  useSandpack,
} from '@codesandbox/sandpack-react';
import { atomDark } from '@codesandbox/sandpack-themes';
import {
  Monitor,
  Tablet,
  Smartphone,
  Code,
  Columns,
  RefreshCw,
  ExternalLink,
  Download,
  Copy,
  Check,
  Maximize2,
  Sparkles,
} from 'lucide-react';

export type ViewMode = 'desktop' | 'tablet' | 'mobile' | 'code' | 'split';

interface SandpackPreviewProps {
  code: string;
  language?: 'html' | 'react' | 'nextjs' | 'vanilla';
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  onCodeChange?: (code: string) => void;
}

// Device dimensions
const DEVICE_SIZES = {
  desktop: { width: '100%', height: '100%' },
  tablet: { width: '768px', height: '1024px' },
  mobile: { width: '375px', height: '812px' },
};

// Refresh button component that uses Sandpack context
const RefreshButton: React.FC = () => {
  const { dispatch } = useSandpack();
  
  return (
    <button
      onClick={() => dispatch({ type: 'refresh' })}
      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
      title="Refresh preview"
    >
      <RefreshCw className="w-4 h-4" />
    </button>
  );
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
    '/styles.css': styles || '/* No embedded styles */',
    '/index.js': scripts || '// No embedded scripts',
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

const SandpackPreviewComponent: React.FC<SandpackPreviewProps> = ({
  code,
  language = 'html',
  viewMode = 'desktop',
  onViewModeChange,
  onCodeChange,
}) => {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    // Export to CodeSandbox
    const parameters = btoa(JSON.stringify({ files }));
    window.open(`https://codesandbox.io/api/v1/sandboxes/define?parameters=${parameters}`, '_blank');
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = language === 'html' ? 'index.html' : 'App.tsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Empty state — animated welcome with guidance
  if (!code) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-canvas-dark text-gray-400 relative overflow-hidden select-none">
        {/* Animated background grid */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[linear-gradient(rgba(139,92,246,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.3)_1px,transparent_1px)] bg-[length:60px_60px] animate-[gridDrift_20s_linear_infinite]" />

        {/* Floating orbs */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-violet-500/[0.06] rounded-full blur-3xl animate-[float_8s_ease-in-out_infinite]" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-cyan-500/[0.06] rounded-full blur-3xl animate-[float_6s_ease-in-out_infinite_reverse]" />
        <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-emerald-500/[0.04] rounded-full blur-2xl animate-[float_10s_ease-in-out_infinite_2s]" />

        {/* Main content */}
        <div className="relative z-10 flex flex-col items-center max-w-lg px-6">
          {/* Animated icon */}
          <div className="relative mb-8">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-white/[0.08] flex items-center justify-center animate-[breathe_4s_ease-in-out_infinite]">
              <Sparkles className="w-10 h-10 text-violet-400 animate-[spin_12s_linear_infinite]" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full animate-pulse shadow-lg shadow-emerald-400/30" />
          </div>

          {/* Welcome text */}
          <h2 className="text-2xl font-bold text-white mb-2 tracking-tight animate-[fadeSlideUp_0.6s_ease-out]">
            Welcome to GenCraft
          </h2>
          <p className="text-gray-400 text-center text-sm leading-relaxed mb-10 animate-[fadeSlideUp_0.6s_ease-out_0.1s_both]">
            Your AI-powered app builder. Describe what you want and watch it come to life.
          </p>

          {/* Steps guide */}
          <div className="w-full space-y-4 animate-[fadeSlideUp_0.6s_ease-out_0.2s_both]">
            {[
              { step: '1', icon: '💬', title: 'Describe your app', desc: 'Open Chat and tell the AI what you want to build' },
              { step: '2', icon: '⚡', title: 'Generate instantly', desc: 'AI writes the code and shows a live preview here' },
              { step: '3', icon: '🚀', title: 'Deploy & share', desc: 'One-click deploy to share your app with the world' },
            ].map((item, i) => (
              <div
                key={item.step}
                className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-violet-500/20 transition-all duration-300 group"
                style={{ animationDelay: `${0.3 + i * 0.1}s` }}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold mb-0.5">{item.title}</p>
                  <p className="text-gray-500 text-xs leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Hint */}
          <p className="mt-8 text-[10px] text-gray-600 uppercase tracking-[0.2em] animate-pulse">
            Click the ✨ button to open the panel toolbar
          </p>
        </div>

        <style>{`
          @keyframes gridDrift {
            0% { transform: translate(0, 0); }
            100% { transform: translate(60px, 60px); }
          }
          @keyframes float {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-20px) scale(1.05); }
          }
          @keyframes breathe {
            0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(139,92,246,0); }
            50% { transform: scale(1.05); box-shadow: 0 0 30px 5px rgba(139,92,246,0.1); }
          }
          @keyframes fadeSlideUp {
            from { opacity: 0; transform: translateY(16px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    );
  }

  const deviceStyle = DEVICE_SIZES[viewMode as keyof typeof DEVICE_SIZES] || DEVICE_SIZES.desktop;

  return (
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
      <div className={`flex flex-col h-full bg-canvas-darker ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 bg-canvas-card border-b border-canvas-border">
          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 p-1 bg-canvas-darker rounded-lg">
            {[
              { mode: 'desktop' as ViewMode, icon: Monitor, label: 'Desktop' },
              { mode: 'tablet' as ViewMode, icon: Tablet, label: 'Tablet' },
              { mode: 'mobile' as ViewMode, icon: Smartphone, label: 'Mobile' },
              { mode: 'code' as ViewMode, icon: Code, label: 'Code' },
              { mode: 'split' as ViewMode, icon: Columns, label: 'Split' },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                onClick={() => onViewModeChange?.(mode)}
                className={`p-2 rounded-md transition-all ${
                  viewMode === mode
                    ? 'bg-canvas-accent text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
                title={label}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 text-gray-400">
            <RefreshButton />
            <button
              onClick={handleCopy}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Copy code"
            >
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              onClick={handleDownload}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={handleExport}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Open in CodeSandbox"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Fullscreen"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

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
  );
};

export default SandpackPreviewComponent;
