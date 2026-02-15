// ═══════════════════════════════════════════════════════════════════
// TOOL DEFINITIONS — Real LLM Tool Calling
// ═══════════════════════════════════════════════════════════════════
// Backend defines tools → tool definitions with input_schema
// Model chooses → LLM decides tool usage from conversation context
// Backend executes → runs the actual function (DALL-E, DuckDuckGo, etc.)
// Results fed back → tool_result goes back to model
// Frontend just renders → zero tool routing logic
// ═══════════════════════════════════════════════════════════════════

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ||
  process.env.BACKEND_URL ||
  'http://localhost:3005';

// ═══════════════════════════════════════════════════════════════════
// TYPE DEFINITIONS (JSDoc)
// ToolDefinition: { name: string, description: string, input_schema: { type: 'object', properties: {}, required?: string[] } }
// ToolCall: { id: string, name: string, input: {} }
// StreamResult: { success: boolean, text: string, finishReason: string, toolCalls?: ToolCall[] }
// ═══════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
// TOOL DEFINITIONS — Anthropic format (input_schema)
// These are the bullets in the gun. All agents share them.
// The LLM sees these and decides when to use them.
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
          enum: [
            'format',
            'compress',
            'responsive',
            'thumbnail',
            'auto_orient',
          ],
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
      'Text overlays, watermarks, compositing, merging, collages, drop shadow. Actions: text_overlay (styled text on image), watermark (text/image with position/opacity/tiling), composite (overlay with blend modes), merge (join images), collage (grid layout), shadow (add drop shadow behind image).',
    input_schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Base image path, filename, or URL',
        },
        action: {
          type: 'string',
          description: 'Composition type',
          enum: [
            'text_overlay',
            'watermark',
            'composite',
            'merge',
            'collage',
            'shadow',
          ],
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
      'Apply visual filters and effects. Pass array of filters in order: blur, sharpen, grayscale, sepia, invert, brightness, contrast, saturation, hue, gamma, normalize, threshold, tint, posterize, pixelate, median, clahe, vignette, noise, vintage (preset), warm, cool, emboss, edge_detect.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        filters: {
          type: 'array',
          description:
            'Filters to apply: [{name: "blur", value: 5}, {name: "grayscale"}, {name: "brightness", value: 1.3}]',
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
      'Image analysis, metadata, validation, hashing, EXIF data, integrity check, perceptual hash, similarity. Actions: metadata (dimensions/format/channels/EXIF), stats (pixel statistics), validate (check constraints), hash (MD5/SHA256), dominant_colors (palette), histogram, exif (full EXIF/ICC/XMP), corruption (integrity check), perceptual_hash (pHash fingerprint), similarity (compare two images).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Analysis type',
          enum: [
            'metadata',
            'stats',
            'validate',
            'hash',
            'dominant_colors',
            'histogram',
            'exif',
            'corruption',
            'perceptual_hash',
            'similarity',
          ],
        },
        options: {
          type: 'object',
          description:
            'validate: {max_width, max_height, max_size, allowed_formats, aspect_ratio}. hash: {algorithm}. dominant_colors: {count}. similarity: {compare_file (required), threshold}. perceptual_hash: {size}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_batch',
    description:
      'Bulk image processing pipeline. Apply chained operations to multiple images. Each operation = {tool, action, options}.',
    input_schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Image paths/filenames to process',
        },
        operations: {
          type: 'array',
          description:
            'Pipeline: [{tool: "image_transform", action: "resize", options: {width: 800}}, {tool: "image_convert", action: "format", options: {format: "webp"}}]',
          items: {
            type: 'object',
            properties: {
              tool: { type: 'string' },
              action: { type: 'string' },
              options: { type: 'object' },
            },
            required: ['tool', 'action'],
          },
        },
        options: {
          type: 'object',
          description: 'Batch options: {fail_mode: "continue"|"stop"}',
        },
      },
      required: ['files', 'operations'],
    },
  },
  {
    name: 'image_background',
    description:
      'Background removal, replacement, and blur (portrait mode). Actions: remove (transparent PNG — uses AI segmentation or color thresholding), replace (swap background color/image), blur (blur background while keeping foreground sharp).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Background operation',
          enum: ['remove', 'replace', 'blur'],
        },
        options: {
          type: 'object',
          description:
            'remove: {target_color, tolerance}. replace: {color OR background_image}. blur: {blur/sigma (default 15)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_face',
    description:
      'Face detection, blurring, cropping, and landmark detection. Actions: detect (bounding boxes + confidence), blur_faces (blur all faces), crop_face (crop to largest face with padding), landmarks (facial feature points), count (just count faces).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Face operation',
          enum: ['detect', 'blur_faces', 'crop_face', 'landmarks', 'count'],
        },
        options: {
          type: 'object',
          description:
            'blur_faces: {blur/sigma}. crop_face: {padding (0-1, default 0.3)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_ai',
    description:
      'AI-powered image understanding via vision models (GPT-4o, Claude, Gemini). Actions: describe (caption), analyze (detailed breakdown of objects/scene/colors/text/mood), extract_text (AI OCR — better than traditional OCR for complex layouts), compare (diff two images), classify (type/genre/rating/tags JSON), qa (answer a specific question about the image).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'AI analysis type',
          enum: [
            'describe',
            'analyze',
            'extract_text',
            'compare',
            'classify',
            'qa',
          ],
        },
        options: {
          type: 'object',
          description:
            'describe: {detail: "brief"|"full"}. analyze: {focus}. extract_text: {language}. compare: {file_b (required)}. classify: {}. qa: {question (required)}. Any: {provider: "openai"|"anthropic"|"gemini"}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_export',
    description:
      'Export images to non-image formats. Actions: ascii (convert to ASCII art text), base64 (export as base64 string), data_url (export as data:image/... URL), raw_pixels (export raw RGBA pixel data).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Export format',
          enum: ['ascii', 'base64', 'data_url', 'raw_pixels'],
        },
        options: {
          type: 'object',
          description:
            'ascii: {width (chars, default 80), charset}. base64: {format, quality}. data_url: {format, quality}. raw_pixels: {channels}.',
        },
      },
      required: ['file', 'action'],
    },
  },

  // AI-powered image tools (kept separate — these use external AI services)
  {
    name: 'generate_image',
    description:
      'Generate an AI image from a text description using DALL-E 3. Use when the user asks to create, generate, draw, or make an image, picture, artwork, illustration, or photo. Images are saved to permanent storage and returned as URLs.',
    input_schema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed description of the image to generate',
        },
        style: {
          type: 'string',
          description: 'Art style',
          enum: [
            'realistic',
            'artistic',
            'anime',
            'oil-painting',
            'watercolor',
            'digital-art',
            '3d-render',
            'pixel-art',
          ],
        },
        width: {
          type: 'number',
          description: 'Image width — use 1024 for square/portrait, 1792 for landscape',
        },
        height: {
          type: 'number',
          description: 'Image height — use 1024 for square/landscape, 1792 for portrait',
        },
      },
      required: ['prompt'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // VIDEO TOOLS — 8 consolidated action-based tools
  // ───────────────────────────────────────────────────────────────
  {
    name: 'video_transform',
    description:
      'Temporal & spatial transformations on video. Actions: trim (cut segment by start/end), split (divide into N equal parts), concat (join multiple videos), speed (change playback speed 0.25x–4x), resize (scale to width×height), crop_platform (auto-crop for instagram/tiktok/youtube/twitter).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Transformation to apply',
          enum: ['trim', 'split', 'concat', 'speed', 'resize', 'crop_platform'],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. trim: {start, end}. split: {parts}. concat: {files}. speed: {factor}. resize: {width, height}. crop_platform: {platform}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_convert',
    description:
      'Format conversion, compression, GIF creation, thumbnails. Actions: format (MP4/WebM/AVI/MOV/MKV), compress (reduce file size), gif (video to animated GIF), thumbnail (extract poster frame), responsive (multiple resolution variants).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Conversion type',
          enum: ['format', 'compress', 'gif', 'thumbnail', 'responsive'],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. format: {format}. compress: {quality, max_size, target_bitrate}. gif: {start, duration, width, fps}. thumbnail: {timestamp, width, height}. responsive: {sizes}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_analyze',
    description:
      'Inspect and analyze video files. Actions: metadata (codec, resolution, duration, bitrate), scenes (detect scene changes), silence (find silent segments), validate (check file integrity).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Analysis type',
          enum: ['metadata', 'scenes', 'silence', 'validate'],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. scenes: {threshold}. silence: {threshold, min_duration}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_overlay',
    description:
      'Text, subtitles, watermarks, lower-thirds, and hooks on video. Actions: text, subtitle_burn, watermark, lower_third, hook.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Overlay type',
          enum: ['text', 'subtitle_burn', 'watermark', 'lower_third', 'hook'],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. text: {text, x, y, font_size, font_color, bg_color, start_time, end_time}. subtitle_burn: {subtitle_file, font_size, font_color}. watermark: {watermark_file, position, opacity, scale}. lower_third: {name, title, duration}. hook: {text, duration, font_size}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_filter',
    description:
      'Color correction, effects, stabilization. Actions: color_correct (brightness/contrast/saturation/gamma), cinematic (film look), brightness, contrast, blur_bg (blur background), speed_ramp (variable speed), stabilize (reduce shake).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Filter to apply',
          enum: [
            'color_correct',
            'cinematic',
            'brightness',
            'contrast',
            'blur_bg',
            'speed_ramp',
            'stabilize',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. color_correct: {brightness, contrast, saturation, gamma}. cinematic: {letterbox, color_temp, vignette, grain}. brightness: {level}. contrast: {level}. blur_bg: {blur_radius}. speed_ramp: {keyframes}. stabilize: {shakiness}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_audio',
    description:
      'Audio track manipulation. Actions: extract (pull audio to MP3/WAV/AAC), replace (swap audio track), volume (adjust level), normalize (auto-level), fade (in/out fades), remove_noise (reduce noise), mute (strip audio).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Audio operation',
          enum: [
            'extract',
            'replace',
            'volume',
            'normalize',
            'fade',
            'remove_noise',
            'mute',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. extract: {format}. replace: {audio_file}. volume: {level (0-3)}. fade: {fade_in, fade_out}. remove_noise: {intensity}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_ai',
    description:
      'AI-powered video analysis using GPT-4o vision and Azure. Actions: describe (content description from frames), transcribe (Whisper speech-to-text), highlights (find key moments), caption (auto-generate subtitles), moderate (content safety check), smart_crop (AI-guided crop).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Video path, filename, or URL' },
        action: {
          type: 'string',
          description: 'AI analysis type',
          enum: [
            'describe',
            'transcribe',
            'highlights',
            'caption',
            'moderate',
            'smart_crop',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. describe: {detail, frame_count}. transcribe: {language}. highlights: {count, frame_count}. caption: {language, format}. moderate: {frame_count}. smart_crop: {width, height}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_batch',
    description:
      'Multi-step batch processing. Actions: process (apply one operation to multiple files), pipeline (chain multiple operations on one video sequentially).',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Batch type',
          enum: ['process', 'pipeline'],
        },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of video file paths (for process action)',
        },
        file: {
          type: 'string',
          description: 'Single video file (for pipeline action)',
        },
        operation: {
          type: 'object',
          description:
            'For process: single operation {tool, action, options} to apply to all files',
        },
        steps: {
          type: 'array',
          items: { type: 'object' },
          description:
            'For pipeline: array of steps [{tool, action, options}] to chain on one video',
        },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // ARCHIVE / ZIP TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'archive_core',
    description:
      'Core archive operations: create, extract, repack, rename, compress, split, merge. Actions: create (build ZIP/TAR/TAR.GZ from files or directory), extract (unpack archive with optional filter), repack (re-create with new settings), rename (rename files inside archive), compress (change compression level), split (divide into parts), merge (combine multiple archives).',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Operation to perform',
          enum: [
            'create',
            'extract',
            'repack',
            'rename',
            'compress',
            'split',
            'merge',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. create: {files, format, name, compressionLevel, baseDir}. extract: {filter, flat, maxSize}. repack: {format, compressionLevel, name}. rename: {renames}. compress: {level}. split: {partSize}. merge: {archives}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_edit',
    description:
      'Smart ZIP editing without full extract. Actions: add_files, remove_files, replace_file, edit_text, patch_config, fix_paths.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Edit operation',
          enum: [
            'add_files',
            'remove_files',
            'replace_file',
            'edit_text',
            'patch_config',
            'fix_paths',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. add_files: {files, basePath}. remove_files: {names, patterns}. replace_file: {target, content/sourceFile}. edit_text: {target, find, replace}. patch_config: {target, patches}. fix_paths: {targetOS}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_structure',
    description:
      'Inspect and transform archive structure. Actions: inspect, detect_missing, validate_layout, normalize, flatten, nest, naming.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Structure operation',
          enum: [
            'inspect',
            'detect_missing',
            'validate_layout',
            'normalize',
            'flatten',
            'nest',
            'naming',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. inspect: {showContent, maxPreview}. detect_missing: {expected}. validate_layout: {rules}. normalize: {stripPrefix}. nest: {folder}. naming: {convention}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_security',
    description:
      'Security & safety checks on archives. Actions: zip_bomb_check, size_limit, symlink_check, password_detect, encrypt, scan.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Security check to run',
          enum: [
            'zip_bomb_check',
            'size_limit',
            'symlink_check',
            'password_detect',
            'encrypt',
            'scan',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. size_limit: {maxSize, maxFiles}. encrypt: {password}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_bulk',
    description:
      'Bulk operations on multiple archives. Actions: bulk_extract, bulk_rezip, auto_rename, deduplicate, chunk.',
    input_schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Primary archive path, filename, or URL',
        },
        action: {
          type: 'string',
          description: 'Bulk operation',
          enum: [
            'bulk_extract',
            'bulk_rezip',
            'auto_rename',
            'deduplicate',
            'chunk',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. bulk_extract: {archives}. bulk_rezip: {archives, excludePatterns, includePatterns}. auto_rename: {pattern, startIndex}. deduplicate: {strategy}. chunk: {chunkSize}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_convert',
    description:
      'Format conversion between archive types. Actions: zip_to_tar, tar_to_zip, zip_to_targz, targz_to_zip, zip_to_7z, rar_extract, fix_line_endings.',
    input_schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Archive path, filename, or URL to convert',
        },
        action: {
          type: 'string',
          description: 'Conversion format',
          enum: [
            'zip_to_tar',
            'tar_to_zip',
            'zip_to_targz',
            'targz_to_zip',
            'zip_to_7z',
            'rar_extract',
            'fix_line_endings',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. zip_to_targz: {level}. fix_line_endings: {target, fileTypes}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_intelligence',
    description:
      'AI-powered content analysis of archives. Actions: summarize, find_files, search_text, auto_readme, detect_project, flag_secrets.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive path, filename, or URL' },
        action: {
          type: 'string',
          description: 'Intelligence operation',
          enum: [
            'summarize',
            'find_files',
            'search_text',
            'auto_readme',
            'detect_project',
            'flag_secrets',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. find_files: {pattern, extensions, minSize, maxSize}. search_text: {query, caseSensitive, maxResults, fileTypes}. flag_secrets: {scanAllFiles}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_deploy',
    description:
      'Dev/deployment packaging. Actions: package_build, prepare_deploy, inject_env, strip_dev, size_optimize, version_tag.',
    input_schema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Archive or directory path' },
        action: {
          type: 'string',
          description: 'Deploy operation',
          enum: [
            'package_build',
            'prepare_deploy',
            'inject_env',
            'strip_dev',
            'size_optimize',
            'version_tag',
          ],
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. package_build: {buildDir, outputName, include, exclude}. prepare_deploy: {platform, stripDev, injectFiles}. inject_env: {envVars, targetFile, mode}. strip_dev: {extraPatterns}. size_optimize: {removeEmpty, dedup, maxFileSize}. version_tag: {version, buildNumber}.',
        },
      },
      required: ['action'],
    },
  },

  // ───────────────────────────────────────────────────────────────
  // DEVELOPER TOOLS
  // ───────────────────────────────────────────────────────────────
  {
    name: 'dev_filesystem',
    description:
      'Project filesystem intelligence — tree views, file stats, diffs, duplicates, disk usage.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Filesystem operation',
          enum: [
            'project_tree',
            'file_exists',
            'file_stats',
            'diff_files',
            'find_duplicates',
            'disk_usage',
          ],
        },
        path: { type: 'string', description: 'File or directory path' },
        target: {
          type: 'string',
          description: 'Second file path for diff operations',
        },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_search',
    description:
      'Advanced search across project files — grep, find by name/content, regex search, find-and-replace.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Search operation',
          enum: [
            'grep',
            'find_by_name',
            'find_by_content',
            'regex_search',
            'replace_in_files',
            'find_and_replace',
          ],
        },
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
    description:
      'Code intelligence — symbol extraction, reference finding, language detection, import analysis, framework detection, code outline.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Intelligence operation',
          enum: [
            'get_symbols',
            'find_references',
            'go_to_definition',
            'detect_language',
            'analyze_imports',
            'detect_framework',
            'get_outline',
          ],
        },
        file: { type: 'string', description: 'File path to analyze' },
        symbol: {
          type: 'string',
          description: 'Symbol name for reference/definition lookup',
        },
        directory: {
          type: 'string',
          description: 'Directory for project-wide analysis',
        },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_debug',
    description:
      'Debugging tools — error parsing, stack trace analysis, lint checking, dependency audit, dead code detection, TODO scanning, env checking.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Debug operation',
          enum: [
            'parse_error',
            'analyze_stacktrace',
            'lint_check',
            'dependency_audit',
            'dead_code',
            'todos_scan',
            'env_check',
          ],
        },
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
    description:
      'Web analysis — HTML validation, CSS analysis, accessibility audit (WCAG), responsive audit, SEO audit, performance audit, bundle analysis.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Analysis operation',
          enum: [
            'html_validate',
            'css_analyze',
            'accessibility_audit',
            'responsive_audit',
            'seo_audit',
            'performance_audit',
            'bundle_analyze',
          ],
        },
        file: { type: 'string', description: 'File path to analyze' },
        content: { type: 'string', description: 'HTML/CSS content to analyze' },
        directory: {
          type: 'string',
          description: 'Directory for project-wide audits',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_scaffold',
    description:
      'Generate web scaffolding — React/Next.js components, routes, forms, auth flows, state stores, API clients, hooks.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Scaffold operation',
          enum: [
            'component',
            'route',
            'form',
            'auth_flow',
            'state_store',
            'api_client',
            'hook',
            'context',
          ],
        },
        name: {
          type: 'string',
          description: 'Name for the generated scaffold',
        },
        template: { type: 'string', description: 'Template type' },
        props: {
          type: 'array',
          description: 'Component props',
          items: { type: 'string' },
        },
        fields: {
          type: 'array',
          description: 'Form fields',
          items: { type: 'object' },
        },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_optimize',
    description:
      'Web optimization — meta tags (OG/Twitter), sitemaps, robots.txt, PWA manifest, service workers, caching strategies.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Optimization operation',
          enum: [
            'meta_tags',
            'sitemap',
            'robots_txt',
            'manifest',
            'service_worker',
            'caching_strategy',
          ],
        },
        title: { type: 'string', description: 'Page/app title' },
        description: { type: 'string', description: 'Page/app description' },
        url: { type: 'string', description: 'Base URL' },
        baseUrl: { type: 'string', description: 'Base URL for sitemap/robots' },
        pages: {
          type: 'array',
          description: 'Pages for sitemap',
          items: { type: 'object' },
        },
        options: { type: 'object', description: 'Action-specific options' },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_transform',
    description:
      'Web transforms — Tailwind config, dark mode setup, PWA setup, responsive wrapper components, CSS/JS animations.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Transform operation',
          enum: [
            'tailwind_config',
            'dark_mode',
            'pwa_setup',
            'responsive_wrapper',
            'animation',
          ],
        },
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
    description:
      'Persistent agent memory — save, retrieve, clear, search, and get stats on stored knowledge. Use to remember user preferences, facts, project context across sessions.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['save', 'get', 'clear', 'stats', 'search'],
          description: 'Memory operation to perform',
        },
        key: { type: 'string', description: 'Memory key (for save/get/clear)' },
        value: { type: 'string', description: 'Value to store (for save)' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags for organizing memories',
        },
        importance: {
          type: 'number',
          description: 'Importance score 1-10 (default: 5)',
        },
        query: {
          type: 'string',
          description: 'Search query (for search action)',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_safety',
    description:
      'Permission and safety checks — request user approval for destructive actions, check permissions against current mode, validate actions for dangerous patterns, view audit log.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'request_approval',
            'check_permission',
            'validate_action',
            'audit_log',
          ],
          description: 'Safety operation to perform',
        },
        target_action: {
          type: 'string',
          description:
            'The action to check/approve (e.g., "delete_file", "deploy_production")',
        },
        target_params: {
          type: 'object',
          description: 'Parameters of the action to validate',
        },
        reason: {
          type: 'string',
          description: 'Reason for the approval request',
        },
        severity: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'Severity level',
        },
        limit: {
          type: 'number',
          description: 'Max audit log entries to return (default: 50)',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_ui',
    description:
      'UI notifications and user interaction — show messages/warnings/errors, ask user questions with options, display toasts, show progress indicators.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'show_message',
            'show_warning',
            'show_error',
            'ask_user',
            'show_toast',
            'show_progress',
          ],
          description: 'UI action to perform',
        },
        text: { type: 'string', description: 'Message text to display' },
        title: { type: 'string', description: 'Title for the notification' },
        question: {
          type: 'string',
          description: 'Question to ask the user (for ask_user)',
        },
        options: {
          type: 'array',
          items: { type: 'string' },
          description: 'Options for the user to choose from',
        },
        input_type: {
          type: 'string',
          enum: ['text', 'choice', 'confirm', 'number'],
          description: 'Input type for ask_user',
        },
        duration: {
          type: 'number',
          description: 'Display duration in ms (0 = until dismissed)',
        },
        percent: {
          type: 'number',
          description: 'Progress percentage 0-100 (-1 = indeterminate)',
        },
        label: { type: 'string', description: 'Progress label text' },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_control',
    description:
      'Agent mode and task control — switch modes (chat/dev/review/plan/safe), get agent state, cancel tasks, set context.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'set_mode',
            'get_state',
            'cancel_task',
            'set_context',
          ],
          description: 'Control action to perform',
        },
        mode: {
          type: 'string',
          enum: ['chat', 'dev', 'review', 'plan', 'safe'],
          description: 'Agent mode to set (for set_mode)',
        },
        task_id: { type: 'string', description: 'Task ID to cancel' },
        key: { type: 'string', description: 'Context key (for set_context)' },
        value: {
          type: 'string',
          description: 'Context value (for set_context)',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'editor_select',
    description:
      'Editor selection and cursor — get current text selection, insert text at cursor, replace selection, get cursor position. Enables precise code editing at the editor level.',
    input_schema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'get_selection',
            'insert_at_cursor',
            'replace_selection',
            'get_cursor_position',
          ],
          description: 'Editor action to perform',
        },
        text: { type: 'string', description: 'Text to insert or replace with' },
        file: {
          type: 'string',
          description: 'File path (optional, uses active file if omitted)',
        },
        line: { type: 'number', description: 'Line number for insertion' },
        column: { type: 'number', description: 'Column number for insertion' },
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
      'Create a new downloadable file. ONLY use when the user explicitly asks to save, download, or create a file they can access later. Do NOT use this when users ask to "write code" or "show code" — for those requests, write the code directly in your response using markdown code blocks instead.',
    input_schema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name of the file (e.g., "script.py", "notes.txt")',
        },
        content: {
          type: 'string',
          description: 'Content to write to the file',
        },
        folder: {
          type: 'string',
          description: 'Folder path (optional)',
        },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'read_file',
    description:
      'Read the contents of a file. Use when the user asks to view, read, open, or show a file.',
    input_schema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name or path of the file to read',
        },
      },
      required: ['filename'],
    },
  },
  {
    name: 'modify_file',
    description:
      'Modify an existing file. Supports 4 modes: replace (overwrite entire content), append (add to end), find_replace (find specific text and replace it), insert_at_line (insert content at a specific line number).',
    input_schema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name or path of the file to modify',
        },
        content: {
          type: 'string',
          description: 'New content, content to append, replacement text, or text to insert',
        },
        mode: {
          type: 'string',
          description: 'Operation mode',
          enum: ['replace', 'append', 'find_replace', 'insert_at_line'],
        },
        find: {
          type: 'string',
          description: 'Text to find (required for find_replace mode)',
        },
        line: {
          type: 'integer',
          description: 'Line number to insert at (required for insert_at_line mode, 1-based)',
        },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'list_files',
    description:
      'List files and folders in a directory. Use when the user asks to see files, browse folders, or check what exists.',
    input_schema: {
      type: 'object',
      properties: {
        folder: {
          type: 'string',
          description: 'Folder path to list',
        },
      },
      required: [],
    },
  },
  {
    name: 'delete_file',
    description:
      'Delete a file. Use only when the user explicitly asks to delete or remove a file.',
    input_schema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name or path of the file to delete',
        },
      },
      required: ['filename'],
    },
  },
  {
    name: 'move_file',
    description:
      'Move a file to a different location. Use when the user asks to move a file from one folder to another.',
    input_schema: {
      type: 'object',
      properties: {
        source: {
          type: 'string',
          description: 'Current path of the file to move',
        },
        destination: {
          type: 'string',
          description: 'New path/location for the file',
        },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'copy_file',
    description:
      'Copy a file to a new location. Use when the user asks to duplicate, copy, or clone a file.',
    input_schema: {
      type: 'object',
      properties: {
        source: {
          type: 'string',
          description: 'Path of the file to copy',
        },
        destination: {
          type: 'string',
          description: 'Destination path for the copy',
        },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'rename_file',
    description:
      'Rename a file. Use when the user asks to rename or change the name of a file.',
    input_schema: {
      type: 'object',
      properties: {
        old_name: {
          type: 'string',
          description: 'Current name of the file to rename',
        },
        new_name: {
          type: 'string',
          description: 'New name for the file',
        },
      },
      required: ['old_name', 'new_name'],
    },
  },
  {
    name: 'create_folder',
    description:
      'Create a new folder/directory. Use when the user asks to create, make, or add a folder or directory.',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path of the folder to create',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'list_folders',
    description:
      'List folders/directories. Use when the user asks to see folders, directory structure, or subdirectories.',
    input_schema: {
      type: 'object',
      properties: {
        folder: {
          type: 'string',
          description: 'Parent folder to list subdirectories from',
        },
      },
      required: [],
    },
  },
  {
    name: 'zip_files',
    description:
      'Compress files into a ZIP archive. Use when the user asks to zip, compress, or bundle files together.',
    input_schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of file paths to compress',
        },
        output_name: {
          type: 'string',
          description: 'Name of the output ZIP file',
        },
      },
      required: ['files'],
    },
  },
  {
    name: 'unzip_files',
    description:
      'Extract files from a ZIP archive. Use when the user asks to unzip, extract, or decompress a ZIP file.',
    input_schema: {
      type: 'object',
      properties: {
        zip_file: {
          type: 'string',
          description: 'Path to the ZIP file to extract',
        },
        destination: {
          type: 'string',
          description: 'Folder to extract files into',
        },
      },
      required: ['zip_file'],
    },
  },
  {
    name: 'file_exists',
    description:
      'Check if a file or folder exists. Returns true/false without error. Use before reading or modifying to check existence.',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'File or folder path to check',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'get_project_tree',
    description:
      'Get the full directory tree of all files and folders. Returns a recursive tree structure showing the entire project. Use to understand project structure.',
    input_schema: {
      type: 'object',
      properties: {
        folder: {
          type: 'string',
          description: 'Root folder to start from (optional, defaults to root)',
        },
        max_depth: {
          type: 'integer',
          description: 'Maximum depth to recurse (optional, defaults to 10)',
        },
      },
      required: [],
    },
  },
  {
    name: 'write_file',
    description:
      'Write content to a file. Creates the file if it does not exist, overwrites if it does. This is an upsert operation — use when you want to ensure a file has specific content regardless of whether it exists.',
    input_schema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name or path of the file',
        },
        content: {
          type: 'string',
          description: 'Content to write to the file',
        },
        folder: {
          type: 'string',
          description: 'Folder path (optional)',
        },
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
 * The backend's agent-tools-service.js handles the actual execution
 * (DuckDuckGo search, DALL-E calls, file operations, code sandbox, etc.)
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
