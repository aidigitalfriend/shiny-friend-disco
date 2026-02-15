/**
 * AGENT TOOLS SERVICE
 * Gives agents capabilities beyond just text generation:
 * - Web Search (using DuckDuckGo/SerpAPI)
 * - URL Fetching & Content Extraction
 * - File Operations (stored in PostgreSQL + S3 for persistence)
 * - Image Understanding (via vision models)
 * - Date/Time awareness
 * - Calculator/Math operations
 * - Code Analysis (Tree-sitter AST parsing)
 * - Code Formatting (Prettier)
 * - Code Linting (ESLint)
 * - Video Processing (ffmpeg)
 * - Audio Transcription (OpenAI Whisper)
 */

import { JSDOM } from 'jsdom';
import path from 'path';
import fs from 'fs';
import os from 'os';
import AgentFile from '../models/AgentFile.js';
import { prisma } from './prisma.js';
import { cache } from './cache.js';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import {
  imageCreate,
  imageTransform,
  imageConvert,
  imageCompose,
  imageFilter,
  imageAnalyze,
  imageBatch,
  imageBackground,
  imageFace,
  imageAI,
  imageExport,
} from './image-processing-service.js';

import {
  videoTransform,
  videoConvert,
  videoAnalyze,
  videoOverlay,
  videoFilter,
  videoAudio,
  videoAI,
  videoBatch,
} from './video-processing-service.js';

import {
  archiveCore,
  archiveEdit,
  archiveStructure,
  archiveSecurity,
  archiveBulk,
  archiveConvert,
  archiveIntelligence,
  archiveDeploy,
} from './archive-processing-service.js';

import {
  devFilesystem,
  devSearch,
  devIntelligence,
  devDebug,
} from './web-dev-tools-service.js';

import {
  webAnalyze,
  webScaffold,
  webOptimize,
  webTransform,
} from './web-frontend-service.js';

import {
  agentMemory,
  agentSafety,
  agentUI,
  agentControl,
  editorSelect,
} from './agent-intelligence-service.js';

// ═══════════════════════════════════════════════════════════════════
// FFMPEG CONFIGURATION
// ═══════════════════════════════════════════════════════════════════

let ffmpeg = null;
let ffprobePath = null;

// Dynamic import for fluent-ffmpeg (ESM compatible)
async function initFFmpeg() {
  if (ffmpeg) return ffmpeg;
  try {
    const fluentFFmpeg = await import('fluent-ffmpeg');
    ffmpeg = fluentFFmpeg.default || fluentFFmpeg;

    // Try to get ffprobe path from installer
    try {
      const ffprobeInstaller = await import('@ffprobe-installer/ffprobe');
      ffprobePath = ffprobeInstaller.path;
      ffmpeg.setFfprobePath(ffprobePath);
    } catch {
      // Use system ffprobe
      ffprobePath = '/usr/bin/ffprobe';
    }

    return ffmpeg;
  } catch (error) {
    console.error('[FFmpeg] Failed to load:', error.message);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════
// S3 CONFIGURATION
// ═══════════════════════════════════════════════════════════════════

const S3_BUCKET = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET || 'one-last-ai-bucket';
const S3_REGION = process.env.AWS_REGION || 'ap-southeast-1';

const s3Client = new S3Client({
  region: S3_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Upload file to S3
 */
async function uploadToS3(key, content, mimeType) {
  try {
    const buffer =
      typeof content === 'string' ? Buffer.from(content, 'utf-8') : content;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
    );

    const url = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;
    console.log(`[S3] Uploaded: ${key} (${buffer.length} bytes)`);

    return { success: true, url, key };
  } catch (error) {
    console.error('[S3] Upload error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Download file from S3
 */
async function downloadFromS3(key) {
  try {
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      })
    );

    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);

    return {
      success: true,
      content: buffer,
      mimeType: response.ContentType,
      size: response.ContentLength,
    };
  } catch (error) {
    console.error('[S3] Download error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete file from S3
 */
async function deleteFromS3(key) {
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      })
    );
    console.log(`[S3] Deleted: ${key}`);
    return { success: true };
  } catch (error) {
    console.error('[S3] Delete error:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// STORAGE HELPERS
// ═══════════════════════════════════════════════════════════════════

// File types that should always go to S3
const BINARY_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.bmp',
  '.ico',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
  '.avi',
  '.mkv',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.flac',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.zip',
  '.tar',
  '.gz',
  '.rar',
];

function isBinaryFile(filename) {
  const ext = path.extname(filename).toLowerCase();
  return BINARY_EXTENSIONS.includes(ext);
}

// Maximum size for database storage (1MB for text, all binary to S3)
const MAX_DATABASE_SIZE = 1024 * 1024; // 1MB

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ||
  process.env.BACKEND_URL ||
  'http://localhost:3005';

// ═══════════════════════════════════════════════════════════════════
// TOOL DEFINITIONS — Anthropic format (input_schema)
// Single source of truth for all tools the LLM sees.
// Also used by getToolsForOpenAI() for OpenAI-compatible providers.
// ═══════════════════════════════════════════════════════════════════

export const TOOL_DEFINITIONS = [
  // ───────────────────────────────────────────────────────────────
  // CORE TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'web_search',
    description:
      'Search the web for current information, facts, news, or research. Use when you need up-to-date info, real-time data, or facts you are unsure about.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
        num_results: {
          type: 'number',
          description: 'Number of results to return (1-10)',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'fetch_url',
    description:
      'Fetch and extract content from a URL or webpage. Use when the user shares a link or asks about a specific webpage.',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to fetch content from' },
      },
      required: ['url'],
    },
  },
  {
    name: 'execute_code',
    description:
      'Execute code in a sandboxed environment. Supports JavaScript, TypeScript, Python, and Bash. Use for calculations, data processing, algorithm testing, shell scripting, or when user asks to run code.',
    input_schema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'The code to execute' },
        language: {
          type: 'string',
          description:
            'Programming language: javascript, typescript, python, or bash',
          enum: ['javascript', 'typescript', 'python', 'bash'],
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'calculate',
    description:
      'Perform mathematical calculations. Use for math operations, equations, unit conversions, or formulas.',
    input_schema: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description:
            'Math expression to evaluate (e.g., "2+2", "sqrt(16)", "sin(45)")',
        },
      },
      required: ['expression'],
    },
  },
  {
    name: 'get_current_time',
    description:
      'Get the current date and time. Use when the user asks about the current time, date, or when you need temporal context.',
    input_schema: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description:
            'Timezone (e.g., "America/New_York", "Asia/Karachi", "UTC")',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_weather',
    description:
      'Get current weather and forecast for a location. Use when the user asks about weather conditions.',
    input_schema: {
      type: 'object',
      properties: {
        location: {
          type: 'string',
          description: 'City name or location (e.g., "London", "New York, US")',
        },
        units: {
          type: 'string',
          description: 'Temperature units: metric (°C) or imperial (°F)',
          enum: ['metric', 'imperial'],
        },
        forecast: {
          type: 'boolean',
          description: 'If true, return multi-day forecast instead of current weather',
        },
      },
      required: ['location'],
    },
  },
  {
    name: 'generate_video',
    description:
      'Generate a short AI video from a text prompt using RunwayML. Returns video URL when processing completes.',
    input_schema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Description of the video to generate',
        },
        duration: {
          type: 'number',
          description: 'Duration in seconds (4 or 8)',
          enum: [4, 8],
        },
      },
      required: ['prompt'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // DOCUMENT PARSING TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'parse_pdf',
    description:
      'Extract text content from a PDF file. Use when the user uploads or asks about PDF documents.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Filename or path of the PDF file' },
      },
      required: ['file'],
    },
  },
  {
    name: 'parse_docx',
    description:
      'Extract text content from a Word document (.docx). Use for uploaded Word files.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Filename or path of the .docx file' },
      },
      required: ['file'],
    },
  },
  {
    name: 'parse_csv',
    description:
      'Parse CSV data into structured rows. Use for uploaded CSV files or data analysis.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Filename or path of the CSV file' },
        delimiter: { type: 'string', description: 'Column delimiter (default: comma)' },
        limit: { type: 'number', description: 'Max rows to return (default: 100)' },
      },
      required: ['file'],
    },
  },
  {
    name: 'transcribe_audio',
    description:
      'Transcribe speech to text from an audio file using OpenAI Whisper. Supports MP3, WAV, M4A, FLAC, WebM.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Filename or path of the audio file' },
        language: { type: 'string', description: 'Language code (e.g., "en", "es", "ar")' },
      },
      required: ['file'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // IMAGE PROCESSING — 11 Consolidated Tools
  // ───────────────────────────────────────────────────────────────
  {
    name: 'image_create',
    description:
      'Create images from scratch (no source file needed). Actions: blank (solid color/transparent), gradient (linear gradient), pattern (grid/dots/stripes/checkerboard), placeholder (rectangle with text), svg_render (SVG→PNG), text_image (render text as image), sprite_sheet (compose multiple images into grid/strip sprite sheet).',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'What to create',
          enum: [
            'blank',
            'gradient',
            'pattern',
            'placeholder',
            'svg_render',
            'text_image',
            'sprite_sheet',
          ],
        },
        width: {
          type: 'number',
          description: 'Image width in pixels (default 800)',
        },
        height: {
          type: 'number',
          description: 'Image height in pixels (default 600)',
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. blank: {color}. gradient: {from_color, to_color, direction}. pattern: {type, spacing, color, background}. placeholder: {text, background, text_color}. svg_render: {svg}. text_image: {text, color, background, font_size}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'image_transform',
    description:
      'Geometry & spatial transformations. Actions: resize (absolute/percentage/aspect-locked), crop (region or smart crop), rotate (any angle), flip (horizontal/vertical), extend (add padding), trim (remove whitespace).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Transformation to apply',
          enum: ['resize', 'crop', 'rotate', 'flip', 'extend', 'trim'],
        },
        options: {
          type: 'object',
          description:
            'resize: {width, height, fit, percentage}. crop: {left, top, width, height, position}. rotate: {angle, background}. flip: {direction}. extend: {top, bottom, left, right, background}. trim: {threshold}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_convert',
    description:
      'Format conversion, compression, optimization. Actions: format (PNG/JPG/WEBP/AVIF/TIFF/GIF), compress (quality or size-target), responsive (generate multiple sizes), thumbnail, auto_orient (auto-rotate by EXIF orientation tag).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Conversion type',
          enum: ['format', 'compress', 'responsive', 'thumbnail', 'auto_orient'],
        },
        options: {
          type: 'object',
          description:
            'format: {format, quality, lossless, progressive}. compress: {quality, max_size, format}. responsive: {sizes [{width, suffix}], format, quality}. thumbnail: {width, height, format}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_compose',
    description:
      'Text overlays, watermarks, compositing, merging, collages, drop shadow. Actions: text_overlay, watermark, composite, merge, collage, shadow.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Base image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Composition type',
          enum: ['text_overlay', 'watermark', 'composite', 'merge', 'collage', 'shadow'],
        },
        options: {
          type: 'object',
          description:
            'text_overlay: {text, x, y, font_size, font_color, shadow}. watermark: {text OR image, position, opacity}. composite: {overlay, blend, gravity, opacity}. merge: {files, direction, gap}. collage: {files, columns, cell_width, cell_height, padding}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'image_filter',
    description:
      'Apply visual filters and effects. Pass array of filters: blur, sharpen, grayscale, sepia, invert, brightness, contrast, saturation, hue, gamma, normalize, threshold, tint, posterize, pixelate, median, clahe, vignette, noise, vintage, warm, cool, emboss, edge_detect.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        filters: {
          type: 'array',
          description: 'Filters to apply: [{name: "blur", value: 5}, {name: "grayscale"}]',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Filter name' },
              value: { type: 'number', description: 'Filter parameter value' },
            },
            required: ['name'],
          },
        },
      },
      required: ['file', 'filters'],
    },
  },
  {
    name: 'image_analyze',
    description:
      'Image analysis, metadata, validation, hashing, EXIF data, integrity check, perceptual hash, similarity. Actions: metadata, stats, validate, hash, dominant_colors, histogram, exif, corruption, perceptual_hash, similarity.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Analysis type',
          enum: ['metadata', 'stats', 'validate', 'hash', 'dominant_colors', 'histogram', 'exif', 'corruption', 'perceptual_hash', 'similarity'],
        },
        options: {
          type: 'object',
          description:
            'validate: {max_width, max_height, max_size, allowed_formats}. hash: {algorithm}. dominant_colors: {count}. similarity: {compare_file, threshold}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_batch',
    description:
      'Bulk image processing pipeline. Apply chained operations to multiple images.',
    input_schema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: 'Image paths to process' },
        operations: {
          type: 'array',
          description: 'Pipeline: [{tool: "image_transform", action: "resize", options: {width: 800}}]',
          items: {
            type: 'object',
            properties: { tool: { type: 'string' }, action: { type: 'string' }, options: { type: 'object' } },
            required: ['tool', 'action'],
          },
        },
        options: { type: 'object', description: 'Batch options: {fail_mode: "continue"|"stop"}' },
      },
      required: ['files', 'operations'],
    },
  },
  {
    name: 'image_background',
    description:
      'Background removal, replacement, and blur. Actions: remove (transparent PNG), replace (swap background), blur (blur background keeping foreground sharp).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: { type: 'string', description: 'Background operation', enum: ['remove', 'replace', 'blur'] },
        options: { type: 'object', description: 'remove: {target_color, tolerance}. replace: {color OR background_image}. blur: {blur/sigma}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_face',
    description:
      'Face detection, blurring, cropping, and landmark detection. Actions: detect, blur_faces, crop_face, landmarks, count.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: { type: 'string', description: 'Face operation', enum: ['detect', 'blur_faces', 'crop_face', 'landmarks', 'count'] },
        options: { type: 'object', description: 'blur_faces: {blur/sigma}. crop_face: {padding (0-1)}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_ai',
    description:
      'AI-powered image understanding via vision models (GPT-4o, Claude, Gemini). Actions: describe, analyze, extract_text, compare, classify, qa.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: { type: 'string', description: 'AI analysis type', enum: ['describe', 'analyze', 'extract_text', 'compare', 'classify', 'qa'] },
        options: { type: 'object', description: 'describe: {detail}. compare: {file_b}. qa: {question}. Any: {provider: "openai"|"anthropic"|"gemini"}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_export',
    description:
      'Export images to non-image formats. Actions: ascii, base64, data_url, raw_pixels.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: { type: 'string', description: 'Export format', enum: ['ascii', 'base64', 'data_url', 'raw_pixels'] },
        options: { type: 'object', description: 'ascii: {width, charset}. base64: {format, quality}. data_url: {format, quality}.' },
      },
      required: ['file', 'action'],
    },
  },

  // AI-powered image generation
  {
    name: 'generate_image',
    description:
      'Generate an AI image from a text description using DALL-E 3. Use when the user asks to create, generate, draw, or make an image, picture, artwork, illustration, or photo.',
    input_schema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Detailed description of the image to generate' },
        style: {
          type: 'string',
          description: 'Art style',
          enum: ['realistic', 'artistic', 'anime', 'oil-painting', 'watercolor', 'digital-art', '3d-render', 'pixel-art'],
        },
        width: { type: 'number', description: 'Image width — use 1024 for square/portrait, 1792 for landscape' },
        height: { type: 'number', description: 'Image height — use 1024 for square/landscape, 1792 for portrait' },
      },
      required: ['prompt'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // VIDEO TOOLS — 8 consolidated action-based tools
  // ───────────────────────────────────────────────────────────────
  {
    name: 'video_transform',
    description: 'Temporal & spatial transformations on video. Actions: trim, split, concat, speed, resize, crop_platform.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Transformation to apply', enum: ['trim', 'split', 'concat', 'speed', 'resize', 'crop_platform'] },
        options: { type: 'object', description: 'trim: {start, end}. split: {parts}. concat: {files}. speed: {factor}. resize: {width, height}. crop_platform: {platform}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_convert',
    description: 'Format conversion, compression, GIF creation, thumbnails. Actions: format, compress, gif, thumbnail, responsive.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Conversion type', enum: ['format', 'compress', 'gif', 'thumbnail', 'responsive'] },
        options: { type: 'object', description: 'format: {format}. compress: {quality, max_size}. gif: {start, duration, width, fps}. thumbnail: {timestamp, width, height}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_analyze',
    description: 'Inspect and analyze video files. Actions: metadata, scenes, silence, validate.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Analysis type', enum: ['metadata', 'scenes', 'silence', 'validate'] },
        options: { type: 'object', description: 'scenes: {threshold}. silence: {threshold, min_duration}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_overlay',
    description: 'Text, subtitles, watermarks on video. Actions: text, subtitle_burn, watermark, lower_third, hook.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Overlay type', enum: ['text', 'subtitle_burn', 'watermark', 'lower_third', 'hook'] },
        options: { type: 'object', description: 'text: {text, x, y, font_size, font_color}. subtitle_burn: {subtitle_file}. watermark: {watermark_file, position, opacity}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_filter',
    description: 'Color correction, effects, stabilization. Actions: color_correct, cinematic, brightness, contrast, blur_bg, speed_ramp, stabilize.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Filter to apply', enum: ['color_correct', 'cinematic', 'brightness', 'contrast', 'blur_bg', 'speed_ramp', 'stabilize'] },
        options: { type: 'object', description: 'color_correct: {brightness, contrast, saturation}. cinematic: {letterbox, color_temp, grain}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_audio',
    description: 'Audio track manipulation. Actions: extract, replace, volume, normalize, fade, remove_noise, mute.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'Audio operation', enum: ['extract', 'replace', 'volume', 'normalize', 'fade', 'remove_noise', 'mute'] },
        options: { type: 'object', description: 'extract: {format}. replace: {audio_file}. volume: {level}. fade: {fade_in, fade_out}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_ai',
    description: 'AI-powered video analysis. Actions: describe, transcribe, highlights, caption, moderate, smart_crop.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: { type: 'string', description: 'AI analysis type', enum: ['describe', 'transcribe', 'highlights', 'caption', 'moderate', 'smart_crop'] },
        options: { type: 'object', description: 'describe: {detail, frame_count}. transcribe: {language}. highlights: {count}. caption: {language, format}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_batch',
    description: 'Multi-step batch processing. Actions: process (one op to many files), pipeline (chain ops on one file).',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Batch type', enum: ['process', 'pipeline'] },
        files: { type: 'array', items: { type: 'string' }, description: 'Video file paths (for process)' },
        file: { type: 'string', description: 'Single video file (for pipeline)' },
        operation: { type: 'object', description: 'For process: {tool, action, options}' },
        steps: { type: 'array', items: { type: 'object' }, description: 'For pipeline: [{tool, action, options}]' },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // ARCHIVE / ZIP TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'archive_core',
    description: 'Core archive operations: create, extract, repack, rename, compress, split, merge.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: { type: 'string', description: 'Operation', enum: ['create', 'extract', 'repack', 'rename', 'compress', 'split', 'merge'] },
        options: { type: 'object', description: 'create: {files, format, name}. extract: {filter, flat}. split: {partSize}. merge: {archives}.' },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_edit',
    description: 'Smart ZIP editing without full extract. Actions: add_files, remove_files, replace_file, edit_text, patch_config, fix_paths.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: { type: 'string', description: 'Edit operation', enum: ['add_files', 'remove_files', 'replace_file', 'edit_text', 'patch_config', 'fix_paths'] },
        options: { type: 'object', description: 'add_files: {files}. remove_files: {names, patterns}. replace_file: {target, content}. edit_text: {target, find, replace}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_structure',
    description: 'Inspect and transform archive structure. Actions: inspect, detect_missing, validate_layout, normalize, flatten, nest, naming.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: { type: 'string', description: 'Structure operation', enum: ['inspect', 'detect_missing', 'validate_layout', 'normalize', 'flatten', 'nest', 'naming'] },
        options: { type: 'object', description: 'inspect: {showContent}. detect_missing: {expected}. validate_layout: {rules}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_security',
    description: 'Security & safety checks on archives. Actions: zip_bomb_check, size_limit, symlink_check, password_detect, encrypt, scan.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: { type: 'string', description: 'Security check', enum: ['zip_bomb_check', 'size_limit', 'symlink_check', 'password_detect', 'encrypt', 'scan'] },
        options: { type: 'object', description: 'size_limit: {maxSize, maxFiles}. encrypt: {password}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_bulk',
    description: 'Bulk operations on multiple archives. Actions: bulk_extract, bulk_rezip, auto_rename, deduplicate, chunk.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Primary archive path' },
        action: { type: 'string', description: 'Bulk operation', enum: ['bulk_extract', 'bulk_rezip', 'auto_rename', 'deduplicate', 'chunk'] },
        options: { type: 'object', description: 'bulk_extract: {archives}. chunk: {chunkSize}.' },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_convert',
    description: 'Format conversion between archive types. Actions: zip_to_tar, tar_to_zip, zip_to_targz, targz_to_zip, zip_to_7z, rar_extract, fix_line_endings.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive to convert' },
        action: { type: 'string', description: 'Conversion format', enum: ['zip_to_tar', 'tar_to_zip', 'zip_to_targz', 'targz_to_zip', 'zip_to_7z', 'rar_extract', 'fix_line_endings'] },
        options: { type: 'object', description: 'fix_line_endings: {target, fileTypes}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_intelligence',
    description: 'AI-powered content analysis of archives. Actions: summarize, find_files, search_text, auto_readme, detect_project, flag_secrets.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: { type: 'string', description: 'Intelligence operation', enum: ['summarize', 'find_files', 'search_text', 'auto_readme', 'detect_project', 'flag_secrets'] },
        options: { type: 'object', description: 'find_files: {pattern, extensions}. search_text: {query, caseSensitive}.' },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_deploy',
    description: 'Dev/deployment packaging. Actions: package_build, prepare_deploy, inject_env, strip_dev, size_optimize, version_tag.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive or directory path' },
        action: { type: 'string', description: 'Deploy operation', enum: ['package_build', 'prepare_deploy', 'inject_env', 'strip_dev', 'size_optimize', 'version_tag'] },
        options: { type: 'object', description: 'package_build: {buildDir, outputName}. inject_env: {envVars, targetFile}.' },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // DEVELOPER TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'dev_filesystem',
    description: 'Project filesystem intelligence — tree views, file stats, diffs, duplicates, disk usage.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Filesystem operation', enum: ['project_tree', 'file_exists', 'file_stats', 'diff_files', 'find_duplicates', 'disk_usage'] },
        path: { type: 'string', description: 'File or directory path' },
        target: { type: 'string', description: 'Second file path for diff' },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_search',
    description: 'Advanced search across project files — grep, find by name/content, regex, find-and-replace.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Search operation', enum: ['grep', 'find_by_name', 'find_by_content', 'regex_search', 'replace_in_files', 'find_and_replace'] },
        pattern: { type: 'string', description: 'Search pattern or regex' },
        directory: { type: 'string', description: 'Directory to search in' },
        replacement: { type: 'string', description: 'Replacement text' },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action', 'pattern'],
    },
  },
  {
    name: 'dev_intelligence',
    description: 'Code intelligence — symbol extraction, reference finding, language detection, import analysis, framework detection.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Intelligence operation', enum: ['get_symbols', 'find_references', 'go_to_definition', 'detect_language', 'analyze_imports', 'detect_framework', 'get_outline'] },
        file: { type: 'string', description: 'File path to analyze' },
        symbol: { type: 'string', description: 'Symbol name for reference/definition lookup' },
        directory: { type: 'string', description: 'Directory for project-wide analysis' },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_debug',
    description: 'Debugging tools — error parsing, stack trace analysis, lint checking, dependency audit, dead code detection.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Debug operation', enum: ['parse_error', 'analyze_stacktrace', 'lint_check', 'dependency_audit', 'dead_code', 'todos_scan', 'env_check'] },
        file: { type: 'string', description: 'File path' },
        error: { type: 'string', description: 'Error message or stack trace' },
        directory: { type: 'string', description: 'Directory for scanning' },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // WEB & FRONTEND TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'web_analyze',
    description: 'Web analysis — HTML validation, CSS analysis, accessibility audit, responsive audit, SEO audit, performance audit.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Analysis operation', enum: ['html_validate', 'css_analyze', 'accessibility_audit', 'responsive_audit', 'seo_audit', 'performance_audit', 'bundle_analyze'] },
        file: { type: 'string', description: 'File path to analyze' },
        content: { type: 'string', description: 'HTML/CSS content to analyze' },
        directory: { type: 'string', description: 'Directory for project-wide audits' },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_scaffold',
    description: 'Generate web scaffolding — React/Next.js components, routes, forms, auth flows, state stores, API clients, hooks.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Scaffold operation', enum: ['component', 'route', 'form', 'auth_flow', 'state_store', 'api_client', 'hook', 'context'] },
        name: { type: 'string', description: 'Name for the generated scaffold' },
        template: { type: 'string', description: 'Template type' },
        props: { type: 'array', description: 'Component props', items: { type: 'string' } },
        fields: { type: 'array', description: 'Form fields', items: { type: 'object' } },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_optimize',
    description: 'Web optimization — meta tags, sitemaps, robots.txt, PWA manifest, service workers, caching strategies.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Optimization operation', enum: ['meta_tags', 'sitemap', 'robots_txt', 'manifest', 'service_worker', 'caching_strategy'] },
        title: { type: 'string', description: 'Page/app title' },
        description: { type: 'string', description: 'Page/app description' },
        url: { type: 'string', description: 'Base URL' },
        pages: { type: 'array', description: 'Pages for sitemap', items: { type: 'object' } },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_transform',
    description: 'Web transforms — Tailwind config, dark mode setup, PWA setup, responsive wrapper, animations.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'Transform operation', enum: ['tailwind_config', 'dark_mode', 'pwa_setup', 'responsive_wrapper', 'animation'] },
        name: { type: 'string', description: 'Component/config name' },
        type: { type: 'string', description: 'Animation type' },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // AGENT INTELLIGENCE
  // ───────────────────────────────────────────────────────────────
  {
    name: 'agent_memory',
    description: 'Persistent agent memory — save, retrieve, clear, search, and get stats on stored knowledge.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['save', 'get', 'clear', 'stats', 'search'], description: 'Memory operation' },
        key: { type: 'string', description: 'Memory key' },
        value: { type: 'string', description: 'Value to store' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Tags for organizing' },
        importance: { type: 'number', description: 'Importance score 1-10' },
        query: { type: 'string', description: 'Search query' },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_safety',
    description: 'Permission and safety checks — request approval, check permissions, validate actions, view audit log.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['request_approval', 'check_permission', 'validate_action', 'audit_log'], description: 'Safety operation' },
        target_action: { type: 'string', description: 'Action to check/approve' },
        target_params: { type: 'object', description: 'Parameters of the action' },
        reason: { type: 'string', description: 'Reason for approval request' },
        severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
        limit: { type: 'number', description: 'Max audit log entries' },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_ui',
    description: 'UI notifications — show messages/warnings/errors, ask user questions, display toasts, show progress.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['show_message', 'show_warning', 'show_error', 'ask_user', 'show_toast', 'show_progress'], description: 'UI action' },
        text: { type: 'string', description: 'Message text' },
        title: { type: 'string', description: 'Notification title' },
        question: { type: 'string', description: 'Question for ask_user' },
        options: { type: 'array', items: { type: 'string' }, description: 'Options for user' },
        input_type: { type: 'string', enum: ['text', 'choice', 'confirm', 'number'] },
        duration: { type: 'number', description: 'Display duration in ms' },
        percent: { type: 'number', description: 'Progress percentage 0-100' },
        label: { type: 'string', description: 'Progress label' },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_control',
    description: 'Agent mode and task control — switch modes, get state, cancel tasks, set context.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['set_mode', 'get_state', 'cancel_task', 'set_context'], description: 'Control action' },
        mode: { type: 'string', enum: ['chat', 'dev', 'review', 'plan', 'safe'], description: 'Agent mode' },
        task_id: { type: 'string', description: 'Task ID to cancel' },
        key: { type: 'string', description: 'Context key' },
        value: { type: 'string', description: 'Context value' },
      },
      required: ['action'],
    },
  },
  {
    name: 'editor_select',
    description: 'Editor selection and cursor — get selection, insert at cursor, replace selection, get cursor position.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['get_selection', 'insert_at_cursor', 'replace_selection', 'get_cursor_position'], description: 'Editor action' },
        text: { type: 'string', description: 'Text to insert or replace with' },
        file: { type: 'string', description: 'File path' },
        line: { type: 'number', description: 'Line number' },
        column: { type: 'number', description: 'Column number' },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // FILE TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'create_file',
    description:
      'Create a new downloadable file. ONLY use when the user explicitly asks to save, download, or create a file. Do NOT use when users ask to "write code" — use markdown code blocks instead.',
    input_schema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Name of the file (e.g., "script.py")' },
        content: { type: 'string', description: 'Content to write' },
        folder: { type: 'string', description: 'Folder path (optional)' },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file. Use when the user asks to view, read, open, or show a file.',
    input_schema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Name or path of the file' },
      },
      required: ['filename'],
    },
  },
  {
    name: 'modify_file',
    description: 'Modify an existing file. Modes: replace, append, find_replace, insert_at_line.',
    input_schema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Name or path of the file' },
        content: { type: 'string', description: 'New/appended/replacement/inserted content' },
        mode: { type: 'string', description: 'Operation mode', enum: ['replace', 'append', 'find_replace', 'insert_at_line'] },
        find: { type: 'string', description: 'Text to find (for find_replace)' },
        line: { type: 'integer', description: 'Line number (for insert_at_line, 1-based)' },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'list_files',
    description: 'List files and folders in a directory.',
    input_schema: {
      type: 'object',
      properties: { folder: { type: 'string', description: 'Folder path to list' } },
      required: [],
    },
  },
  {
    name: 'delete_file',
    description: 'Delete a file. Use only when explicitly asked.',
    input_schema: {
      type: 'object',
      properties: { filename: { type: 'string', description: 'File to delete' } },
      required: ['filename'],
    },
  },
  {
    name: 'move_file',
    description: 'Move a file to a different location.',
    input_schema: {
      type: 'object',
      properties: {
        source: { type: 'string', description: 'Current path' },
        destination: { type: 'string', description: 'New path' },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'copy_file',
    description: 'Copy a file to a new location.',
    input_schema: {
      type: 'object',
      properties: {
        source: { type: 'string', description: 'Source path' },
        destination: { type: 'string', description: 'Destination path' },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'rename_file',
    description: 'Rename a file.',
    input_schema: {
      type: 'object',
      properties: {
        old_name: { type: 'string', description: 'Current name' },
        new_name: { type: 'string', description: 'New name' },
      },
      required: ['old_name', 'new_name'],
    },
  },
  {
    name: 'create_folder',
    description: 'Create a new folder/directory.',
    input_schema: {
      type: 'object',
      properties: { path: { type: 'string', description: 'Folder path to create' } },
      required: ['path'],
    },
  },
  {
    name: 'list_folders',
    description: 'List folders/directories.',
    input_schema: {
      type: 'object',
      properties: { folder: { type: 'string', description: 'Parent folder' } },
      required: [],
    },
  },
  {
    name: 'zip_files',
    description: 'Compress files into a ZIP archive.',
    input_schema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: 'File paths to compress' },
        output_name: { type: 'string', description: 'Output ZIP name' },
      },
      required: ['files'],
    },
  },
  {
    name: 'unzip_files',
    description: 'Extract files from a ZIP archive.',
    input_schema: {
      type: 'object',
      properties: {
        zip_file: { type: 'string', description: 'ZIP file to extract' },
        destination: { type: 'string', description: 'Extract destination folder' },
      },
      required: ['zip_file'],
    },
  },
  {
    name: 'file_exists',
    description: 'Check if a file or folder exists. Returns true/false.',
    input_schema: {
      type: 'object',
      properties: { path: { type: 'string', description: 'Path to check' } },
      required: ['path'],
    },
  },
  {
    name: 'get_project_tree',
    description: 'Get the full directory tree of all files and folders.',
    input_schema: {
      type: 'object',
      properties: {
        folder: { type: 'string', description: 'Root folder (optional)' },
        max_depth: { type: 'integer', description: 'Max recursion depth (default 10)' },
      },
      required: [],
    },
  },
  {
    name: 'write_file',
    description: 'Write content to a file (upsert — creates or overwrites).',
    input_schema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'File name or path' },
        content: { type: 'string', description: 'Content to write' },
        folder: { type: 'string', description: 'Folder path (optional)' },
      },
      required: ['filename', 'content'],
    },
  },
];

