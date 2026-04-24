/**
 * VIDEO PROCESSING SERVICE — Stub
 * Full implementation requires ffmpeg + AI vision models
 */

const notImplemented = (name) => async (params, userId) => ({
  error: `${name} not available in this agent environment`,
  tool: name,
});

export const videoTransform = notImplemented('video_transform');
export const videoConvert = notImplemented('video_convert');
export const videoAnalyze = notImplemented('video_analyze');
export const videoOverlay = notImplemented('video_overlay');
export const videoFilter = notImplemented('video_filter');
export const videoAudio = notImplemented('video_audio');
export const videoAI = notImplemented('video_ai');
export const videoBatch = notImplemented('video_batch');
