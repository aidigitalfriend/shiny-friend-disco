/**
 * Canvas-App Service API Client
 * 
 * Canvas-app is a browser SPA that CANNOT import backend/services directly.
 * Instead, it makes HTTP API calls to backend endpoints.
 * 
 * This module provides a thin wrapper for these API calls.
 */

// Canvas Build API
export const canvasBuildAPI = {
  async startBuild(projectId, config) {
    const response = await fetch('/api/canvas/build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, ...config }),
    });
    return response.json();
  },

  async getBuildStatus(buildId) {
    const response = await fetch(`/api/canvas/build/${buildId}`);
    return response.json();
  },

  async cancelBuild(buildId) {
    const response = await fetch(`/api/canvas/build/${buildId}`, {
      method: 'DELETE',
    });
    return response.json();
  },
};

// Canvas Terminal API
export const canvasTerminalAPI = {
  async executeCommand(command) {
    const response = await fetch('/api/canvas/terminal/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command }),
    });
    return response.json();
  },

  async connectSandbox(sandboxId) {
    const response = await fetch(`/api/canvas/terminal/sandbox/${sandboxId}`, {
      method: 'POST',
    });
    return response.json();
  },

  async disconnectSandbox(sandboxId) {
    const response = await fetch(`/api/canvas/terminal/sandbox/${sandboxId}`, {
      method: 'DELETE',
    });
    return response.json();
  },
};

// Canvas Video Editor API
export const canvasVideoAPI = {
  async uploadVideo(file) {
    const formData = new FormData();
    formData.append('video', file);
    const response = await fetch('/api/canvas/video/upload', {
      method: 'POST',
      body: formData,
    });
    return response.json();
  },

  async getMetadata(url) {
    const response = await fetch('/api/canvas/video/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    return response.json();
  },

  async planVideo(projectId, prompt) {
    const response = await fetch('/api/canvas/video/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, prompt }),
    });
    return response.json();
  },

  async executeVideoTool(toolCall) {
    const response = await fetch('/api/canvas/video/execute-tool', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toolCall),
    });
    return response.json();
  },

  async exportVideo(projectId, format) {
    const response = await fetch('/api/canvas/video/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, format }),
    });
    return response.json();
  },
};

// Canvas Editor API
export const canvasEditorAPI = {
  async saveProject(projectData) {
    const response = await fetch('/api/canvas/editor/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projectData),
    });
    return response.json();
  },

  async loadProject(projectId) {
    const response = await fetch(`/api/canvas/editor/project/${projectId}`);
    return response.json();
  },

  async listProjects() {
    const response = await fetch('/api/canvas/editor/projects');
    return response.json();
  },
};

// Canvas Agent/Orchestrator API
export const canvasAgentAPI = {
  async agentStream(projectId, prompt, provider) {
    const response = await fetch('/api/canvas/agent-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, prompt, provider }),
    });
    return response;  // SSE stream, don't parse as JSON
  },

  async executeTool(toolCall) {
    const response = await fetch('/api/canvas/execute-tool', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toolCall),
    });
    return response.json();
  },
};

export default {
  build: canvasBuildAPI,
  terminal: canvasTerminalAPI,
  video: canvasVideoAPI,
  editor: canvasEditorAPI,
  agent: canvasAgentAPI,
};
