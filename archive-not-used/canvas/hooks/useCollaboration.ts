import { useState, useEffect, useRef, useCallback } from 'react';

export interface Collaborator {
  id: string;
  name: string;
  avatar?: string;
  color: string;
  cursor?: { file: string; line: number; column: number };
}

export interface CollaborationOptions {
  projectSlug: string | null;
  userName: string;
  userAvatar?: string;
  enabled?: boolean;
  onSync?: () => void;
  onCollaboratorJoin?: (collaborator: Collaborator) => void;
  onCollaboratorLeave?: (collaborator: Collaborator) => void;
}

export interface CollaborationReturn {
  collaborators: Collaborator[];
  isConnected: boolean;
  sendCursorUpdate: (file: string, line: number, column: number) => void;
  sendFileChange: (path: string, content: string) => void;
}

export function useCollaboration(options: CollaborationOptions): CollaborationReturn {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Connect to collaboration WebSocket when enabled
  useEffect(() => {
    if (!options.enabled || !options.projectSlug) {
      setIsConnected(false);
      return;
    }

    // Collaboration is a premium feature - stub for now
    // In production, this would connect to a WebSocket server
    const connectTimeout = setTimeout(() => {
      setIsConnected(false); // No server yet, stay disconnected gracefully
    }, 100);

    return () => {
      clearTimeout(connectTimeout);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setIsConnected(false);
      setCollaborators([]);
    };
  }, [options.enabled, options.projectSlug]);

  const sendCursorUpdate = useCallback((_file: string, _line: number, _column: number) => {
    // Stub - send cursor position to collaborators
  }, []);

  const sendFileChange = useCallback((_path: string, _content: string) => {
    // Stub - broadcast file changes to collaborators
  }, []);

  return {
    collaborators,
    isConnected,
    sendCursorUpdate,
    sendFileChange,
  };
}

export default useCollaboration;
