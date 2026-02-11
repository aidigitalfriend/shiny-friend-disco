'use client';
/**
 * SandpackPreview — Live code preview via iframe
 * Connects to running sandbox or renders static HTML preview
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw, ExternalLink, Loader2, AlertTriangle, Eye, Code2,
  Monitor, Tablet, Smartphone,
} from 'lucide-react';
import PreviewToolbar from './preview/PreviewToolbar';
import DeviceFrames from './preview/DeviceFrames';
import ConsolePanel from './preview/ConsolePanel';
import NetworkPanel from './preview/NetworkPanel';
import type { ConsoleEntry } from './preview/ConsolePanel';
import type { NetworkRequest } from './preview/NetworkPanel';
import type { DeviceType } from './preview/DeviceFrames';

interface SandpackPreviewProps {
  /** URL to preview (e.g. sandbox URL or deployed URL) */
  previewUrl?: string;
  /** Raw HTML/CSS/JS to render if no URL */
  htmlContent?: string;
  /** Project files for building preview */
  files?: Record<string, string>;
  projectId?: string;
  className?: string;
  onError?: (error: string) => void;
}

const SandpackPreview: React.FC<SandpackPreviewProps> = ({
  previewUrl,
  htmlContent,
  files,
  projectId,
  className = '',
  onError,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [device, setDevice] = useState<DeviceType>('desktop');
  const [zoom, setZoom] = useState(1);
  const [showConsole, setShowConsole] = useState(false);
  const [showNetwork, setShowNetwork] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [networkRequests, setNetworkRequests] = useState<NetworkRequest[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Build preview URL from HTML content if no URL provided
  const effectiveUrl = previewUrl || (htmlContent ? `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}` : null);

  const handleRefresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshKey(k => k + 1);
  }, []);

  const handleOpenExternal = useCallback(() => {
    if (previewUrl) window.open(previewUrl, '_blank');
  }, [previewUrl]);

  const handleIframeLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleIframeError = useCallback(() => {
    setIsLoading(false);
    setError('Failed to load preview');
    onError?.('Failed to load preview');
  }, [onError]);

  // Listen for console messages from iframe
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'console') {
        setConsoleEntries(prev => [...prev, {
          id: `${Date.now()}-${Math.random()}`,
          level: event.data.level || 'log',
          message: event.data.message || '',
          timestamp: Date.now(),
        }]);
      }
      if (event.data?.type === 'network') {
        setNetworkRequests(prev => [...prev, event.data.request]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  if (!effectiveUrl && !files) {
    return (
      <div className={`flex flex-col items-center justify-center h-full bg-[#0a0a0c] text-gray-600 ${className}`}>
        <Eye className="w-10 h-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">No Preview Available</p>
        <p className="text-xs mt-1 text-gray-700">Build or deploy your project to see a live preview</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full bg-[#0a0a0c] ${className}`}>
      {/* Toolbar */}
      <PreviewToolbar
        device={device}
        onDeviceChange={setDevice}
        url={previewUrl || 'preview://localhost'}
        onRefresh={handleRefresh}
        onOpenExternal={previewUrl ? handleOpenExternal : undefined}
        showConsole={showConsole}
        onToggleConsole={() => setShowConsole(v => !v)}
        showNetwork={showNetwork}
        onToggleNetwork={() => setShowNetwork(v => !v)}
        zoom={zoom}
        onZoomChange={setZoom}
        isLoading={isLoading}
      />

      {/* Preview Area */}
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-red-400">
            <AlertTriangle className="w-8 h-8" />
            <p className="text-sm">{error}</p>
            <button onClick={handleRefresh} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs bg-white/[0.06] hover:bg-white/[0.1] text-gray-300 transition-colors">
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        ) : (
          <div className="h-full" style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
            <DeviceFrames device={device}>
              <iframe
                ref={iframeRef}
                key={refreshKey}
                src={effectiveUrl || undefined}
                className="w-full h-full border-0"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                onLoad={handleIframeLoad}
                onError={handleIframeError}
                title="Preview"
              />
            </DeviceFrames>
          </div>
        )}

        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a0c]/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
              <span className="text-xs text-gray-500">Loading preview...</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panels */}
      {(showConsole || showNetwork) && (
        <div className="h-48 border-t border-white/[0.06] flex">
          {showConsole && (
            <div className={showNetwork ? 'w-1/2 border-r border-white/[0.06]' : 'w-full'}>
              <ConsolePanel
                entries={consoleEntries}
                onClear={() => setConsoleEntries([])}
              />
            </div>
          )}
          {showNetwork && (
            <div className={showConsole ? 'w-1/2' : 'w-full'}>
              <NetworkPanel
                requests={networkRequests}
                onClear={() => setNetworkRequests([])}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SandpackPreview;
