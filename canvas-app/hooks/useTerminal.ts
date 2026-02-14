/**
 * useTerminal — Terminal session management hook
 * BROWSER SPA: Uses canvasApi to call backend terminal endpoints
 * (Does NOT import terminalService directly)
 */
import { useCallback } from 'react';
import { useTerminalStore } from '../stores/terminalStore';
// Import canvas API wrapper for terminal operations
import canvasApi from '../services/canvasApi';

export function useTerminal() {
  const store = useTerminalStore();

  const createTerminal = useCallback((name?: string) => {
    return store.createSession(name);
  }, [store]);

  const executeCommand = useCallback(async (terminalId: string, command: string) => {
    store.addOutput(terminalId, { terminalId, type: 'stdout', text: `$ ${command}` });

    try {
      // Call canvas terminal API endpoint
      const result = await canvasApi.terminal.executeCommand(command);

      if (result.output) {
        const outputType = result.exitCode === 0 ? 'stdout' : 'stderr';
        store.addOutput(terminalId, { terminalId, type: outputType, text: result.output });
      }

      // Show source indicator for debugging
      if (result.source === 'sandbox') {
        store.addOutput(terminalId, { 
          terminalId, 
          type: 'system', 
          text: `[sandbox ${result.duration}ms]` 
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Execution error';
      store.addOutput(terminalId, { terminalId, type: 'stderr', text: `Error: ${msg}` });
    }
  }, [store]);

  const writeToTerminal = useCallback((terminalId: string, text: string, type: 'stdout' | 'stderr' | 'system' = 'stdout') => {
    store.addOutput(terminalId, { terminalId, type, text });
  }, [store]);

  const connectSandbox = useCallback(async (sandboxId: string) => {
    // Call API to connect sandbox
    return await fetch(`/api/canvas/terminal/sandbox/${sandboxId}`, {
      method: 'POST'
    }).then(res => res.json());
  }, []);

  return {
    sessions: store.sessions,
    activeSessionId: store.activeSessionId,
    outputs: store.outputs,
    isVisible: store.isVisible,
    height: store.height,
    createTerminal,
    closeTerminal: store.closeSession,
    setActiveSession: store.setActiveSession,
    executeCommand,
    writeToTerminal,
    clearOutput: store.clearOutput,
    toggleVisible: store.toggleVisible,
    setHeight: store.setHeight,
    renameSession: store.renameSession,
    connectSandbox,
    isSandboxConnected: terminalService.isSandboxConnected.bind(terminalService),
  };
}
