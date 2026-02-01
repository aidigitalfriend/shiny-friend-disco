import React, { useState, useEffect, useRef } from 'react';

interface VideoGeneratorProps {
  isAuthenticated: boolean;
  hasValidPlan: boolean;
}

type VideoStatus = 'idle' | 'generating' | 'completed' | 'error';

interface VideoTask {
  taskId: string;
  status: string;
  videoUrl?: string;
  prompt: string;
  error?: string;
}

const RATIOS = [
  { value: 'widescreen', label: 'Widescreen (16:9)', icon: '🖥️' },
  { value: 'landscape', label: 'Landscape (5:3)', icon: '🌅' },
  { value: 'portrait', label: 'Portrait (9:16)', icon: '📱' },
  { value: 'square', label: 'Square (1:1)', icon: '⬜' },
];

const DURATIONS = [
  { value: 5, label: '5 seconds', description: 'Quick clip' },
  { value: 10, label: '10 seconds', description: 'Extended' },
];

const STORY_TEMPLATES = [
  { name: 'Cinematic', prompt: 'Cinematic shot of', icon: '🎬' },
  { name: 'Nature', prompt: 'Beautiful nature scene showing', icon: '🌿' },
  { name: 'Sci-Fi', prompt: 'Futuristic science fiction scene of', icon: '🚀' },
  { name: 'Fantasy', prompt: 'Magical fantasy world with', icon: '✨' },
  { name: 'Urban', prompt: 'Dynamic urban cityscape with', icon: '🏙️' },
  { name: 'Abstract', prompt: 'Abstract art in motion featuring', icon: '🎨' },
];