// ═══════════════════════════════════════════════════════════════════
// FORMAT CONVERTERS
// ═══════════════════════════════════════════════════════════════════

/**
 * Convert Anthropic tool format to OpenAI tool format
 * Anthropic: { name, description, input_schema }
 * OpenAI:    { type: "function", function: { name, description, parameters } }
 */
export function getToolsForOpenAI(tools) {
  return tools.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    },
  }));
}

// ═══════════════════════════════════════════════════════════════════
// TOOL EXECUTION — Calls backend API
// ═══════════════════════════════════════════════════════════════════

/**
 * Execute a tool call via backend POST /api/agents/tools/execute
 * Includes permission check via agent-intelligence-service.js
 */
export async function executeToolCall(toolName, toolInput, userId, agentId) {
  try {
    // ⚡ ENFORCED MODE CHECK — block tools not allowed in current mode
    try {
      const { checkToolPermission } = await import('./agent-intelligence-service.js');
      const permission = await checkToolPermission(toolName, userId);
      if (!permission.allowed) {
        console.log(`[tool-exec] BLOCKED: ${toolName} — ${permission.reason}`);
        return { success: false, error: permission.reason };
      }
    } catch (permErr) {
      // If permission check fails, allow execution (fail-open for resilience)
      console.warn('[tool-exec] Permission check failed, allowing:', permErr.message);
    }

    console.log(`[tool-exec] Calling backend: ${toolName}`);
    const response = await fetch(
      `${BACKEND_API_URL}/api/agents/tools/execute`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: toolName,
          params: { ...toolInput, userId, agentId },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[tool-exec] Backend error ${response.status}:`, errorText);
      return {
        success: false,
        error: `Backend error: ${response.status}`,
      };
    }

    const result = await response.json();

    if (result.success) {
      console.log(`[tool-exec] ${toolName} succeeded`);
      return { success: true, data: result.data };
    }

    return {
      success: false,
      error: result.error || 'Tool execution failed',
    };
  } catch (error) {
    console.error(`[tool-exec] ${toolName} failed:`, error);
    return { success: false, error: error?.message || String(error) };
  }
}

// Tool count summary
const TOOL_CATEGORIES = {
  'General/Utility': [
    'web_search',
    'fetch_url',
    'get_current_time',
    'calculate',
    'get_weather',
  ],
  'File & Folder': [
    'create_file',
    'read_file',
    'modify_file',
    'delete_file',
    'list_files',
    'create_folder',
    'list_folders',
    'move_file',
    'copy_file',
    'rename_file',
    'zip_files',
    'unzip_files',
  ],
  'Document/Text': [
    'parse_pdf',
    'parse_docx',
    'parse_csv',
    'parse_markdown',
    'extract_text',
  ],
  Image: [
    'analyze_image',
    'view_image',
    'edit_image',
    'resize_image',
    'crop_image',
    'convert_image',
    'ocr_image',
    'generate_image',
  ],
  Video: [
    'analyze_video',
    'generate_video',
    'trim_video',
    'extract_frames',
    'convert_video',
  ],
  Audio: ['analyze_audio', 'transcribe_audio', 'convert_audio'],
  'Code/Project': [
    'analyze_code',
    'format_code',
    'lint_code',
    'parse_ast',
    'refactor_code',
    'generate_code',
    'run_code',
    'test_code',
  ],
  'Search/Memory': [
    'embed_content',
    'semantic_search',
    'store_vectors',
    'cache_set',
    'cache_get',
    'save_memory',
    'load_memory',
  ],
  'Storage/Cloud': ['upload_object', 'download_object', 'delete_object'],
  Security: ['run_in_sandbox', 'validate_permissions'],
};

/**
 * Web Search using SerpAPI (Google results) with DuckDuckGo fallback
 */
export async function webSearch(query, numResults = 5) {
  const serpApiKey = process.env.SERPAPI_API_KEY;

  // Try SerpAPI first (real Google results)
  if (serpApiKey) {
    try {
      const encodedQuery = encodeURIComponent(query);
      const response = await fetch(
        `https://serpapi.com/search.json?q=${encodedQuery}&api_key=${serpApiKey}&num=${numResults}&engine=google`
      );

      if (response.ok) {
        const data = await response.json();
        const results = [];

        // Answer box / featured snippet
        if (data.answer_box) {
          const ab = data.answer_box;
          results.push({
            title: ab.title || 'Answer',
            snippet: ab.answer || ab.snippet || ab.result || '',
            url: ab.link || '',
            source: 'Google (Featured)',
          });
        }

        // Knowledge graph
        if (data.knowledge_graph) {
          const kg = data.knowledge_graph;
          results.push({
            title: kg.title || 'Knowledge',
            snippet: kg.description || kg.snippet || '',
            url: kg.source?.link || kg.website || '',
            source: kg.source?.name || 'Google Knowledge Graph',
          });
        }

        // Organic results — the main search results
        if (data.organic_results && data.organic_results.length > 0) {
          for (const r of data.organic_results.slice(0, numResults)) {
            results.push({
              title: r.title || '',
              snippet: r.snippet || '',
              url: r.link || '',
              source: r.source || r.displayed_link || 'Google',
              date: r.date || undefined,
            });
          }
        }

        // Related questions (People Also Ask)
        if (data.related_questions && data.related_questions.length > 0 && results.length < numResults) {
          for (const rq of data.related_questions.slice(0, 2)) {
            results.push({
              title: rq.question || '',
              snippet: rq.snippet || '',
              url: rq.link || '',
              source: 'People Also Ask',
            });
          }
        }

        if (results.length > 0) {
          console.log(`[web_search] SerpAPI returned ${results.length} results for "${query}"`);
          return {
            success: true,
            query,
            results: results.slice(0, numResults),
            totalResults: results.length,
            engine: 'google',
          };
        }
      } else {
        console.warn(`[web_search] SerpAPI returned ${response.status}, falling back to DuckDuckGo`);
      }
    } catch (serpError) {
      console.warn('[web_search] SerpAPI error, falling back to DuckDuckGo:', serpError.message);
    }
  }

  // Fallback: DuckDuckGo Instant Answer API
  try {
    const encodedQuery = encodeURIComponent(query);
    const response = await fetch(
      `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_html=1&skip_disambig=1`
    );

    if (!response.ok) {
      throw new Error(`Search failed: ${response.status}`);
    }

    const data = await response.json();
    const results = [];

    // Abstract (main answer)
    if (data.Abstract) {
      results.push({
        title: data.Heading || 'Summary',
        snippet: data.Abstract,
        url: data.AbstractURL || '',
        source: data.AbstractSource || 'DuckDuckGo',
      });
    }

    // Related topics
    if (data.RelatedTopics && data.RelatedTopics.length > 0) {
      for (const topic of data.RelatedTopics.slice(
        0,
        numResults - results.length
      )) {
        if (topic.Text) {
          results.push({
            title: topic.Text.split(' - ')[0] || 'Related',
            snippet: topic.Text,
            url: topic.FirstURL || '',
            source: 'DuckDuckGo',
          });
        }
      }
    }

    if (results.length === 0) {
      return {
        success: true,
        query,
        results: [],
        message: `No instant results found for "${query}". The agent should try rephrasing or provide general knowledge.`,
        engine: 'duckduckgo',
      };
    }

    return {
      success: true,
      query,
      results: results.slice(0, numResults),
      totalResults: results.length,
      engine: 'duckduckgo',
    };
  } catch (error) {
    console.error('Web search error:', error);
    return {
      success: false,
      query,
      error: error.message,
      results: [],
    };
  }
}

