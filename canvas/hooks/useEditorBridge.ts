import { useState, useCallback, useRef } from 'react';

export interface EditorBridgeState {
  openFiles: string[];
}

export interface CursorPosition {
  line: number;
  column: number;
}

export interface EditorBridge {
  files: Map<string, string>;
  fileList: string[];
  activeFile: string;
  cursor: CursorPosition;
  state: EditorBridgeState;
  setFile: (path: string, content: string) => void;
  setActiveFile: (path: string) => void;
  deleteFile: (path: string) => void;
  openFile: (path: string) => void;
  closeFile: (path: string) => void;
}

export function useEditorBridge(_options: Record<string, any> = {}): EditorBridge {
  const filesRef = useRef<Map<string, string>>(new Map());

  const [fileList, setFileList] = useState<string[]>([]);
  const [activeFile, setActiveFileState] = useState<string>('');
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [cursor, setCursor] = useState<CursorPosition>({ line: 1, column: 1 });
  // Counter to force re-render when files Map changes
  const [, setVersion] = useState(0);

  const setFile = useCallback((path: string, content: string) => {
    filesRef.current.set(path, content);
    setFileList(prev => {
      if (!prev.includes(path)) {
        return [...prev, path];
      }
      return prev;
    });
    // Open file if not already open
    setOpenFiles(prev => {
      if (!prev.includes(path)) {
        return [...prev, path];
      }
      return prev;
    });
    setVersion(v => v + 1);
  }, []);

  const setActiveFile = useCallback((path: string) => {
    setActiveFileState(path);
    setOpenFiles(prev => {
      if (!prev.includes(path)) {
        return [...prev, path];
      }
      return prev;
    });
    setCursor({ line: 1, column: 1 });
  }, []);

  const deleteFile = useCallback((path: string) => {
    filesRef.current.delete(path);
    setFileList(prev => prev.filter(f => f !== path));
    setOpenFiles(prev => {
      const next = prev.filter(f => f !== path);
      return next;
    });
    setActiveFileState(prev => {
      if (prev === path) {
        const remaining = [...filesRef.current.keys()];
        return remaining[0] || '';
      }
      return prev;
    });
    setVersion(v => v + 1);
  }, []);

  const openFile = useCallback((path: string) => {
    setOpenFiles(prev => {
      if (!prev.includes(path)) {
        return [...prev, path];
      }
      return prev;
    });
    setActiveFileState(path);
  }, []);

  const closeFile = useCallback((path: string) => {
    setOpenFiles(prev => {
      const next = prev.filter(f => f !== path);
      return next;
    });
    setActiveFileState(prev => {
      if (prev === path) {
        const remaining = openFiles.filter(f => f !== path);
        return remaining[remaining.length - 1] || [...filesRef.current.keys()][0] || '';
      }
      return prev;
    });
  }, [openFiles]);

  return {
    files: filesRef.current,
    fileList,
    activeFile,
    cursor,
    state: { openFiles },
    setFile,
    setActiveFile,
    deleteFile,
    openFile,
    closeFile,
  };
}

export default useEditorBridge;
