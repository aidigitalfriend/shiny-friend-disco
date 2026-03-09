/**
 * PreviewToolbar — URL bar, responsive toggles, refresh, console/network panel toggles
 * Glassmorphism toolbar with animated device selector
 */
import React from 'react';
import { motion } from 'framer-motion';
import {
  Monitor,
  Tablet,
  Smartphone,
  RotateCcw,
  ExternalLink,
  Terminal,
  Wifi,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';
import { Tooltip } from '../shared/Tooltip';

type DeviceType = 'desktop' | 'tablet' | 'mobile';

interface PreviewToolbarProps {
  device: DeviceType;
  onDeviceChange: (device: DeviceType) => void;
  url: string;
  onRefresh: () => void;
  onOpenExternal?: () => void;
  showConsole: boolean;
  onToggleConsole: () => void;
  showNetwork: boolean;
  onToggleNetwork: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onFullscreen?: () => void;
  isLoading?: boolean;
  navOpen?: boolean;
}

const devices: { type: DeviceType; icon: React.FC<any>; label: string; shortcut: string }[] = [
  { type: 'desktop', icon: Monitor, label: 'Desktop', shortcut: '⌘1' },
  { type: 'tablet', icon: Tablet, label: 'Tablet', shortcut: '⌘2' },
  { type: 'mobile', icon: Smartphone, label: 'Mobile', shortcut: '⌘3' },
];

const PreviewToolbar: React.FC<PreviewToolbarProps> = ({
  device,
  onDeviceChange,
  url,
  onRefresh,
  onOpenExternal,
  showConsole,
  onToggleConsole,
  showNetwork,
  onToggleNetwork,
  zoom,
  onZoomChange,
  onFullscreen,
  isLoading = false,
  navOpen = false,
}) => {
  return (
    <div
      className="fixed left-0 right-0 h-10 bg-[#111113]/95 backdrop-blur-xl border-b border-white/[0.06] flex items-center px-3 gap-2 z-[60] shadow-[0_2px_12px_rgba(0,0,0,0.5)] transition-[top] duration-300"
      style={{ top: navOpen ? '3.5rem' : '0' }}
    >
      {/* Device Selector */}
      <div className="flex items-center bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.06]">
        {devices.map(({ type, icon: Icon, label, shortcut }) => (
          <Tooltip key={type} content={label} shortcut={shortcut}>
            <button
              onClick={() => onDeviceChange(type)}
              className={`relative p-1.5 rounded-md transition-colors ${
                device === type ? 'text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {device === type && (
                <motion.div
                  layoutId="deviceSelector"
                  className="absolute inset-0 bg-gradient-to-r from-violet-500/20 to-cyan-500/20 rounded-md border border-violet-500/30"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5" />
            </button>
          </Tooltip>
        ))}
      </div>

      {/* Divider */}
      <div className="w-px h-4 bg-white/[0.06]" />

      {/* URL Bar */}
      <div className="flex-1 flex items-center">
        <div className="flex-1 max-w-lg relative group">
          {/* Loading bar */}
          {isLoading && (
            <motion.div
              className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-violet-500 to-cyan-500"
              initial={{ width: '0%' }}
              animate={{ width: '80%' }}
              transition={{ duration: 2, ease: 'easeOut' }}
            />
          )}

          <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-1 gap-2 group-hover:border-white/[0.1] transition-colors">
            <div className="w-2 h-2 rounded-full bg-emerald-400/60" />
            <span className="text-[11px] text-gray-400 font-mono truncate select-all">
              {url}
            </span>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-4 bg-white/[0.06]" />

      {/* Zoom Controls */}
      <div className="flex items-center gap-0.5">
        <Tooltip content="Zoom Out">
          <button
            onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
            disabled={zoom <= 0.25}
            className="p-1.5 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        <span className="text-[10px] text-gray-500 font-mono w-8 text-center">
          {Math.round(zoom * 100)}%
        </span>

        <Tooltip content="Zoom In">
          <button
            onClick={() => onZoomChange(Math.min(2, zoom + 0.25))}
            disabled={zoom >= 2}
            className="p-1.5 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </Tooltip>
      </div>

      {/* Divider */}
      <div className="w-px h-4 bg-white/[0.06]" />

      {/* Action Buttons */}
      <div className="flex items-center gap-0.5">
        <Tooltip content="Refresh" shortcut="⌘R">
          <button
            onClick={onRefresh}
            className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors"
          >
            <motion.div
              animate={isLoading ? { rotate: 360 } : {}}
              transition={isLoading ? { duration: 1, repeat: Infinity, ease: 'linear' } : {}}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </motion.div>
          </button>
        </Tooltip>

        <Tooltip content="Console" shortcut="⌘J">
          <button
            onClick={onToggleConsole}
            className={`p-1.5 transition-colors ${
              showConsole ? 'text-violet-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        <Tooltip content="Network">
          <button
            onClick={onToggleNetwork}
            className={`p-1.5 transition-colors ${
              showNetwork ? 'text-violet-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
          </button>
        </Tooltip>

        {onOpenExternal && (
          <Tooltip content="Open in New Tab">
            <button
              onClick={onOpenExternal}
              className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        )}

        {onFullscreen && (
          <Tooltip content="Fullscreen">
            <button
              onClick={onFullscreen}
              className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export default PreviewToolbar;