/**
 * Fetch URL and extract main content
 */
export async function fetchUrl(url) {
  try {
    // Validate URL
    const parsedUrl = new URL(url);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Only HTTP/HTTPS URLs are supported');
    }

    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; OnelastAI/1.0; +https://onelastai.co)',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status}`);
    }

    const html = await response.text();

    // Parse HTML and extract content
    const dom = new JSDOM(html);
    const document = dom.window.document;

    // Remove unwanted elements
    const unwantedSelectors = [
      'script',
      'style',
      'nav',
      'header',
      'footer',
      'aside',
      '.advertisement',
      '.ads',
      '.sidebar',
      '.navigation',
      '[role="navigation"]',
      '[role="banner"]',
      '[role="complementary"]',
    ];
    unwantedSelectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el) => el.remove());
    });

    // Extract title
    const title = document.querySelector('title')?.textContent?.trim() || '';

    // Extract meta description
    const metaDesc =
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content') || '';

    // Try to find main content
    let mainContent = '';
    const contentSelectors = [
      'article',
      'main',
      '[role="main"]',
      '.content',
      '.post-content',
      '.article-body',
      '.entry-content',
      '#content',
      '.main-content',
    ];

    for (const selector of contentSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        mainContent = element.textContent || '';
        break;
      }
    }

    // Fallback to body if no main content found
    if (!mainContent) {
      mainContent = document.body?.textContent || '';
    }

    // Clean up the content
    mainContent = mainContent
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim()
      .slice(0, 8000); // Limit content length

    return {
      success: true,
      url,
      title,
      description: metaDesc,
      content: mainContent,
      contentLength: mainContent.length,
    };
  } catch (error) {
    console.error('URL fetch error:', error);
    return {
      success: false,
      url,
      error: error.message,
    };
  }
}

/**
 * Get weather data from OpenWeatherMap
 */
export async function getWeather(location, units = 'metric', forecast = false) {
  const apiKey = process.env.OPENWEATHERMAP_API_KEY;
  if (!apiKey) {
    return { success: false, error: 'OpenWeatherMap API key not configured' };
  }

  const unitLabel = units === 'imperial' ? '°F' : units === 'metric' ? '°C' : 'K';
  const speedLabel = units === 'imperial' ? 'mph' : 'm/s';

  try {
    // Current weather
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&units=${units}&appid=${apiKey}`;
    const currentRes = await fetch(currentUrl, { signal: AbortSignal.timeout(10000) });
    
    if (!currentRes.ok) {
      const errData = await currentRes.json().catch(() => ({}));
      throw new Error(errData.message || `Weather API returned ${currentRes.status}`);
    }

    const current = await currentRes.json();
    const result = {
      success: true,
      location: `${current.name}, ${current.sys?.country || ''}`,
      coordinates: { lat: current.coord?.lat, lon: current.coord?.lon },
      current: {
        temperature: `${Math.round(current.main.temp)}${unitLabel}`,
        feels_like: `${Math.round(current.main.feels_like)}${unitLabel}`,
        temp_min: `${Math.round(current.main.temp_min)}${unitLabel}`,
        temp_max: `${Math.round(current.main.temp_max)}${unitLabel}`,
        humidity: `${current.main.humidity}%`,
        pressure: `${current.main.pressure} hPa`,
        condition: current.weather?.[0]?.main || 'Unknown',
        description: current.weather?.[0]?.description || '',
        icon: current.weather?.[0]?.icon ? `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png` : null,
        wind: {
          speed: `${current.wind?.speed || 0} ${speedLabel}`,
          direction: current.wind?.deg ? `${current.wind.deg}°` : 'N/A',
        },
        visibility: current.visibility ? `${(current.visibility / 1000).toFixed(1)} km` : 'N/A',
        clouds: `${current.clouds?.all || 0}%`,
        sunrise: current.sys?.sunrise ? new Date(current.sys.sunrise * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : null,
        sunset: current.sys?.sunset ? new Date(current.sys.sunset * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : null,
      },
    };

    // Optional 5-day forecast
    if (forecast) {
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(location)}&units=${units}&appid=${apiKey}`;
      const forecastRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(10000) });
      
      if (forecastRes.ok) {
        const forecastData = await forecastRes.json();
        // Group by day and take one reading per day (noon)
        const dailyMap = {};
        for (const item of forecastData.list || []) {
          const date = item.dt_txt?.split(' ')[0];
          const hour = item.dt_txt?.split(' ')[1];
          if (!date) continue;
          // Prefer noon reading, or first available
          if (!dailyMap[date] || hour === '12:00:00') {
            dailyMap[date] = {
              date,
              temperature: `${Math.round(item.main.temp)}${unitLabel}`,
              temp_min: `${Math.round(item.main.temp_min)}${unitLabel}`,
              temp_max: `${Math.round(item.main.temp_max)}${unitLabel}`,
              humidity: `${item.main.humidity}%`,
              condition: item.weather?.[0]?.main || 'Unknown',
              description: item.weather?.[0]?.description || '',
              wind_speed: `${item.wind?.speed || 0} ${speedLabel}`,
            };
          }
        }
        result.forecast = Object.values(dailyMap).slice(0, 5);
      }
    }

    console.log(`[get_weather] Weather for ${result.location}: ${result.current.temperature}, ${result.current.description}`);
    return result;
  } catch (error) {
    console.error('[get_weather] Error:', error.message);
    return {
      success: false,
      location,
      error: error.message,
    };
  }
}

/**
 * Get current time with timezone support
 */
export function getCurrentTime(timezone = 'UTC') {
  try {
    const now = new Date();
    const options = {
      timeZone: timezone,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    };

    const formatter = new Intl.DateTimeFormat('en-US', options);
    const formatted = formatter.format(now);

    return {
      success: true,
      timezone,
      formatted,
      iso: now.toISOString(),
      unix: Math.floor(now.getTime() / 1000),
    };
  } catch (_error) {
    return {
      success: false,
      error: `Invalid timezone: ${timezone}`,
      formatted: new Date().toISOString(),
    };
  }
}

/**
 * Safe mathematical expression evaluator
 */
export function calculate(expression) {
  try {
    // Strict whitelist tokenizer — rejects any character not in the allowed set
    let remaining = expression.replace(/\s+/g, '');
    const tokens = [];

    while (remaining.length > 0) {
      // Number (including decimals and scientific notation like 1.5e10)
      let m = remaining.match(/^(\d+\.?\d*(?:e[+-]?\d+)?)/i);
      if (m) { tokens.push(m[0]); remaining = remaining.slice(m[0].length); continue; }

      // Operator, paren, comma, percent, caret
      m = remaining.match(/^([+\-*/().%^,])/);
      if (m) { tokens.push(m[0]); remaining = remaining.slice(1); continue; }

      // Known math function names
      m = remaining.match(/^(sqrt|sin|cos|tan|log|ln|exp|abs|floor|ceil|round|pow|min|max|pi)/i);
      if (m) { tokens.push(m[0]); remaining = remaining.slice(m[0].length); continue; }

      // Standalone 'e' for Euler's number (not followed by alpha)
      if (/^e(?![a-z])/i.test(remaining)) {
        tokens.push('e'); remaining = remaining.slice(1); continue;
      }

      throw new Error(`Invalid character in expression: "${remaining[0]}"`);
    }

    if (tokens.length === 0) throw new Error('Empty expression');

    // Rebuild from validated tokens and replace with Math.* equivalents
    const prepared = tokens.join('')
      .replace(/\^/g, '**')
      .replace(/sqrt\(/gi, 'Math.sqrt(')
      .replace(/sin\(/gi, 'Math.sin(')
      .replace(/cos\(/gi, 'Math.cos(')
      .replace(/tan\(/gi, 'Math.tan(')
      .replace(/log\(/gi, 'Math.log10(')
      .replace(/ln\(/gi, 'Math.log(')
      .replace(/exp\(/gi, 'Math.exp(')
      .replace(/abs\(/gi, 'Math.abs(')
      .replace(/floor\(/gi, 'Math.floor(')
      .replace(/ceil\(/gi, 'Math.ceil(')
      .replace(/round\(/gi, 'Math.round(')
      .replace(/pow\(/gi, 'Math.pow(')
      .replace(/min\(/gi, 'Math.min(')
      .replace(/max\(/gi, 'Math.max(')
      .replace(/\bpi\b/gi, 'Math.PI')
      .replace(/\be\b/gi, 'Math.E');

    // eslint-disable-next-line no-new-func
    const result = new Function(`"use strict"; return (${prepared})`)();

    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('Result is not a valid number');
    }

    return {
      success: true,
      expression,
      result,
      formatted: result.toLocaleString('en-US', { maximumFractionDigits: 10 }),
    };
  } catch (error) {
    return {
      success: false,
      expression,
      error: `Could not evaluate: ${error.message}`,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// FILE OPERATIONS - Database + S3 Hybrid Storage
// Text files < 1MB → Database
// Binary files & large files → S3
// ═══════════════════════════════════════════════════════════════════

// Helper to determine MIME type from filename
function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  const mimeTypes = {
    '.txt': 'text/plain',
    '.md': 'text/markdown',
    '.json': 'application/json',
    '.js': 'application/javascript',
    '.ts': 'application/typescript',
    '.py': 'text/x-python',
    '.html': 'text/html',
    '.css': 'text/css',
    '.csv': 'text/csv',
    '.xml': 'application/xml',
    '.yaml': 'text/yaml',
    '.yml': 'text/yaml',
    '.sh': 'application/x-sh',
    '.sql': 'application/sql',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.pdf': 'application/pdf',
    '.zip': 'application/zip',
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

// Sanitize folder path
function sanitizePath(folder) {
  if (!folder || folder === '/') return '/';
  // Remove leading/trailing slashes and normalize
  return '/' + folder.replace(/^\/+|\/+$/g, '').replace(/\.\.+/g, '');
}

/**
 * Create a new file with content - HYBRID STORAGE (Database + S3)
 * - Text files < 1MB → Database
 * - Binary files (images, videos, etc.) → S3
 * - Large files > 1MB → S3
 */
export async function createFile(
  filename,
  content,
  folder = '',
  userId = 'default',
  agentId = null
) {
  try {
    const sanitizedFilename = path.basename(filename);
    const sanitizedFolder = sanitizePath(folder);
    const filePath =
      sanitizedFolder === '/'
        ? `/${sanitizedFilename}`
        : `${sanitizedFolder}/${sanitizedFilename}`;
    const mimeType = getMimeType(sanitizedFilename);

    // Check if file already exists
    const existingFile = await AgentFile.findOne({
      userId,
      path: filePath,
      isDeleted: false,
    });

    if (existingFile) {
      return {
        success: false,
        error: `File already exists: ${sanitizedFilename}. Use modify_file to update it.`,
        filename: sanitizedFilename,
      };
    }

    // Determine storage type
    const isBinary = isBinaryFile(sanitizedFilename);
    const contentBuffer =
      typeof content === 'string' ? Buffer.from(content, 'utf-8') : content;
    const size = contentBuffer.length;
    const useS3 = isBinary || size > MAX_DATABASE_SIZE;

    let storageType = 'database';
    let s3Key = null;
    let s3Url = null;
    let storedContent = null;

    if (useS3) {
      // Upload to S3
      s3Key = `agent-files/${userId}/${agentId}${filePath}`;
      const s3Result = await uploadToS3(s3Key, contentBuffer, mimeType);

      if (!s3Result.success) {
        // Fallback to database if S3 fails
        console.warn(
          `[AgentFiles] S3 upload failed, falling back to database: ${s3Result.error}`
        );
        storageType = 'database';
        storedContent = isBinary ? contentBuffer.toString('base64') : content;
      } else {
        storageType = 's3';
        s3Url = s3Result.url;
        console.log(`[AgentFiles] Stored in S3: ${s3Key}`);
      }
    } else {
      // Store in database (PostgreSQL)
      storedContent = content;
    }

    // Create file document
    const newFile = new AgentFile({
      userId,
      agentId,
      filename: sanitizedFilename,
      originalName: sanitizedFilename,
      folder: sanitizedFolder,
      path: filePath,
      mimeType,
      size,
      storageType,
      content: storedContent,
      s3Key,
      s3Bucket: useS3 && storageType === 's3' ? S3_BUCKET : null,
      s3Url,
    });

    await newFile.save();

    console.log(
      `[AgentFiles] Created file: ${filePath} for user ${userId} (${size} bytes, ${storageType})`
    );

    return {
      success: true,
      filename: sanitizedFilename,
      folder: sanitizedFolder,
      path: filePath,
      size,
      message: `File created successfully: ${sanitizedFilename}`,
      downloadUrl: `/api/agents/files/download?path=${encodeURIComponent(filePath)}&userId=${userId}`,
      storedIn: storageType,
      s3Url: s3Url || undefined,
    };
  } catch (error) {
    console.error('[AgentFiles] Create error:', error);
    return {
      success: false,
      filename,
      error: error.message,
    };
  }
}

/**
 * Read file contents - FROM DATABASE
 */
export async function readFile(filename, userId = 'default') {
  try {
    // Handle both filename and full path
    const searchPath = filename.startsWith('/') ? filename : `/${filename}`;

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: searchPath }, { filename }],
      isDeleted: false,
    });

    if (!file) {
      return {
        success: false,
        filename,
        error: `File not found: ${filename}`,
      };
    }

    // Get content based on storage type
    let content = file.content;

    if (file.storageType === 's3' && file.s3Key) {
      // Download from S3
      const s3Result = await downloadFromS3(file.s3Key);
      if (s3Result.success) {
        // For text files, convert to string
        const isBinary = isBinaryFile(file.filename);
        content = isBinary
          ? s3Result.content.toString('base64')
          : s3Result.content.toString('utf-8');
      } else {
        return {
          success: false,
          filename,
          error: `Failed to download from S3: ${s3Result.error}`,
        };
      }
    }

    return {
      success: true,
      filename: file.filename,
      path: file.path,
      content,
      size: file.size,
      mimeType: file.mimeType,
      modified: file.updatedAt.toISOString(),
      created: file.createdAt.toISOString(),
      storageType: file.storageType,
      s3Url: file.s3Url || undefined,
    };
  } catch (error) {
    console.error('[AgentFiles] Read error:', error);
    return {
      success: false,
      filename,
      error: error.message,
    };
  }
}

/**
 * Modify an existing file - IN DATABASE
 */
export async function modifyFile(
  filename,
  content,
  mode = 'replace',
  userId = 'default',
  find = null,
  line = null
) {
  try {
    const searchPath = filename.startsWith('/') ? filename : `/${filename}`;

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: searchPath }, { filename }],
      isDeleted: false,
    });

    if (!file) {
      return {
        success: false,
        filename,
        error: `File not found: ${filename}. Use create_file to create it first.`,
      };
    }

    const oldContent = file.content || '';

    // Update content based on mode
    if (mode === 'append') {
      file.content = oldContent + content;
    } else if (mode === 'find_replace') {
      if (!find) {
        return {
          success: false,
          filename,
          error: 'find_replace mode requires the "find" parameter with text to search for.',
        };
      }
      if (!oldContent.includes(find)) {
        return {
          success: false,
          filename,
          error: `Text not found in file: "${find.substring(0, 100)}${find.length > 100 ? '...' : ''}"`,
        };
      }
      file.content = oldContent.replace(find, content);
    } else if (mode === 'insert_at_line') {
      const lineNum = parseInt(line, 10);
      if (!lineNum || lineNum < 1) {
        return {
          success: false,
          filename,
          error: 'insert_at_line mode requires "line" parameter (1-based line number).',
        };
      }
      const lines = oldContent.split('\n');
      const insertIdx = Math.min(lineNum - 1, lines.length);
      lines.splice(insertIdx, 0, content);
      file.content = lines.join('\n');
    } else {
      // Default: replace entire content
      file.content = content;
    }

    file.size = Buffer.byteLength(file.content, 'utf-8');
    file.updatedAt = new Date();

    await file.save();

    console.log(
      `[AgentFiles] Modified file: ${file.path} (${mode}, ${file.size} bytes)`
    );

    return {
      success: true,
      filename: file.filename,
      path: file.path,
      mode,
      size: file.size,
      message: `File modified (${mode}): ${file.filename}`,
    };
  } catch (error) {
    console.error('[AgentFiles] Modify error:', error);
    return {
      success: false,
      filename,
      error: error.message,
    };
  }
}

/**
 * List files in a directory - FROM DATABASE
 */
export async function listFiles(folder = '', userId = 'default') {
  try {
    const sanitizedFolder = sanitizePath(folder);

    // Find all files for user in this folder (not recursive)
    const files = await AgentFile.find({
      userId,
      folder: sanitizedFolder,
      isDeleted: false,
    }).sort({ filename: 1 });

    // Get unique subfolders
    const allFiles = await AgentFile.find({
      userId,
      isDeleted: false,
      folder: { $regex: `^${sanitizedFolder}`, $ne: sanitizedFolder },
    });

    const subfolders = new Set();
    allFiles.forEach((f) => {
      const relativePath = f.folder
        .replace(sanitizedFolder, '')
        .replace(/^\//, '');
      const firstFolder = relativePath.split('/')[0];
      if (firstFolder) subfolders.add(firstFolder);
    });

    const result = [
      ...Array.from(subfolders).map((name) => ({
        name,
        type: 'folder',
        size: null,
        modified: null,
      })),
      ...files.map((f) => ({
        name: f.filename,
        type: 'file',
        size: f.size,
        mimeType: f.mimeType,
        modified: f.updatedAt.toISOString(),
        version: f.version,
        path: f.path,
      })),
    ];

    return {
      success: true,
      folder: sanitizedFolder,
      files: result,
      totalFiles: files.length,
      totalFolders: subfolders.size,
      storage: 'database',
    };
  } catch (error) {
    console.error('[AgentFiles] List error:', error);
    return {
      success: false,
      folder: folder || '/',
      error: error.message,
    };
  }
}

/**
 * Check if a file or folder exists - NO ERROR, just true/false
 */
export async function fileExists(path, userId = 'default') {
  try {
    const searchPath = path.startsWith('/') ? path : `/${path}`;
    const filename = path.split('/').pop();

    // Check as file
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: searchPath }, { filename }],
      isDeleted: false,
    });

    if (file) {
      return {
        success: true,
        exists: true,
        type: 'file',
        path: file.path,
        filename: file.filename,
        size: file.size,
      };
    }

    // Check as folder (any files with this folder prefix)
    const folderFiles = await AgentFile.findOne({
      userId,
      folder: { $regex: `^${searchPath}` },
      isDeleted: false,
    });

    if (folderFiles) {
      return {
        success: true,
        exists: true,
        type: 'folder',
        path: searchPath,
      };
    }

    return {
      success: true,
      exists: false,
      path: searchPath,
    };
  } catch (error) {
    console.error('[AgentFiles] Exists check error:', error);
    return {
      success: true,
      exists: false,
      path,
      error: error.message,
    };
  }
}

/**
 * Get full project tree - recursive directory listing
 */
export async function getProjectTree(folder = '', userId = 'default', maxDepth = 10) {
  try {
    const sanitizedFolder = sanitizePath(folder);

    // Get ALL files for this user
    const allFiles = await AgentFile.find({
      userId,
      isDeleted: false,
      ...(sanitizedFolder && sanitizedFolder !== '/'
        ? { folder: { $regex: `^${sanitizedFolder}` } }
        : {}),
    }).sort({ path: 1 });

    // Build tree structure
    const tree = {};
    let totalFiles = 0;
    let totalSize = 0;

    for (const file of allFiles) {
      const parts = file.path.split('/').filter(Boolean);
      let current = tree;

      // Build nested structure
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const depth = i + 1;
        if (depth > maxDepth) break;

        if (i === parts.length - 1) {
          // Leaf file
          current[part] = {
            type: 'file',
            size: file.size,
            mimeType: file.mimeType,
            modified: file.updatedAt?.toISOString(),
          };
          totalFiles++;
          totalSize += file.size || 0;
        } else {
          // Directory
          if (!current[part] || current[part].type === 'file') {
            current[part] = { type: 'folder', children: {} };
          }
          current = current[part].children || current[part];
        }
      }
    }

    // Format tree as text for easy reading
    function formatTree(node, prefix = '', isLast = true) {
      let output = '';
      const entries = Object.entries(node).filter(([k]) => k !== 'type' && k !== 'children');
      entries.forEach(([name, info], i) => {
        const last = i === entries.length - 1;
        const connector = last ? '└── ' : '├── ';
        const nextPrefix = prefix + (last ? '    ' : '│   ');

        if (info.type === 'folder') {
          output += `${prefix}${connector}📁 ${name}/\n`;
          if (info.children) {
            output += formatTree(info.children, nextPrefix, last);
          }
        } else {
          const sizeStr = info.size ? ` (${info.size} bytes)` : '';
          output += `${prefix}${connector}📄 ${name}${sizeStr}\n`;
        }
      });
      return output;
    }

    const treeText = formatTree(tree);

    return {
      success: true,
      folder: sanitizedFolder || '/',
      tree: treeText || '(empty project)',
      totalFiles,
      totalSize,
      storage: 'database',
    };
  } catch (error) {
    console.error('[AgentFiles] Project tree error:', error);
    return {
      success: false,
      folder: folder || '/',
      error: error.message,
    };
  }
}

/**
 * Write file - UPSERT: create if not exists, overwrite if exists
 */
export async function writeFile(filename, content, folder = '', userId = 'default', agentId = null) {
  try {
    const sanitizedFolder = sanitizePath(folder);
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._\-\/]/g, '_');
    const filePath = `${sanitizedFolder}/${sanitizedFilename}`.replace(
      /\/+/g,
      '/'
    );

    // Check if file already exists
    const existing = await AgentFile.findOne({
      userId,
      $or: [{ path: filePath }, { filename: sanitizedFilename, folder: sanitizedFolder }],
      isDeleted: false,
    });

    if (existing) {
      // Overwrite existing file
      existing.content = content;
      existing.size = Buffer.byteLength(content, 'utf-8');
      existing.updatedAt = new Date();
      await existing.save();

      console.log(`[AgentFiles] write_file overwrite: ${existing.path} (${existing.size} bytes)`);

      return {
        success: true,
        filename: existing.filename,
        path: existing.path,
        size: existing.size,
        action: 'overwritten',
        message: `File overwritten: ${existing.filename}`,
        downloadUrl: `/api/agents/files/download?path=${encodeURIComponent(existing.path)}&userId=${userId}`,
      };
    }

    // Create new file — delegate to createFile
    return createFile(filename, content, folder, userId, agentId);
  } catch (error) {
    console.error('[AgentFiles] Write error:', error);
    return {
      success: false,
      filename,
      error: error.message,
    };
  }
}

/**
 * Delete a file - SOFT DELETE IN DATABASE + DELETE FROM S3
 */
export async function deleteFile(filename, userId = 'default') {
  try {
    const searchPath = filename.startsWith('/') ? filename : `/${filename}`;

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: searchPath }, { filename }],
      isDeleted: false,
    });

    if (!file) {
      return {
        success: false,
        filename,
        error: `File not found: ${filename}`,
      };
    }

    // Delete from S3 if stored there
    if (file.storageType === 's3' && file.s3Key) {
      const s3Result = await deleteFromS3(file.s3Key);
      if (!s3Result.success) {
        console.warn(
          `[AgentFiles] Failed to delete from S3: ${s3Result.error}`
        );
      }
    }

    // Soft delete in Database
    file.isDeleted = true;
    file.updatedAt = new Date();
    await file.save();

    console.log(
      `[AgentFiles] Deleted file: ${file.path} (was in ${file.storageType})`
    );

    return {
      success: true,
      filename: file.filename,
      path: file.path,
      message: `File deleted successfully: ${file.filename}`,
    };
  } catch (error) {
    console.error('[AgentFiles] Delete error:', error);
    if (error.code === 'ENOENT') {
      return {
        success: false,
        filename,
        error: `File not found: ${filename}`,
      };
    }
    return {
      success: false,
      filename,
      error: error.message,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// IMAGE & VIDEO GENERATION
// ═══════════════════════════════════════════════════════════════════

// Style → DALL-E 3 prompt modifiers + vivid/natural setting
const DALLE_STYLE_MAP = {
  realistic:     { dalleStyle: 'natural',  modifier: '' },
  artistic:      { dalleStyle: 'vivid',    modifier: ', artistic painting, creative expression, vibrant colors' },
  anime:         { dalleStyle: 'vivid',    modifier: ', anime style, manga art, Japanese animation, cel-shaded' },
  'oil-painting':{ dalleStyle: 'natural',  modifier: ', oil painting, classical art, textured brushstrokes, rich colors' },
  watercolor:    { dalleStyle: 'vivid',    modifier: ', watercolor painting, soft colors, flowing edges, delicate' },
  'digital-art': { dalleStyle: 'vivid',    modifier: ', digital art, modern illustration, clean lines, vibrant' },
  '3d-render':   { dalleStyle: 'vivid',    modifier: ', 3D render, octane render, detailed lighting, photorealistic CGI' },
  'pixel-art':   { dalleStyle: 'vivid',    modifier: ', pixel art, retro 8-bit style, nostalgic gaming aesthetic' },
};

// Map arbitrary width×height to DALL-E 3 supported sizes
function mapToDalleSize(width, height) {
  const ratio = width / height;
  if (ratio > 1.3) return '1792x1024';      // Landscape
  if (ratio < 0.77) return '1024x1792';      // Portrait
  return '1024x1024';                         // Square (default)
}

/**
 * Generate an AI image using OpenAI DALL-E 3
 * Direct backend call — no frontend proxy, no base64, URL-based flow.
 */
export async function generateImage(
  prompt,
  style = 'realistic',
  width = 1024,
  height = 1024,
  userId = 'default'
) {
  try {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_API_KEY) {
      return {
        success: false,
        prompt,
        error: 'Image generation service not configured (missing OpenAI API key)',
      };
    }

    // Map style to DALL-E 3 parameters
    const styleConfig = DALLE_STYLE_MAP[style] || DALLE_STYLE_MAP.realistic;
    const enhancedPrompt = `${prompt}${styleConfig.modifier}`;
    const dalleSize = mapToDalleSize(width, height);

    console.log(`[ImageGen] DALL-E 3: "${prompt.substring(0, 60)}..." style=${style} size=${dalleSize}`);

    // 1. Call OpenAI DALL-E 3 directly — returns a temporary URL (no base64)
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: enhancedPrompt,
        n: 1,
        size: dalleSize,
        quality: 'standard',
        style: styleConfig.dalleStyle,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `DALL-E 3 request failed: ${response.status}`);
    }

    const data = await response.json();
    const tempUrl = data.data?.[0]?.url;
    const revisedPrompt = data.data?.[0]?.revised_prompt;

    if (!tempUrl) {
      throw new Error('DALL-E 3 returned no image URL');
    }

    // 2. Download the image from OpenAI's temporary URL
    const imageResponse = await fetch(tempUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to download generated image: ${imageResponse.status}`);
    }
    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());

    // 3. Upload to S3 for permanent storage
    const filename = `generated-image-${Date.now()}.png`;
    const saveResult = await createFile(
      filename,
      imageBuffer,
      '/images',
      userId,
      'image-generator'
    );

    if (saveResult.success) {
      return {
        success: true,
        prompt,
        revisedPrompt,
        style,
        dimensions: dalleSize.replace('x', '×'),
        url: saveResult.s3Url || saveResult.downloadUrl,
        s3Url: saveResult.s3Url,
        filename: saveResult.filename,
        path: saveResult.path,
        downloadUrl: saveResult.downloadUrl,
        message: 'Image generated and saved successfully! You can view or download it.',
      };
    }

    // S3 failed — return the temporary OpenAI URL as fallback (expires in ~1 hour)
    console.warn('[ImageGen] S3 upload failed, returning temporary DALL-E URL:', saveResult.error);
    return {
      success: true,
      prompt,
      revisedPrompt,
      style,
      dimensions: dalleSize.replace('x', '×'),
      url: tempUrl,
      downloadUrl: tempUrl,
      warning: 'Image saved to temporary storage. Link may expire — download it soon.',
      message: 'Image generated successfully! Note: using temporary link, download recommended.',
    };
  } catch (error) {
    console.error('[ImageGen] Error:', error);
    return {
      success: false,
      prompt,
      error: error.message || 'Failed to generate image',
    };
  }
}

/**
 * Generate a short AI video using Replicate
 */
export async function generateVideo(prompt, duration = 4, userId = 'default') {
  try {
    const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN;

    if (!REPLICATE_API_TOKEN) {
      return {
        success: false,
        prompt,
        error: 'Video generation service not configured',
      };
    }

    // Use Replicate's video generation model (Stable Video Diffusion or similar)
    const response = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Token ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // Using animate-diff or similar video model
        version:
          'a4a8bafd6089e1716b06057c42b19378250d008b80fe87caa5cd36d40c1eda90', // AnimateDiff-Lightning
        input: {
          prompt,
          num_frames: Math.min(duration * 8, 32), // ~8 fps, max 32 frames
          guidance_scale: 7.5,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Video generation request failed');
    }

    const prediction = await response.json();

    // Poll for completion (video generation takes time)
    let result = prediction;
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes max wait

    while (
      result.status !== 'succeeded' &&
      result.status !== 'failed' &&
      attempts < maxAttempts
    ) {
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds

      const pollResponse = await fetch(
        `https://api.replicate.com/v1/predictions/${result.id}`,
        {
          headers: { Authorization: `Token ${REPLICATE_API_TOKEN}` },
        }
      );
      result = await pollResponse.json();
      attempts++;
    }

    if (result.status === 'failed') {
      throw new Error(result.error || 'Video generation failed');
    }

    if (result.status !== 'succeeded') {
      return {
        success: true,
        prompt,
        status: 'processing',
        predictionId: result.id,
        message:
          'Video is being generated. This may take a few minutes. Check back soon!',
        checkUrl: `https://api.replicate.com/v1/predictions/${result.id}`,
      };
    }

    // Video completed - save to workspace
    const videoUrl = result.output;
    if (videoUrl) {
      try {
        const videoResponse = await fetch(videoUrl);
        const videoBuffer = Buffer.from(await videoResponse.arrayBuffer());
        const filename = `generated-video-${Date.now()}.mp4`;

        // Use createFile to properly store in Database/S3
        const saveResult = await createFile(
          filename,
          videoBuffer,
          '/videos',
          userId,
          'video-generator'
        );

        if (saveResult.success) {
          return {
            success: true,
            prompt,
            duration: `~${duration}s`,
            videoUrl,
            filename: saveResult.filename,
            path: saveResult.path,
            downloadUrl: saveResult.downloadUrl,
            s3Url: saveResult.s3Url,
            message:
              'Video generated and saved successfully! You can view or download it.',
          };
        } else {
          // Return URL even if save fails
          return {
            success: true,
            prompt,
            videoUrl,
            warning: 'Video generated but could not be saved to workspace',
            message:
              'Video generated! Click to view. (Note: Could not save to workspace)',
          };
        }
      } catch (saveError) {
        // Return URL even if save fails
        console.error('Failed to save video:', saveError);
        return {
          success: true,
          prompt,
          videoUrl,
          message: 'Video generated! Click to view.',
        };
      }
    }

    return {
      success: false,
      prompt,
      error: 'No video output received',
    };
  } catch (error) {
    console.error('Video generation error:', error);
    return {
      success: false,
      prompt,
      error: error.message || 'Failed to generate video',
    };
  }
}

