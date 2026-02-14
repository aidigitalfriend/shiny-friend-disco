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
  (import.meta).env?.VITE_API_URL || '';

// ═══════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════

  | 'video_transform'
  | 'video_convert'
  | 'video_analyze'
  | 'video_filter'
  | 'video_overlay'
  | 'video_audio'
  | 'video_ai'
  | 'video_batch';

// ═══════════════════════════════════════════════════════════════════
// PRESET PIPELINES
// ═══════════════════════════════════════════════════════════════════

export const VIDEO_PRESETS: VideoPreset[] = [
  {
    id: 'podcast-to-shorts',
    name: 'Podcast → Shorts',
    description: 'Extract best moments, crop 9, add captions',
    icon: '🎙️',
    steps: [
      {
        tool: 'video_ai',
        action: 'highlights',
        options,
      },
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options,
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options,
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
        options,
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options,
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
        options,
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options,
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
        options,
      },
      { tool: 'video_filter', action: 'stabilize', options: { shakiness: 5 } },
      {
        tool: 'video_audio',
        action: 'fade',
        options,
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
        options,
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
      },
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options,
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options,
      },
    ],
  },
  {
    id: 'tiktok-viral',
    name: 'TikTok Viral',
    description: 'Crop 9, bold captions, speed ramp, hook text',
    icon: '🎵',
    steps: [
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options,
      },
      {
        tool: 'video_filter',
        action: 'speed_ramp',
        options,
            { time, speed: 0.5 },
            { time, speed: 1.5 },
          ],
        },
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options,
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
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
        options,
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_audio',
        action: 'fade',
        options,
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
        options,
      },
      {
        tool: 'video_transform',
        action: 'trim',
        options,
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
        options,
      },
      { tool: 'video_filter', action: 'brightness', options: { value: 0.15 } },
      {
        tool: 'video_filter',
        action: 'stabilize',
        options,
      },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options,
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
    ],
  },
  {
    id: 'instagram-reels',
    name: 'Instagram Reels Ready',
    description: 'Crop 1:1 or 9, captions, hook text',
    icon: '📸',
    steps: [
      {
        tool: 'video_transform',
        action: 'crop_platform',
        options,
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'hook',
        options,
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
        options,
      },
      {
        tool: 'video_filter',
        action: 'blur_bg',
        options,
      },
      {
        tool: 'video_filter',
        action: 'color_correct',
        options,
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
        options,
      },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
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
        options,
      },
      {
        tool: 'video_transform',
        action: 'trim',
        options,
      },
      {
        tool: 'video_filter',
        action: 'color_correct',
        options,
      },
      { tool: 'video_filter', action: 'stabilize', options: { shakiness: 4 } },
      {
        tool: 'video_audio',
        action: 'remove_noise',
        options,
      },
      { tool: 'video_audio', action: 'normalize', options: {} },
      {
        tool: 'video_ai',
        action: 'caption',
        options,
      },
      {
        tool: 'video_overlay',
        action: 'subtitle_burn',
        options,
      },
      {
        tool: 'video_convert',
        action: 'thumbnail',
        options,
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
  tool,
  params: Record,
  userId
): Promise {
  try {
    const response = await fetch(`${API_BASE}/api/agents/tools/execute`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        tool,
        params,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success,
        error: `Backend error ${response.status}: ${errorText}`,
      };
    }

    const result = await response.json();
    return result.success
      ? { success, data: result.data }
      : { success, error: result.error || 'Tool execution failed' };
  } catch (err) {
    return { success, error: (err).message };
  }
}

/**
 * Ask AI to plan a sequence of video tool calls from a natural language prompt.
 * Posts to the chat-stream endpoint to leverage LLM tool calling.
 */
async function planFromPrompt(
  prompt,
  videoFile,
  metadata: VideoProject['sourceMetadata'],
  userId
): Promise;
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
- video_analyze:silence → detect silent segments (options)
- video_transform:trim → remove segments (options)
- video_analyze:scenes → detect scene boundaries (options)
- video_transform:split → split by scenes/time (options)
- Use silence + scenes together to remove dead frames and bad takes

✂️ 2. AI HIGHLIGHTS & SHORTS
- video_ai:highlights → extract best moments (options)
- video_ai:transcribe → get transcript for topic-based clipping
- video_transform:crop_platform → resize clips for platform (options)
- Combine: transcribe → highlights → crop → subtitle_burn for viral shorts pipeline

✂️ 3. PLATFORM RESIZE & SMART CROP
- video_transform:resize → exact dimensions (options)
- video_transform:crop_platform → platform presets:
  • "youtube" = 16:9 (1920×1080)
  • "tiktok" or "reels" = 9:16 (1080×1920)
  • "instagram" = 1:1 (1080×1080)
  • "twitter" = 16:9 (1280×720)
