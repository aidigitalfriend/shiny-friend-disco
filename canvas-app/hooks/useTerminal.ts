/**
 * useTerminal — Terminal session management hook
 * PRODUCTION: Uses terminalService for real/sandbox execution
 */
import { useCallback } from 'react';
import { useTerminalStore } from '../stores/terminalStore';
// Import terminal service from backend lib
const terminalService = require('../../backend/services/terminalService').default || require('../../backend/services/terminalService');

export function useTerminal() {
  const store = useTerminalStore();

  const createTerminal = useCallback((name?: string) => {
    return store.createSession(name);
  }, [store]);

  const executeCommand = useCallback(async (terminalId: string, command: string) => {
    store.addOutput(terminalId, { terminalId, type: 'stdout', text: `$ ${command}` });

    try {
      const result = await terminalService.execute(command);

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
    return terminalService.connectSandbox(sandboxId);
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
