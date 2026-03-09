/**
 * Sandbox Loader Stub
 * Original sandbox execution service was removed during cleanup.
 * This stub provides the interface marketplace-routes.js expects.
 */

const sandboxLoader = {
  getStatus() {
    return { status: 'unavailable', message: 'Sandbox service not configured' };
  },
  getStats() {
    return { loaded: 0, executed: 0 };
  },
  async loadPlugin() {
    return { success: false, error: 'Sandbox service not configured' };
  },
  async executePlugin() {
    return { success: false, error: 'Sandbox service not configured' };
  },
  unloadPlugin() {
    return { success: false, error: 'Sandbox service not configured' };
  },
};

export default sandboxLoader;
