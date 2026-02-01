/**
 * Video Generation Service - RunwayML Integration
 * 
 * Provides text-to-video generation using RunwayML's Gen-3 Alpha Turbo model
 * for creating AI-generated videos from text prompts (story descriptions).
 */

import RunwayML from '@runwayml/sdk';

// Initialize RunwayML client
const getRunwayClient = () => {
  const apiKey = process.env.RUNWAYML_API_KEY;
  if (!apiKey) {
    throw new Error('RUNWAYML_API_KEY is not configured');
  }
  return new RunwayML({ apiKey });
};

/**
 * Available video models and their configurations
 */
export const VIDEO_MODELS = {
  'gen3a_turbo': {
    id: 'gen3a_turbo',
    name: 'Gen-3 Alpha Turbo',
    description: 'Fast, high-quality video generation',
    maxDuration: 10,
    defaultDuration: 5,
  },
};

/**
 * Video aspect ratios
 */
export const VIDEO_RATIOS = {
  'landscape': '1280:768',   // 16:9 landscape
  'portrait': '768:1280',    // 9:16 portrait (mobile)
  'square': '1024:1024',     // 1:1 square
  'widescreen': '1280:720',  // HD widescreen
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
  userId = 'anonymous',
}) {
  try {
    const client = getRunwayClient();
    
    // Validate and map ratio
    const videoRatio = VIDEO_RATIOS[ratio] || VIDEO_RATIOS.widescreen;
    
    // Validate duration (RunwayML supports 5 or 10 seconds)
    const validDuration = duration === 10 ? 10 : 5;
    
    console.log(`[VideoGen] Starting text-to-video generation for user ${userId}`);
    console.log(`[VideoGen] Prompt: ${prompt.substring(0, 100)}...`);
    console.log(`[VideoGen] Ratio: ${videoRatio}, Duration: ${validDuration}s`);
    
    // Create text-to-video task
    const task = await client.textToVideo.create({
      model: 'gen3a_turbo',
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
  userId = 'anonymous',
}) {
  try {
    const client = getRunwayClient();
    
    const videoRatio = VIDEO_RATIOS[ratio] || VIDEO_RATIOS.widescreen;
    const validDuration = duration === 10 ? 10 : 5;
    
    console.log(`[VideoGen] Starting image-to-video for user ${userId}`);
    console.log(`[VideoGen] Image: ${imageUrl}`);
    console.log(`[VideoGen] Prompt: ${prompt.substring(0, 100)}...`);
    
    const task = await client.imageToVideo.create({
      model: 'gen4_turbo',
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
 */
export async function getUsageInfo() {
  try {
    const client = getRunwayClient();
    
    const org = await client.organization.retrieve();
    
    return {
      success: true,
      organization: org.name,
      credits: org.credits,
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
};
