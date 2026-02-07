/**
 * PreviewFrame Component
 * Sandboxed iframe for live preview of bundled project files.
 * Supports responsive device sizing, refresh, and error overlay.
 */

import React, { useRef, useCallback, useState, useEffect } from 'react';

// ============================================
// TYPES
// ============================================

export type DeviceSize = 'desktop' | 'tablet' | 'mobile' | 'responsive';

interface PreviewFrameProps {
  html: string;
  isLoading?: boolean;
  errors?: string[];
  warnings?: string[];
  deviceSize?: DeviceSize;
  onDeviceChange?: (size: DeviceSize) => void;
}

const DEVICE_SIZES: Record<DeviceSize, { width: string; label: string; icon: string }> = {
  responsive: { width: '100%', label: 'Responsive', icon: 'M4 6h16M4 12h16M4 18h16' },
  desktop: { width: '100%', label: 'Desktop', icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  tablet: { width: '768px', label: 'Tablet', icon: 'M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z' },
  mobile: { width: '375px', label: 'Mobile', icon: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z' },
};

// ============================================
// COMPONENT
// ============================================

export const PreviewFrame: React.FC<PreviewFrameProps> = ({
  html,
  isLoading = false,
  errors = [],
  warnings = [],
  deviceSize = 'responsive',
  onDeviceChange,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showWarnings, setShowWarnings] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  // Force iframe refresh
  const handleRefresh = useCallback(() => {
    setIframeKey(prev => prev + 1);
  }, []);

  // Open in new tab
  const handleOpenExternal = useCallback(() => {
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [html]);

  // Keyboard shortcut: Cmd+R to refresh
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'r') {
        e.preventDefault();
        handleRefresh();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRefresh]);

  const deviceConfig = DEVICE_SIZES[deviceSize];
  const hasErrors = errors.length > 0;
  const hasWarnings = warnings.length > 0;

  return (
    <div className="flex flex-col h-full bg-[#0a0a12]">
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0f0f19] border-b border-white/[0.06]">
        <div className="flex items-center gap-1">
          {/* Device size buttons */}
          {(Object.entries(DEVICE_SIZES) as [DeviceSize, typeof DEVICE_SIZES.desktop][]).map(([key, config]) => (
            <button
              key={key}
              onClick={() => onDeviceChange?.(key)}
              className={`p-1.5 rounded transition-colors ${
                deviceSize === key
                  ? 'bg-violet-500/20 text-violet-300'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
              }`}
              title={config.label}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={config.icon} />
              </svg>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {/* Warning indicator */}
          {hasWarnings && (
            <button
              onClick={() => setShowWarnings(!showWarnings)}
              className={`p-1.5 rounded transition-colors ${
                showWarnings ? 'bg-amber-500/20 text-amber-300' : 'text-amber-500 hover:text-amber-300'
              }`}
              title={`${warnings.length} warning(s)`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </button>
          )}

          {/* Refresh */}
          <button
            onClick={handleRefresh}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] rounded transition-colors"
            title="Refresh preview (⌘R)"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>

          {/* Open in new tab */}
          <button
            onClick={handleOpenExternal}
            className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] rounded transition-colors"
            title="Open in new tab"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </button>
        </div>
      </div>

      {/* Warnings panel */}
      {showWarnings && hasWarnings && (
        <div className="px-3 py-2 bg-amber-500/5 border-b border-amber-500/10 max-h-32 overflow-y-auto">
          <div className="space-y-1">
            {warnings.map((w, i) => (
              <p key={i} className="text-xs text-amber-400/80 font-mono">{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* Preview Content */}
      <div className="flex-1 flex items-start justify-center overflow-auto p-0">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-violet-900/40 border-t-violet-400 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-gray-500">Bundling preview...</p>
            </div>
          </div>
        ) : hasErrors ? (
          <div className="flex-1 flex items-center justify-center h-full">
            <div className="text-center max-w-md px-6">
              <div className="text-4xl mb-3">⚠️</div>
              <h3 className="text-lg font-semibold text-red-400 mb-2">Preview Error</h3>
              <div className="space-y-1 text-left">
                {errors.map((e, i) => (
                  <p key={i} className="text-sm text-red-400/80 font-mono bg-red-500/5 px-3 py-1.5 rounded">{e}</p>
                ))}
              </div>
            </div>
          </div>
        ) : !html ? (
          <div className="flex-1 flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <p className="font-medium text-gray-400">No preview available</p>
              <p className="text-sm mt-1 text-gray-600">Generate or add files to see a live preview</p>
            </div>
          </div>
        ) : (
          <div 
            className="h-full transition-all duration-300"
            style={{ 
              width: deviceConfig.width,
              maxWidth: '100%',
            }}
          >
            <iframe
              key={iframeKey}
              ref={iframeRef}
              title="Live Preview"
              className="w-full h-full border-none bg-white"
              sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
              srcDoc={html}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default PreviewFrame;
