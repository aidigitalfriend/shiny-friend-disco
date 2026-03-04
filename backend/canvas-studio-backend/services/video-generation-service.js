/**
 * Video Generation Service - RunwayML Integration
 * 
 * Provides text-to-video and image-to-video generation using RunwayML API.
 * Text-to-video uses gen4.5 model; image-to-video uses gen4_turbo model.
 * 
 * API Reference: https://docs.dev.runwayml.com/api
 */

import RunwayML from '@runwayml/sdk';

// Initialize RunwayML client (singleton-ish)
let _client = null;
const getRunwayClient = () => {
  if (_client) return _client;
  const apiKey = process.env.RUNWAYML_API_KEY;
  if (!apiKey) {
    throw new Error('RUNWAYML_API_KEY is not configured');
  }
  _client = new RunwayML({ apiKey });
  return _client;
};

/**
 * Available video models and their configurations
 * Updated per RunwayML API docs (2024-11-06 version)
 */
export const VIDEO_MODELS = {
  'gen4.5': {
    id: 'gen4.5',
    name: 'Gen-4.5',
    description: 'Latest high-quality text-to-video and image-to-video',
    maxDuration: 10,
    defaultDuration: 5,
    supportsTextToVideo: true,
    supportsImageToVideo: true,
  },
  'gen4_turbo': {
    id: 'gen4_turbo',
    name: 'Gen-4 Turbo',
    description: 'Fast image-to-video generation',
    maxDuration: 10,
    defaultDuration: 5,
    supportsTextToVideo: false,
    supportsImageToVideo: true,
  },
  'veo3.1': {
    id: 'veo3.1',
    name: 'Veo 3.1',
    description: 'Google Veo 3.1 video generation',
    maxDuration: 10,
    defaultDuration: 8,
    supportsTextToVideo: true,
    supportsImageToVideo: true,
  },
};

/** Default models per generation type */
const DEFAULT_TEXT_MODEL = 'gen4.5';
const DEFAULT_IMAGE_MODEL = 'gen4_turbo';

/**
 * Video aspect ratios — text-to-video only supports landscape/portrait
 * Image-to-video supports a wider set
 */
export const VIDEO_RATIOS = {
  'landscape': '1280:720',   // HD landscape (text + image)
  'portrait': '720:1280',    // HD portrait  (text + image)
  'widescreen': '1280:720',  // alias for landscape
};

export const IMAGE_VIDEO_RATIOS = {
  'landscape': '1280:720',
  'portrait': '720:1280',
  'square': '960:960',
  'widescreen': '1584:672',
  'cinematic': '1104:832',
  'tall': '832:1104',
};

/**
 * Generate a video from text prompt using RunwayML
 * 
 * @param {Object} params - Generation parameters
 * @param {string} params.prompt - Text description/story for the video
 * @param {string} params.ratio - Video aspect ratio (landscape, portrait, square)
 * @param {number} params.duration - Duration in seconds (5 or 10)
 * @param {string} params.userId - User ID for tracking
 * @returns {Promise<Object>} - Task info with ID to poll for completion
 */
export async function generateTextToVideo({
  prompt,
  ratio = 'widescreen',
  duration = 5,
  model = DEFAULT_TEXT_MODEL,
  userId = 'anonymous',
}) {
  try {
    const client = getRunwayClient();
    
    // Text-to-video only supports 1280:720 and 720:1280
    const videoRatio = VIDEO_RATIOS[ratio] || VIDEO_RATIOS.widescreen;
    
    // RunwayML accepts integer 2-10 seconds
    const validDuration = Math.max(2, Math.min(10, Math.round(parseInt(duration) || 5)));
    
    // Only gen4.5, veo3.1, veo3.1_fast, veo3 are valid for text-to-video
    const validModel = ['gen4.5', 'veo3.1', 'veo3.1_fast', 'veo3'].includes(model)
      ? model
      : DEFAULT_TEXT_MODEL;
    
    console.log(`[VideoGen] Starting text-to-video generation for user ${userId}`);
    console.log(`[VideoGen] Model: ${validModel}, Prompt: ${prompt.substring(0, 100)}...`);
    console.log(`[VideoGen] Ratio: ${videoRatio}, Duration: ${validDuration}s`);
    
    // Create text-to-video task
    const task = await client.textToVideo.create({
      model: validModel,
      promptText: prompt,
      ratio: videoRatio,
      duration: validDuration,
    });
    
    console.log(`[VideoGen] Task created: ${task.id}`);
    
    return {
      success: true,
      taskId: task.id,
      status: 'processing',
      prompt,
      ratio: videoRatio,
      duration: validDuration,
      estimatedTime: validDuration === 5 ? '30-60 seconds' : '60-120 seconds',
      message: 'Video generation started! Please check back in a moment.',
    };
  } catch (error) {
    console.error('[VideoGen] Error starting generation:', error);
    
    // Handle specific RunwayML errors
    if (error.status === 401) {
      return {
        success: false,
        error: 'Video generation service authentication failed. Please try again later.',
      };
    }
    if (error.status === 429) {
      return {
        success: false,
        error: 'Video generation rate limit reached. Please wait a moment and try again.',
      };
    }
    if (error.status === 402) {
      return {
        success: false,
        error: 'Video generation credits exhausted. Please contact support.',
      };
    }
    
    return {
      success: false,
      error: error.message || 'Failed to start video generation',
    };
  }
}

/**
 * Generate video from an image and text prompt
 * 
 * @param {Object} params - Generation parameters
 * @param {string} params.prompt - Text description for animation
 * @param {string} params.imageUrl - URL of the source image
 * @param {string} params.ratio - Video aspect ratio
 * @param {number} params.duration - Duration in seconds
 * @param {string} params.userId - User ID for tracking
 */