/**
 * Convert an image to a different format
 */
export async function convertImage(
  imageUrl,
  format = 'png',
  quality = 90,
  userId = 'default'
) {
  try {
    let imageBuffer;

    // Handle base64 data URLs
    if (imageUrl.startsWith('data:image')) {
      const base64Data = imageUrl.split(',')[1];
      imageBuffer = Buffer.from(base64Data, 'base64');
    } else {
      // Download from URL
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      imageBuffer = Buffer.from(arrayBuffer);
    }

    // Use sharp for conversion if available, otherwise use the media service API
    const sharp = await import('sharp')
      .then((m) => m.default)
      .catch(() => null);

    let outputBuffer;
    let mimeType;

    if (sharp) {
      // Direct conversion with sharp
      const processor = sharp(imageBuffer);

      switch (format.toLowerCase()) {
        case 'jpeg':
        case 'jpg':
          outputBuffer = await processor.jpeg({ quality }).toBuffer();
          mimeType = 'image/jpeg';
          format = 'jpeg';
          break;
        case 'webp':
          outputBuffer = await processor.webp({ quality }).toBuffer();
          mimeType = 'image/webp';
          break;
        case 'png':
        default:
          outputBuffer = await processor.png().toBuffer();
          mimeType = 'image/png';
          format = 'png';
          break;
      }
    } else {
      // Fallback: just use the original buffer if sharp is not available
      outputBuffer = imageBuffer;
      mimeType = `image/${format}`;
    }

    // Save to user workspace using createFile
    const filename = `converted-image-${Date.now()}.${format}`;
    const saveResult = await createFile(
      filename,
      outputBuffer,
      '/images',
      userId,
      'image-converter'
    );

    if (saveResult.success) {
      return {
        success: true,
        format: format.toUpperCase(),
        filename: saveResult.filename,
        path: saveResult.path,
        downloadUrl: saveResult.downloadUrl,
        s3Url: saveResult.s3Url,
        url: saveResult.s3Url || saveResult.downloadUrl,
        message: `Image converted to ${format.toUpperCase()} and saved successfully!`,
      };
    } else {
      // Last resort: return base64 only if S3 save failed entirely
      const base64Image = outputBuffer.toString('base64');
      const dataUrl = `data:${mimeType};base64,${base64Image}`;
      return {
        success: true,
        format: format.toUpperCase(),
        url: dataUrl,
        warning: 'Image converted but could not be saved to workspace',
        message: `Image converted to ${format.toUpperCase()}! (Note: Could not save to workspace)`,
      };
    }
  } catch (error) {
    console.error('Image conversion error:', error);
    return {
      success: false,
      error: error.message || 'Failed to convert image',
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📁 EXTENDED FILE & FOLDER OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Create a folder
 */
export async function createFolder(folderPath, userId = 'default') {
  try {
    const sanitizedFolder = sanitizePath(folderPath);

    // Create a placeholder file to represent the folder
    const placeholderFile = new AgentFile({
      userId,
      filename: '.folder',
      folder: sanitizedFolder,
      path: `${sanitizedFolder}/.folder`,
      mimeType: 'application/x-directory',
      size: 0,
      storageType: 'database',
      content: '',
    });

    await placeholderFile.save();

    return {
      success: true,
      folder: sanitizedFolder,
      message: `Folder created: ${sanitizedFolder}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * List only folders
 */
export async function listFolders(parentFolder = '', userId = 'default') {
  try {
    const sanitizedFolder = sanitizePath(parentFolder);

    const files = await AgentFile.find({
      userId,
      isDeleted: false,
    });

    const folders = new Set();
    files.forEach((f) => {
      if (
        f.folder !== sanitizedFolder &&
        f.folder.startsWith(sanitizedFolder)
      ) {
        const relativePath = f.folder
          .replace(sanitizedFolder, '')
          .replace(/^\//, '');
        const firstFolder = relativePath.split('/')[0];
        if (firstFolder) folders.add(firstFolder);
      }
    });

    return {
      success: true,
      parentFolder: sanitizedFolder,
      folders: Array.from(folders).map((name) => ({ name, type: 'folder' })),
      totalFolders: folders.size,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Move a file
 */
export async function moveFile(source, destination, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      path: source,
      isDeleted: false,
    });
    if (!file) return { success: false, error: `File not found: ${source}` };

    const destFolder = path.dirname(destination);
    const destFilename = path.basename(destination);

    file.folder = sanitizePath(destFolder);
    file.filename = destFilename;
    file.path = destination;
    await file.save();

    return {
      success: true,
      source,
      destination,
      message: `File moved from ${source} to ${destination}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Copy a file
 */
export async function copyFile(source, destination, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      path: source,
      isDeleted: false,
    });
    if (!file) return { success: false, error: `File not found: ${source}` };

    const destFolder = path.dirname(destination);
    const destFilename = path.basename(destination);

    const newFile = new AgentFile({
      userId,
      agentId: file.agentId,
      filename: destFilename,
      originalName: destFilename,
      folder: sanitizePath(destFolder),
      path: destination,
      mimeType: file.mimeType,
      size: file.size,
      storageType: file.storageType,
      content: file.content,
    });

    await newFile.save();

    return {
      success: true,
      source,
      destination,
      message: `File copied from ${source} to ${destination}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Rename a file
 */
export async function renameFile(oldName, newName, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: oldName }, { filename: oldName }],
      isDeleted: false,
    });
    if (!file) return { success: false, error: `File not found: ${oldName}` };

    const newPath = file.path.replace(file.filename, newName);
    file.filename = newName;
    file.originalName = newName;
    file.path = newPath;
    file.mimeType = getMimeType(newName);
    await file.save();

    return {
      success: true,
      oldName,
      newName,
      message: `File renamed from ${oldName} to ${newName}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Zip files
 */
export async function zipFiles(
  filePaths,
  outputName = 'archive.zip',
  userId = 'default'
) {
  try {
    const archiver = await import('archiver')
      .then((m) => m.default)
      .catch(() => null);
    if (!archiver) {
      return { success: false, error: 'Archiver not available' };
    }

    const files = await AgentFile.find({
      userId,
      path: { $in: filePaths },
      isDeleted: false,
    });

    if (files.length === 0) {
      return { success: false, error: 'No files found to zip' };
    }

    // Create zip in memory
    const chunks = [];
    const archive = archiver('zip', { zlib: { level: 9 } });

    archive.on('data', (chunk) => chunks.push(chunk));

    for (const file of files) {
      archive.append(file.content, { name: file.filename });
    }

    await archive.finalize();
    const zipBuffer = Buffer.concat(chunks);

    // Upload ZIP to S3 for reliable storage
    const s3Key = `agent-files/${userId}/archives/${outputName}`;
    const uploadResult = await uploadToS3(s3Key, zipBuffer, 'application/zip');

    const zipFile = new AgentFile({
      userId,
      filename: outputName,
      folder: '/',
      path: `/${outputName}`,
      mimeType: 'application/zip',
      size: zipBuffer.length,
      s3Key,
      s3Url: uploadResult.success ? uploadResult.url : undefined,
    });

    await zipFile.save();

    return {
      success: true,
      filename: outputName,
      size: zipBuffer.length,
      filesIncluded: files.length,
      url: uploadResult.success ? uploadResult.url : undefined,
      message: `Created ${outputName} with ${files.length} files`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Unzip files
 */
export async function unzipFiles(
  zipFile,
  destination = '',
  userId = 'default'
) {
  try {
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: zipFile }, { filename: zipFile }],
      isDeleted: false,
    });

    if (!file)
      return { success: false, error: `ZIP file not found: ${zipFile}` };

    const unzipper = await import('unzipper')
      .then((m) => m.default)
      .catch(() => null);
    if (!unzipper) {
      return { success: false, error: 'Unzipper not available' };
    }

    const zipBuffer = Buffer.from(file.content, 'base64');
    const directory = await unzipper.Open.buffer(zipBuffer);

    const extractedFiles = [];
    const destFolder = sanitizePath(destination);

    for (const entry of directory.files) {
      if (entry.type === 'File') {
        const content = await entry.buffer();
        const entryMimeType = getMimeType(entry.path);
        const isBinary = BINARY_EXTENSIONS.some(ext => entry.path.toLowerCase().endsWith(ext));

        let fileData;
        if (isBinary || content.length > MAX_DATABASE_SIZE) {
          // Store binary/large files in S3
          const s3Key = `agent-files/${userId}/extracted/${Date.now()}-${entry.path.replace(/\//g, '_')}`;
          const uploadResult = await uploadToS3(s3Key, content, entryMimeType);
          fileData = {
            userId,
            filename: entry.path,
            folder: destFolder,
            path: `${destFolder}/${entry.path}`,
            mimeType: entryMimeType,
            size: content.length,
            s3Key,
            s3Url: uploadResult.success ? uploadResult.url : undefined,
          };
        } else {
          fileData = {
            userId,
            filename: entry.path,
            folder: destFolder,
            path: `${destFolder}/${entry.path}`,
            mimeType: entryMimeType,
            size: content.length,
            storageType: 'database',
            content: content.toString('utf-8'),
          };
        }

        const newFile = new AgentFile(fileData);
        await newFile.save();
        extractedFiles.push(entry.path);
      }
    }

    return {
      success: true,
      extractedFiles,
      destination: destFolder,
      message: `Extracted ${extractedFiles.length} files to ${destFolder}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📄 DOCUMENT PARSING OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Parse PDF file
 */
export async function parsePdf(filePath, userId = 'default') {
  try {
    const pdfParse = await import('pdf-parse')
      .then((m) => m.default)
      .catch(() => null);
    if (!pdfParse) {
      return { success: false, error: 'PDF parser not available' };
    }

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: filePath }, { filename: filePath }],
      isDeleted: false,
    });

    if (!file) return { success: false, error: `File not found: ${filePath}` };

    const buffer = Buffer.from(file.content, 'base64');
    const data = await pdfParse(buffer);

    return {
      success: true,
      filename: file.filename,
      pages: data.numpages,
      text: data.text,
      info: data.info,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Parse DOCX file
 */
export async function parseDocx(filePath, userId = 'default') {
  try {
    const mammoth = await import('mammoth')
      .then((m) => m.default)
      .catch(() => null);
    if (!mammoth) {
      return { success: false, error: 'DOCX parser not available' };
    }

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: filePath }, { filename: filePath }],
      isDeleted: false,
    });

    if (!file) return { success: false, error: `File not found: ${filePath}` };

    const buffer = Buffer.from(file.content, 'base64');
    const result = await mammoth.extractRawText({ buffer });

    return {
      success: true,
      filename: file.filename,
      text: result.value,
      messages: result.messages,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Parse CSV file
 */
export async function parseCsv(filePath, limit = 100, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: filePath }, { filename: filePath }],
      isDeleted: false,
    });

    if (!file) return { success: false, error: `File not found: ${filePath}` };

    // CSV line parser that handles quoted fields with commas
    function parseCSVLine(line) {
      const result = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
          else { inQuotes = !inQuotes; }
        } else if (ch === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      result.push(current.trim());
      return result;
    }

    const lines = file.content.split('\n').filter((l) => l.trim());
    const headers = parseCSVLine(lines[0]);
    const rows = lines.slice(1, limit + 1).map((line) => {
      const values = parseCSVLine(line);
      return headers.reduce((obj, h, i) => {
        obj[h] = values[i] || '';
        return obj;
      }, {});
    });

    return {
      success: true,
      filename: file.filename,
      headers,
      rows,
      totalRows: lines.length - 1,
      returnedRows: rows.length,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Parse Markdown
 */
export async function parseMarkdown(content, userId = 'default') {
  try {
    const MarkdownIt = await import('markdown-it')
      .then((m) => m.default)
      .catch(() => null);

    // Check if content is a file path
    if (content.endsWith('.md') || content.includes('/')) {
      const file = await AgentFile.findOne({
        userId,
        $or: [{ path: content }, { filename: content }],
        isDeleted: false,
      });
      if (file) content = file.content;
    }

    if (MarkdownIt) {
      const md = new MarkdownIt();
      return {
        success: true,
        html: md.render(content),
        text: content,
      };
    }

    return {
      success: true,
      text: content,
      html: `<pre>${content}</pre>`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Extract text from any document
 */
export async function extractText(filePath, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: filePath }, { filename: filePath }],
      isDeleted: false,
    });

    if (!file) return { success: false, error: `File not found: ${filePath}` };

    const ext = path.extname(file.filename).toLowerCase();

    if (ext === '.pdf') {
      return parsePdf(filePath, userId);
    } else if (ext === '.docx') {
      return parseDocx(filePath, userId);
    } else if (ext === '.csv') {
      return parseCsv(filePath, 100, userId);
    } else {
      // Plain text
      return {
        success: true,
        filename: file.filename,
        text: file.content,
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🖼️ EXTENDED IMAGE OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * View image metadata
 */
export async function viewImage(imagePath, userId = 'default') {
  try {
    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: imagePath }, { filename: imagePath }],
      isDeleted: false,
    });

    if (!file)
      return { success: false, error: `Image not found: ${imagePath}` };

    const sharp = await import('sharp')
      .then((m) => m.default)
      .catch(() => null);

    if (sharp && file.content) {
      const buffer = Buffer.from(file.content, 'base64');
      const metadata = await sharp(buffer).metadata();

      return {
        success: true,
        filename: file.filename,
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: file.size,
        channels: metadata.channels,
        hasAlpha: metadata.hasAlpha,
      };
    }

    return {
      success: true,
      filename: file.filename,
      size: file.size,
      mimeType: file.mimeType,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Resize image
 */
export async function resizeImage(
  imagePath,
  width,
  height,
  userId = 'default'
) {
  try {
    const sharp = await import('sharp')
      .then((m) => m.default)
      .catch(() => null);
    if (!sharp) return { success: false, error: 'Sharp not available' };

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: imagePath }, { filename: imagePath }],
      isDeleted: false,
    });

    if (!file)
      return { success: false, error: `Image not found: ${imagePath}` };

    // Handle S3 storage for reading
    let buffer;
    if (file.storageType === 's3' && file.s3Key) {
      const s3Result = await downloadFromS3(file.s3Key);
      if (!s3Result.success)
        return { success: false, error: 'Failed to download from S3' };
      buffer = s3Result.content;
    } else {
      buffer = Buffer.from(file.content, 'base64');
    }

    const resized = await sharp(buffer).resize(width, height).toBuffer();

    const newFilename = `resized-${Date.now()}-${file.filename}`;
    const s3Key = `agent-files/${userId}/images/${newFilename}`;
    const uploadResult = await uploadToS3(s3Key, resized, file.mimeType);

    const newFile = new AgentFile({
      userId,
      agentId: 'image-tool',
      filename: newFilename,
      folder: file.folder,
      path: `${file.folder}/${newFilename}`,
      mimeType: file.mimeType,
      size: resized.length,
      s3Key,
      s3Url: uploadResult.success ? uploadResult.url : undefined,
    });

    await newFile.save();

    return {
      success: true,
      filename: newFilename,
      width,
      height,
      size: resized.length,
      url: uploadResult.success ? uploadResult.url : undefined,
      image: `data:${file.mimeType};base64,${resized.toString('base64')}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Crop image
 */
export async function cropImage(
  imagePath,
  x,
  y,
  width,
  height,
  userId = 'default'
) {
  try {
    const sharp = await import('sharp')
      .then((m) => m.default)
      .catch(() => null);
    if (!sharp) return { success: false, error: 'Sharp not available' };

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: imagePath }, { filename: imagePath }],
      isDeleted: false,
    });

    if (!file)
      return { success: false, error: `Image not found: ${imagePath}` };

    // Handle S3 storage
    let buffer;
    if (file.storageType === 's3' && file.s3Key) {
      const s3Result = await downloadFromS3(file.s3Key);
      if (!s3Result.success)
        return { success: false, error: 'Failed to download from S3' };
      buffer = s3Result.content;
    } else {
      buffer = Buffer.from(file.content, 'base64');
    }

    const cropped = await sharp(buffer)
      .extract({ left: x, top: y, width, height })
      .toBuffer();

    const newFilename = `cropped-${Date.now()}-${file.filename}`;
    const s3Key = `agent-files/${userId}/images/${newFilename}`;
    const uploadResult = await uploadToS3(s3Key, cropped, file.mimeType);

    const newFile = new AgentFile({
      userId,
      agentId: 'image-tool',
      filename: newFilename,
      folder: file.folder,
      path: `${file.folder}/${newFilename}`,
      mimeType: file.mimeType,
      size: cropped.length,
      s3Key,
      s3Url: uploadResult.success ? uploadResult.url : undefined,
    });

    await newFile.save();

    return {
      success: true,
      filename: newFilename,
      region: { x, y, width, height },
      size: cropped.length,
      url: uploadResult.success ? uploadResult.url : undefined,
      image: `data:${file.mimeType};base64,${cropped.toString('base64')}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Edit image with filters and adjustments using Sharp
 * Operations: brightness, contrast, blur, sharpen, grayscale, rotate, flip, flop, negate
 */
export async function editImage(
  imagePath,
  operations = [],
  userId = 'default'
) {
  try {
    const sharp = await import('sharp')
      .then((m) => m.default)
      .catch(() => null);
    if (!sharp) return { success: false, error: 'Sharp not available' };

    const file = await AgentFile.findOne({
      userId,
      $or: [{ path: imagePath }, { filename: imagePath }],
      isDeleted: false,
    });

    if (!file)
      return { success: false, error: `Image not found: ${imagePath}` };

    // Handle S3 storage
    let buffer;
    if (file.storageType === 's3' && file.s3Key) {
      const s3Result = await downloadFromS3(file.s3Key);
      if (!s3Result.success)
        return { success: false, error: 'Failed to download from S3' };
      buffer = s3Result.content;
    } else {
      buffer = Buffer.from(file.content, 'base64');
    }

    let processor = sharp(buffer);
    const appliedOps = [];

    for (const op of operations) {
      const opName = typeof op === 'string' ? op : op.name;
      const opValue = typeof op === 'object' ? op.value : null;

      switch (opName.toLowerCase()) {
        case 'brightness':
          processor = processor.modulate({ brightness: opValue || 1.2 });
          appliedOps.push(`brightness(${opValue || 1.2})`);
          break;
        case 'contrast':
          processor = processor.linear(
            opValue || 1.2,
            -(128 * (opValue || 1.2)) + 128
          );
          appliedOps.push(`contrast(${opValue || 1.2})`);
          break;
        case 'blur':
          processor = processor.blur(opValue || 3);
          appliedOps.push(`blur(${opValue || 3})`);
          break;
        case 'sharpen':
          processor = processor.sharpen(opValue || 1);
          appliedOps.push(`sharpen(${opValue || 1})`);
          break;
        case 'grayscale':
        case 'greyscale':
          processor = processor.grayscale();
          appliedOps.push('grayscale');
          break;
        case 'rotate':
          processor = processor.rotate(opValue || 90);
          appliedOps.push(`rotate(${opValue || 90})`);
          break;
        case 'flip':
          processor = processor.flip();
          appliedOps.push('flip');
          break;
        case 'flop':
          processor = processor.flop();
          appliedOps.push('flop');
          break;
        case 'negate':
        case 'invert':
          processor = processor.negate();
          appliedOps.push('negate');
          break;
        case 'tint':
          if (opValue) processor = processor.tint(opValue);
          appliedOps.push(`tint(${opValue})`);
          break;
        default:
          console.log(`[EditImage] Unknown operation: ${opName}`);
      }
    }

    const edited = await processor.toBuffer();

    const newFilename = `edited-${Date.now()}-${file.filename}`;
    const s3Key = `agent-files/${userId}/images/${newFilename}`;
    const uploadResult = await uploadToS3(s3Key, edited, file.mimeType);

    const newFile = new AgentFile({
      userId,
      agentId: 'image-tool',
      filename: newFilename,
      folder: file.folder,
      path: `${file.folder}/${newFilename}`,
      mimeType: file.mimeType,
      size: edited.length,
      s3Key,
      s3Url: uploadResult.success ? uploadResult.url : undefined,
    });

    await newFile.save();

    return {
      success: true,
      filename: newFilename,
      operations: appliedOps,
      size: edited.length,
      url: uploadResult.success ? uploadResult.url : undefined,
      image: `data:${file.mimeType};base64,${edited.toString('base64')}`,
      message: `Applied ${appliedOps.length} operations: ${appliedOps.join(', ')}`,
    };
  } catch (error) {
    console.error('[EditImage] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * OCR - Extract text from image using Tesseract.js
 */
export async function ocrImage(
  imagePath,
  language = 'eng',
  userId = 'default'
) {
  try {
    const Tesseract = await import('tesseract.js')
      .then((m) => m.default || m)
      .catch(() => null);

    if (!Tesseract) {
      return {
        success: false,
        error: 'OCR library not available. Install tesseract.js.',
      };
    }

    // Get image from Database if it's a path
    let imageBuffer;
    if (imagePath.startsWith('data:')) {
      // Base64 data URL
      const base64Data = imagePath.split(',')[1];
      imageBuffer = Buffer.from(base64Data, 'base64');
    } else if (imagePath.startsWith('http')) {
      // Remote URL - fetch it
      const response = await fetch(imagePath);
      imageBuffer = Buffer.from(await response.arrayBuffer());
    } else {
      // File in Database
      const file = await AgentFile.findOne({
        userId,
        $or: [{ path: imagePath }, { filename: imagePath }],
        isDeleted: false,
      });

      if (!file) {
        return { success: false, error: `Image not found: ${imagePath}` };
      }

      if (file.storageType === 's3' && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (!s3Result.success) {
          return { success: false, error: 'Failed to download from S3' };
        }
        imageBuffer = s3Result.content;
      } else {
        imageBuffer = Buffer.from(file.content, 'base64');
      }
    }

    // Perform OCR
    console.log(
      `[OCR] Processing image with Tesseract.js (language: ${language})`
    );
    const { data } = await Tesseract.recognize(imageBuffer, language, {
      logger: (m) =>
        console.log(`[OCR] ${m.status}: ${Math.round(m.progress * 100)}%`),
    });

    return {
      success: true,
      text: data.text,
      confidence: data.confidence,
      words: data.words?.length || 0,
      language,
      message: `Extracted ${data.words?.length || 0} words with ${Math.round(data.confidence)}% confidence`,
    };
  } catch (error) {
    console.error('[OCR] Error:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🎥 VIDEO OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Analyze video - Get detailed metadata using ffprobe
 */
export async function analyzeVideo(videoPath, userId = 'default') {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Get file from database if it's a stored file
    let actualPath = videoPath;
    if (!videoPath.startsWith('/') && !videoPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: videoPath });
      if (file && file.s3Key) {
        // Download from S3 to temp
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `video_${Date.now()}_${path.basename(videoPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    return new Promise((resolve) => {
      ff.ffprobe(actualPath, (err, metadata) => {
        // Clean up temp file
        if (actualPath.includes(os.tmpdir())) {
          try {
            fs.unlinkSync(actualPath);
          } catch {}
        }

        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }

        const videoStream = metadata.streams?.find(
          (s) => s.codec_type === 'video'
        );
        const audioStream = metadata.streams?.find(
          (s) => s.codec_type === 'audio'
        );

        resolve({
          success: true,
          format: metadata.format?.format_name,
          duration: parseFloat(metadata.format?.duration || 0),
          durationFormatted: formatDuration(
            parseFloat(metadata.format?.duration || 0)
          ),
          size: parseInt(metadata.format?.size || 0),
          bitrate: parseInt(metadata.format?.bit_rate || 0),
          video: videoStream
            ? {
                codec: videoStream.codec_name,
                width: videoStream.width,
                height: videoStream.height,
                fps: videoStream.r_frame_rate ? videoStream.r_frame_rate.split('/').reduce((a, b) => Number(a) / Number(b)) : 0,
                aspectRatio: videoStream.display_aspect_ratio,
              }
            : null,
          audio: audioStream
            ? {
                codec: audioStream.codec_name,
                channels: audioStream.channels,
                sampleRate: audioStream.sample_rate,
              }
            : null,
          streams: metadata.streams?.length || 0,
        });
      });
    });
  } catch (error) {
    console.error('[Video] Analyze error:', error);
    return { success: false, error: error.message };
  }
}

// Helper to format duration
function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0)
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Trim video to specified start/end times
 */
export async function trimVideo(
  videoPath,
  startTime,
  endTime,
  userId = 'default'
) {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Get file from database
    let actualPath = videoPath;
    let file = null;
    if (!videoPath.startsWith('/') && !videoPath.startsWith('http')) {
      file = await AgentFile.findOne({ userId, filename: videoPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `video_trim_${Date.now()}_${path.basename(videoPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    const ext = path.extname(videoPath) || '.mp4';
    const outputFilename = `trimmed_${Date.now()}${ext}`;
    const outputPath = path.join(os.tmpdir(), outputFilename);

    return new Promise((resolve) => {
      ff(actualPath)
        .setStartTime(startTime)
        .setDuration(parseTimestamp(endTime) - parseTimestamp(startTime))
        .output(outputPath)
        .on('end', async () => {
          // Clean up input temp
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }

          // Upload to S3 and save to DB
          const outputBuffer = fs.readFileSync(outputPath);
          const s3Key = `agent-files/${userId}/videos/${outputFilename}`;
          const uploadResult = await uploadToS3(
            s3Key,
            outputBuffer,
            `video/${ext.slice(1)}`
          );

          // Clean up output temp
          try {
            fs.unlinkSync(outputPath);
          } catch {}

          if (uploadResult.success) {
            const newFile = new AgentFile({
              userId,
              agentId: 'video-tool',
              filename: outputFilename,
              mimeType: `video/${ext.slice(1)}`,
              size: outputBuffer.length,
              s3Key,
              s3Url: uploadResult.url,
            });
            await newFile.save();

            resolve({
              success: true,
              filename: outputFilename,
              url: uploadResult.url,
              size: outputBuffer.length,
              trimmedFrom: startTime,
              trimmedTo: endTime,
              message: `Video trimmed from ${startTime} to ${endTime}`,
            });
          } else {
            resolve({
              success: false,
              error: 'Failed to upload trimmed video',
            });
          }
        })
        .on('error', (err) => {
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }
          resolve({ success: false, error: err.message });
        })
        .run();
    });
  } catch (error) {
    console.error('[Video] Trim error:', error);
    return { success: false, error: error.message };
  }
}

// Helper to parse timestamp strings
function parseTimestamp(ts) {
  if (typeof ts === 'number') return ts;
  const parts = ts.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parseFloat(ts) || 0;
}

/**
 * Extract frames from video at specified timestamps
 */
export async function extractFrames(videoPath, timestamps, userId = 'default') {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Get file from database
    let actualPath = videoPath;
    if (!videoPath.startsWith('/') && !videoPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: videoPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `video_frames_${Date.now()}_${path.basename(videoPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    const extractedFrames = [];
    const timestampArray = Array.isArray(timestamps)
      ? timestamps
      : [timestamps];

    for (const timestamp of timestampArray) {
      const frameFilename = `frame_${Date.now()}_${parseTimestamp(timestamp)}s.png`;
      const framePath = path.join(os.tmpdir(), frameFilename);

      await new Promise((resolve, reject) => {
        ff(actualPath)
          .seekInput(parseTimestamp(timestamp))
          .frames(1)
          .output(framePath)
          .on('end', resolve)
          .on('error', reject)
          .run();
      });

      if (fs.existsSync(framePath)) {
        const frameBuffer = fs.readFileSync(framePath);
        const s3Key = `agent-files/${userId}/frames/${frameFilename}`;
        const uploadResult = await uploadToS3(s3Key, frameBuffer, 'image/png');

        if (uploadResult.success) {
          const newFile = new AgentFile({
            userId,
            agentId: 'video-tool',
            filename: frameFilename,
            mimeType: 'image/png',
            size: frameBuffer.length,
            s3Key,
            s3Url: uploadResult.url,
          });
          await newFile.save();

          extractedFrames.push({
            timestamp,
            filename: frameFilename,
            url: uploadResult.url,
          });
        }
        try {
          fs.unlinkSync(framePath);
        } catch {}
      }
    }

    // Clean up input temp
    if (actualPath.includes(os.tmpdir())) {
      try {
        fs.unlinkSync(actualPath);
      } catch {}
    }

    return {
      success: true,
      frames: extractedFrames,
      count: extractedFrames.length,
      message: `Extracted ${extractedFrames.length} frames from video`,
    };
  } catch (error) {
    console.error('[Video] Extract frames error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Convert video to different format
 */
export async function convertVideo(
  videoPath,
  format = 'mp4',
  userId = 'default'
) {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Validate format
    const validFormats = ['mp4', 'webm', 'avi', 'mov', 'mkv', 'gif'];
    const targetFormat = format.toLowerCase().replace('.', '');
    if (!validFormats.includes(targetFormat)) {
      return {
        success: false,
        error: `Invalid format. Supported: ${validFormats.join(', ')}`,
      };
    }

    // Get file from database
    let actualPath = videoPath;
    if (!videoPath.startsWith('/') && !videoPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: videoPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `video_convert_${Date.now()}_${path.basename(videoPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    const baseName = path.basename(videoPath, path.extname(videoPath));
    const outputFilename = `${baseName}_converted.${targetFormat}`;
    const outputPath = path.join(os.tmpdir(), outputFilename);

    return new Promise((resolve) => {
      let command = ff(actualPath);

      // Format-specific settings
      if (targetFormat === 'webm') {
        command = command.videoCodec('libvpx-vp9').audioCodec('libopus');
      } else if (targetFormat === 'gif') {
        command = command.noAudio().fps(10).size('480x?');
      } else if (targetFormat === 'mp4') {
        command = command.videoCodec('libx264').audioCodec('aac');
      }

      command
        .output(outputPath)
        .on('end', async () => {
          // Clean up input temp
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }

          const outputBuffer = fs.readFileSync(outputPath);
          const mimeType =
            targetFormat === 'gif' ? 'image/gif' : `video/${targetFormat}`;
          const s3Key = `agent-files/${userId}/videos/${outputFilename}`;
          const uploadResult = await uploadToS3(s3Key, outputBuffer, mimeType);

          try {
            fs.unlinkSync(outputPath);
          } catch {}

          if (uploadResult.success) {
            const newFile = new AgentFile({
              userId,
              agentId: 'video-tool',
              filename: outputFilename,
              mimeType,
              size: outputBuffer.length,
              s3Key,
              s3Url: uploadResult.url,
            });
            await newFile.save();

            resolve({
              success: true,
              filename: outputFilename,
              url: uploadResult.url,
              format: targetFormat,
              size: outputBuffer.length,
              message: `Video converted to ${targetFormat.toUpperCase()}`,
            });
          } else {
            resolve({
              success: false,
              error: 'Failed to upload converted video',
            });
          }
        })
        .on('error', (err) => {
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }
          resolve({ success: false, error: err.message });
        })
        .run();
    });
  } catch (error) {
    console.error('[Video] Convert error:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔊 AUDIO OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Analyze audio - Get detailed metadata using ffprobe
 */
export async function analyzeAudio(audioPath, userId = 'default') {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Get file from database if it's a stored file
    let actualPath = audioPath;
    if (!audioPath.startsWith('/') && !audioPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: audioPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `audio_${Date.now()}_${path.basename(audioPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    return new Promise((resolve) => {
      ff.ffprobe(actualPath, (err, metadata) => {
        // Clean up temp file
        if (actualPath.includes(os.tmpdir())) {
          try {
            fs.unlinkSync(actualPath);
          } catch {}
        }

        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }

        const audioStream = metadata.streams?.find(
          (s) => s.codec_type === 'audio'
        );

        resolve({
          success: true,
          format: metadata.format?.format_name,
          duration: parseFloat(metadata.format?.duration || 0),
          durationFormatted: formatDuration(
            parseFloat(metadata.format?.duration || 0)
          ),
          size: parseInt(metadata.format?.size || 0),
          bitrate: parseInt(metadata.format?.bit_rate || 0),
          audio: audioStream
            ? {
                codec: audioStream.codec_name,
                codecLong: audioStream.codec_long_name,
                channels: audioStream.channels,
                channelLayout: audioStream.channel_layout,
                sampleRate: parseInt(audioStream.sample_rate || 0),
                bitDepth: audioStream.bits_per_sample,
              }
            : null,
        });
      });
    });
  } catch (error) {
    console.error('[Audio] Analyze error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Transcribe audio using OpenAI Whisper API
 */
export async function transcribeAudio(
  audioPath,
  language = 'en',
  userId = 'default'
) {
  try {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured for transcription',
      };
    }

    // Get file from database if it's a stored file
    let audioBuffer = null;
    let filename = path.basename(audioPath);

    if (!audioPath.startsWith('/') && !audioPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: audioPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          audioBuffer = s3Result.content;
          filename = file.filename;
        }
      }
    } else if (audioPath.startsWith('/') && fs.existsSync(audioPath)) {
      audioBuffer = fs.readFileSync(audioPath);
    } else if (audioPath.startsWith('http')) {
      // Fetch from URL
      const response = await fetch(audioPath);
      audioBuffer = Buffer.from(await response.arrayBuffer());
    }

    if (!audioBuffer) {
      return { success: false, error: 'Could not read audio file' };
    }

    // Prepare form data for Whisper API
    const FormData = (await import('form-data')).default;
    const formData = new FormData();
    formData.append('file', audioBuffer, {
      filename,
      contentType: 'audio/mpeg',
    });
    formData.append('model', 'whisper-1');
    if (language && language !== 'auto') {
      formData.append('language', language);
    }
    formData.append('response_format', 'verbose_json');

    console.log(
      `[Whisper] Transcribing ${filename} (${audioBuffer.length} bytes)...`
    );

    const response = await fetch(
      'https://api.openai.com/v1/audio/transcriptions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          ...formData.getHeaders(),
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('[Whisper] API error:', error);
      return { success: false, error: `Whisper API error: ${response.status}` };
    }

    const result = await response.json();

    // Save transcript as a file
    const transcriptFilename = `transcript_${Date.now()}.txt`;
    const transcriptContent = result.text;
    const s3Key = `agent-files/${userId}/transcripts/${transcriptFilename}`;
    await uploadToS3(s3Key, transcriptContent, 'text/plain');

    const transcriptFile = new AgentFile({
      userId,
      agentId: 'whisper',
      filename: transcriptFilename,
      mimeType: 'text/plain',
      size: transcriptContent.length,
      s3Key,
      content: transcriptContent,
    });
    await transcriptFile.save();

    return {
      success: true,
      text: result.text,
      language: result.language || language,
      duration: result.duration,
      segments: result.segments?.length || 0,
      words: result.text.split(/\s+/).length,
      transcriptFile: transcriptFilename,
      message: `Transcribed ${Math.round(result.duration || 0)}s of audio (${result.text.split(/\s+/).length} words)`,
    };
  } catch (error) {
    console.error('[Whisper] Transcription error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Convert audio to different format using ffmpeg
 */
export async function convertAudio(
  audioPath,
  format = 'mp3',
  userId = 'default'
) {
  try {
    const ff = await initFFmpeg();
    if (!ff) {
      return { success: false, error: 'FFmpeg not available on this system' };
    }

    // Validate format
    const validFormats = ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'opus'];
    const targetFormat = format.toLowerCase().replace('.', '');
    if (!validFormats.includes(targetFormat)) {
      return {
        success: false,
        error: `Invalid format. Supported: ${validFormats.join(', ')}`,
      };
    }

    // Get file from database
    let actualPath = audioPath;
    if (!audioPath.startsWith('/') && !audioPath.startsWith('http')) {
      const file = await AgentFile.findOne({ userId, filename: audioPath });
      if (file && file.s3Key) {
        const s3Result = await downloadFromS3(file.s3Key);
        if (s3Result.success) {
          const tempPath = path.join(
            os.tmpdir(),
            `audio_convert_${Date.now()}_${path.basename(audioPath)}`
          );
          fs.writeFileSync(tempPath, s3Result.content);
          actualPath = tempPath;
        }
      }
    }

    const baseName = path.basename(audioPath, path.extname(audioPath));
    const outputFilename = `${baseName}_converted.${targetFormat}`;
    const outputPath = path.join(os.tmpdir(), outputFilename);

    return new Promise((resolve) => {
      let command = ff(actualPath);

      // Format-specific settings for quality
      if (targetFormat === 'mp3') {
        command = command.audioCodec('libmp3lame').audioBitrate('192k');
      } else if (targetFormat === 'ogg') {
        command = command.audioCodec('libvorbis').audioQuality(6);
      } else if (targetFormat === 'opus') {
        command = command.audioCodec('libopus').audioBitrate('128k');
      } else if (targetFormat === 'flac') {
        command = command.audioCodec('flac');
      } else if (targetFormat === 'aac' || targetFormat === 'm4a') {
        command = command.audioCodec('aac').audioBitrate('192k');
      } else if (targetFormat === 'wav') {
        command = command.audioCodec('pcm_s16le');
      }

      command
        .output(outputPath)
        .on('end', async () => {
          // Clean up input temp
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }

          const outputBuffer = fs.readFileSync(outputPath);
          const mimeType = `audio/${targetFormat === 'm4a' ? 'mp4' : targetFormat}`;
          const s3Key = `agent-files/${userId}/audio/${outputFilename}`;
          const uploadResult = await uploadToS3(s3Key, outputBuffer, mimeType);

          try {
            fs.unlinkSync(outputPath);
          } catch {}

          if (uploadResult.success) {
            const newFile = new AgentFile({
              userId,
              agentId: 'audio-tool',
              filename: outputFilename,
              mimeType,
              size: outputBuffer.length,
              s3Key,
              s3Url: uploadResult.url,
            });
            await newFile.save();

            resolve({
              success: true,
              filename: outputFilename,
              url: uploadResult.url,
              format: targetFormat,
              size: outputBuffer.length,
              message: `Audio converted to ${targetFormat.toUpperCase()}`,
            });
          } else {
            resolve({
              success: false,
              error: 'Failed to upload converted audio',
            });
          }
        })
        .on('error', (err) => {
          if (actualPath.includes(os.tmpdir())) {
            try {
              fs.unlinkSync(actualPath);
            } catch {}
          }
          resolve({ success: false, error: err.message });
        })
        .run();
    });
  } catch (error) {
    console.error('[Audio] Convert error:', error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 💻 CODE OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Analyze code using Tree-sitter for AST parsing
 */
export async function analyzeCode(
  code,
  language = 'auto',
  _userId = 'default'
) {
  try {
    // Detect language if auto
    let detectedLanguage = language;
    if (language === 'auto') {
      if (
        code.includes('interface ') ||
        code.includes(': string') ||
        code.includes(': number')
      )
        detectedLanguage = 'typescript';
      else if (
        code.includes('const ') ||
        code.includes('let ') ||
        code.includes('function ') ||
        code.includes('=>')
      )
        detectedLanguage = 'javascript';
      else if (
        code.includes('def ') ||
        code.includes('print(') ||
        (code.includes('import ') && !code.includes(' from \'') && !code.includes(' from "'))
      )
        detectedLanguage = 'python';
      else detectedLanguage = 'javascript';
    }

    // Try Tree-sitter parsing for deep analysis
    let astAnalysis = null;
    try {
      const Parser = (await import('tree-sitter')).default;
      let langModule;

      if (detectedLanguage === 'javascript' || detectedLanguage === 'js') {
        langModule = (await import('tree-sitter-javascript')).default;
      } else if (
        detectedLanguage === 'typescript' ||
        detectedLanguage === 'ts'
      ) {
        langModule = (await import('tree-sitter-typescript')).default
          .typescript;
      } else if (detectedLanguage === 'python' || detectedLanguage === 'py') {
        langModule = (await import('tree-sitter-python')).default;
      }

      if (langModule) {
        const parser = new Parser();
        parser.setLanguage(langModule);
        const tree = parser.parse(code);
        const rootNode = tree.rootNode;

        // Extract AST information
        const functions = [];
        const classes = [];
        const imports = [];
        const variables = [];
        const errors = [];

        function traverse(node) {
          // Functions
          if (
            node.type === 'function_declaration' ||
            node.type === 'function_definition' ||
            node.type === 'arrow_function' ||
            node.type === 'method_definition'
          ) {
            const nameNode = node.childForFieldName('name');
            functions.push({
              name: nameNode?.text || 'anonymous',
              line: node.startPosition.row + 1,
              type: node.type,
            });
          }
          // Classes
          if (
            node.type === 'class_declaration' ||
            node.type === 'class_definition'
          ) {
            const nameNode = node.childForFieldName('name');
            classes.push({
              name: nameNode?.text || 'anonymous',
              line: node.startPosition.row + 1,
            });
          }
          // Imports
          if (
            node.type === 'import_statement' ||
            node.type === 'import_from_statement'
          ) {
            imports.push({
              text: node.text,
              line: node.startPosition.row + 1,
            });
          }
          // Variables
          if (
            node.type === 'variable_declarator' ||
            node.type === 'assignment'
          ) {
            const nameNode = node.childForFieldName('name') || node.child(0);
            variables.push({
              name: nameNode?.text || 'unknown',
              line: node.startPosition.row + 1,
            });
          }
          // Syntax errors
          if (node.type === 'ERROR' || node.isMissing) {
            errors.push({
              message: `Syntax error at line ${node.startPosition.row + 1}`,
              line: node.startPosition.row + 1,
              column: node.startPosition.column,
            });
          }

          for (let i = 0; i < node.childCount; i++) {
            traverse(node.child(i));
          }
        }

        traverse(rootNode);

        astAnalysis = {
          parsed: true,
          nodeCount: rootNode.descendantCount,
          functions,
          classes,
          imports,
          variables: variables.slice(0, 20), // Limit
          syntaxErrors: errors,
        };
      }
    } catch (treeSitterError) {
      console.log(
        '[Tree-sitter] Fallback to regex analysis:',
        treeSitterError.message
      );
    }

    // Fallback/additional regex analysis
    const lines = code.split('\n');
    const functionMatches =
      code.match(
        /function\s+\w+|def\s+\w+|const\s+\w+\s*=\s*(?:async\s+)?(?:\([^)]*\)|[a-zA-Z_]\w*)\s*=>/g
      ) || [];
    const commentMatches =
      code.match(
        /\/\/.*|#.*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|'''[\s\S]*?'''/g
      ) || [];

    // Complexity metrics
    const cyclomaticIndicators = (
      code.match(
        /\bif\b|\belse\b|\bfor\b|\bwhile\b|\bswitch\b|\bcase\b|\bcatch\b|\b\?\b/g
      ) || []
    ).length;
    const complexity =
      cyclomaticIndicators > 20
        ? 'high'
        : cyclomaticIndicators > 10
          ? 'medium'
          : 'low';

    return {
      success: true,
      language: detectedLanguage,
      lineCount: lines.length,
      functionCount: astAnalysis?.functions?.length || functionMatches.length,
      commentCount: commentMatches.length,
      complexity,
      cyclomaticComplexity: cyclomaticIndicators + 1,
      ast: astAnalysis,
      metrics: {
        linesOfCode: lines.filter(
          (l) =>
            l.trim() && !l.trim().startsWith('//') && !l.trim().startsWith('#')
        ).length,
        blankLines: lines.filter((l) => !l.trim()).length,
        commentLines: commentMatches.length,
      },
      message: astAnalysis?.parsed
        ? `Deep AST analysis complete. Found ${astAnalysis.functions.length} functions, ${astAnalysis.classes.length} classes.`
        : 'Regex-based analysis complete. For AST parsing, ensure Tree-sitter is configured.',
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Format code using Prettier
 */
export async function formatCode(code, language, _userId = 'default') {
  try {
    // Try to use Prettier for formatting
    let formatted = code;
    let usedPrettier = false;

    try {
      const prettier = await import('prettier');

      // Map language to Prettier parser
      const parserMap = {
        javascript: 'babel',
        js: 'babel',
        typescript: 'typescript',
        ts: 'typescript',
        json: 'json',
        html: 'html',
        css: 'css',
        scss: 'scss',
        less: 'less',
        markdown: 'markdown',
        md: 'markdown',
        yaml: 'yaml',
        yml: 'yaml',
        graphql: 'graphql',
        vue: 'vue',
        angular: 'angular',
        python: null, // Prettier doesn't support Python
        py: null,
      };

      const parser = parserMap[language.toLowerCase()];

      if (parser) {
        formatted = await prettier.format(code, {
          parser,
          semi: true,
          singleQuote: true,
          tabWidth: 2,
          trailingComma: 'es5',
          printWidth: 100,
          bracketSpacing: true,
          arrowParens: 'avoid',
        });
        usedPrettier = true;
      }
    } catch (prettierError) {
      console.log(
        '[Prettier] Fallback to basic formatting:',
        prettierError.message
      );
    }

    // Basic formatting fallback for Python or if Prettier fails
    if (!usedPrettier) {
      // Remove trailing whitespace
      formatted = code
        .split('\n')
        .map((line) => line.trimEnd())
        .join('\n');
      // Ensure single newline at end
      formatted = formatted.trimEnd() + '\n';
    }

    return {
      success: true,
      language,
      formatted,
      usedPrettier,
      changes: formatted !== code,
      message: usedPrettier
        ? `Code formatted with Prettier (${language})`
        : `Basic formatting applied. Prettier doesn't support ${language}.`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Lint code using ESLint
 */
export async function lintCode(
  code,
  language = 'javascript',
  _userId = 'default'
) {
  try {
    // Only lint JavaScript/TypeScript
    if (
      !['javascript', 'js', 'typescript', 'ts'].includes(language.toLowerCase())
    ) {
      return {
        success: true,
        language,
        issues: [],
        message: `ESLint only supports JavaScript/TypeScript. ${language} linting not available.`,
      };
    }

    let issues = [];
    let usedEslint = false;

    try {
      const { Linter } = await import('eslint');
      const linter = new Linter();

      // ESLint configuration
      const config = {
        languageOptions: {
          ecmaVersion: 2024,
          sourceType: 'module',
          globals: {
            console: 'readonly',
            process: 'readonly',
            Buffer: 'readonly',
            __dirname: 'readonly',
            __filename: 'readonly',
            module: 'readonly',
            require: 'readonly',
            exports: 'readonly',
          },
        },
        rules: {
          'no-unused-vars': 'warn',
          'no-undef': 'error',
          'no-console': 'off',
          semi: ['warn', 'always'],
          quotes: ['warn', 'single'],
          'no-var': 'warn',
          'prefer-const': 'warn',
          eqeqeq: 'warn',
          'no-duplicate-imports': 'error',
          'no-empty': 'warn',
          'no-unreachable': 'error',
          'no-constant-condition': 'warn',
        },
      };

      const results = linter.verify(code, config);

      issues = results.map((issue) => ({
        line: issue.line,
        column: issue.column,
        severity: issue.severity === 2 ? 'error' : 'warning',
        message: issue.message,
        ruleId: issue.ruleId,
      }));

      usedEslint = true;
    } catch (eslintError) {
      console.log('[ESLint] Error:', eslintError.message);
      // Fallback: basic pattern checks
      const lines = code.split('\n');
      lines.forEach((line, i) => {
        if (line.includes('var ')) {
          issues.push({
            line: i + 1,
            severity: 'warning',
            message: 'Use const/let instead of var',
          });
        }
        if (line.includes('==') && !line.includes('===')) {
          issues.push({
            line: i + 1,
            severity: 'warning',
            message: 'Use === instead of ==',
          });
        }
      });
    }

    const errorCount = issues.filter((i) => i.severity === 'error').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;

    return {
      success: true,
      language,
      usedEslint,
      issues,
      summary: {
        errors: errorCount,
        warnings: warningCount,
        total: issues.length,
      },
      message:
        issues.length === 0
          ? '✅ No linting issues found!'
          : `Found ${errorCount} errors and ${warningCount} warnings.`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Run code in sandbox
 */
export async function runCode(code, language, _userId = 'default') {
  try {
    // Only JavaScript can be executed in the limited sandbox
    if (
      language.toLowerCase() === 'javascript' ||
      language.toLowerCase() === 'js'
    ) {
      const vm = await import('vm').then((m) => m.default).catch(() => null);
      if (vm) {
        const outputs = [];

        // Create a restricted context — no access to process/require/globals
        const sandbox = Object.create(null);
        sandbox.console = {
          log: (...args) => outputs.push(args.join(' ')),
          warn: (...args) => outputs.push(`[warn] ${args.join(' ')}`),
          error: (...args) => outputs.push(`[error] ${args.join(' ')}`),
        };
        sandbox.Math = Math;
        sandbox.JSON = JSON;
        sandbox.Date = Date;
        sandbox.parseInt = parseInt;
        sandbox.parseFloat = parseFloat;
        sandbox.isNaN = isNaN;
        sandbox.isFinite = isFinite;
        sandbox.Array = Array;
        sandbox.Object = Object;
        sandbox.String = String;
        sandbox.Number = Number;
        sandbox.Boolean = Boolean;
        sandbox.Map = Map;
        sandbox.Set = Set;
        sandbox.RegExp = RegExp;
        sandbox.Error = Error;
        sandbox.Promise = Promise;
        sandbox.result = null;

        vm.createContext(sandbox);

        // Block dangerous patterns before execution
        const dangerous = /\b(process|require|import|globalThis|global|__dirname|__filename|Buffer|child_process|fs|net|http|eval|Function)\b/;
        if (dangerous.test(code)) {
          return {
            success: false,
            error: 'Code contains restricted keywords (process, require, import, etc.)',
          };
        }

        vm.runInContext(code, sandbox, { timeout: 5000 });

        return {
          success: true,
          language,
          outputs,
          result: sandbox.result,
        };
      }
    }

    return {
      success: true,
      message: `Code execution for ${language} requires sandbox environment. Use AI chat to explain what this code would do.`,
      code: code.slice(0, 500),
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔍 SEARCH / MEMORY OPERATIONS
// ═══════════════════════════════════════════════════════════════════

/**
 * Create vector embeddings using OpenAI Embeddings API
 */
export async function embedContent(
  content,
  model = 'text-embedding-3-small',
  _userId = 'default'
) {
  try {
    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    // Chunk content if too large (max 8191 tokens for text-embedding-3-small)
    const maxChars = 30000; // ~8k tokens
    const chunks = [];

    if (content.length > maxChars) {
      // Split into chunks
      for (let i = 0; i < content.length; i += maxChars) {
        chunks.push(content.slice(i, i + maxChars));
      }
    } else {
      chunks.push(content);
    }

    // Generate embeddings for each chunk
    const embeddings = [];
    for (const chunk of chunks) {
      const response = await openai.embeddings.create({
        model,
        input: chunk,
      });
      embeddings.push({
        embedding: response.data[0].embedding,
        dimensions: response.data[0].embedding.length,
        chunkIndex: embeddings.length,
        chunkText: chunk.slice(0, 200) + (chunk.length > 200 ? '...' : ''),
      });
    }

    return {
      success: true,
      model,
      totalChunks: embeddings.length,
      dimensions: embeddings[0]?.dimensions || 1536,
      embeddings: embeddings.map((e) => ({
        dimensions: e.dimensions,
        chunkIndex: e.chunkIndex,
        preview: e.chunkText,
        // Return embedding vector for storage
        vector: e.embedding,
      })),
      message: `Created ${embeddings.length} embedding(s) with ${embeddings[0]?.dimensions || 1536} dimensions`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Store embeddings in Qdrant vector database
 */
export async function storeInQdrant(
  embeddings,
  metadata,
  collectionName = 'agent_memories',
  userId = 'default'
) {
  try {
    const { QdrantClient } = await import('@qdrant/js-client-rest');

    const qdrantUrl = process.env.QDRANT_URL || 'http://localhost:6333';
    const qdrantApiKey = process.env.QDRANT_API_KEY;

    const client = new QdrantClient({
      url: qdrantUrl,
      apiKey: qdrantApiKey,
    });

    // Ensure collection exists
    try {
      await client.getCollection(collectionName);
    } catch {
      // Create collection if it doesn't exist
      await client.createCollection(collectionName, {
        vectors: {
          size: embeddings[0]?.vector?.length || 1536,
          distance: 'Cosine',
        },
      });
    }

    // Prepare points for insertion (Qdrant requires UUID or integer IDs)
    const { randomUUID } = await import('crypto');
    const points = embeddings.map((emb, _idx) => ({
      id: randomUUID(),
      vector: emb.vector,
      payload: {
        userId,
        ...metadata,
        chunkIndex: emb.chunkIndex,
        preview: emb.preview,
        createdAt: new Date().toISOString(),
      },
    }));

    // Upsert points
    await client.upsert(collectionName, {
      points,
    });

    return {
      success: true,
      collection: collectionName,
      pointsStored: points.length,
      message: `Stored ${points.length} vectors in Qdrant collection: ${collectionName}`,
    };
  } catch (error) {
    // Fallback: store in Database if Qdrant not available
    console.log('[Qdrant] Fallback to Database:', error.message);
    return {
      success: true,
      fallback: 'database',
      message: 'Qdrant not available, embeddings returned for manual storage',
      embeddings: embeddings.map((e) => ({
        dimensions: e.dimensions,
        chunkIndex: e.chunkIndex,
      })),
    };
  }
}

/**
 * Semantic search using embeddings and Qdrant
 */
export async function semanticSearch(
  query,
  collectionName = 'agent_memories',
  limit = 10,
  userId = 'default'
) {
  try {
    // First, embed the query
    const queryEmbedding = await embedContent(
      query,
      'text-embedding-3-small',
      userId
    );

    if (!queryEmbedding.success) {
      return { success: false, error: 'Failed to create query embedding' };
    }

    const queryVector = queryEmbedding.embeddings[0]?.vector;

    if (!queryVector) {
      return { success: false, error: 'No embedding vector generated' };
    }

    // Try Qdrant first
    try {
      const { QdrantClient } = await import('@qdrant/js-client-rest');

      const qdrantUrl = process.env.QDRANT_URL || 'http://localhost:6333';
      const qdrantApiKey = process.env.QDRANT_API_KEY;

      const client = new QdrantClient({
        url: qdrantUrl,
        apiKey: qdrantApiKey,
      });

      // Search for similar vectors (filter by userId if not 'default')
      const searchParams = {
        vector: queryVector,
        limit,
        with_payload: true,
      };

      // Only filter by userId if it's not the default
      if (userId && userId !== 'default') {
        searchParams.filter = {
          must: [{ key: 'userId', match: { value: userId } }],
        };
      }

      const searchResult = await client.search(collectionName, searchParams);

      return {
        success: true,
        source: 'qdrant',
        collection: collectionName,
        query,
        results: searchResult.map((r) => ({
          score: r.score,
          id: r.id,
          preview: r.payload?.preview,
          metadata: r.payload,
        })),
        message: `Found ${searchResult.length} similar results`,
      };
    } catch (qdrantError) {
      console.log('[Qdrant] Search fallback:', qdrantError.message);

      // Fallback: search in Database using Prisma
      const { prisma } = await import('./prisma.js');

      // Search in AgentMemory using simple contains search
      const dbResults = await prisma.agentMemory.findMany({
        where: {
          userId,
        },
        take: limit,
        orderBy: { updatedAt: 'desc' },
      });

      // Filter results that contain the query terms (simple text matching)
      const queryTerms = query.toLowerCase().split(/\s+/);
      const filteredResults = dbResults.filter((r) => {
        const memoriesStr = JSON.stringify(r.memories || []).toLowerCase();
        const summaryStr = (r.summary || '').toLowerCase();
        return queryTerms.some(
          (term) => memoriesStr.includes(term) || summaryStr.includes(term)
        );
      });

      return {
        success: true,
        source: 'database_prisma',
        query,
        results: filteredResults.map((r) => ({
          agentId: r.agentId,
          summary: r.summary?.slice(0, 200),
          totalMemories: r.totalMemories,
        })),
        message: `Found ${filteredResults.length} results via Prisma search (Qdrant unavailable)`,
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Cache results in Redis
 */
export async function cacheInRedis(
  key,
  value,
  ttlSeconds = 3600,
  userId = 'default'
) {
  try {
    const cacheKey = `agent:${userId}:${key}`;
    await cache.set(cacheKey, JSON.stringify(value), ttlSeconds);

    return {
      success: true,
      key: cacheKey,
      ttl: ttlSeconds,
      message: `Cached with key: ${cacheKey} (TTL: ${ttlSeconds}s)`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get cached value from Redis
 */
export async function getFromRedis(key, userId = 'default') {
  try {
    const cacheKey = `agent:${userId}:${key}`;
    const cached = await cache.get(cacheKey);

    if (cached) {
      return {
        success: true,
        key: cacheKey,
        value: JSON.parse(cached),
        message: `Cache hit for key: ${cacheKey}`,
      };
    } else {
      return {
        success: true,
        key: cacheKey,
        value: null,
        message: `Cache miss for key: ${cacheKey}`,
      };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Save to agent memory (Prisma AgentMemory table)
 */
export async function saveMemory(
  key,
  content,
  tags = [],
  userId = 'default',
  agentId = 'general'
) {
  try {
    const memoryEntry = {
      key,
      value: content,
      tags,
      type: 'tool_memory',
      timestamp: new Date().toISOString(),
    };

    const existing = await prisma.agentMemory.findUnique({
      where: { agentId_userId: { agentId, userId } },
    });

    let memories = [];
    if (existing?.memories) {
      memories = Array.isArray(existing.memories) ? existing.memories : [];
      const idx = memories.findIndex((m) => m.key === key);
      if (idx >= 0) {
        memories[idx] = memoryEntry;
      } else {
        memories.push(memoryEntry);
      }
    } else {
      memories = [memoryEntry];
    }

    await prisma.agentMemory.upsert({
      where: { agentId_userId: { agentId, userId } },
      update: { memories, totalMemories: memories.length, lastAccessed: new Date() },
      create: { agentId, userId, memories, totalMemories: memories.length, lastAccessed: new Date() },
    });

    return {
      success: true,
      key,
      tags,
      message: `Memory saved with key: ${key}`,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Load from agent memory (Prisma AgentMemory table)
 */
export async function loadMemory(key = null, tags = [], userId = 'default', agentId = 'general') {
  try {
    const record = await prisma.agentMemory.findUnique({
      where: { agentId_userId: { agentId, userId } },
    });

    if (!record) {
      return { success: true, memories: [], count: 0 };
    }

    let memories = Array.isArray(record.memories) ? record.memories : [];

    if (key) {
      memories = memories.filter((m) => m.key === key);
    }

    if (tags.length > 0) {
      memories = memories.filter((m) =>
        tags.some((t) => m.tags?.includes(t))
      );
    }

    return {
      success: true,
      memories,
      count: memories.length,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Execute a tool by name
 */
export async function executeTool(toolName, params) {
  switch (toolName) {
    // ═══════════════════════════════════════════════════════════════
    // UTILITY TOOLS
    // ═══════════════════════════════════════════════════════════════
    case 'web_search':
      return webSearch(params.query, params.num_results);

    case 'fetch_url':
      return fetchUrl(params.url);

    case 'get_current_time':
      return getCurrentTime(params.timezone);

    case 'calculate':
      return calculate(params.expression);

    case 'execute_code':
      return runCode(params.code, params.language, params.userId);

    case 'get_weather':
      return getWeather(params.location, params.units, params.forecast);

    case 'analyze_image':
      return imageAI(
        {
          file: params.image_url || params.file,
          action: 'analyze',
          options: params,
        },
        params.userId
      );

    // ═══════════════════════════════════════════════════════════════
    // FILE OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'create_file':
      return createFile(
        params.filename,
        params.content,
        params.folder,
        params.userId,
        params.agentId || null
      );

    case 'read_file':
      return readFile(params.filename, params.userId);

    case 'modify_file':
      return modifyFile(
        params.filename,
        params.content,
        params.mode,
        params.userId,
        params.find,
        params.line
      );

    case 'list_files':
      return listFiles(params.folder, params.userId);

    case 'delete_file':
      return deleteFile(params.filename, params.userId);

    case 'file_exists':
      return fileExists(params.path, params.userId);

    case 'get_project_tree':
      return getProjectTree(params.folder, params.userId, params.max_depth);

    case 'write_file':
      return writeFile(
        params.filename,
        params.content,
        params.folder,
        params.userId,
        params.agentId || null
      );

    case 'create_folder':
      return createFolder(params.path || params.folder, params.userId);

    case 'list_folders':
      return listFolders(params.folder, params.userId);

    case 'move_file':
      return moveFile(params.source, params.destination, params.userId);

    case 'copy_file':
      return copyFile(params.source, params.destination, params.userId);

    case 'rename_file':
      return renameFile(
        params.old_name || params.oldName,
        params.new_name || params.newName,
        params.userId
      );

    case 'zip_files':
      return zipFiles(
        params.files,
        params.output || 'archive.zip',
        params.userId
      );

    case 'unzip_files':
      return unzipFiles(params.file, params.destination, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // DOCUMENT PARSING
    // ═══════════════════════════════════════════════════════════════
    case 'parse_pdf':
      return parsePdf(params.file || params.path, params.userId);

    case 'parse_docx':
      return parseDocx(params.file || params.path, params.userId);

    case 'parse_csv':
      return parseCsv(
        params.file || params.path,
        params.limit || 100,
        params.userId
      );

    case 'parse_markdown':
      return parseMarkdown(params.content || params.file, params.userId);

    case 'extract_text':
      return extractText(params.file || params.path, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // IMAGE OPERATIONS — NEW CONSOLIDATED TOOLS
    // ═══════════════════════════════════════════════════════════════
    case 'image_create':
      return imageCreate(params, params.userId);

    case 'image_transform':
      return imageTransform(params, params.userId);

    case 'image_convert':
      return imageConvert(params, params.userId);

    case 'image_compose':
      return imageCompose(params, params.userId);

    case 'image_filter':
      return imageFilter(params, params.userId);

    case 'image_analyze':
      return imageAnalyze(params, params.userId);

    case 'image_batch':
      return imageBatch(params, params.userId);

    case 'image_background':
      return imageBackground(params, params.userId);

    case 'image_face':
      return imageFace(params, params.userId);

    case 'image_ai':
      return imageAI(params, params.userId);

    case 'image_export':
      return imageExport(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // IMAGE OPERATIONS — LEGACY (kept for backward compat)
    // ═══════════════════════════════════════════════════════════════
    case 'generate_image':
      return generateImage(
        params.prompt,
        params.style,
        params.width,
        params.height,
        params.userId
      );

    case 'convert_image':
      return convertImage(
        params.image_url,
        params.format,
        params.quality,
        params.userId
      );

    case 'view_image':
      return viewImage(params.path || params.file, params.userId);

    case 'resize_image':
      return resizeImage(
        params.path || params.file,
        params.width,
        params.height,
        params.userId
      );

    case 'crop_image':
      return cropImage(
        params.path || params.file,
        params.x,
        params.y,
        params.width,
        params.height,
        params.userId
      );

    case 'edit_image':
      return editImage(
        params.path || params.file,
        params.operations || [],
        params.userId
      );

    case 'ocr_image':
      return ocrImage(
        params.path || params.file,
        params.language || 'eng',
        params.userId
      );

    // ═══════════════════════════════════════════════════════════════
    // VIDEO OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'generate_video':
      return generateVideo(params.prompt, params.duration, params.userId);

    case 'analyze_video':
      return analyzeVideo(params.path || params.file, params.userId);

    case 'trim_video':
      return trimVideo(
        params.path || params.file,
        params.start,
        params.end,
        params.userId
      );

    case 'extract_frames':
      return extractFrames(
        params.path || params.file,
        params.timestamps,
        params.userId
      );

    case 'convert_video':
      return convertVideo(
        params.path || params.file,
        params.format || 'mp4',
        params.userId
      );

    // ═══════════════════════════════════════════════════════════════
    // CONSOLIDATED VIDEO TOOLS (8 action-based tools)
    // ═══════════════════════════════════════════════════════════════
    case 'video_transform':
      return videoTransform(params, params.userId);

    case 'video_convert':
      return videoConvert(params, params.userId);

    case 'video_analyze':
      return videoAnalyze(params, params.userId);

    case 'video_overlay':
      return videoOverlay(params, params.userId);

    case 'video_filter':
      return videoFilter(params, params.userId);

    case 'video_audio':
      return videoAudio(params, params.userId);

    case 'video_ai':
      return videoAI(params, params.userId);

    case 'video_batch':
      return videoBatch(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // ARCHIVE / ZIP OPERATIONS (8 consolidated tools)
    // ═══════════════════════════════════════════════════════════════
    case 'archive_core':
      return archiveCore(params, params.userId);

    case 'archive_edit':
      return archiveEdit(params, params.userId);

    case 'archive_structure':
      return archiveStructure(params, params.userId);

    case 'archive_security':
      return archiveSecurity(params, params.userId);

    case 'archive_bulk':
      return archiveBulk(params, params.userId);

    case 'archive_convert':
      return archiveConvert(params, params.userId);

    case 'archive_intelligence':
      return archiveIntelligence(params, params.userId);

    case 'archive_deploy':
      return archiveDeploy(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // DEVELOPER TOOLS
    // ═══════════════════════════════════════════════════════════════
    case 'dev_filesystem':
      return devFilesystem(params, params.userId);

    case 'dev_search':
      return devSearch(params, params.userId);

    case 'dev_intelligence':
      return devIntelligence(params, params.userId);

    case 'dev_debug':
      return devDebug(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // WEB & FRONTEND TOOLS
    // ═══════════════════════════════════════════════════════════════
    case 'web_analyze':
      return webAnalyze(params, params.userId);

    case 'web_scaffold':
      return webScaffold(params, params.userId);

    case 'web_optimize':
      return webOptimize(params, params.userId);

    case 'web_transform':
      return webTransform(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // AGENT INTELLIGENCE
    // ═══════════════════════════════════════════════════════════════
    case 'agent_memory':
      return agentMemory(params, params.userId);

    case 'agent_safety':
      return agentSafety(params, params.userId);

    case 'agent_ui':
      return agentUI(params, params.userId);

    case 'agent_control':
      return agentControl(params, params.userId);

    case 'editor_select':
      return editorSelect(params, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // AUDIO OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'analyze_audio':
      return analyzeAudio(params.path || params.file, params.userId);

    case 'transcribe_audio':
      return transcribeAudio(
        params.path || params.file,
        params.language || 'en',
        params.userId
      );

    case 'convert_audio':
      return convertAudio(
        params.path || params.file,
        params.format || 'mp3',
        params.userId
      );

    // ═══════════════════════════════════════════════════════════════
    // CODE OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'analyze_code':
      return analyzeCode(params.code, params.language || 'auto', params.userId);

    case 'format_code':
      return formatCode(params.code, params.language, params.userId);

    case 'lint_code':
      return lintCode(
        params.code,
        params.language || 'javascript',
        params.userId
      );

    case 'parse_ast':
      return analyzeCode(params.code, params.language, params.userId); // Uses Tree-sitter in analyzeCode

    case 'run_code':
      return runCode(params.code, params.language, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // EMBEDDINGS / VECTOR SEARCH OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'embed_content':
      return embedContent(
        params.content,
        params.model || 'text-embedding-3-small',
        params.userId
      );

    case 'semantic_search':
      return semanticSearch(
        params.query,
        params.index || params.collection || 'agent_memories',
        params.limit || 10,
        params.userId
      );

    case 'store_vectors':
      // First embed, then store in Qdrant
      const embedResult = await embedContent(
        params.content,
        params.model || 'text-embedding-3-small',
        params.userId
      );
      if (embedResult.success) {
        return storeInQdrant(
          embedResult.embeddings,
          params.metadata || {},
          params.collection || 'agent_memories',
          params.userId
        );
      }
      return embedResult;

    case 'cache_set':
      return cacheInRedis(
        params.key,
        params.value,
        params.ttl || 3600,
        params.userId
      );

    case 'cache_get':
      return getFromRedis(params.key, params.userId);

    // ═══════════════════════════════════════════════════════════════
    // MEMORY OPERATIONS
    // ═══════════════════════════════════════════════════════════════
    case 'save_memory':
      return saveMemory(
        params.key,
        params.content,
        params.tags || [],
        params.userId,
        params.agentId
      );

    case 'load_memory':
      return loadMemory(params.key, params.tags || [], params.userId);

    default:
      return {
        success: false,
        error: `Unknown tool: ${toolName}`,
      };
  }
}

/**
 * Parse tool calls from AI response (for models that support function calling)
 */
export function parseToolCalls(response) {
  // Look for tool call patterns — extract JSON with balanced braces
  const toolCalls = [];
  const toolPattern = /\[TOOL:(\w+)\]\s*\{/g;

  let match;
  while ((match = toolPattern.exec(response)) !== null) {
    const toolName = match[1];
    const jsonStart = match.index + match[0].length - 1; // position of opening {

    // Find matching closing brace (handles nested objects/arrays)
    let depth = 0;
    let inString = false;
    let escape = false;
    let jsonEnd = -1;

    for (let i = jsonStart; i < response.length; i++) {
      const ch = response[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\' && inString) { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === '{' || ch === '[') depth++;
      else if (ch === '}' || ch === ']') {
        depth--;
        if (depth === 0) { jsonEnd = i + 1; break; }
      }
    }

    if (jsonEnd > jsonStart) {
      try {
        const params = JSON.parse(response.slice(jsonStart, jsonEnd));
        toolCalls.push({ tool: toolName, params });
      } catch {
        // Invalid JSON, skip
      }
    }
  }

  return toolCalls;
}

/**
 * Format tool results for AI context
 */
export function formatToolResults(results) {
  return results
    .map((r) => {
      if (r.tool === 'web_search' && r.result.results) {
        const searchResults = r.result.results
          .map(
            (res, i) =>
              `${i + 1}. **${res.title}**\n   ${res.snippet}\n   Source: ${res.url}`
          )
          .join('\n\n');
        return `## Web Search Results for "${r.result.query}":\n\n${searchResults || 'No results found.'}`;
      }

      if (r.tool === 'fetch_url' && r.result.success) {
        return `## Content from ${r.result.url}:\n**Title:** ${r.result.title}\n\n${r.result.content.slice(0, 3000)}...`;
      }

      if (r.tool === 'get_current_time' && r.result.success) {
        return `## Current Time (${r.result.timezone}):\n${r.result.formatted}`;
      }

      if (r.tool === 'calculate' && r.result.success) {
        return `## Calculation:\n${r.result.expression} = **${r.result.formatted}**`;
      }

      if (r.tool === 'create_file' && r.result.success) {
        return `## File Created:\n**${r.result.filename}** (${r.result.size} bytes)\nLocation: ${r.result.folder}\n[Download](${r.result.downloadUrl})`;
      }

      if (r.tool === 'read_file' && r.result.success) {
        const preview =
          r.result.content.length > 2000
            ? r.result.content.slice(0, 2000) + '\n... (truncated)'
            : r.result.content;
        return `## File: ${r.result.filename}\n\`\`\`\n${preview}\n\`\`\``;
      }

      if (r.tool === 'modify_file' && r.result.success) {
        return `## File Modified:\n**${r.result.filename}** ${r.result.mode === 'append' ? 'appended' : 'replaced'} (${r.result.size} bytes)`;
      }

      if (r.tool === 'list_files' && r.result.success) {
        const fileList =
          r.result.files.length > 0
            ? r.result.files
                .map(
                  (f) =>
                    `- ${f.type === 'folder' ? '📁' : '📄'} ${f.name}${f.size ? ` (${f.size} bytes)` : ''}`
                )
                .join('\n')
            : 'No files found';
        return `## Files in ${r.result.folder}:\n${fileList}\n\nTotal: ${r.result.totalFiles} files, ${r.result.totalFolders} folders`;
      }

      if (r.tool === 'delete_file' && r.result.success) {
        return `## File Deleted:\n**${r.result.filename}** has been removed.`;
      }

      if (r.tool === 'generate_image' && r.result.success) {
        // Only return the markdown image — no download links, no raw URLs, no metadata
        // The frontend UI handles image display, download buttons, and preview modal
        const imageUrl = r.result.downloadUrl || (r.result.url && !r.result.url.startsWith('data:') ? r.result.url : null);
        if (imageUrl) {
          return `![Generated Image](${imageUrl})`;
        }
        return 'Image generated successfully.';
      }

      if (r.tool === 'generate_video' && r.result.success) {
        if (r.result.status === 'processing') {
          return `## Video Processing:\n**Prompt:** ${r.result.prompt}\n⏳ ${r.result.message}`;
        }
        return `## Video Generated:\n**Prompt:** ${r.result.prompt}\n**Duration:** ${r.result.duration}\n${r.result.downloadUrl ? `[Download Video](${r.result.downloadUrl})` : ''}\n${r.result.videoUrl ? `[View Video](${r.result.videoUrl})` : ''}`;
      }

      if (r.tool === 'convert_image' && r.result.success) {
        const parts = ['## Image Converted!', `**Format:** ${r.result.format}`];
        if (r.result.downloadUrl) {
          parts.push(
            `\n[📥 Download ${r.result.format}](${r.result.downloadUrl})`
          );
        }
        if (r.result.image) {
          parts.push(`\n![Converted Image](${r.result.image})`);
        }
        return parts.join('\n');
      }

      return `## Tool Result (${r.tool}):\n${JSON.stringify(r.result, null, 2)}`;
    })
    .join('\n\n---\n\n');
}

/**
 * Get tool descriptions for system prompt
 */
export function getToolDescriptions() {
  return `
## Available Tools (70+ capabilities)

Use this format to invoke tools:
[TOOL:tool_name]{"param1": "value1", "param2": "value2"}

### 🔧 UTILITY TOOLS
- **web_search** — Search the web: [TOOL:web_search]{"query": "latest AI news"}
- **fetch_url** — Fetch webpage content: [TOOL:fetch_url]{"url": "https://example.com"}
- **get_current_time** — Current date/time: [TOOL:get_current_time]{"timezone": "America/New_York"}
- **calculate** — Math calculations: [TOOL:calculate]{"expression": "sqrt(144) + 5^2"}
- **get_weather** — Weather forecast: [TOOL:get_weather]{"location": "London", "units": "metric"}

### 📁 FILE & FOLDER TOOLS
- **create_file** — Create a file: [TOOL:create_file]{"filename": "script.py", "content": "print('Hi!')", "folder": ""}
- **read_file** — Read file contents: [TOOL:read_file]{"filename": "notes.txt"}
- **write_file** — Create or overwrite: [TOOL:write_file]{"filename": "app.js", "content": "...", "folder": "src"}
- **modify_file** — Edit file: [TOOL:modify_file]{"filename": "app.js", "content": "new text", "mode": "replace|append|find_replace|insert_at_line"}
- **list_files** — List files: [TOOL:list_files]{"folder": "documents"}
- **delete_file** — Delete a file: [TOOL:delete_file]{"filename": "old.txt"}
- **file_exists** — Check existence: [TOOL:file_exists]{"path": "config.json"}
- **get_project_tree** — Directory tree: [TOOL:get_project_tree]{"folder": "", "max_depth": 3}
- **create_folder** — Create folder: [TOOL:create_folder]{"path": "projects/new"}
- **list_folders** — List subfolders: [TOOL:list_folders]{"folder": ""}
- **move_file** / **copy_file** / **rename_file** — File operations
- **zip_files** — Compress to ZIP: [TOOL:zip_files]{"files": ["a.txt", "b.txt"], "output": "archive.zip"}
- **unzip_files** — Extract ZIP: [TOOL:unzip_files]{"file": "archive.zip", "destination": "extracted"}

### 📄 DOCUMENT PARSING
- **parse_pdf** — Extract from PDF: [TOOL:parse_pdf]{"file": "document.pdf"}
- **parse_docx** — Extract from DOCX: [TOOL:parse_docx]{"file": "report.docx"}
- **parse_csv** — Parse CSV data: [TOOL:parse_csv]{"file": "data.csv", "limit": 50}
- **parse_markdown** — Render Markdown: [TOOL:parse_markdown]{"content": "# Hello"}
- **extract_text** — Auto-detect and extract: [TOOL:extract_text]{"file": "document.pdf"}

### 🖼️ IMAGE TOOLS
- **generate_image** — AI image (DALL-E 3): [TOOL:generate_image]{"prompt": "sunset over mountains", "style": "realistic"}
  Styles: realistic, artistic, anime, oil-painting, watercolor, digital-art, 3d-render, pixel-art
- **view_image** — Image metadata: [TOOL:view_image]{"file": "photo.jpg"}
- **resize_image** — Resize: [TOOL:resize_image]{"file": "photo.jpg", "width": 800, "height": 600}
- **crop_image** — Crop region: [TOOL:crop_image]{"file": "photo.jpg", "x": 100, "y": 100, "width": 400, "height": 300}
- **edit_image** — Apply filters: [TOOL:edit_image]{"file": "photo.jpg", "operations": [{"name": "blur", "value": 3}, "grayscale"]}
- **convert_image** — Convert format: [TOOL:convert_image]{"image_url": "photo.jpg", "format": "png"}
- **ocr_image** — Extract text (OCR): [TOOL:ocr_image]{"file": "screenshot.png", "language": "eng"}
- **image_create** — Advanced creation: [TOOL:image_create]{"action": "generate|blank|gradient|pattern|screenshot", ...}
- **image_transform** — Transform: [TOOL:image_transform]{"action": "resize|crop|rotate|flip|pad", ...}
- **image_convert** — Format convert: [TOOL:image_convert]{"action": "format|compress|optimize", ...}
- **image_compose** — Composite/layer: [TOOL:image_compose]{"action": "overlay|watermark|collage|merge", ...}
- **image_filter** — Filters/effects: [TOOL:image_filter]{"action": "blur|sharpen|brightness|contrast|grayscale", ...}
- **image_analyze** — Deep analysis: [TOOL:image_analyze]{"action": "metadata|histogram|dominant_colors|compare", ...}
- **image_batch** — Batch process: [TOOL:image_batch]{"action": "resize_all|convert_all|watermark_all", ...}
- **image_background** — Background ops: [TOOL:image_background]{"action": "remove|replace|blur", ...}
- **image_face** — Face detection: [TOOL:image_face]{"action": "detect|blur|crop", ...}
- **image_ai** — AI vision: [TOOL:image_ai]{"action": "analyze|describe|classify|generate", ...}
- **image_export** — Export/optimize: [TOOL:image_export]{"action": "web|print|social|favicon", ...}

### 🎥 VIDEO TOOLS
- **generate_video** — AI video: [TOOL:generate_video]{"prompt": "cat playing", "duration": 4}
- **analyze_video** — Video metadata: [TOOL:analyze_video]{"file": "video.mp4"}
- **trim_video** — Trim segment: [TOOL:trim_video]{"file": "video.mp4", "start": 0, "end": 10}
- **extract_frames** — Extract frames: [TOOL:extract_frames]{"file": "video.mp4", "timestamps": [1, 5, 10]}
- **convert_video** — Convert format: [TOOL:convert_video]{"file": "video.avi", "format": "mp4"}
- **video_transform** — Transform: [TOOL:video_transform]{"action": "trim|split|concat|speed|reverse|loop", ...}
- **video_convert** — Advanced convert: [TOOL:video_convert]{"action": "format|codec|resolution|compress", ...}
- **video_analyze** — Deep analysis: [TOOL:video_analyze]{"action": "info|scenes|quality|compare", ...}
- **video_overlay** — Overlays: [TOOL:video_overlay]{"action": "text|image|watermark|subtitle", ...}
- **video_filter** — Filters: [TOOL:video_filter]{"action": "color|blur|stabilize|denoise", ...}
- **video_audio** — Audio ops: [TOOL:video_audio]{"action": "extract|replace|mix|volume|mute", ...}
- **video_ai** — AI video: [TOOL:video_ai]{"action": "generate|upscale|interpolate|style", ...}
- **video_batch** — Batch process: [TOOL:video_batch]{"action": "convert_all|thumbnail_all|compress_all", ...}

### 🔊 AUDIO TOOLS
- **analyze_audio** — Audio metadata: [TOOL:analyze_audio]{"file": "audio.mp3"}
- **transcribe_audio** — Speech to text (Whisper): [TOOL:transcribe_audio]{"file": "speech.mp3", "language": "en"}
- **convert_audio** — Convert format: [TOOL:convert_audio]{"file": "audio.wav", "format": "mp3"}

### 💻 CODE TOOLS
- **analyze_code** — Analyze structure (Tree-sitter AST): [TOOL:analyze_code]{"code": "function hello() {...}", "language": "javascript"}
- **format_code** — Format with Prettier: [TOOL:format_code]{"code": "const x=1", "language": "javascript"}
- **lint_code** — Lint with ESLint: [TOOL:lint_code]{"code": "var x = 1", "language": "javascript"}
- **run_code** — Execute in sandbox: [TOOL:run_code]{"code": "console.log(2+2)", "language": "javascript"}
- **parse_ast** — Parse AST: [TOOL:parse_ast]{"code": "...", "language": "javascript"}

### 📦 ARCHIVE TOOLS
- **archive_core** — Create/extract: [TOOL:archive_core]{"action": "create|extract|list|info", ...}
- **archive_edit** — Edit contents: [TOOL:archive_edit]{"action": "add|remove|rename|update", ...}
- **archive_structure** — Structure: [TOOL:archive_structure]{"action": "tree|find|diff|validate", ...}
- **archive_security** — Security: [TOOL:archive_security]{"action": "encrypt|decrypt|password|verify", ...}
- **archive_bulk** — Bulk ops: [TOOL:archive_bulk]{"action": "merge|split|batch_create|batch_extract", ...}
- **archive_convert** — Convert: [TOOL:archive_convert]{"action": "zip_to_tar|tar_to_zip|compress", ...}
- **archive_intelligence** — Smart analysis: [TOOL:archive_intelligence]{"action": "analyze|deduplicate|optimize", ...}
- **archive_deploy** — Deploy packages: [TOOL:archive_deploy]{"action": "package|publish|install|verify", ...}

### 🔧 DEVELOPER TOOLS
- **dev_filesystem** — File ops: [TOOL:dev_filesystem]{"action": "tree|find|watch|diff|stats", ...}
- **dev_search** — Code search: [TOOL:dev_search]{"action": "grep|regex|find_replace|semantic", ...}
- **dev_intelligence** — Code intelligence: [TOOL:dev_intelligence]{"action": "analyze|refactor|dependencies|complexity", ...}
- **dev_debug** — Debug tools: [TOOL:dev_debug]{"action": "trace|profile|inspect|log", ...}

### 🌐 WEB & FRONTEND TOOLS
- **web_analyze** — Web analysis: [TOOL:web_analyze]{"action": "audit|accessibility|performance|seo", ...}
- **web_scaffold** — Project scaffolding: [TOOL:web_scaffold]{"action": "react|vue|next|html|api", ...}
- **web_optimize** — Optimization: [TOOL:web_optimize]{"action": "minify|bundle|compress|lazy_load", ...}
- **web_transform** — Code transform: [TOOL:web_transform]{"action": "transpile|polyfill|module|convert", ...}

### 🧠 MEMORY & CACHE TOOLS
- **save_memory** — Save to memory: [TOOL:save_memory]{"key": "user_prefs", "content": "likes dark mode", "tags": ["settings"]}
- **load_memory** — Load from memory: [TOOL:load_memory]{"key": "user_prefs"} or [TOOL:load_memory]{"tags": ["settings"]}
- **embed_content** — Create embeddings: [TOOL:embed_content]{"content": "text to embed"}
- **semantic_search** — Semantic search: [TOOL:semantic_search]{"query": "find similar", "limit": 10}
- **store_vectors** — Store embeddings: [TOOL:store_vectors]{"content": "...", "metadata": {}}
- **cache_set** — Cache value: [TOOL:cache_set]{"key": "result", "value": {}, "ttl": 3600}
- **cache_get** — Get cached: [TOOL:cache_get]{"key": "result"}

### 🤖 AGENT INTELLIGENCE TOOLS
- **agent_memory** — Agent memory: [TOOL:agent_memory]{"action": "save|load|search|clear", ...}
- **agent_safety** — Safety checks: [TOOL:agent_safety]{"action": "check|set_mode|get_permissions", ...}
- **agent_ui** — UI interactions: [TOOL:agent_ui]{"action": "notify|confirm|progress|toast", ...}
- **agent_control** — Control agent: [TOOL:agent_control]{"action": "set_mode|get_status|pause|resume", ...}
- **editor_select** — Editor integration: [TOOL:editor_select]{"action": "select|highlight|navigate|scroll", ...}

IMPORTANT:
- Only use tools when necessary
- Explain results naturally in your response
- Use multiple tools in one response if needed
- For image/video generation, be creative with prompts for better results
`;
}

export default {
  // Tool definitions & conversion (was in tool-definitions.js)
  TOOL_DEFINITIONS,
  getToolsForOpenAI,
  executeToolCall,
  BACKEND_API_URL,

  // Tool categories & descriptions
  TOOL_CATEGORIES,
  getToolDescriptions,

  // Utility tools
  webSearch,
  fetchUrl,
  getCurrentTime,
  calculate,

  // File operations
  createFile,
  readFile,
  modifyFile,
  listFiles,
  deleteFile,
  createFolder,
  listFolders,
  moveFile,
  copyFile,
  renameFile,
  zipFiles,
  unzipFiles,

  // Document parsing
  parsePdf,
  parseDocx,
  parseCsv,
  parseMarkdown,
  extractText,

  // Image operations
  generateImage,
  convertImage,
  viewImage,
  resizeImage,
  cropImage,
  ocrImage,
  editImage,

  // Video operations
  generateVideo,
  analyzeVideo,
  trimVideo,
  extractFrames,
  convertVideo,

  // Audio operations
  analyzeAudio,
  transcribeAudio,
  convertAudio,

  // Code operations
  analyzeCode,
  formatCode,
  lintCode,
  runCode,

  // Embeddings / Vector Search
  embedContent,
  storeInQdrant,
  semanticSearch,
  cacheInRedis,
  getFromRedis,

  // Weather
  getWeather,

  // Extended file operations
  writeFile,
  fileExists,
  getProjectTree,

  // Memory operations
  saveMemory,
  loadMemory,

  // Core functions
  executeTool,
  parseToolCalls,
  formatToolResults,
};
