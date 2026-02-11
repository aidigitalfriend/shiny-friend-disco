/**
 * videoEditorService — AI Video Editor API client
 *
 * Calls backend /api/agents/tools/execute to run the 8 consolidated video tools.
 * The AI planner converts natural language → tool call sequences.
 *
 * Architecture:
 *   User says "Make this cinematic" →
 *   AI plans: [video_filter(cinematic), video_overlay(lower_third), video_audio(music)] →
 *   Backend executes each tool → results streamed back to UI
 */

const API_BASE =
  (import.meta as any).env?.VITE_API_URL || 'http://localhost:3005';

// ═══════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════

export type VideoToolName =
  | 'video_transform'
  | 'video_convert'
  | 'video_analyze'
  | 'video_filter'
  | 'video_overlay'
  | 'video_audio'
  | 'video_ai'
  | 'video_batch';

export interface VideoToolCall {
  id: string;
  tool: VideoToolName;
  action: string;
  params: Record<string, any>;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: any;
  error?: string;
  startedAt?: number;
  completedAt?: number;
}

export interface VideoPlan {
  id: string;
  userPrompt: string;
  interpretation: string;
  steps: VideoToolCall[];
  status: 'planning' | 'executing' | 'completed' | 'failed' | 'cancelled';
  createdAt: number;
  completedAt?: number;
}

export interface VideoProject {
  id: string;
  name: string;
  sourceFile: string; // S3 URL or file path
  sourceMetadata?: {
    duration: number;
    durationFormatted: string;
    width: number;
    height: number;
    format: string;
    size: number;
    fps?: number;
    codec?: string;
  };
  outputFiles: Array<{
    url: string;
    filename: string;
    label: string;
    format: string;
    size?: number;
  }>;
  plans: VideoPlan[];
  createdAt: number;
  updatedAt: number;
}

export interface VideoPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  steps: Array<{
    tool: VideoToolName;
    action: string;
    options: Record<string, any>;
  }>;
}

// ═══════════════════════════════════════════════════════════════════
// PRESET PIPELINES
// ═══════════════════════════════════════════════════════════════════