export const VideoGenerator: React.FC<VideoGeneratorProps> = ({
  isAuthenticated,
  hasValidPlan,
}) => {
  const [prompt, setPrompt] = useState('');
  const [ratio, setRatio] = useState('widescreen');
  const [duration, setDuration] = useState(5);
  const [status, setStatus] = useState<VideoStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [currentTask, setCurrentTask] = useState<VideoTask | null>(null);
  const [history, setHistory] = useState<VideoTask[]>([]);
  const pollIntervalRef = useRef<number | null>(null);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('video_gen_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  // Save history to localStorage
  const saveHistory = (newHistory: VideoTask[]) => {
    setHistory(newHistory);
    localStorage.setItem('video_gen_history', JSON.stringify(newHistory.slice(0, 10)));
  };

  // Poll for video status
  const pollStatus = async (taskId: string) => {
    try {
      const response = await fetch(`/api/video/status/${taskId}`);
      const data = await response.json();

      if (data.success && data.data) {
        const taskData = data.data;

        if (taskData.status === 'completed' && taskData.videoUrl) {
          // Video is ready!
          setStatus('completed');
          setCurrentTask({
            taskId,
            status: 'completed',
            videoUrl: taskData.videoUrl,
            prompt: currentTask?.prompt || prompt,
          });

          // Add to history
          const newTask: VideoTask = {
            taskId,
            status: 'completed',
            videoUrl: taskData.videoUrl,
            prompt: currentTask?.prompt || prompt,
          };
          saveHistory([newTask, ...history]);

          // Stop polling
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
        } else if (taskData.status === 'failed') {
          setStatus('error');
          setError(taskData.error || 'Video generation failed');
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
        }
        // Otherwise keep polling...
      }
    } catch (err) {
      console.error('Error polling status:', err);
    }
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a story or description');
      return;
    }

    if (!isAuthenticated) {
      setError('Please log in to generate videos');
      return;
    }

    if (!hasValidPlan) {
      setError('Video generation requires a Weekly or Monthly subscription');
      return;
    }

    setStatus('generating');
    setError(null);

    try {
      const response = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          prompt: prompt.trim(),
          ratio,
          duration,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to start video generation');
      }

      setCurrentTask({
        taskId: data.data.taskId,
        status: 'processing',
        prompt: prompt.trim(),
      });

      // Start polling for status
      pollIntervalRef.current = window.setInterval(() => {
        pollStatus(data.data.taskId);
      }, 5000);

    } catch (err: any) {
      setStatus('error');
      setError(err.message || 'Failed to generate video');
    }
  };

  const handleTemplateClick = (template: typeof STORY_TEMPLATES[0]) => {
    setPrompt(template.prompt + ' ');
  };

  const handleReset = () => {
    setStatus('idle');
    setCurrentTask(null);
    setError(null);
    setPrompt('');
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <span className="text-2xl">🎬</span> AI Video Studio
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          Turn your story into stunning AI-generated videos
        </p>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Auth Warning */}
        {!isAuthenticated && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4">
            <p className="text-sm text-red-300">
              🔐 Please log in to use Video Studio
            </p>
          </div>
        )}

        {!hasValidPlan && isAuthenticated && (
          <div className="bg-amber-500/20 border border-amber-500/50 rounded-xl p-4">
            <p className="text-sm text-amber-300">
              ⭐ Video Studio requires a Weekly or Monthly subscription
            </p>
          </div>
        )}

        {/* Generation Form - Only show when idle or error */}
        {(status === 'idle' || status === 'error') && (
          <>
            {/* Story Templates */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                Quick Start Templates
              </label>
              <div className="grid grid-cols-3 gap-2">
                {STORY_TEMPLATES.map((template) => (
                  <button
                    key={template.name}
                    onClick={() => handleTemplateClick(template)}
                    className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-center transition-all hover:scale-105"
                  >
                    <span className="text-2xl block mb-1">{template.icon}</span>
                    <span className="text-xs font-medium">{template.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                Your Story / Description
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your video... e.g., 'A majestic dragon flying over snow-capped mountains at sunset, with golden light reflecting off its scales'"
                className="w-full h-32 px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                {prompt.length}/2000 characters
              </p>
            </div>

            {/* Settings */}
            <div className="grid grid-cols-2 gap-4">
              {/* Aspect Ratio */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                  Aspect Ratio
                </label>
                <div className="space-y-2">
                  {RATIOS.map((r) => (
                    <button
                      key={r.value}
                      onClick={() => setRatio(r.value)}
                      className={`w-full p-2 rounded-lg text-left text-sm flex items-center gap-2 transition-all ${
                        ratio === r.value
                          ? 'bg-purple-600 text-white'
                          : 'bg-white/5 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      <span>{r.icon}</span>
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                  Duration
                </label>
                <div className="space-y-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d.value}
                      onClick={() => setDuration(d.value)}
                      className={`w-full p-3 rounded-lg text-left transition-all ${
                        duration === d.value
                          ? 'bg-purple-600 text-white'
                          : 'bg-white/5 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      <p className="font-semibold">{d.label}</p>
                      <p className="text-xs opacity-70">{d.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4">
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || !isAuthenticated || !hasValidPlan}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-900/30 hover:shadow-purple-900/50 active:scale-[0.98]"
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Generate Video
              </span>
            </button>
          </>
        )}

        {/* Generating State */}
        {status === 'generating' && (
          <div className="flex flex-col items-center justify-center py-12 space-y-6">
            {/* Animated Loading */}
            <div className="relative">
              <div className="w-24 h-24 border-4 border-purple-500/30 rounded-full animate-pulse"></div>
              <div className="absolute inset-0 w-24 h-24 border-4 border-transparent border-t-purple-500 rounded-full animate-spin"></div>
              <div className="absolute inset-2 w-20 h-20 border-4 border-transparent border-t-pink-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
              <div className="absolute inset-0 flex items-center justify-center text-3xl">
                🎬
              </div>
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold mb-2">Creating Your Video</h3>
              <p className="text-sm text-gray-400 max-w-xs">
                AI is crafting your video from the story. This usually takes 30-60 seconds...
              </p>
            </div>

            {/* Prompt Preview */}
            <div className="bg-white/5 rounded-xl p-4 w-full max-w-md">
              <p className="text-xs text-gray-500 mb-1">Your prompt:</p>
              <p className="text-sm text-gray-300 line-clamp-3">"{currentTask?.prompt || prompt}"</p>
            </div>

            {/* Progress Dots */}
            <div className="flex gap-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        )}

        {/* Completed State */}
        {status === 'completed' && currentTask?.videoUrl && (
          <div className="space-y-6">
            <div className="text-center">
              <span className="text-5xl mb-4 block">🎉</span>
              <h3 className="text-xl font-bold text-green-400">Video Ready!</h3>
              <p className="text-sm text-gray-400 mt-1">Your AI-generated video is complete</p>
            </div>

            {/* Video Preview */}
            <div className="bg-black rounded-xl overflow-hidden shadow-2xl">
              <video
                src={currentTask.videoUrl}
                controls
                autoPlay
                loop
                className="w-full"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <a
                href={currentTask.videoUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 bg-green-600 text-white text-center font-semibold rounded-xl hover:bg-green-700 transition-all"
              >
                ⬇️ Download
              </a>
              <button
                onClick={handleReset}
                className="flex-1 py-3 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all"
              >
                Create New
              </button>
            </div>
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && status === 'idle' && (
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wide">
              Recent Videos
            </h3>
            <div className="space-y-2">
              {history.slice(0, 5).map((task) => (
                <div
                  key={task.taskId}
                  className="bg-white/5 rounded-xl p-3 flex items-center gap-3 hover:bg-white/10 transition-all cursor-pointer"
                  onClick={() => {
                    if (task.videoUrl) {
                      setCurrentTask(task);
                      setStatus('completed');
                    }
                  }}
                >
                  <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center text-2xl">
                    🎬
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{task.prompt}</p>
                    <p className="text-xs text-gray-500">
                      {task.status === 'completed' ? '✅ Ready' : '⏳ Processing'}
                    </p>
                  </div>
                  {task.videoUrl && (
                    <a
                      href={task.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoGenerator;
