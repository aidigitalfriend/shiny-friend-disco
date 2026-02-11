/**
 * AGENT TOOLS CONFIGURATION
 * Defines available tools for agent tool calling
 */

export const AVAILABLE_TOOLS = [
  // ═══════════════════════════════════════════════════════════════════
  // 🔧 CORE TOOLS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'execute_code',
    description:
      'Execute code in a sandboxed environment. Supports JavaScript, TypeScript, Python, and Bash.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'The code to execute' },
        language: {
          type: 'string',
          description: 'Programming language',
          enum: ['javascript', 'typescript', 'python', 'bash'],
          default: 'javascript',
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'web_search',
    description:
      'Search the web for current information, facts, news, or research. Use when you need up-to-date info.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        num_results: {
          type: 'number',
          description: 'Number of results (1-10)',
          default: 5,
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'fetch_url',
    description:
      'Fetch and extract content from a URL. Use when user shares a link or asks about a webpage.',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to fetch' },
      },
      required: ['url'],
    },
  },
  {
    name: 'get_current_time',
    description:
      'Get the current date and time. Use when user asks about time or you need temporal context.',
    parameters: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description: 'Timezone (e.g., America/New_York)',
          default: 'UTC',
        },
      },
    },
  },
  {
    name: 'calculate',
    description:
      'Perform mathematical calculations. Use for any math operations, equations, or formulas.',
    parameters: {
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

  // ═══════════════════════════════════════════════════════════════════
  // 📁 FILE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'create_file',
    description:
      'Create a new file with specified content. Use when user asks to create, write, save a file, or wants downloadable content (text, code, data).',
    parameters: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description:
            'Name of the file to create (e.g., "script.py", "notes.txt", "data.json")',
        },
        content: {
          type: 'string',
          description: 'Content to write to the file',
        },
        folder: {
          type: 'string',
          description: 'Folder path (optional)',
          default: '',
        },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'read_file',
    description:
      'Read and return the contents of a file. Use when user asks to view, read, or open a file.',
    parameters: {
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
      'Modify an existing file by replacing content or appending to it. Use when user asks to edit, update, or change a file.',
    parameters: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Name or path of the file to modify',
        },
        content: {
          type: 'string',
          description: 'New content (replaces file) or content to append',
        },
        mode: {
          type: 'string',
          description: 'Operation mode: "replace" or "append"',
          default: 'replace',
        },
      },
      required: ['filename', 'content'],
    },
  },
  {
    name: 'delete_file',
    description:
      'Delete a file. Use when user explicitly asks to delete or remove a file.',
    parameters: {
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
    name: 'list_files',
    description:
      'List files and folders in a directory. Use when user asks to see files, browse folders, or check what exists.',
    parameters: {
      type: 'object',
      properties: {
        folder: {
          type: 'string',
          description: 'Folder path to list (defaults to workspace root)',
          default: '',
        },
      },
    },
  },
  {
    name: 'move_file',
    description: 'Move a file from one location to another.',
    parameters: {
      type: 'object',
      properties: {
        source: { type: 'string', description: 'Current file path' },
        destination: { type: 'string', description: 'New file path' },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'copy_file',
    description: 'Copy a file to a new location.',
    parameters: {
      type: 'object',
      properties: {
        source: { type: 'string', description: 'Source file path' },
        destination: { type: 'string', description: 'Destination file path' },
      },
      required: ['source', 'destination'],
    },
  },
  {
    name: 'zip_files',
    description:
      'Compress files into a ZIP archive. Use when user wants to create a zip or bundle files.',
    parameters: {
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
          default: 'archive.zip',
        },
      },
      required: ['files'],
    },
  },
  {
    name: 'unzip_files',
    description: 'Extract files from a ZIP archive.',
    parameters: {
      type: 'object',
      properties: {
        zip_file: { type: 'string', description: 'Path to the ZIP file' },
        destination: {
          type: 'string',
          description: 'Folder to extract files to',
          default: '',
        },
      },
      required: ['zip_file'],
    },
  },
  {
    name: 'rename_file',
    description:
      'Rename a file. Use when user wants to rename or change the name of a file.',
    parameters: {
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
      'Create a new folder/directory. Use when user wants to create, make, or add a folder or directory.',
    parameters: {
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
      'List folders/directories. Use when user wants to see folders, directories, or the folder structure.',
    parameters: {
      type: 'object',
      properties: {
        folder: {
          type: 'string',
          description: 'Parent folder to list subdirectories from',
          default: '',
        },
      },
      required: [],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🖼️ IMAGE PROCESSING — 11 Consolidated Tools
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'image_create',
    description:
      'Create images from scratch (no source file needed). Actions: blank (solid color/transparent), gradient (linear gradient), pattern (grid/dots/stripes/checkerboard), placeholder (rectangle with text), svg_render (SVG→PNG), text_image (render text as image), sprite_sheet (compose multiple images into grid/strip sprite sheet).',
    parameters: {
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
          description: 'Image width in pixels',
          default: 800,
        },
        height: {
          type: 'number',
          description: 'Image height in pixels',
          default: 600,
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. blank: {color}. gradient: {from_color, to_color, direction}. pattern: {type, spacing, color, background}. placeholder: {text, background, text_color, font_size}. svg_render: {svg}. text_image: {text, color, background, font_size, font_family, padding}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'image_transform',
    description:
      'Geometry & spatial transformations on an existing image. Actions: resize (absolute/percentage/aspect-locked), crop (fixed region or smart crop with position), rotate (any angle), flip (horizontal/vertical), extend (add padding/border), trim (auto-remove whitespace).',
    parameters: {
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
            'Action-specific options. resize: {width, height, fit (cover/contain/fill/inside/outside), percentage, without_enlargement}. crop: {left, top, width, height, position (attention/entropy/centre/north/south/east/west)}. rotate: {angle, background}. flip: {direction (horizontal/vertical)}. extend: {top, bottom, left, right, background}. trim: {threshold}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_convert',
    description:
      'Format conversion, compression, optimization. Actions: format (PNG/JPG/WEBP/AVIF/TIFF/GIF with quality/progressive/lossless), compress (quality-based or size-target with binary search), responsive (generate multiple sizes for 1x/2x/3x), thumbnail (single thumbnail), auto_orient (auto-rotate by EXIF orientation tag).',
    parameters: {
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
            'Action-specific options. format: {format (png/jpg/webp/avif/tiff/gif), quality, lossless, progressive, strip_metadata}. compress: {quality, max_size (bytes), format, strip_metadata}. responsive: {sizes [{width, suffix}], format, quality}. thumbnail: {width, height, fit, format, quality}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_compose',
    description:
      'Text overlays, watermarks, layer compositing, merging, collages, drop shadow. Actions: text_overlay (multi-line styled text on image), watermark (text or image watermark with position/opacity/tiling), composite (overlay image with blend modes), merge (join images horizontally/vertically), collage (grid layout), shadow (add drop shadow behind image).',
    parameters: {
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
            'Action-specific options. text_overlay: {text, x, y, font_size, font_color, font_family, stroke, shadow}. watermark: {text OR image, position (top-left/top-right/bottom-left/bottom-right/center/tile), opacity, size, margin}. composite: {overlay, blend (over/multiply/screen/overlay), gravity, opacity}. merge: {files [], direction (horizontal/vertical), gap, background}. collage: {files [], columns, cell_width, cell_height, padding, background}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'image_filter',
    description:
      'Apply visual filters and effects to an image. Pass an array of filters applied in order. Filters: blur, sharpen, grayscale, sepia, invert, brightness, contrast, saturation, hue, gamma, normalize, threshold, tint, posterize, pixelate, median, clahe, vignette, noise, vintage (preset), warm, cool, emboss, edge_detect, rotate, flip, flop.',
    parameters: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Image path, filename, or URL' },
        filters: {
          type: 'array',
          description:
            'Array of filters: [{name: "blur", value: 5}, {name: "grayscale"}, {name: "brightness", value: 1.3}]',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Filter name' },
              value: {
                description: 'Filter parameter (number, string, or color)',
              },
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
      'Image analysis, metadata, validation, hashing, EXIF, integrity, perceptual hash, similarity. Actions: metadata (dimensions/format/channels/EXIF/ICC), stats (pixel statistics), validate (check constraints), hash (MD5/SHA256 dedup), dominant_colors (palette), histogram (distribution), exif (full EXIF/ICC/XMP data), corruption (integrity check), perceptual_hash (pHash for visual fingerprint), similarity (compare two images by Hamming distance).',
    parameters: {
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
            'validate: {max_width, max_height, min_width, min_height, max_size (bytes), allowed_formats [], aspect_ratio ("16:9")}. hash: {algorithm (md5/sha256/sha512)}. dominant_colors: {count}. similarity: {compare_file (required), threshold, size}. perceptual_hash: {size}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'image_batch',
    description:
      'Bulk image processing pipeline. Apply a chain of operations to multiple images. Each operation references tool+action+options. Supports fail-safe (continue on error) or stop-on-error modes.',
    parameters: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of image paths/filenames to process',
        },
        operations: {
          type: 'array',
          description:
            'Pipeline of operations: [{tool: "image_transform", action: "resize", options: {width: 800}}, {tool: "image_convert", action: "format", options: {format: "webp"}}]',
          items: {
            type: 'object',
            properties: {
              tool: {
                type: 'string',
                description:
                  'Tool name (image_transform, image_convert, image_filter, etc.)',
              },
              action: { type: 'string', description: 'Action within the tool' },
              options: {
                type: 'object',
                description: 'Options for the action',
              },
            },
            required: ['tool', 'action'],
          },
        },
        options: {
          type: 'object',
          description: 'Batch options: {fail_mode: "continue" | "stop"}',
        },
      },
      required: ['files', 'operations'],
    },
  },

  {
    name: 'image_background',
    description:
      'Background removal, replacement, and blur (portrait mode). Actions: remove (transparent PNG), replace (swap background color/image), blur (blur background, keep foreground sharp).',
    parameters: {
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
      'Face detection, blurring, cropping, and landmark detection. Actions: detect (bounding boxes + confidence), blur_faces (pixelate/blur all faces), crop_face (crop to largest face with padding), landmarks (facial feature points), count (just count faces).',
    parameters: {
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
      'AI-powered image understanding via vision models (GPT-4o, Claude, Gemini). Actions: describe (caption), analyze (objects, scene, colors, text, mood), extract_text (AI OCR), compare (diff two images), classify (type/genre/rating/tags), qa (answer question about image).',
    parameters: {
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
    parameters: {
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

  // Legacy image tools (kept for backward compatibility)
  {
    name: 'generate_image',
    description:
      'Generate an AI image from a text description. Use when user asks to create, generate, or make an image, picture, artwork, or illustration.',
    parameters: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed description of the image to generate',
        },
        style: {
          type: 'string',
          description:
            'Art style: realistic, artistic, anime, oil-painting, watercolor, digital-art, 3d-render, pixel-art',
          default: 'realistic',
        },
        width: {
          type: 'number',
          description: 'Image width (512-1024)',
          default: 1024,
        },
        height: {
          type: 'number',
          description: 'Image height (512-1024)',
          default: 1024,
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'ocr_image',
    description:
      'Extract text from an image using OCR. Use when user wants to read text in an image, screenshot, or scanned document.',
    parameters: {
      type: 'object',
      properties: {
        image_path: { type: 'string', description: 'Path or URL of the image' },
        language: {
          type: 'string',
          description: 'Language code (en, es, fr, etc.)',
          default: 'en',
        },
      },
      required: ['image_path'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 📄 DOCUMENT OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'parse_pdf',
    description:
      'Extract text content from a PDF file. Use when user uploads or references a PDF document.',
    parameters: {
      type: 'object',
      properties: {
        file_path: { type: 'string', description: 'Path to the PDF file' },
      },
      required: ['file_path'],
    },
  },
  {
    name: 'parse_docx',
    description:
      'Extract text content from a Word document (.docx). Use when user uploads a Word file.',
    parameters: {
      type: 'object',
      properties: {
        file_path: { type: 'string', description: 'Path to the DOCX file' },
      },
      required: ['file_path'],
    },
  },
  {
    name: 'parse_csv',
    description:
      'Parse CSV data and return structured results. Use for spreadsheet/data analysis.',
    parameters: {
      type: 'object',
      properties: {
        file_path: { type: 'string', description: 'Path to the CSV file' },
        limit: {
          type: 'number',
          description: 'Max rows to return',
          default: 100,
        },
      },
      required: ['file_path'],
    },
  },
  {
    name: 'extract_text',
    description:
      'Extract plain text from any document format (PDF, DOCX, CSV, etc.). Universal text extractor.',
    parameters: {
      type: 'object',
      properties: {
        file_path: { type: 'string', description: 'Path to the document' },
      },
      required: ['file_path'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🎥 VIDEO OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'generate_video',
    description:
      'Generate a short AI video from a text description. Use when user asks to create a video or animation.',
    parameters: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed description of the video to generate',
        },
        duration: {
          type: 'number',
          description: 'Video duration in seconds (2-10)',
          default: 4,
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'convert_video',
    description: 'Convert video to different format (MP4, WebM, AVI, MOV).',
    parameters: {
      type: 'object',
      properties: {
        video_path: { type: 'string', description: 'Path to the video' },
        format: {
          type: 'string',
          description: 'Target format: mp4, webm, avi, mov',
          default: 'mp4',
        },
      },
      required: ['video_path'],
    },
  },
  {
    name: 'trim_video',
    description: 'Trim video to specified start and end times.',
    parameters: {
      type: 'object',
      properties: {
        video_path: { type: 'string', description: 'Path to the video' },
        start_time: {
          type: 'string',
          description: 'Start time (HH:MM:SS or seconds)',
        },
        end_time: {
          type: 'string',
          description: 'End time (HH:MM:SS or seconds)',
        },
      },
      required: ['video_path', 'start_time', 'end_time'],
    },
  },
  {
    name: 'extract_frames',
    description:
      'Extract frames/screenshots from a video at specified timestamps.',
    parameters: {
      type: 'object',
      properties: {
        video_path: { type: 'string', description: 'Path to the video' },
        timestamps: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of timestamps to extract frames at',
        },
      },
      required: ['video_path', 'timestamps'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🎬 CONSOLIDATED VIDEO TOOLS (8 action-based tools)
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'video_transform',
    description:
      'Temporal & spatial transformations on video. Actions: trim (cut segment by start/end), split (divide into N equal parts), concat (join multiple videos), speed (change playback speed 0.25x–4x), resize (scale to width×height), crop_platform (auto-crop for instagram/tiktok/youtube/twitter).',
    parameters: {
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
            'Action-specific options. trim: {start, end} (timestamps like "00:30" or seconds). split: {parts (2-10)}. concat: {files (array of additional video paths)}. speed: {factor (0.25-4.0)}. resize: {width, height}. crop_platform: {platform (instagram/tiktok/youtube/twitter)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_convert',
    description:
      'Format conversion, compression, GIF creation, thumbnails. Actions: format (MP4/WebM/AVI/MOV/MKV), compress (reduce file size with quality control), gif (video to animated GIF), thumbnail (extract poster frame), responsive (generate multiple resolution variants).',
    parameters: {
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
            'Action-specific options. format: {format (mp4/webm/avi/mov/mkv)}. compress: {quality (low/medium/high/ultra), max_size, target_bitrate}. gif: {start, duration, width, fps}. thumbnail: {timestamp, width, height}. responsive: {sizes [{width, height, suffix}]}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_analyze',
    description:
      'Inspect and analyze video files. Actions: metadata (codec, resolution, duration, bitrate), scenes (detect scene changes), silence (find silent segments), validate (check file integrity).',
    parameters: {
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
            'Action-specific options. scenes: {threshold (0-1, default 0.3)}. silence: {threshold (dB, default -30), min_duration (seconds, default 1)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_overlay',
    description:
      'Text, subtitles, watermarks, lower-thirds, and hooks on video. Actions: text (styled text overlay), subtitle_burn (burn SRT/VTT into video), watermark (image watermark with position/opacity), lower_third (animated name+title bar), hook (attention-grabbing intro text).',
    parameters: {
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
            'Action-specific options. text: {text, x, y, font_size, font_color, bg_color, start_time, end_time}. subtitle_burn: {subtitle_file, font_size, font_color, bg_color}. watermark: {watermark_file, position (top-left/top-right/bottom-left/bottom-right/center), opacity, scale}. lower_third: {name, title, duration, position}. hook: {text, duration, font_size, bg_color}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_filter',
    description:
      'Color correction, effects, stabilization. Actions: color_correct (brightness/contrast/saturation/gamma), cinematic (film look with letterbox/color grade), brightness (adjust brightness), contrast (adjust contrast), blur_bg (blur background keeping center), speed_ramp (variable speed with keyframes), stabilize (reduce camera shake).',
    parameters: {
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
            'Action-specific options. color_correct: {brightness (-1 to 1), contrast (-1 to 1), saturation (0-3), gamma (0.1-10)}. cinematic: {letterbox, color_temp (warm/cool/neutral), vignette, grain}. brightness: {level (-1 to 1)}. contrast: {level (-1 to 1)}. blur_bg: {blur_radius, focus_width, focus_height}. speed_ramp: {keyframes [{time, speed}]}. stabilize: {shakiness (1-10)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_audio',
    description:
      'Audio track manipulation. Actions: extract (pull audio to MP3/WAV/AAC), replace (swap audio track), volume (adjust level 0–3), normalize (auto-level audio), fade (in/out audio fades), remove_noise (reduce background noise), mute (strip all audio).',
    parameters: {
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
            'Action-specific options. extract: {format (mp3/wav/aac/flac)}. replace: {audio_file}. volume: {level (0-3, 1=unchanged)}. fade: {fade_in (seconds), fade_out (seconds)}. remove_noise: {intensity (low/medium/high)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_ai',
    description:
      'AI-powered video analysis. Actions: describe (GPT-4o describes video content from frames), transcribe (Whisper speech-to-text with timestamps), highlights (find key moments), caption (auto-generate subtitles), moderate (content safety check via Azure + GPT-4o), smart_crop (AI-guided crop to focus on subjects).',
    parameters: {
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
            'Action-specific options. describe: {detail (brief/detailed), frame_count (1-10)}. transcribe: {language (en/es/fr/ar/etc)}. highlights: {count (1-10), frame_count}. caption: {language, max_chars_per_line, format (srt/vtt)}. moderate: {frame_count (1-8)}. smart_crop: {width, height, frame_count}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'video_batch',
    description:
      'Multi-step batch processing. Actions: process (apply single operation to multiple video files), pipeline (chain multiple operations on one video sequentially).',
    parameters: {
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
            'For pipeline: array of steps [{tool, action, options}] to chain on one video. tool is one of: video_transform, video_convert, video_filter, etc.',
        },
      },
      required: ['action'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // � ARCHIVE / ZIP OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'archive_core',
    description:
      'Core archive operations: create, extract, repack, rename, compress, split, merge. Actions: create (build ZIP/TAR/TAR.GZ from files or directory), extract (unpack archive with optional filter), repack (re-create with new settings), rename (rename files inside archive), compress (change compression level), split (divide into parts by size), merge (combine multiple archives).',
    parameters: {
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
            'Action-specific options. create: {files, format (zip/tar/tar.gz), name, compressionLevel, baseDir}. extract: {filter (regex), flat (boolean), maxSize}. repack: {format, compressionLevel, name}. rename: {renames: {"old/path": "new/path"}}. compress: {level (1-9)}. split: {partSize (bytes, default 10MB)}. merge: {archives (array of additional archives)}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_edit',
    description:
      'Smart ZIP editing without full extract. Actions: add_files (add new files), remove_files (remove by name/pattern), replace_file (swap one file), edit_text (find/replace in text file inside ZIP), patch_config (patch .env/.json/.yaml inside ZIP), fix_paths (Windows↔Linux path separators).',
    parameters: {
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
            'Action-specific options. add_files: {files (array of paths or {name, content} objects), basePath}. remove_files: {names (array), patterns (regex array)}. replace_file: {target (path in ZIP), content or sourceFile}. edit_text: {target, find, replace, appendContent, prependContent}. patch_config: {target (.env/.json/.yaml path), patches: {key: value}}. fix_paths: {targetOS (linux/windows)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_structure',
    description:
      'Inspect and transform archive structure. Actions: inspect (full tree view with sizes), detect_missing (check for expected files), validate_layout (verify folder rules), normalize (strip root prefix), flatten (all files to root), nest (wrap in folder), naming (enforce naming convention).',
    parameters: {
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
            'Action-specific options. inspect: {showContent (boolean), maxPreview}. detect_missing: {expected (file array)}. validate_layout: {rules: {requiredDirs, requiredFiles, maxDepth, maxFiles}}. normalize: {stripPrefix}. nest: {folder}. naming: {convention (kebab-case/snake_case/camelCase/lowercase)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_security',
    description:
      'Security & safety checks on archives. Actions: zip_bomb_check (detect compression bombs), size_limit (verify within limits), symlink_check (detect path traversal/symlinks/executables), password_detect (check if password-protected), encrypt (add password), scan (comprehensive security scan for threats and secrets).',
    parameters: {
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
            'Action-specific options. size_limit: {maxSize (bytes), maxFiles}. encrypt: {password}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_bulk',
    description:
      'Bulk operations on multiple archives. Actions: bulk_extract (extract many archives), bulk_rezip (re-zip with include/exclude rules), auto_rename (rename files by pattern), deduplicate (remove duplicate files by hash/name/size), chunk (split large file into downloadable chunks).',
    parameters: {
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
            'Action-specific options. bulk_extract: {archives (array)}. bulk_rezip: {archives, excludePatterns, includePatterns, compressionLevel}. auto_rename: {pattern ("{name}_{index}"), startIndex}. deduplicate: {strategy (hash/name/size)}. chunk: {chunkSize (bytes, default 25MB)}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'archive_convert',
    description:
      'Format conversion between archive types. Actions: zip_to_tar, tar_to_zip, zip_to_targz, targz_to_zip, zip_to_7z (requires system 7z), rar_extract (RAR→ZIP, requires system unrar), fix_line_endings (normalize CRLF/LF in text files inside ZIP).',
    parameters: {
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
            'Action-specific options. zip_to_targz: {level (1-9)}. fix_line_endings: {target (lf/crlf), fileTypes (array of extensions)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_intelligence',
    description:
      'AI-powered content analysis of archives. Actions: summarize (overview with extension breakdown), find_files (search by pattern/extension/size), search_text (grep across all files in archive), auto_readme (generate README.md and inject it), detect_project (identify Node/Python/PHP/etc.), flag_secrets (find API keys, passwords, tokens, credentials).',
    parameters: {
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
            'Action-specific options. find_files: {pattern (regex), extensions (array), minSize, maxSize}. search_text: {query, caseSensitive, maxResults, fileTypes}. flag_secrets: {scanAllFiles (boolean)}.',
        },
      },
      required: ['file', 'action'],
    },
  },
  {
    name: 'archive_deploy',
    description:
      'Dev/deployment packaging. Actions: package_build (create deploy-ready ZIP from directory), prepare_deploy (strip dev files + platform config for vercel/docker/aws-lambda), inject_env (add/merge .env vars into archive), strip_dev (remove node_modules/tests/.git/etc.), size_optimize (deduplicate + remove empty + compress), version_tag (add VERSION.json manifest).',
    parameters: {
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
            'Action-specific options. package_build: {buildDir, outputName, include (regex array), exclude (regex array)}. prepare_deploy: {platform (generic/vercel/docker/aws-lambda), stripDev (boolean), injectFiles [{name, content}]}. inject_env: {envVars: {KEY: "VALUE"}, targetFile (.env), mode (merge/overwrite)}. strip_dev: {extraPatterns}. size_optimize: {removeEmpty, dedup, maxFileSize}. version_tag: {version, buildNumber, timestamp}.',
        },
      },
      required: ['action'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🛠️ DEVELOPER TOOLS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'dev_filesystem',
    description:
      'Project filesystem intelligence — tree views, file stats, diffs, duplicates, disk usage. Use for exploring project structure, checking file existence, comparing files, finding duplicate code, analyzing disk usage.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          description: 'Filesystem operation to perform',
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
        options: {
          type: 'object',
          description:
            'Action-specific options. project_tree: {maxDepth, showHidden, showSize}. file_stats: {detailed}. diff_files: {contextLines}. find_duplicates: {directory, extensions (array)}. disk_usage: {directory, top (number)}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_search',
    description:
      'Advanced search across project files — grep, find by name/content, regex search, find-and-replace. Use for searching codebases, finding patterns, bulk replacements.',
    parameters: {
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
        replacement: {
          type: 'string',
          description: 'Replacement text for replace operations',
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. grep: {ignoreCase, wholeWord, maxResults, include (glob), exclude (glob)}. find_by_name: {glob, type (file/dir), maxDepth}. regex_search: {flags, maxResults}. replace_in_files: {dryRun, include, exclude}.',
        },
      },
      required: ['action', 'pattern'],
    },
  },
  {
    name: 'dev_intelligence',
    description:
      'Code intelligence — symbol extraction, reference finding, language detection, import analysis, framework detection, code outline. Use for understanding codebases, navigating symbol definitions, analyzing dependencies.',
    parameters: {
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
          description: 'Directory for framework detection or import analysis',
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. get_symbols: {types (array: function, class, variable, interface, enum)}. find_references: {includeDefinition}. detect_framework: {deep}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'dev_debug',
    description:
      'Debugging tools — error parsing, stack trace analysis, lint checking, dependency audit, dead code detection, TODO scanning, environment checking. Use for diagnosing issues, finding bugs, auditing code quality.',
    parameters: {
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
        error: {
          type: 'string',
          description: 'Error message or stack trace text',
        },
        directory: {
          type: 'string',
          description: 'Directory for scanning operations',
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. lint_check: {rules (array)}. dead_code: {extensions (array)}. todos_scan: {tags (array: TODO, FIXME, HACK, XXX, BUG)}. env_check: {envFile, templateFile}.',
        },
      },
      required: ['action'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🌐 WEB & FRONTEND TOOLS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'web_analyze',
    description:
      'Web analysis — HTML validation, CSS analysis, accessibility audit (WCAG), responsive audit, SEO audit, performance audit, bundle analysis. Use for checking web page quality, accessibility compliance, SEO score, performance optimization.',
    parameters: {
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
        content: {
          type: 'string',
          description: 'HTML/CSS content to analyze (alternative to file)',
        },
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
      'Generate web scaffolding — React/Next.js components, routes, forms with validation, auth flows, state stores (Zustand/Context), API clients, hooks. Use for quickly generating boilerplate code for web projects.',
    parameters: {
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
        template: {
          type: 'string',
          description:
            'Template type (component: react_functional, react_with_state, nextjs_page, nextjs_layout)',
        },
        props: {
          type: 'array',
          description:
            'Component props (e.g., ["name: string", "age?: number"])',
          items: { type: 'string' },
        },
        fields: {
          type: 'array',
          description:
            'Form fields (e.g., [{name: "email", type: "email", required: true, label: "Email"}])',
          items: { type: 'object' },
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. route: {framework (nextjs), withLayout, withLoading, withError, withApi}. form: {validation (zod), multiStep}. state_store: {library (zustand/context)}. api_client: {baseUrl, endpoints [{name, path, method}]}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_optimize',
    description:
      'Web optimization — generate meta tags (OG/Twitter), sitemaps, robots.txt, PWA manifest, service workers, caching strategy configs. Use for SEO optimization, PWA setup, and performance tuning.',
    parameters: {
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
          description: 'Pages for sitemap [{url, priority, changefreq}]',
          items: { type: 'object' },
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. meta_tags: {image, siteName, type, twitterHandle}. robots_txt: {disallow (array), allow (array)}. manifest: {shortName, themeColor, backgroundColor, display, startUrl}. service_worker: {cacheName, staticAssets (array)}. caching_strategy: {framework (nextjs)}.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'web_transform',
    description:
      'Web transforms — Tailwind config generation, dark mode setup (ThemeProvider), PWA setup, responsive wrapper components, CSS/JS animations (fadeIn, slideUp, bounce, etc). Use for adding frontend features and design system setup.',
    parameters: {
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
        type: {
          type: 'string',
          description:
            'Animation type: fadeIn, slideUp, slideDown, slideLeft, scaleIn, bounce, pulse, spin, stagger',
        },
        options: {
          type: 'object',
          description:
            'Action-specific options. tailwind_config: {colors, fonts, plugins}. dark_mode: {strategy (class/media)}. pwa_setup: {themeColor}. animation: {duration (ms), library (css/framer/tailwind)}.',
        },
      },
      required: ['action'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🧠 AGENT INTELLIGENCE
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'agent_memory',
    description:
      'Persistent agent memory — save, retrieve, clear, search, and get stats on stored knowledge. Use to remember user preferences, facts, project context across sessions.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['save', 'get', 'clear', 'stats', 'search'],
          description: 'Memory operation to perform',
        },
        key: {
          type: 'string',
          description: 'Memory key (for save/get/clear)',
        },
        value: {
          type: 'string',
          description: 'Value to store (for save)',
        },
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
    parameters: {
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
          description: 'Severity level of the action',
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
    parameters: {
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
        text: {
          type: 'string',
          description: 'Message text to display',
        },
        title: {
          type: 'string',
          description: 'Title for the notification',
        },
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
          description: 'Display duration in milliseconds (0 = until dismissed)',
        },
        percent: {
          type: 'number',
          description: 'Progress percentage 0-100 (-1 = indeterminate)',
        },
        label: {
          type: 'string',
          description: 'Progress label text',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'agent_control',
    description:
      'Agent mode and task control — switch modes (chat/dev/review/plan/safe), get agent state, plan/delegate/cancel tasks, set context.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'set_mode',
            'get_state',
            'cancel_task',
            'plan_task',
            'delegate_task',
            'set_context',
          ],
          description: 'Control action to perform',
        },
        mode: {
          type: 'string',
          enum: ['chat', 'dev', 'review', 'plan', 'safe'],
          description: 'Agent mode to set (for set_mode)',
        },
        task: {
          type: 'string',
          description: 'Task description (for plan_task/delegate_task)',
        },
        task_id: {
          type: 'string',
          description: 'Task ID to cancel (for cancel_task)',
        },
        agent: {
          type: 'string',
          description: 'Target agent for delegation',
        },
        key: {
          type: 'string',
          description: 'Context key (for set_context)',
        },
        value: {
          type: 'string',
          description: 'Context value (for set_context)',
        },
        context: {
          type: 'string',
          description: 'Additional context for task planning',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'editor_select',
    description:
      'Editor selection and cursor — get current text selection, insert text at cursor, replace selection, get cursor position. Enables precise code editing at the editor level.',
    parameters: {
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
        text: {
          type: 'string',
          description: 'Text to insert or replace with',
        },
        file: {
          type: 'string',
          description: 'File path (optional, uses active file if omitted)',
        },
        line: {
          type: 'number',
          description: 'Line number for insertion',
        },
        column: {
          type: 'number',
          description: 'Column number for insertion',
        },
      },
      required: ['action'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🔊 AUDIO OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'transcribe_audio',
    description:
      'Convert speech to text using AI transcription. Use for audio-to-text, voice transcription, or meeting notes.',
    parameters: {
      type: 'object',
      properties: {
        audio_path: { type: 'string', description: 'Path to the audio file' },
        language: {
          type: 'string',
          description: 'Language code (en, es, fr, etc.)',
          default: 'en',
        },
      },
      required: ['audio_path'],
    },
  },
  {
    name: 'convert_audio',
    description: 'Convert audio to different format (MP3, WAV, OGG, FLAC).',
    parameters: {
      type: 'object',
      properties: {
        audio_path: { type: 'string', description: 'Path to the audio file' },
        format: {
          type: 'string',
          description: 'Target format: mp3, wav, ogg, flac',
          default: 'mp3',
        },
      },
      required: ['audio_path'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 💻 CODE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'analyze_code',
    description:
      'Analyze code for quality, complexity, bugs, and issues. Use for code review, debugging help, or understanding code.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Code content or file path' },
        language: {
          type: 'string',
          description: 'Programming language',
          default: 'auto',
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'format_code',
    description:
      'Format/prettify code according to language standards. Use for code formatting and beautification.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Code to format' },
        language: {
          type: 'string',
          description:
            'Programming language (javascript, python, css, html, json, etc.)',
        },
      },
      required: ['code', 'language'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🎨 CANVAS OPERATIONS
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'canvas_save',
    description: 'Save a canvas project to the file system.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Project name' },
        description: { type: 'string', description: 'Project description' },
        code: { type: 'string', description: 'HTML/CSS/JavaScript code' },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Project tags',
        },
      },
      required: ['name', 'code'],
    },
  },
  {
    name: 'canvas_load',
    description: 'Load a canvas project from the file system.',
    parameters: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID to load' },
      },
      required: ['projectId'],
    },
  },
  {
    name: 'canvas_list',
    description: 'List all canvas projects for the user.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'canvas_export',
    description: 'Export a canvas project as HTML or JSON.',
    parameters: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID to export' },
        format: {
          type: 'string',
          description: 'Export format: html, json',
          default: 'html',
        },
      },
      required: ['projectId'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════
  // 🤖 AGENT / ORCHESTRATION
  // ═══════════════════════════════════════════════════════════════════
  {
    name: 'agent_orchestrator',
    description:
      'Execute complex multi-step tasks using the agent orchestrator system.',
    parameters: {
      type: 'object',
      properties: {
        task: {
          type: 'string',
          description: 'Description of the task to execute',
        },
        context: {
          type: 'object',
          description: 'Additional context for the task',
        },
      },
      required: ['task'],
    },
  },
];

/**
 * Get tools for a specific agent type
 * All agents get comprehensive access to tools - the AI will decide which to use contextually
 */
export function getToolsForAgent(agentId) {
  // ═══════════════════════════════════════════════════════════════════
  // CORE TOOLS - Available to ALL agents
  // ═══════════════════════════════════════════════════════════════════
  const coreTools = [
    // Essentials
    'execute_code',
    'web_search',
    'fetch_url',
    'get_current_time',
    'calculate',
    'agent_orchestrator',

    // File operations
    'create_file',
    'read_file',
    'modify_file',
    'delete_file',
    'list_files',
    'move_file',
    'copy_file',
    'zip_files',
    'unzip_files',

    // Document processing
    'parse_pdf',
    'parse_docx',
    'parse_csv',
    'extract_text',

    // Code operations
    'analyze_code',
    'format_code',
  ];

  // ═══════════════════════════════════════════════════════════════════
  // MEDIA TOOLS - Creative and media manipulation
  // ═══════════════════════════════════════════════════════════════════
  const mediaTools = [
    // Image processing — 11 consolidated tools
    'image_create',
    'image_transform',
    'image_convert',
    'image_compose',
    'image_filter',
    'image_analyze',
    'image_batch',
    'image_background',
    'image_face',
    'image_ai',
    'image_export',

    // Legacy image tools (AI-powered)
    'generate_image',
    'ocr_image',

    // Video operations — 8 consolidated tools
    'video_transform',
    'video_convert',
    'video_analyze',
    'video_overlay',
    'video_filter',
    'video_audio',
    'video_ai',
    'video_batch',

    // Archive operations — 8 consolidated tools
    'archive_core',
    'archive_edit',
    'archive_structure',
    'archive_security',
    'archive_bulk',
    'archive_convert',
    'archive_intelligence',
    'archive_deploy',

    // Developer tools — 4 consolidated tools
    'dev_filesystem',
    'dev_search',
    'dev_intelligence',
    'dev_debug',

    // Web & Frontend tools — 4 consolidated tools
    'web_analyze',
    'web_scaffold',
    'web_optimize',
    'web_transform',

    // Agent intelligence — 5 consolidated tools
    'agent_memory',
    'agent_safety',
    'agent_ui',
    'agent_control',
    'editor_select',

    // Legacy video tools (backward compat)
    'generate_video',
    'convert_video',
    'trim_video',
    'extract_frames',

    // Audio operations
    'transcribe_audio',
    'convert_audio',
  ];

  // ═══════════════════════════════════════════════════════════════════
  // CANVAS TOOLS - For UI/design agents
  // ═══════════════════════════════════════════════════════════════════
  const canvasTools = [
    'canvas_save',
    'canvas_load',
    'canvas_list',
    'canvas_export',
  ];

  // Agent-specific tool assignments
  const agentToolProfiles = {
    // Development agents - get everything except media generation
    'tech-wizard': [...coreTools, ...mediaTools, ...canvasTools],
    'code-generation-agent': [...coreTools, ...mediaTools, ...canvasTools],
    'debug-agent': [...coreTools, 'image_analyze', 'image_ai', 'ocr_image'],
    'test-agent': [...coreTools],
    'build-agent': [...coreTools],
    'deploy-agent': [...coreTools],

    // Creative agents - full media access
    'ui-agent': [...coreTools, ...mediaTools, ...canvasTools],
    'design-agent': [...coreTools, ...mediaTools, ...canvasTools],
    'creative-agent': [...coreTools, ...mediaTools, ...canvasTools],

    // Content agents
    'documentation-agent': [
      ...coreTools,
      'generate_image',
      'image_create',
      'image_ai',
      'ocr_image',
    ],
    'writing-agent': [
      ...coreTools,
      'generate_image',
      'image_create',
      'image_ai',
    ],
    'research-agent': [
      ...coreTools,
      'ocr_image',
      'image_ai',
      'transcribe_audio',
    ],

    // Assistant agents - comprehensive access
    'general-assistant': [...coreTools, ...mediaTools, ...canvasTools],
    nova: [...coreTools, ...mediaTools, ...canvasTools],
  };

  // Get tools for this agent, or default to full access for unknown agents
  const allowedToolNames = agentToolProfiles[agentId] || [
    ...coreTools,
    ...mediaTools,
    ...canvasTools,
  ];

  // Deduplicate and filter
  const uniqueTools = [...new Set(allowedToolNames)];
  return AVAILABLE_TOOLS.filter((tool) => uniqueTools.includes(tool.name));
}

/**
 * Get all available tools
 */
export function getAllTools() {
  return AVAILABLE_TOOLS;
}
