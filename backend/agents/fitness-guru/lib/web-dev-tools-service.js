/**
 * WEB DEV TOOLS SERVICE — Stub
 * Full implementation requires tree-sitter + AST parsing tools
 */

const notImplemented = (name) => async (params, userId) => ({
  error: `${name} not available in this agent environment`,
  tool: name,
});

export const devFilesystem = notImplemented('dev_filesystem');
export const devSearch = notImplemented('dev_search');
export const devIntelligence = notImplemented('dev_intelligence');
export const devDebug = notImplemented('dev_debug');
