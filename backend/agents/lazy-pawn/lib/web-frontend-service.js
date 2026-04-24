/**
 * WEB FRONTEND SERVICE — Stub
 * Full implementation requires Playwright + browser automation
 */

const notImplemented = (name) => async (params, userId) => ({
  error: `${name} not available in this agent environment`,
  tool: name,
});

export const webAnalyze = notImplemented('web_analyze');
export const webScaffold = notImplemented('web_scaffold');
export const webOptimize = notImplemented('web_optimize');
export const webTransform = notImplemented('web_transform');
