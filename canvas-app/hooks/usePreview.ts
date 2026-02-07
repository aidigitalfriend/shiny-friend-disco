/**
 * usePreview Hook
 * Watches project files for changes, debounces re-bundling,
 * and provides preview state for the BuilderMode component.
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { bundleProject, injectCSP, type BundleResult } from '../services/clientBundler';
import type { ProjectFile, Framework } from '../types/project';
import type { DeviceSize } from '../components/BuilderMode/PreviewFrame';

// ============================================
// TYPES
// ============================================

export type PreviewLayout = 'editor' | 'preview' | 'split';

export interface PreviewState {
  /** Bundled HTML ready for iframe */
  html: string;
  /** Bundle errors */
  errors: string[];
  /** Bundle warnings */
  warnings: string[];
  /** Whether bundling is in progress */
  isBundling: boolean;
  /** Number of files in the bundle */
  fileCount: number;
  /** Current layout mode */
  layout: PreviewLayout;
  /** Current device preview size */
  deviceSize: DeviceSize;
  /** Last bundle timestamp */
  lastBundled: number | null;
}

export interface UsePreviewReturn {
  /** Current preview state */
  preview: PreviewState;
  /** Set preview layout mode */
  setLayout: (layout: PreviewLayout) => void;
  /** Set device preview size */
  setDeviceSize: (size: DeviceSize) => void;
  /** Manually trigger a re-bundle */
  refreshPreview: () => void;
  /** Whether preview is currently visible */
  isPreviewVisible: boolean;
}

// ============================================
// HOOK
// ============================================

const DEBOUNCE_MS = 600;

export function usePreview(
  files: ProjectFile[],
  framework: Framework = 'html',
  pendingChanges?: Map<string, string>,
): UsePreviewReturn {
  const [preview, setPreview] = useState<PreviewState>({
    html: '',
    errors: [],
    warnings: [],
    isBundling: false,
    fileCount: 0,
    layout: 'split',
    deviceSize: 'responsive',
    lastBundled: null,
  });

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFilesHash = useRef<string>('');

  /**
   * Create a simple hash of file contents to detect changes
   */
  const filesHash = useMemo(() => {
    if (!files || files.length === 0) return 'empty';
    
    // Merge pending changes into file content for hashing
    const contents = files.map(f => {
      const content = pendingChanges?.get(f.id) ?? f.content;
      return `${f.path}:${content.length}:${content.slice(0, 100)}:${content.slice(-100)}`;
    });
    
    return contents.join('|');
  }, [files, pendingChanges]);

  /**
   * Perform the actual bundling
   */
  const doBundle = useCallback(() => {
    if (!files || files.length === 0) {
      setPreview(prev => ({
        ...prev,
        html: '',
        errors: ['No files in project'],
        warnings: [],
        isBundling: false,
        fileCount: 0,
        lastBundled: Date.now(),
      }));
      return;
    }

    setPreview(prev => ({ ...prev, isBundling: true }));

    // Apply pending changes to files before bundling
    const mergedFiles = files.map(f => {
      const pendingContent = pendingChanges?.get(f.id);
      if (pendingContent !== undefined) {
        return { ...f, content: pendingContent };
      }
      return f;
    });

    // Bundle in a microtask to avoid blocking UI
    queueMicrotask(() => {
      try {
        const result: BundleResult = bundleProject(mergedFiles, framework);
        const html = injectCSP(result.html);

        setPreview(prev => ({
          ...prev,
          html,
          errors: result.errors,
          warnings: result.warnings,
          isBundling: false,
          fileCount: result.fileCount,
          lastBundled: Date.now(),
        }));
      } catch (err: any) {
        setPreview(prev => ({
          ...prev,
          html: '',
          errors: [`Bundler error: ${err.message}`],
          isBundling: false,
          lastBundled: Date.now(),
        }));
      }
    });
  }, [files, framework, pendingChanges]);

  /**
   * Debounced re-bundle when files change
   */
  useEffect(() => {
    if (filesHash === lastFilesHash.current) return;
    lastFilesHash.current = filesHash;

    // Only bundle if preview is visible
    if (preview.layout === 'editor') return;

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(doBundle, DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [filesHash, doBundle, preview.layout]);

  /**
   * Bundle immediately when switching to preview/split layout
   */
  const setLayout = useCallback((layout: PreviewLayout) => {
    setPreview(prev => {
      const needsBundle = prev.layout === 'editor' && layout !== 'editor' && !prev.lastBundled;
      if (needsBundle) {
        // Trigger bundle on next tick
        setTimeout(doBundle, 0);
      }
      return { ...prev, layout };
    });
  }, [doBundle]);

  const setDeviceSize = useCallback((deviceSize: DeviceSize) => {
    setPreview(prev => ({ ...prev, deviceSize }));
  }, []);

  const refreshPreview = useCallback(() => {
    doBundle();
  }, [doBundle]);

  const isPreviewVisible = preview.layout === 'preview' || preview.layout === 'split';

  return {
    preview,
    setLayout,
    setDeviceSize,
    refreshPreview,
    isPreviewVisible,
  };
}

export default usePreview;
