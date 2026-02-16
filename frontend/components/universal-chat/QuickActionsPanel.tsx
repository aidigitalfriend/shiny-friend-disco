'use client';

import { useState } from 'react';
import {
  LightBulbIcon,
  CodeBracketIcon,
  PencilSquareIcon,
  AcademicCapIcon,
  ChatBubbleBottomCenterTextIcon,
  SparklesIcon,
  DocumentTextIcon,
  CalculatorIcon,
  GlobeAltIcon,
  BeakerIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MicrophoneIcon,
  PaperClipIcon,
  PhoneIcon,
  StopIcon,
  ChartBarIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  prompt: string;
  category: string;
}

interface StreamAnalytics {
  tokenCount: number;
  charCount: number;
  requestActive: boolean;
  toolsUsed: number;
  startTime: number | null;
  elapsedMs: number;
}

interface SessionStats {
  totalRequests: number;
  totalTokens: number;
  totalToolsUsed: number;
  totalMessages: number;
  totalAttachments: number;
  startedAt: number;
  // Upload breakdowns
  imagesUploaded: number;
  docsUploaded: number;
  otherUploaded: number;
  // Agent-generated file breakdowns
  filesGenerated: number;
  imagesGenerated: number;
  codeGenerated: number;
  documentsGenerated: number;
  videosGenerated: number;
  // Tool type breakdown
  toolTypes: Record<string, number>;
}

export interface MemorySettings {
  enabled: boolean;
  userName: string;
  rememberPreferences: boolean;
  rememberContext: boolean;
  rememberStyle: boolean;
  customInstructions: string;
  tone: 'default' | 'formal' | 'casual' | 'friendly' | 'professional';
  language: string;
  topics: string;
}

interface QuickActionsPanelProps {
  onSelectAction: (prompt: string) => void;
  theme?: 'default' | 'neural';
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onMicToggle?: () => void;
  onFileUpload?: () => void;
  onVoiceCall?: () => void;
  isRecording?: boolean;
  hasSpeechRecognition?: boolean;
  streamAnalytics?: StreamAnalytics;
  activePanel?: 'quick-actions' | 'stats' | 'memory' | null;
  onToggleStats?: () => void;
  onToggleMemory?: () => void;
  sessionStats?: SessionStats;
  memorySettings?: MemorySettings;
  onMemoryChange?: (settings: MemorySettings) => void;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'explain',
    label: 'Explain this',
    icon: <AcademicCapIcon className="w-4 h-4" />,
    prompt: 'Please explain this in simple terms: ',
    category: 'Learning',
  },
  {
    id: 'summarize',
    label: 'Summarize',
    icon: <DocumentTextIcon className="w-4 h-4" />,
    prompt: 'Please summarize the following: ',
    category: 'Learning',
  },
  {
    id: 'brainstorm',
    label: 'Brainstorm ideas',
    icon: <LightBulbIcon className="w-4 h-4" />,
    prompt: 'Help me brainstorm ideas for: ',
    category: 'Creative',
  },
  {
    id: 'write',
    label: 'Help me write',
    icon: <PencilSquareIcon className="w-4 h-4" />,
    prompt: 'Help me write: ',
    category: 'Creative',
  },
  {
    id: 'code',
    label: 'Write code',
    icon: <CodeBracketIcon className="w-4 h-4" />,
    prompt: 'Write code for: ',
    category: 'Technical',
  },
  {
    id: 'debug',
    label: 'Debug code',
    icon: <BeakerIcon className="w-4 h-4" />,
    prompt: 'Help me debug this code: ',
    category: 'Technical',
  },
  {
    id: 'translate',
    label: 'Translate',
    icon: <GlobeAltIcon className="w-4 h-4" />,
    prompt: 'Translate the following: ',
    category: 'Utility',
  },
  {
    id: 'calculate',
    label: 'Calculate',
    icon: <CalculatorIcon className="w-4 h-4" />,
    prompt: 'Calculate: ',
    category: 'Utility',
  },
  {
    id: 'chat',
    label: 'Just chat',
    icon: <ChatBubbleBottomCenterTextIcon className="w-4 h-4" />,
    prompt: '',
    category: 'General',
  },
  {
    id: 'creative',
    label: 'Get creative',
    icon: <SparklesIcon className="w-4 h-4" />,
    prompt: 'Create something creative about: ',
    category: 'Creative',
  },
];