export const VIDEO_PRESETS: VideoPreset[] = [
  {
    id: 'podcast-to-shorts',
    name: 'Podcast → Shorts',
    description: 'Extract best moments, crop 9:16, add captions',
    icon: '🎙️',
    steps: [
      {
        tool: 'video_ai',
        action: 'highlights',
        options: { count: 5, frame_count: 6 },
      },
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options: { platform: 'tiktok' },
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { format: 'srt', language: 'en' },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 42, font_color: 'white' },
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options: { duration: 3, font_size: 64 },
      },
    ],
  },
  {
    id: 'course-to-lessons',
    name: 'Course → Lessons',
    description: 'Detect scenes, split into chapters, add title cards',
    icon: '📚',
    steps: [
      { tool: 'video_analyze', action: 'scenes', options: { threshold: 0.3 } },
      { tool: 'video_transform', action: 'split', options: { parts: 5 } },
      {
        tool: 'video_overlay',
        action: 'lower_third',
        options: { duration: 5 },
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options: { timestamp: '00:05' },
      },
    ],
  },
  {
    id: 'interview-to-highlights',
    name: 'Interview → Highlights',
    description: 'Find best quotes, remove silence, polish audio',
    icon: '🎤',
    steps: [
      { tool: 'video_ai', action: 'transcribe', options: { language: 'en' } },
      { tool: 'video_ai', action: 'highlights', options: { count: 8 } },
      {
        tool: 'video_analyze',
        action: 'silence',
        options: { threshold: -30, min_duration: 2 },
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options: { intensity: 'medium' },
      },
    ],
  },
  {
    id: 'cinematic-look',
    name: 'Cinematic Look',
    description: 'Film grade, letterbox, warm tones, subtle grain',
    icon: '🎬',
    steps: [
      {
        tool: 'video_filter',
        action: 'cinematic',
        options: {
          letterbox: true,
          color_temp: 'warm',
          vignette: true,
          grain: true,
        },
      },
      { tool: 'video_filter', action: 'stabilize', options: { shakiness: 5 } },
      {
        tool: 'video_audio',
        action: 'fade',
        options: { fade_in: 2, fade_out: 2 },
      },
    ],
  },
  {
    id: 'youtube-ready',
    name: 'YouTube Ready',
    description: 'Optimize for YouTube: intro hook, captions, thumbnail',
    icon: '▶️',
    steps: [
      {
        tool: 'video_overlay',
        action: 'hook',
        options: { duration: 3, font_size: 56, bg_color: 'black@0.7' },
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { language: 'en', format: 'srt' },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 36 },
      },
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options: { platform: 'youtube' },
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options: { width: 1280, height: 720 },
      },
    ],
  },
  {
    id: 'tiktok-viral',
    name: 'TikTok Viral',
    description: 'Crop 9:16, bold captions, speed ramp, hook text',
    icon: '🎵',
    steps: [
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options: { platform: 'tiktok' },
      },
      {
        tool: 'video_filter',
        action: 'speed_ramp',
        options: {
          keyframes: [
            { time: 0, speed: 1.2 },
            { time: 3, speed: 0.5 },
            { time: 5, speed: 1.5 },
          ],
        },
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options: { duration: 2, font_size: 72, bg_color: 'red@0.8' },
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { format: 'srt', max_chars_per_line: 20 },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 48, font_color: 'yellow' },
      },
    ],
  },
  {
    id: 'content-moderation',
    name: 'Content Safety Check',
    description: 'NSFW detection, profanity check, platform safety',
    icon: '🛡️',
    steps: [
      { tool: 'video_ai', action: 'moderate', options: { frame_count: 8 } },
      { tool: 'video_ai', action: 'transcribe', options: { language: 'en' } },
      { tool: 'video_analyze', action: 'validate', options: {} },
    ],
  },
  {
    id: 'clean-audio',
    name: 'Clean Audio',
    description: 'Remove noise, normalize levels, auto-fade',
    icon: '🔊',
    steps: [
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options: { intensity: 'high' },
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_audio',
        action: 'fade',
        options: { fade_in: 1, fade_out: 2 },
      },
    ],
  },
  {
    id: 'silence-cleanup',
    name: 'Remove Silence & Dead Frames',
    description: 'Detect and cut silent segments, trim dead air',
    icon: '🔇',
    steps: [
      {
        tool: 'video_analyze',
        action: 'silence',
        options: { threshold: -30, min_duration: 2 },
      },
      {
        tool: 'video_transform',
        action: 'trim',
        options: { remove_silence: true },
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
    ],
  },
  {
    id: 'vlog-look',
    name: 'Vlog Look',
    description: 'Bright, warm, auto-corrected vlog style',
    icon: '📹',
    steps: [
      {
        tool: 'video_filter',
        action: 'color_correct',
        options: { auto: true },
      },
      { tool: 'video_filter', action: 'brightness', options: { value: 0.15 } },
      {
        tool: 'video_filter',
        action: 'stabilize',
        options: { shakiness: 4 },
      },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options: { intensity: 'medium' },
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
    ],
  },
  {
    id: 'instagram-reels',
    name: 'Instagram Reels Ready',
    description: 'Crop 1:1 or 9:16, captions, hook text',
    icon: '📸',
    steps: [
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options: { platform: 'reels' },
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { format: 'srt', max_chars_per_line: 25 },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 44, style: 'highlight' },
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options: { duration: 2, font_size: 60 },
      },
    ],
  },
  {
    id: 'face-focus',
    name: 'Face Focus & Background Blur',
    description: 'Track face, smart crop, blur background',
    icon: '👤',
    steps: [
      {
        tool: 'video_ai',
        action: 'smart_crop',
        options: { target: 'face' },
      },
      {
        tool: 'video_filter',
        action: 'blur_bg',
        options: { intensity: 'medium' },
      },
      {
        tool: 'video_filter',
        action: 'color_correct',
        options: { auto: true },
      },
    ],
  },
  {
    id: 'auto-subtitles',
    name: 'Auto Subtitles',
    description: 'Transcribe speech, generate captions, burn in',
    icon: '💬',
    steps: [
      {
        tool: 'video_ai',
        action: 'transcribe',
        options: { language: 'en' },
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { format: 'srt', highlight_words: true, emoji: true },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 40, font_color: 'white', position: 'bottom' },
      },
    ],
  },
  {
    id: 'full-polish',
    name: 'Full AI Polish',
    description: 'Complete cleanup: silence removal, color, audio, captions, thumbnail',
    icon: '✨',
    steps: [
      {
        tool: 'video_analyze',
        action: 'silence',
        options: { threshold: -30, min_duration: 2 },
      },
      {
        tool: 'video_transform',
        action: 'trim',
        options: { remove_silence: true },
      },
      {
        tool: 'video_filter',
        action: 'color_correct',
        options: { auto: true },
      },
      { tool: 'video_filter', action: 'stabilize', options: { shakiness: 4 } },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options: { intensity: 'medium' },
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_ai',
        action: 'caption',
        options: { format: 'srt', language: 'en' },
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options: { font_size: 36 },
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options: { width: 1280, height: 720 },
      },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════
// API CALLS
// ═══════════════════════════════════════════════════════════════════

/**
 * Execute a single video tool via backend
 */
async function executeVideoTool(
  tool: VideoToolName,
  params: Record<string, any>,
  userId: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const response = await fetch(`${API_BASE}/api/agents/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        tool,
        params: { ...params, userId },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        error: `Backend error ${response.status}: ${errorText}`,
      };
    }

    const result = await response.json();
    return result.success
      ? { success: true, data: result.data }
      : { success: false, error: result.error || 'Tool execution failed' };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

/**
 * Ask AI to plan a sequence of video tool calls from a natural language prompt.
 * Posts to the chat-stream endpoint to leverage LLM tool calling.
 */
async function planFromPrompt(
  prompt: string,
  videoFile: string,
  metadata: VideoProject['sourceMetadata'],
  userId: string
): Promise<{
  interpretation: string;
  steps: Array<{
    tool: VideoToolName;
    action: string;
    options: Record<string, any>;
  }>;
}> {
  const systemContext = `You are an expert AI video editor agent. You understand natural language video editing requests and plan precise tool call sequences. The user has a video file: "${videoFile}".
Video metadata: ${JSON.stringify(metadata || {})}.

═══ YOUR CAPABILITIES (12 areas) ═══

🧠 UNDERSTANDING & PLANNING
- Parse requests like "make this cinematic", "create shorts from this podcast", "clean up my interview"
- Decide what to cut, keep, reformat, enhance — infer platform, duration, style from context
- Always analyze first (metadata/scenes/silence) when you need to understand the video before editing
- Order steps logically: analyze → transform → filter → overlay → audio → export

✂️ 1. AUTO TRIMMING & CUTTING
- video_analyze:silence → detect silent segments (options: { threshold: -30, min_duration: 2 })
- video_transform:trim → remove segments (options: { start, end, or segments[] })
- video_analyze:scenes → detect scene boundaries (options: { threshold: 0.3 })
- video_transform:split → split by scenes/time (options: { parts, by_scenes: true })
- Use silence + scenes together to remove dead frames and bad takes

✂️ 2. AI HIGHLIGHTS & SHORTS
- video_ai:highlights → extract best moments (options: { count: 5, max_duration: 60 })
- video_ai:transcribe → get transcript for topic-based clipping
- video_transform:crop_platform → resize clips for platform (options: { platform: "tiktok"|"instagram"|"youtube" })
- Combine: transcribe → highlights → crop → subtitle_burn for viral shorts pipeline

✂️ 3. PLATFORM RESIZE & SMART CROP
- video_transform:resize → exact dimensions (options: { width, height })
- video_transform:crop_platform → platform presets:
  • "youtube" = 16:9 (1920×1080)
  • "tiktok" or "reels" = 9:16 (1080×1920)
  • "instagram" = 1:1 (1080×1080)
  • "twitter" = 16:9 (1280×720)
- video_ai:smart_crop → face/object tracking crop (options: { target: "face"|"speaker"|"action" })
  • Tracks faces/objects and keeps them centered when cropping

✂️ 4. SUBTITLES & CAPTIONS
- video_ai:transcribe → speech-to-text (options: { language: "en"|"es"|"fr"|..., translate_to: "es" })
- video_ai:caption → generate timed captions (options: { format: "srt"|"vtt", language, max_chars_per_line, emoji: true, highlight_words: true })
- video_overlay:subtitle_burn → burn captions into video (options: { font_size, font_color, bg_color, position: "bottom"|"center", style: "default"|"highlight"|"karaoke" })
- For multi-language: transcribe with translate_to option
- For emoji/highlighted word captions: caption with emoji: true, highlight_words: true

✂️ 5. STYLE & LOOK
- video_filter:cinematic → film look (options: { letterbox: true, color_temp: "warm"|"cool", vignette: true, grain: true })
- video_filter:color_correct → auto/manual correction (options: { auto: true } or { brightness, contrast, saturation, gamma })
- video_filter:brightness → adjust (options: { value: -1.0 to 1.0 })
- video_filter:contrast → adjust (options: { value: 0.5 to 2.0 })
- video_filter:blur_bg → background blur/bokeh (options: { intensity: "light"|"medium"|"heavy" })
- For "vlog look": color_correct auto + brightness + slight warmth
- For "podcast look": blur_bg + lower_third
- For "dark/moody": cinematic + contrast boost + cool temp

✂️ 6. OVERLAYS & TEXT
- video_overlay:hook → hook text in first 3 seconds (options: { text, duration: 3, font_size: 64, bg_color: "black@0.7" })
- video_overlay:text → any text overlay (options: { text, position, font_size, font_color, start_time, duration })
- video_overlay:lower_third → name/title bar (options: { name, title, duration: 5, style: "modern"|"classic" })
- video_overlay:watermark → brand watermark (options: { image_url, position: "top-right", opacity: 0.5 })
- Auto-title: use video_ai:describe first to get a description, then overlay:text with the title
- Brand-style: combine watermark + lower_third + hook

✂️ 7. AUDIO
- video_audio:remove_noise → clean audio (options: { intensity: "low"|"medium"|"high" })
- video_audio:normalize → level volumes (options: {})
- video_audio:volume → adjust (options: { level: 0.0 to 2.0 })
- video_audio:fade → fade in/out (options: { fade_in: seconds, fade_out: seconds })
- video_audio:replace → replace audio track (options: { audio_url })
- video_audio:extract → get audio only (options: { format: "mp3"|"wav" })
- video_audio:mute → remove all audio (options: {})
- For background music: extract original → replace with music → volume balance

✂️ 8. FACE & OBJECT INTELLIGENCE
- video_ai:smart_crop → face tracking crop (options: { target: "face"|"speaker" })
  • Auto-centers on detected face/speaker when cropping
  • Use for interviews, podcasts, talking-head videos
- video_filter:blur_bg → background blur (options: { intensity })
  • Blurs everything except the subject
- video_ai:moderate with frame analysis detects faces in frames

✂️ 9. CONTENT MODERATION & SAFETY
- video_ai:moderate → full safety scan (options: { frame_count: 8 })
  • NSFW detection (nudity, violence, gore)
  • Platform safety check
  • Returns severity scores per category
- video_ai:transcribe → get text for profanity detection
- video_analyze:validate → technical quality/compliance check
- Always run moderate first for safety-critical content

🔁 10. BATCH AUTOMATION
- video_batch:process → run same operation on multiple files (options: { files: [urls], operation: { tool, action, options } })
- video_batch:pipeline → chain multiple presets (options: { pipeline: [{ tool, action, options }...] })
- Use for "process 100 videos", "apply same filter to all clips"

📦 11. AI OUTPUT & EXPORT
- video_convert:format → convert output (options: { format: "mp4"|"webm"|"mov" })
- video_convert:compress → reduce file size (options: { quality: "high"|"medium"|"low", target_size_mb })
- video_convert:thumbnail → auto-generate thumbnail (options: { timestamp, width, height })
- video_convert:gif → short preview gif (options: { start, duration, width })
- video_convert:responsive → multiple sizes (options: { sizes: ["1080p", "720p", "480p"] })
- video_ai:describe → auto-generate title/description text

═══ PLANNING RULES ═══
1. Analyze FIRST when you need video info (metadata, scenes, silence) before editing
2. Transform/filter MIDDLE (trim, resize, color, stabilize)
3. Overlay/audio LATE (text, captions, music — after visual edits)
4. Convert/export LAST (thumbnail, format, compress)
5. Chain outputs: each step's output URL feeds as input to the next step
6. Minimal steps: don't add unnecessary tools — only what the user needs
7. When user says "make shorts": transcribe → highlights → crop_platform(tiktok) → caption → subtitle_burn → hook
8. When user says "clean up": silence detect → trim → remove_noise → normalize → color_correct
9. When user says "cinematic": cinematic filter → stabilize → audio fade
10. For batch: wrap individual steps in video_batch:pipeline

Respond with ONLY a JSON object (no markdown, no explanation outside JSON):
{
  "interpretation": "brief explanation of what you'll do and why",
  "steps": [
    { "tool": "video_filter", "action": "cinematic", "options": { "letterbox": true, "color_temp": "warm" } }
  ]
}

  try {
    const response = await fetch(`${API_BASE}/api/agents/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        tool: 'agent_orchestrator',
        params: {
          prompt: `${systemContext}\n\nUser request: "${prompt}"`,
          userId,
        },
      }),
    });

    if (!response.ok)
      throw new Error(`Plan request failed: ${response.status}`);

    const result = await response.json();
    const text =
      result.data?.response || result.data?.text || JSON.stringify(result.data);

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        interpretation:
          'Could not parse AI plan. Please try a more specific request.',
        steps: [],
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      interpretation: parsed.interpretation || 'AI plan generated',
      steps: Array.isArray(parsed.steps) ? parsed.steps : [],
    };
  } catch (err) {
    console.error('[VideoEditor] Plan generation failed:', err);
    return {
      interpretation: `Planning failed: ${(err as Error).message}`,
      steps: [],
    };
  }
}

/**
 * Execute a full plan — step by step, passing output of each step to the next
 */
async function executePlan(
  plan: VideoPlan,
  userId: string,
  onStepUpdate: (stepIndex: number, update: Partial<VideoToolCall>) => void
): Promise<VideoPlan> {
  let currentFile = plan.steps[0]?.params?.file || '';

  for (let i = 0; i < plan.steps.length; i++) {
    const step = plan.steps[i];

    // Skip if cancelled
    if (plan.status === 'cancelled') {
      onStepUpdate(i, { status: 'skipped' });
      continue;
    }

    onStepUpdate(i, { status: 'running', startedAt: Date.now() });

    const params: Record<string, any> = {
      file: currentFile,
      action: step.action,
      options: step.params?.options || step.params,
      ...step.params,
    };

    // For batch tools, pass files/steps directly
    if (step.tool === 'video_batch') {
      delete params.file;
    }

    const result = await executeVideoTool(step.tool, params, userId);

    if (result.success) {
      onStepUpdate(i, {
        status: 'completed',
        result: result.data,
        completedAt: Date.now(),
      });

      // Chain: if the step produced an output file, use it as input for next step
      const outputUrl =
        result.data?.url ||
        result.data?.s3Url ||
        result.data?.outputUrl ||
        result.data?.filename;
      if (outputUrl && i < plan.steps.length - 1) {
        currentFile = outputUrl;
      }
    } else {
      onStepUpdate(i, {
        status: 'failed',
        error: result.error,
        completedAt: Date.now(),
      });

      // On failure, skip remaining steps (unless it's analysis-only)
      const isAnalysisStep =
        ['video_analyze', 'video_ai'].includes(step.tool) &&
        ['metadata', 'describe', 'validate', 'moderate'].includes(step.action);
      if (!isAnalysisStep) {
        for (let j = i + 1; j < plan.steps.length; j++) {
          onStepUpdate(j, { status: 'skipped' });
        }
        break;
      }
    }
  }

  return plan;
}

/**
 * Get video metadata (shorthand for video_analyze metadata)
 */
async function getVideoMetadata(
  file: string,
  userId: string
): Promise<VideoProject['sourceMetadata'] | null> {
  const result = await executeVideoTool(
    'video_analyze',
    { file, action: 'metadata' },
    userId
  );
  if (!result.success || !result.data) return null;

  const d = result.data;
  return {
    duration: d.duration || 0,
    durationFormatted: d.durationFormatted || '0:00',
    width: d.video?.width || 0,
    height: d.video?.height || 0,
    format: d.format || 'unknown',
    size: d.size || 0,
    fps: d.video?.fps,
    codec: d.video?.codec,
  };
}

/**
 * Upload a video file via asset service
 */
async function uploadVideo(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ url: string; filename: string } | null> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();

    return new Promise((resolve, reject) => {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const result = JSON.parse(xhr.responseText);
          resolve({
            url: result.url || result.s3Url,
            filename: result.filename || result.name,
          });
        } else {
          reject(new Error(`Upload failed: ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => reject(new Error('Upload failed')));
      xhr.open('POST', `${API_BASE}/api/canvas/assets`);
      xhr.withCredentials = true;
      xhr.send(formData);
    });
  } catch (err) {
    console.error('[VideoEditor] Upload failed:', err);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════

export const videoEditorService = {
  executeVideoTool,
  planFromPrompt,
  executePlan,
  getVideoMetadata,
  uploadVideo,
  VIDEO_PRESETS,
};

export default videoEditorService;
