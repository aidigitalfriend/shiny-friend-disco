/**
 * IMAGE PROCESSING SERVICE — Stub
 * Full implementation requires sharp + AI vision models
 */

const notImplemented = (name) => async (params, userId) => ({
  error: `${name} not available in this agent environment`,
  tool: name,
});

export const imageCreate = notImplemented('image_create');
export const imageTransform = notImplemented('image_transform');
export const imageConvert = notImplemented('image_convert');
export const imageCompose = notImplemented('image_compose');
export const imageFilter = notImplemented('image_filter');
export const imageAnalyze = notImplemented('image_analyze');
export const imageBatch = notImplemented('image_batch');
export const imageBackground = notImplemented('image_background');
export const imageFace = notImplemented('image_face');
export const imageAI = notImplemented('image_ai');
export const imageExport = notImplemented('image_export');
