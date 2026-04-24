/**
 * AGENT INTELLIGENCE SERVICE — Stub
 * Provides memory, safety, UI interaction, agent control, editor selection
 */

const notImplemented = (name) => async (params, userId) => ({
  error: `${name} not available in this agent environment`,
  tool: name,
});

export const agentMemory = notImplemented('agent_memory');
export const agentSafety = notImplemented('agent_safety');
export const agentUI = notImplemented('agent_ui');
export const agentControl = notImplemented('agent_control');
export const editorSelect = notImplemented('editor_select');
export const agentWorkflow = notImplemented('agent_workflow');
export const agentDelegate = notImplemented('agent_delegate');
export const agentMetrics = notImplemented('agent_metrics');

/**
 * Check if a tool is permitted for the given user/mode.
 * Always returns allowed in stub (full safety checks in main backend).
 */
export async function checkToolPermission(toolName, userId) {
  return { allowed: true, tool: toolName, userId };
}

export function updateEditorState() {}
export function setSocketIO() {}
