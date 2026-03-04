/**
 * useEditorStateSync — Stub implementation for demo (no socket support)
 *
 * In the full app, this syncs Monaco editor cursor/selection state to backend via Socket.IO
 * For the demo, this is a no-op since we don't have real-time backend sync
 */
'use client';

import type { editor as MonacoEditor } from 'monaco-editor';

interface EditorStateSyncOptions {
  /** Ref to the Monaco editor instance (from useEditorBridge) */
  editorRef: React.RefObject<MonacoEditor.IStandaloneCodeEditor | null>;
  /** True once Monaco editor instance is mounted */
  editorReady: boolean;
  /** Authenticated user ID (null = skip syncing) */
  userId: string | null;
  /** Currently active file path in the editor */
  activeFilePath: string | null;
  /** Debounce interval in ms (default: 200) */
  debounceMs?: number;
}

export function useEditorStateSync(options: EditorStateSyncOptions): void {
  // No-op for demo - socket sync not available
  return;
}
    const pushState = (state: Record<string, unknown>) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        socket.emit('editor-state', {
          userId,
          activeFile: activeFileRef.current,
          ...state,
        });
      }, debounceMs);
    };

    // ── Track cursor + selection via onDidChangeCursorSelection ──
    // This fires on BOTH cursor moves and selection changes,
    // so we only need one listener.
    const disposable = editor.onDidChangeCursorSelection((e) => {
      const model = editor.getModel();
      if (!model) return;
      const sel = e.selection;
      const cursorLine = sel.positionLineNumber;
      const cursorCol = sel.positionColumn;

      if (sel.isEmpty()) {
        // Cursor moved, no selection
        pushState({
          cursorLine,
          cursorCol,
          selection: null,
        });
      } else {
        // Active selection
        const text = model.getValueInRange(sel);
        pushState({
          cursorLine,
          cursorCol,
          selection: {
            text,
            startLine: sel.startLineNumber,
            endLine: sel.endLineNumber,
            startCol: sel.startColumn,
            endCol: sel.endColumn,
          },
        });
      }
    });

    // Push initial state immediately
    const pos = editor.getPosition();
    if (pos) {
      pushState({
        cursorLine: pos.lineNumber,
        cursorCol: pos.column,
        selection: null,
      });
    }

    // Cleanup
    return () => {
      disposable.dispose();
      clearTimeout(debounceTimer);
    };
  }, [editorReady, userId, editorRef, debounceMs]);

  // Also push activeFile changes (when user switches tabs but cursor stays)
  useEffect(() => {
    if (!editorReady || !userId || !activeFilePath) return;
    const socket = initializeSocket();
    socket.emit('editor-state', {
      userId,
      activeFile: activeFilePath,
    });
  }, [editorReady, userId, activeFilePath]);
}