- video_ai:smart_crop → face/object tracking crop (options)
  • Tracks faces/objects and keeps them centered when cropping

✂️ 4. SUBTITLES & CAPTIONS
- video_ai:transcribe → speech-to-text (options)
- video_ai:caption → generate timed captions (options)
- video_overlay:subtitle_burn → burn captions into video (options)
- For multi-language: transcribe with translate_to option
- For emoji/highlighted word captions: caption with emoji, highlight_words: true

✂️ 5. STYLE & LOOK
- video_filter:cinematic → film look (options)
- video_filter:color_correct → auto/manual correction (options: { auto: true } or { brightness, contrast, saturation, gamma })
- video_filter:brightness → adjust (options)
- video_filter:contrast → adjust (options)
- video_filter:blur_bg → background blur/bokeh (options)
- For "vlog look": color_correct auto + brightness + slight warmth
- For "podcast look": blur_bg + lower_third
- For "dark/moody": cinematic + contrast boost + cool temp

✂️ 6. OVERLAYS & TEXT
- video_overlay:hook → hook text in first 3 seconds (options)
- video_overlay:text → any text overlay (options)
- video_overlay:lower_third → name/title bar (options)
- video_overlay:watermark → brand watermark (options)
- Auto-title: use video_ai:describe first to get a description, then overlay:text with the title
- Brand-style: combine watermark + lower_third + hook

✂️ 7. AUDIO
- video_audio:remove_noise → clean audio (options)
- video_audio:normalize → level volumes (options)
- video_audio:volume → adjust (options)
- video_audio:fade → fade in/out (options)
- video_audio:replace → replace audio track (options)
- video_audio:extract → get audio only (options)
- video_audio:mute → remove all audio (options)
- For background music: extract original → replace with music → volume balance

✂️ 8. FACE & OBJECT INTELLIGENCE
- video_ai:smart_crop → face tracking crop (options)
  • Auto-centers on detected face/speaker when cropping
  • Use for interviews, podcasts, talking-head videos
- video_filter:blur_bg → background blur (options)
  • Blurs everything except the subject
- video_ai:moderate with frame analysis detects faces in frames

✂️ 9. CONTENT MODERATION & SAFETY
- video_ai:moderate → full safety scan (options)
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
- video_convert:format → convert output (options)
- video_convert:compress → reduce file size (options)
- video_convert:thumbnail → auto-generate thumbnail (options)
- video_convert:gif → short preview gif (options)
- video_convert:responsive → multiple sizes (options)
- video_ai:describe → auto-generate title/description text

═══ PLANNING RULES ═══
1. Analyze FIRST when you need video info (metadata, scenes, silence) before editing
2. Transform/filter MIDDLE (trim, resize, color, stabilize)
3. Overlay/audio LATE (text, captions, music — after visual edits)
4. Convert/export LAST (thumbnail, format, compress)
5. Chain outputs: each step's output URL feeds to the next step
6. Minimal steps: don't add unnecessary tools — only what the user needs
7. When user says "make shorts": transcribe → highlights → crop_platform(tiktok) → caption → subtitle_burn → hook
8. When user says "clean up": silence detect → trim → remove_noise → normalize → color_correct
9. When user says "cinematic": cinematic filter → stabilize → audio fade
10. For batch: wrap individual steps in video_batch:pipeline

Respond with ONLY a JSON object (no markdown, no explanation outside JSON):
{
  "interpretation": "brief explanation of what you'll do and why",
  "steps": [
    { "tool": "video_filter", "action": "cinematic", "options": { "letterbox", "color_temp": "warm" } }
  ]
}

  try {
    const response = await fetch(`${API_BASE}/api/agents/tools/execute`, {
      method: 'POST',
      headers,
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
      interpretation: `Planning failed: ${(err).message}`,
      steps: [],
    };
  }
}

/**
 * Execute a full plan — step by step, passing output of each step to the next
 */
async function executePlan(
  plan,
  userId,
  onStepUpdate: (stepIndex, update: Partial) => void
): Promise {
  let currentFile = plan.steps[0]?.params?.file || '';

  for (let i = 0; i  = {
      file,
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

      // Chain: if the step produced an output file, use it for next step
      const outputUrl =
        result.data?.url ||
        result.data?.s3Url ||
        result.data?.outputUrl ||
        result.data?.filename;
      if (outputUrl && i  {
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
  file,
  onProgress?: (percent) => void
): Promise {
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
        if (xhr.status >= 200 && xhr.status  reject(new Error('Upload failed')));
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