export async function generateImageToVideo({
  prompt,
  imageUrl,
  ratio = 'widescreen',
  duration = 5,
  model = DEFAULT_IMAGE_MODEL,
  userId = 'anonymous',
}) {
  try {
    const client = getRunwayClient();
    
    // Image-to-video supports wider set of ratios
    const videoRatio = IMAGE_VIDEO_RATIOS[ratio] || IMAGE_VIDEO_RATIOS.landscape;
    const validDuration = Math.max(2, Math.min(10, Math.round(parseInt(duration) || 5)));
    
    // Valid image-to-video models: gen4.5, gen4_turbo, veo3.1, gen3a_turbo, veo3.1_fast, veo3
    const validModel = ['gen4.5', 'gen4_turbo', 'veo3.1', 'gen3a_turbo', 'veo3.1_fast', 'veo3'].includes(model)
      ? model
      : DEFAULT_IMAGE_MODEL;
    
    console.log(`[VideoGen] Starting image-to-video for user ${userId}`);
    console.log(`[VideoGen] Model: ${validModel}, Image: ${imageUrl}`);
    console.log(`[VideoGen] Prompt: ${prompt.substring(0, 100)}...`);
    
    const task = await client.imageToVideo.create({
      model: validModel,
      promptImage: imageUrl,
      promptText: prompt,
      ratio: videoRatio,
      duration: validDuration,
    });
    
    console.log(`[VideoGen] Image-to-video task created: ${task.id}`);
    
    return {
      success: true,
      taskId: task.id,
      status: 'processing',
      prompt,
      imageUrl,
      ratio: videoRatio,
      duration: validDuration,
      estimatedTime: validDuration === 5 ? '30-60 seconds' : '60-120 seconds',
      message: 'Video generation from image started!',
    };
  } catch (error) {
    console.error('[VideoGen] Error starting image-to-video:', error);
    return {
      success: false,
      error: error.message || 'Failed to start image-to-video generation',
    };
  }
}

/**
 * Check the status of a video generation task
 * 
 * @param {string} taskId - The RunwayML task ID
 * @returns {Promise<Object>} - Task status and video URL if complete
 */
export async function checkVideoStatus(taskId) {
  try {
    const client = getRunwayClient();
    
    const task = await client.tasks.retrieve(taskId);
    
    console.log(`[VideoGen] Task ${taskId} status: ${task.status}`);
    
    if (task.status === 'SUCCEEDED') {
      return {
        success: true,
        taskId,
        status: 'completed',
        videoUrl: task.output?.[0] || task.output,
        message: 'Video generation complete! Your video is ready.',
      };
    }
    
    if (task.status === 'FAILED') {
      return {
        success: false,
        taskId,
        status: 'failed',
        error: task.failure || 'Video generation failed',
        failureCode: task.failureCode,
      };
    }
    
    if (task.status === 'CANCELLED') {
      return {
        success: false,
        taskId,
        status: 'cancelled',
        error: 'Video generation was cancelled',
      };
    }
    
    // Still processing
    return {
      success: true,
      taskId,
      status: task.status?.toLowerCase() || 'processing',
      progress: task.progress || 0,
      message: 'Video is still being generated...',
    };
  } catch (error) {
    console.error('[VideoGen] Error checking status:', error);
    return {
      success: false,
      taskId,
      error: error.message || 'Failed to check video status',
    };
  }
}

/**
 * Cancel a video generation task
 * 
 * @param {string} taskId - The RunwayML task ID
 */
export async function cancelVideoGeneration(taskId) {
  try {
    const client = getRunwayClient();
    
    await client.tasks.delete(taskId);
    
    console.log(`[VideoGen] Task ${taskId} cancelled`);
    
    return {
      success: true,
      taskId,
      message: 'Video generation cancelled',
    };
  } catch (error) {
    console.error('[VideoGen] Error cancelling task:', error);
    return {
      success: false,
      taskId,
      error: error.message || 'Failed to cancel video generation',
    };
  }
}

/**
 * Wait for video generation to complete (polling)
 * 
 * @param {string} taskId - The RunwayML task ID
 * @param {number} maxWaitMs - Maximum time to wait in milliseconds
 * @param {number} pollIntervalMs - Polling interval in milliseconds
 */
export async function waitForVideo(taskId, maxWaitMs = 300000, pollIntervalMs = 5000) {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitMs) {
    const status = await checkVideoStatus(taskId);
    
    if (status.status === 'completed' || status.status === 'failed' || status.status === 'cancelled') {
      return status;
    }
    
    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
  }
  
  return {
    success: false,
    taskId,
    status: 'timeout',
    error: 'Video generation timed out. Please check back later.',
  };
}

/**
 * Get organization usage/credits info
 * API returns: { tier: { maxMonthlyCreditSpend, models }, creditBalance, usage: { models } }
 */
export async function getUsageInfo() {
  try {
    const client = getRunwayClient();
    
    const org = await client.organization.retrieve();
    
    return {
      success: true,
      organization: {
        creditBalance: org.creditBalance,
        tier: org.tier,
        usage: org.usage,
      },
      credits: org.creditBalance,
    };
  } catch (error) {
    console.error('[VideoGen] Error getting usage:', error);
    return {
      success: false,
      error: error.message || 'Failed to get usage info',
    };
  }
}

export default {
  generateTextToVideo,
  generateImageToVideo,
  checkVideoStatus,
  cancelVideoGeneration,
  waitForVideo,
  getUsageInfo,
  VIDEO_MODELS,
  VIDEO_RATIOS,
  IMAGE_VIDEO_RATIOS,
};
