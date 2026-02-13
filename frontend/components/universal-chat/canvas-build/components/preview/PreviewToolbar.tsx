'use client';
/**
 * PreviewToolbar — URL bar, responsive toggles, refresh, console/network toggles
 */
import React from 'react';
import { motion } from 'framer-motion';
import {
  Monitor, Tablet, Smartphone, RotateCcw, ExternalLink,
  Terminal, Wifi, ZoomIn, ZoomOut, Maximize2,
} from 'lucide-react';

export type DeviceType = 'desktop' | 'tablet' | 'mobile';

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
}

const devices: { type: DeviceType; icon: React.ComponentType<{ size?: number; className?: string }>; label: string }[] = [
  { type: 'desktop', icon: Monitor, label: 'Desktop' },
  { type: 'tablet', icon: Tablet, label: 'Tablet' },
  { type: 'mobile', icon: Smartphone, label: 'Mobile' },
];

const PreviewToolbar: React.FC<PreviewToolbarProps> = ({
  device, onDeviceChange, url, onRefresh, onOpenExternal,
  showConsole, onToggleConsole, showNetwork, onToggleNetwork,
  zoom, onZoomChange, onFullscreen, isLoading = false,
}) => {
  return (
    <div className="h-10 bg-[#111113]/95 backdrop-blur-xl border-b border-white/[0.06] flex items-center px-3 gap-2 shrink-0">
      {/* Device Selector */}
      <div className="flex items-center bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.06]">
        {devices.map(({ type, icon: Icon, label }) => (
          <button key={type} onClick={() => onDeviceChange(type)} title={label}
            className={`relative p-1.5 rounded-md transition-colors ${device === type ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}>
            {device === type && (
              <motion.div layoutId="deviceSelector" className="absolute inset-0 bg-gradient-to-r from-violet-500/20 to-cyan-500/20 rounded-md border border-violet-500/30"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
            )}
            <Icon className="relative z-10 w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      <div className="w-px h-4 bg-white/[0.06]" />

      {/* URL Bar */}
      <div className="flex-1 flex items-center">
        <div className="flex-1 max-w-lg relative group">
          {isLoading && (
            <motion.div className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-violet-500 to-cyan-500"
              initial={{ width: '0%' }} animate={{ width: '80%' }} transition={{ duration: 2, ease: 'easeOut' }} />
          )}
          <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-1 gap-2 group-hover:border-white/[0.1] transition-colors">
            <div className="w-2 h-2 rounded-full bg-emerald-400/60" />
            <span className="text-[11px] text-gray-400 font-mono truncate select-all">{url}</span>
          </div>
        </div>
      </div>

      <div className="w-px h-4 bg-white/[0.06]" />

      {/* Zoom */}
      <div className="flex items-center gap-0.5">
        <button onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))} disabled={zoom <= 0.25} title="Zoom Out"
          className="p-1.5 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] text-gray-500 font-mono w-8 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => onZoomChange(Math.min(2, zoom + 0.25))} disabled={zoom >= 2} title="Zoom In"
          className="p-1.5 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-px h-4 bg-white/[0.06]" />

      {/* Actions */}
      <div className="flex items-center gap-0.5">
        <button onClick={onRefresh} title="Refresh" className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors">
          <motion.div animate={isLoading ? { rotate: 360 } : {}} transition={isLoading ? { duration: 1, repeat: Infinity, ease: 'linear' } : {}}>
            <RotateCcw className="w-3.5 h-3.5" />
          </motion.div>
        </button>
        <button onClick={onToggleConsole} title="Console"
          className={`p-1.5 transition-colors ${showConsole ? 'text-violet-400' : 'text-gray-500 hover:text-gray-300'}`}>
          <Terminal className="w-3.5 h-3.5" />
        </button>
        <button onClick={onToggleNetwork} title="Network"
          className={`p-1.5 transition-colors ${showNetwork ? 'text-violet-400' : 'text-gray-500 hover:text-gray-300'}`}>
          <Wifi className="w-3.5 h-3.5" />
        </button>
        {onOpenExternal && (
          <button onClick={onOpenExternal} title="Open in New Tab" className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors">
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
        {onFullscreen && (
          <button onClick={onFullscreen} title="Fullscreen" className="p-1.5 text-gray-500 hover:text-gray-300 transition-colors">
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export default PreviewToolbar;