function formatElapsed(ms: number): string {
  if (ms < 1000) return '0.0s';
  return (ms / 1000).toFixed(1) + 's';
}

function getStrengthColor(tokens: number): string {
  if (tokens === 0) return 'bg-neural-200';
  if (tokens < 50) return 'bg-blue-400';
  if (tokens < 200) return 'bg-green-500';
  if (tokens < 500) return 'bg-yellow-500';
  return 'bg-orange-500';
}

function getStrengthWidth(tokens: number): number {
  if (tokens === 0) return 0;
  return Math.min((tokens / 600) * 100, 100);
}

export default function QuickActionsPanel({
  onSelectAction,
  theme = 'default',
  isCollapsed = false,
  onToggleCollapse,
  onMicToggle,
  onFileUpload,
  onVoiceCall,
  isRecording = false,
  hasSpeechRecognition = false,
  streamAnalytics,
  activePanel,
  onToggleStats,
  onToggleMemory,
  sessionStats,
  memorySettings,
  onMemoryChange,
}: QuickActionsPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = [...new Set(QUICK_ACTIONS.map((a) => a.category))];
  const filteredActions = selectedCategory
    ? QUICK_ACTIONS.filter((a) => a.category === selectedCategory)
    : QUICK_ACTIONS;

  const analytics = streamAnalytics || {
    tokenCount: 0,
    charCount: 0,
    requestActive: false,
    toolsUsed: 0,
    startTime: null,
    elapsedMs: 0,
  };

  // ── Slim bar (always visible) ─────────────────────────────────
  const slimBar = (
    <div className="flex items-center h-9 px-2 gap-1.5">
      {/* LEFT: 3 action icons */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          type="button"
          onClick={onMicToggle}
          className={`p-1.5 rounded-lg transition-all ${
            isRecording
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-gradient-to-r from-brand-600 to-accent-600 text-white hover:from-brand-700 hover:to-accent-700'
          }`}
          title={
            isRecording
              ? 'Stop recording'
              : hasSpeechRecognition
                ? 'Voice input'
                : 'Speech not available'
          }
        >
          {isRecording ? (
            <StopIcon className="w-3.5 h-3.5" />
          ) : (
            <MicrophoneIcon className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onFileUpload}
          className="p-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-accent-600 text-white hover:from-brand-700 hover:to-accent-700 transition-all"
          title="Upload file"
        >
          <PaperClipIcon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onVoiceCall}
          className="p-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-accent-600 text-white hover:from-brand-700 hover:to-accent-700 transition-all"
          title="Voice call"
        >
          <PhoneIcon className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* CENTER: Live analytics bar */}
      <div className="flex-1 mx-2 flex items-center gap-2 min-w-0">
        {analytics.requestActive ? (
          <>
            <div className="flex-1 h-1.5 bg-neural-100 rounded-full overflow-hidden min-w-[60px]">
              <div
                className={`h-full rounded-full transition-all duration-150 ${getStrengthColor(analytics.tokenCount)}`}
                style={{ width: `${getStrengthWidth(analytics.tokenCount)}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-neural-500 flex-shrink-0 tabular-nums">
              <span className="text-brand-600 font-semibold">{analytics.tokenCount} tok</span>
              <span className="text-neural-300">|</span>
              <span>{formatElapsed(analytics.elapsedMs)}</span>
              {analytics.toolsUsed > 0 && (
                <>
                  <span className="text-neural-300">|</span>
                  <span className="text-accent-600">{analytics.toolsUsed} 🔧</span>
                </>
              )}
            </div>
          </>
        ) : analytics.tokenCount > 0 ? (
          <div className="flex items-center gap-1.5 w-full text-[10px] font-mono text-neural-400 flex-shrink-0 tabular-nums">
            <div className="flex-1 h-1 bg-neural-100 rounded-full overflow-hidden min-w-[40px]">
              <div
                className={`h-full rounded-full ${getStrengthColor(analytics.tokenCount)} opacity-50`}
                style={{ width: `${getStrengthWidth(analytics.tokenCount)}%` }}
              />
            </div>
            <span>{analytics.tokenCount} tok</span>
            <span className="text-neural-300">|</span>
            <span>{formatElapsed(analytics.elapsedMs)}</span>
            {analytics.toolsUsed > 0 && (
              <>
                <span className="text-neural-300">|</span>
                <span>{analytics.toolsUsed} 🔧</span>
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 h-1.5 bg-neural-50 rounded-full" />
        )}
      </div>

      {/* RIGHT: Memory + Stats + Actions toggles */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          type="button"
          onClick={onToggleMemory}
          className={`flex items-center gap-1 px-1.5 py-1 rounded-md transition-colors ${
            activePanel === 'memory'
              ? 'bg-brand-50 text-brand-600'
              : 'hover:bg-neural-50 text-neural-500'
          }`}
        >
          <CpuChipIcon className="w-3 h-3" />
          <span className="text-[10px] font-semibold tracking-wide uppercase">
            Memory
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleStats}
          className={`flex items-center gap-1 px-1.5 py-1 rounded-md transition-colors ${
            activePanel === 'stats'
              ? 'bg-brand-50 text-brand-600'
              : 'hover:bg-neural-50 text-neural-500'
          }`}
        >
          <ChartBarIcon className="w-3 h-3" />
          <span className="text-[10px] font-semibold tracking-wide uppercase">
            Stats
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`flex items-center gap-1 px-1.5 py-1 rounded-md transition-colors ${
            activePanel === 'quick-actions'
              ? 'bg-brand-50 text-brand-600'
              : 'hover:bg-neural-50 text-neural-500'
          }`}
        >
          <span className="text-[10px] font-semibold tracking-wide uppercase">
            Actions
          </span>
          {activePanel === 'quick-actions' ? (
            <ChevronDownIcon className="w-3 h-3" />
          ) : (
            <ChevronUpIcon className="w-3 h-3" />
          )}
        </button>
      </div>
    </div>
  );

  const stats = sessionStats || {
    totalRequests: 0,
    totalTokens: 0,
    totalToolsUsed: 0,
    totalMessages: 0,
    totalAttachments: 0,
    startedAt: Date.now(),
    imagesUploaded: 0,
    docsUploaded: 0,
    otherUploaded: 0,
    filesGenerated: 0,
    imagesGenerated: 0,
    codeGenerated: 0,
    documentsGenerated: 0,
    videosGenerated: 0,
    toolTypes: {},
  };

  // Neither panel open — just show slim bar
  if (!activePanel) {
    return (
      <div className="bg-white/90 backdrop-blur-sm border-t border-neural-100">
        {slimBar}
      </div>
    );
  }

  // Memory panel
  if (activePanel === 'memory') {
    const mem = memorySettings || {
      enabled: false,
      userName: '',
      rememberPreferences: true,
      rememberContext: true,
      rememberStyle: true,
      customInstructions: '',
      tone: 'default' as const,
      language: '',
      topics: '',
    };
    const update = (patch: Partial<MemorySettings>) => {
      onMemoryChange?.({ ...mem, ...patch } as MemorySettings);
    };

    return (
      <div className="bg-white/90 backdrop-blur-sm border-t border-neural-100">
        {slimBar}
        <div className="max-h-[280px] overflow-y-auto scrollbar-thin scrollbar-thumb-neural-200 scrollbar-track-transparent">
          <div className="px-4 pt-2 pb-3 space-y-3">

            {/* Master toggle */}
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-neural-700">Agent Memory</div>
                <div className="text-[10px] text-neural-400">Remember info across conversations</div>
              </div>
              <button
                type="button"
                onClick={() => update({ enabled: !mem.enabled })}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  mem.enabled ? 'bg-brand-600' : 'bg-neural-200'
                }`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  mem.enabled ? 'translate-x-5' : 'translate-x-0'
                }`} />
              </button>
            </div>

            {mem.enabled && (
              <>
                {/* Divider */}
                <div className="border-t border-neural-100" />

                {/* Your name */}
                <div>
                  <label className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider block mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={mem.userName}
                    onChange={(e) => update({ userName: e.target.value })}
                    placeholder="What should the agent call you?"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neural-200 bg-white focus:border-brand-400 focus:ring-1 focus:ring-brand-200 outline-none transition-all placeholder:text-neural-300"
                  />
                </div>

                {/* Preferred tone */}
                <div>
                  <label className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider block mb-1">
                    Response Tone
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {(['default', 'casual', 'friendly', 'professional', 'formal'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => update({ tone: t })}
                        className={`px-1.5 py-1 text-[10px] font-medium rounded-md border transition-all capitalize ${
                          mem.tone === t
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'bg-white border-neural-200 text-neural-500 hover:border-brand-300'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Memory toggles */}
                <div className="space-y-2">
                  <div className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider">Remember</div>

                  {/* Toggle: Preferences */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">⚙️</span>
                      <div>
                        <div className="text-[11px] font-medium text-neural-600">Preferences</div>
                        <div className="text-[9px] text-neural-400">Language, formats, coding style</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => update({ rememberPreferences: !mem.rememberPreferences })}
                      className={`relative w-8 h-4 rounded-full transition-colors ${
                        mem.rememberPreferences ? 'bg-brand-500' : 'bg-neural-200'
                      }`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
                        mem.rememberPreferences ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Toggle: Context */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🧠</span>
                      <div>
                        <div className="text-[11px] font-medium text-neural-600">Conversation Context</div>
                        <div className="text-[9px] text-neural-400">Topics discussed, questions asked</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => update({ rememberContext: !mem.rememberContext })}
                      className={`relative w-8 h-4 rounded-full transition-colors ${
                        mem.rememberContext ? 'bg-brand-500' : 'bg-neural-200'
                      }`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
                        mem.rememberContext ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Toggle: Communication style */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">💬</span>
                      <div>
                        <div className="text-[11px] font-medium text-neural-600">Communication Style</div>
                        <div className="text-[9px] text-neural-400">How you like responses structured</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => update({ rememberStyle: !mem.rememberStyle })}
                      className={`relative w-8 h-4 rounded-full transition-colors ${
                        mem.rememberStyle ? 'bg-brand-500' : 'bg-neural-200'
                      }`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${
                        mem.rememberStyle ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Preferred language */}
                <div>
                  <label className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider block mb-1">
                    Preferred Language
                  </label>
                  <input
                    type="text"
                    value={mem.language}
                    onChange={(e) => update({ language: e.target.value })}
                    placeholder="e.g. English, Spanish, Hindi..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neural-200 bg-white focus:border-brand-400 focus:ring-1 focus:ring-brand-200 outline-none transition-all placeholder:text-neural-300"
                  />
                </div>

                {/* Topics of interest */}
                <div>
                  <label className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider block mb-1">
                    Topics of Interest
                  </label>
                  <input
                    type="text"
                    value={mem.topics}
                    onChange={(e) => update({ topics: e.target.value })}
                    placeholder="e.g. web dev, AI, finance, fitness..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neural-200 bg-white focus:border-brand-400 focus:ring-1 focus:ring-brand-200 outline-none transition-all placeholder:text-neural-300"
                  />
                </div>

                {/* Custom instructions */}
                <div>
                  <label className="text-[10px] font-semibold text-neural-500 uppercase tracking-wider block mb-1">
                    Custom Instructions
                  </label>
                  <textarea
                    value={mem.customInstructions}
                    onChange={(e) => update({ customInstructions: e.target.value })}
                    placeholder="Any special instructions for the agent...\ne.g. Always use TypeScript, keep responses concise, include code examples"
                    rows={3}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-neural-200 bg-white focus:border-brand-400 focus:ring-1 focus:ring-brand-200 outline-none transition-all resize-none placeholder:text-neural-300"
                  />
                </div>

                {/* Memory status indicator */}
                <div className="flex items-center gap-2 px-2.5 py-2 bg-brand-50 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] text-brand-600 font-medium">
                    Memory active — Agent will remember your preferences
                  </span>
                </div>
              </>
            )}

            {!mem.enabled && (
              <div className="flex items-center gap-2 px-2.5 py-2 bg-neural-50 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-neural-300" />
                <span className="text-[10px] text-neural-400 font-medium">
                  Memory disabled — Agent won&apos;t persist info between sessions
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Stats panel
  if (activePanel === 'stats') {
    const reqPct = Math.min((stats.totalRequests / 50) * 100, 100);
    const tokPct = Math.min((stats.totalTokens / 5000) * 100, 100);
    const toolPct = Math.min((stats.totalToolsUsed / 30) * 100, 100);
    const fmtTok = stats.totalTokens > 999 ? `${(stats.totalTokens / 1000).toFixed(1)}k` : String(stats.totalTokens);

    // Top tool types (sorted by count)
    const topTools = Object.entries(stats.toolTypes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxToolCount = topTools.length > 0 ? topTools[0][1] : 1;

    return (
      <div className="bg-white/90 backdrop-blur-sm border-t border-neural-100">
        {slimBar}
        <div className="px-4 pt-2 pb-3 space-y-3">
          {/* Gauges row — 3 gauges */}
          <div className="flex items-center gap-5 justify-center">
            {/* Gauge: Requests */}
            <div className="flex flex-col items-center">
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="2.5" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="url(#grad-req)" strokeWidth="2.5" strokeDasharray={`${reqPct} ${100 - reqPct}`} strokeLinecap="round" className="transition-all duration-500" />
                  <defs><linearGradient id="grad-req" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#6366f1" /></linearGradient></defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-neural-700 tabular-nums">{stats.totalRequests}</span>
                </div>
              </div>
              <span className="text-[9px] font-medium text-neural-500 mt-0.5">Requests</span>
            </div>

            {/* Gauge: Tokens */}
            <div className="flex flex-col items-center">
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="2.5" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="url(#grad-tok)" strokeWidth="2.5" strokeDasharray={`${tokPct} ${100 - tokPct}`} strokeLinecap="round" className="transition-all duration-500" />
                  <defs><linearGradient id="grad-tok" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#06b6d4" /></linearGradient></defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-neural-700 tabular-nums">{fmtTok}</span>
                </div>
              </div>
              <span className="text-[9px] font-medium text-neural-500 mt-0.5">Tokens</span>
            </div>

            {/* Gauge: Tools */}
            <div className="flex flex-col items-center">
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="2.5" />
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="url(#grad-tool)" strokeWidth="2.5" strokeDasharray={`${toolPct} ${100 - toolPct}`} strokeLinecap="round" className="transition-all duration-500" />
                  <defs><linearGradient id="grad-tool" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#f59e0b" /><stop offset="100%" stopColor="#ef4444" /></linearGradient></defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-neural-700 tabular-nums">{stats.totalToolsUsed}</span>
                </div>
              </div>
              <span className="text-[9px] font-medium text-neural-500 mt-0.5">Tools</span>
            </div>
          </div>

          {/* Core counters row */}
          <div className="grid grid-cols-4 gap-1.5">
            <div className="bg-neural-50 rounded-lg px-2 py-1.5 text-center">
              <div className="text-base font-bold text-brand-600 tabular-nums leading-tight">{stats.totalMessages}</div>
              <div className="text-[8px] font-medium text-neural-400 uppercase tracking-wider">Messages</div>
            </div>
            <div className="bg-neural-50 rounded-lg px-2 py-1.5 text-center">
              <div className="text-base font-bold text-accent-600 tabular-nums leading-tight">{stats.totalRequests}</div>
              <div className="text-[8px] font-medium text-neural-400 uppercase tracking-wider">Requests</div>
            </div>
            <div className="bg-neural-50 rounded-lg px-2 py-1.5 text-center">
              <div className="text-base font-bold text-green-600 tabular-nums leading-tight">{fmtTok}</div>
              <div className="text-[8px] font-medium text-neural-400 uppercase tracking-wider">Tokens</div>
            </div>
            <div className="bg-neural-50 rounded-lg px-2 py-1.5 text-center">
              <div className="text-base font-bold text-orange-500 tabular-nums leading-tight">{stats.totalToolsUsed}</div>
              <div className="text-[8px] font-medium text-neural-400 uppercase tracking-wider">Tools</div>
            </div>
          </div>

          {/* Uploads section */}
          {stats.totalAttachments > 0 && (
            <div>
              <div className="text-[9px] font-semibold text-neural-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <PaperClipIcon className="w-3 h-3" /> Uploads ({stats.totalAttachments})
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="bg-blue-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-blue-600 tabular-nums">{stats.imagesUploaded}</div>
                  <div className="text-[8px] font-medium text-blue-400 uppercase">Images</div>
                </div>
                <div className="bg-purple-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-purple-600 tabular-nums">{stats.docsUploaded}</div>
                  <div className="text-[8px] font-medium text-purple-400 uppercase">Documents</div>
                </div>
                <div className="bg-gray-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-gray-600 tabular-nums">{stats.otherUploaded}</div>
                  <div className="text-[8px] font-medium text-gray-400 uppercase">Other</div>
                </div>
              </div>
            </div>
          )}

          {/* Agent-generated files section */}
          {stats.filesGenerated > 0 && (
            <div>
              <div className="text-[9px] font-semibold text-neural-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <SparklesIcon className="w-3 h-3" /> Agent Generated ({stats.filesGenerated})
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <div className="bg-indigo-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-indigo-600 tabular-nums">{stats.imagesGenerated}</div>
                  <div className="text-[8px] font-medium text-indigo-400 uppercase">Images</div>
                </div>
                <div className="bg-emerald-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-emerald-600 tabular-nums">{stats.codeGenerated}</div>
                  <div className="text-[8px] font-medium text-emerald-400 uppercase">Code</div>
                </div>
                <div className="bg-amber-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-amber-600 tabular-nums">{stats.documentsGenerated}</div>
                  <div className="text-[8px] font-medium text-amber-400 uppercase">Docs</div>
                </div>
                <div className="bg-rose-50 rounded-lg px-2 py-1.5 text-center">
                  <div className="text-sm font-bold text-rose-600 tabular-nums">{stats.videosGenerated}</div>
                  <div className="text-[8px] font-medium text-rose-400 uppercase">Video</div>
                </div>
              </div>
            </div>
          )}

          {/* Tool usage breakdown */}
          {topTools.length > 0 && (
            <div>
              <div className="text-[9px] font-semibold text-neural-400 uppercase tracking-wider mb-1">Top Tools Used</div>
              <div className="space-y-1">
                {topTools.map(([name, count]) => (
                  <div key={name} className="flex items-center gap-2">
                    <span className="text-[10px] text-neural-500 w-24 truncate" title={name}>{name}</span>
                    <div className="flex-1 h-2 bg-neural-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-400 to-accent-400 transition-all duration-500"
                        style={{ width: `${(count / maxToolCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-neural-600 tabular-nums w-5 text-right">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Quick Actions panel
  return (
    <div className="bg-white/90 backdrop-blur-sm border-t border-neural-100">
      {slimBar}

      {/* Category Filters */}
      <div className="px-4 pb-2.5 pt-1.5 flex flex-wrap gap-1.5">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-3 py-1 text-xs font-medium rounded-full border transition-all ${
            selectedCategory === null
              ? 'bg-gradient-to-r from-brand-600 to-accent-600 border-transparent text-white shadow-sm'
              : 'bg-white border-neural-200 text-neural-600 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-600'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() =>
              setSelectedCategory(selectedCategory === cat ? null : cat)
            }
            className={`px-3 py-1 text-xs font-medium rounded-full border transition-all ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-brand-600 to-accent-600 border-transparent text-white shadow-sm'
                : 'bg-white border-neural-200 text-neural-600 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="px-4 pb-3 flex flex-wrap gap-2">
        {filteredActions.map((action) => (
          <button
            key={action.id}
            onClick={() => onSelectAction(action.prompt)}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-brand-200 bg-brand-50 text-brand-700 hover:bg-gradient-to-r hover:from-brand-600 hover:to-accent-600 hover:text-white hover:border-transparent transition-all hover:scale-[1.02] shadow-sm"
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
