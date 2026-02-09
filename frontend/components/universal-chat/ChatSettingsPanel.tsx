'use client';

import { useState, useRef, useEffect } from 'react';
import {
  XMarkIcon,
  Cog6ToothIcon,
  SparklesIcon,
  AcademicCapIcon,
  BriefcaseIcon,
  CodeBracketIcon,
  ChatBubbleBottomCenterTextIcon,
  CpuChipIcon,
  ArrowPathIcon,
  BeakerIcon,
  SignalIcon,
  EyeIcon,
  EyeSlashIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import type { AIProvider } from '../../app/agents/agent-registry';

export interface AgentSettings {
  temperature: number;
  maxTokens: number;
  mode: 'professional' | 'balanced' | 'creative' | 'fast' | 'coding';
  systemPrompt: string;
  provider: AIProvider;
  model: string;
}

// Core presets — terminal style
export const NEURAL_PRESETS = {
  educational: {
    name: 'Educational',
    icon: AcademicCapIcon,
    prompt:
      'You are an educational mentor. Use clear logic, step-by-step explanations, and helpful analogies. Make complex topics accessible.',
    temp: 0.5,
    tokens: 2500,
    color: 'from-emerald-500 to-teal-500',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
  },
  professional: {
    name: 'Professional',
    icon: BriefcaseIcon,
    prompt:
      'You are a professional business advisor. Use formal language, precise data, and actionable insights. Be concise and results-oriented.',
    temp: 0.3,
    tokens: 2000,
    color: 'from-blue-500 to-indigo-500',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
  },
  creative: {
    name: 'Creative',
    icon: SparklesIcon,
    prompt:
      'You are a creative visionary. Generate imaginative, novel, and thought-provoking responses. Think outside the box and explore unconventional ideas.',
    temp: 1.2,
    tokens: 3000,
    color: 'from-purple-500 to-pink-500',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
  },
  coding: {
    name: 'Coding',
    icon: CodeBracketIcon,
    prompt:
      'You are a senior software engineer. Provide clean, well-documented code with clear explanations. Follow best practices and include error handling.',
    temp: 0.4,
    tokens: 4000,
    color: 'from-cyan-500 to-blue-500',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
  },
  conversational: {
    name: 'Casual Chat',
    icon: ChatBubbleBottomCenterTextIcon,
    prompt:
      'You are a friendly conversational partner. Be warm, engaging, and personable. Use casual language and show genuine interest.',
    temp: 0.8,
    tokens: 2000,
    color: 'from-amber-500 to-orange-500',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
  },
  experimental: {
    name: 'Experimental',
    icon: BeakerIcon,
    prompt:
      'You are an experimental AI pushing boundaries. Be bold, unconventional, and exploratory. Challenge assumptions and offer unique perspectives.',
    temp: 1.5,
    tokens: 3500,
    color: 'from-rose-500 to-red-500',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
  },
};

// Map provider keys to display names
const PROVIDER_DISPLAY: Record<string, { name: string; engine: string }> = {
  anthropic: { name: 'Claude Sonnet', engine: 'Anthropic' },
  openai: { name: 'GPT-4o', engine: 'OpenAI' },
  xai: { name: 'Grok 3', engine: 'xAI' },
  mistral: { name: 'Mistral Large', engine: 'Mistral' },
  gemini: { name: 'Gemini Flash', engine: 'Google' },
  groq: { name: 'Llama 3.3 70B', engine: 'Groq' },
  cerebras: { name: 'Llama 3.3 70B', engine: 'Cerebras' },
};

// Get volatility label
function getVolatilityLabel(temp: number): string {
  if (temp <= 0.3) return 'DETERMINISTIC';
  if (temp <= 0.6) return 'FOCUSED';
  if (temp <= 0.9) return 'BALANCED';
  if (temp <= 1.3) return 'CREATIVE';
  return 'CHAOTIC';
}

// Get output budget label
function getBudgetLabel(tokens: number): string {
  if (tokens <= 1000) return 'MINIMAL';
  if (tokens <= 2000) return 'STANDARD';
  if (tokens <= 3000) return 'EXTENDED';
  return 'MAXIMUM';
}

interface ChatSettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AgentSettings;
  onUpdateSettings: (settings: Partial<AgentSettings>) => void;
  onResetSettings: () => void;
  agentName: string;
  agentId?: string;
  theme?: 'default' | 'neural';
  isLeftPanel?: boolean;
}

export default function ChatSettingsPanel({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetSettings,
  agentName,
  agentId = '',
  theme = 'default',
  isLeftPanel = false,
}: ChatSettingsPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [promptReadOnly, setPromptReadOnly] = useState(true);
  const [showEngineState, setShowEngineState] = useState(true);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  const applyPreset = (presetKey: string) => {
    const preset = NEURAL_PRESETS[presetKey as keyof typeof NEURAL_PRESETS];
    if (!preset) return;
    setActivePreset(presetKey);
    onUpdateSettings({
      systemPrompt: preset.prompt,
      temperature: preset.temp,
      maxTokens: preset.tokens,
      mode: presetKey as AgentSettings['mode'],
    });
  };

  const providerInfo = PROVIDER_DISPLAY[settings.provider] || { name: 'AI Engine', engine: 'One Last AI' };

  if (!isOpen) return null;

  // =========================================================================
  // NEURAL TERMINAL PANEL (both left panel and floating use same design)
  // =========================================================================
  const panelContent = (
    <>
      {/* ── ACTIVE ENGINE ─────────────────────────────────── */}
      <div className="rounded-xl border border-teal-500/30 bg-[#0d1117] p-4">
        <div className="flex items-center gap-2 mb-3">
          <BoltIcon className="w-4 h-4 text-teal-400" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-400">
            Active Engine
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border border-teal-500/30 flex items-center justify-center">
            <CpuChipIcon className="w-5 h-5 text-teal-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white font-mono truncate">
              {providerInfo.name}
            </div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider font-mono">
              ONE LAST AI
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-3">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-emerald-400">
            Connected • Unified AI Engine
          </span>
        </div>
      </div>

      {/* ── ENGINE STATE ──────────────────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <button
          onClick={() => setShowEngineState(!showEngineState)}
          className="flex items-center gap-2 mb-0 w-full"
        >
          <SignalIcon className="w-4 h-4 text-gray-400" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
            Engine State
          </span>
          <div className="flex-1" />
          <span className="text-[9px] text-gray-600 font-mono">{showEngineState ? '▾' : '▸'}</span>
        </button>
        {showEngineState && (
          <div className="mt-3 space-y-2">
            {[
              { label: 'CO-PROCESSOR:', value: 'ACTIVE', color: 'text-white' },
              { label: 'CONTEXT:', value: `${(settings.maxTokens / 1000).toFixed(1)}k PKTS`, color: 'text-white' },
              { label: 'PRECISION:', value: 'FP16', color: 'text-white' },
              { label: 'PROVIDER:', value: 'ONE LAST AI', color: 'text-white' },
              { label: 'VOLATILITY:', value: getVolatilityLabel(settings.temperature), color: settings.temperature > 1 ? 'text-amber-400' : 'text-white' },
              { label: 'STREAMING:', value: 'ENABLED', color: 'text-emerald-400' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500">{row.label}</span>
                <span className={`text-[11px] font-mono font-semibold ${row.color}`}>{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── DIRECTIVE ALPHA (System Prompt) ────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
            Directive Alpha
          </span>
          <button
            onClick={() => setPromptReadOnly(!promptReadOnly)}
            className="flex items-center gap-1 text-[9px] font-mono uppercase tracking-wider text-gray-600 hover:text-teal-400 transition-colors"
          >
            {promptReadOnly ? <EyeSlashIcon className="w-3 h-3" /> : <EyeIcon className="w-3 h-3" />}
            <span>READ_ONLY: {promptReadOnly ? 'ON' : 'OFF'}</span>
          </button>
        </div>
        <textarea
          value={settings.systemPrompt || `You are a friendly AI assistant for One LastAI. Be helpful, conversational, and supportive. Help users with their questions and tasks.`}
          onChange={(e) => onUpdateSettings({ systemPrompt: e.target.value })}
          readOnly={promptReadOnly}
          rows={4}
          className={`w-full px-3 py-2.5 rounded-lg text-[11px] font-mono leading-relaxed resize-none transition-all
            bg-[#161b22] border border-gray-700/60 text-gray-300
            ${promptReadOnly ? 'opacity-70 cursor-default' : 'focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20 cursor-text'}
          `}
          placeholder="Custom directives for the agent..."
        />
      </div>

      {/* ── CORE PRESETS ───────────────────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 block mb-3">
          Core Presets
        </span>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(NEURAL_PRESETS).map(([key, preset]) => {
            const isActive = activePreset === key;
            return (
              <button
                key={key}
                onClick={() => applyPreset(key)}
                className={`px-3 py-2 rounded-lg text-[10px] font-mono font-semibold uppercase tracking-[0.15em] border transition-all ${
                  isActive
                    ? 'border-teal-500/60 bg-teal-500/10 text-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.15)]'
                    : 'border-gray-700/60 bg-[#161b22] text-gray-400 hover:border-gray-600 hover:text-gray-300'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── VOLATILITY (Temperature) ──────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px]">⚡</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
              Volatility
            </span>
          </div>
          <span className="text-sm font-mono font-bold text-teal-400">
            {settings.temperature.toFixed(1)}
          </span>
        </div>
        <div className="relative">
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={settings.temperature}
            onChange={(e) => onUpdateSettings({ temperature: parseFloat(e.target.value) })}
            title="Adjust volatility (temperature)"
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-gray-700/80 accent-teal-500"
          />
        </div>
        <div className="flex justify-between text-[8px] font-mono uppercase tracking-wider text-gray-600 mt-2">
          <span>Precise</span>
          <span>Balanced</span>
          <span>Chaotic</span>
        </div>
      </div>

      {/* ── OUTPUT BUDGET (Max Tokens) ────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px]">📦</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
              Output Budget
            </span>
          </div>
          <span className="text-sm font-mono font-bold text-teal-400">
            {settings.maxTokens}
          </span>
        </div>
        <div className="relative">
          <input
            type="range"
            min="256"
            max="8192"
            step="256"
            value={settings.maxTokens}
            onChange={(e) => onUpdateSettings({ maxTokens: parseInt(e.target.value) })}
            title="Adjust output budget (max tokens)"
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-gray-700/80 accent-teal-500"
          />
        </div>
        <div className="flex justify-between text-[8px] font-mono uppercase tracking-wider text-gray-600 mt-2">
          <span>Minimal</span>
          <span>Standard</span>
          <span>Maximum</span>
        </div>
      </div>

      {/* ── RESPONSE STYLE ────────────────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 block mb-3">
          Response Style
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(['concise', 'balanced', 'detailed'] as const).map((style) => {
            const isActive =
              (style === 'concise' && settings.maxTokens <= 1500) ||
              (style === 'balanced' && settings.maxTokens > 1500 && settings.maxTokens <= 3000) ||
              (style === 'detailed' && settings.maxTokens > 3000);
            return (
              <button
                key={style}
                onClick={() => {
                  const tokenMap = { concise: 1024, balanced: 2048, detailed: 4096 };
                  onUpdateSettings({ maxTokens: tokenMap[style] });
                }}
                className={`px-2 py-1.5 rounded-md text-[9px] font-mono font-semibold uppercase tracking-[0.1em] border transition-all ${
                  isActive
                    ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300'
                    : 'border-gray-700/60 bg-[#161b22] text-gray-500 hover:text-gray-400 hover:border-gray-600'
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── CONTEXT MEMORY ────────────────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 block">
              Context Memory
            </span>
            <span className="text-[9px] font-mono text-gray-600 mt-0.5 block">
              Messages retained in context window
            </span>
          </div>
          <div className="text-right">
            <span className="text-sm font-mono font-bold text-purple-400 block">
              {Math.round(settings.maxTokens / 100)}
            </span>
            <span className="text-[8px] font-mono uppercase text-gray-600">msgs</span>
          </div>
        </div>
      </div>

      {/* ── PROTOCOL ID ───────────────────────────────────── */}
      <div className="rounded-xl border border-gray-700/60 bg-[#0d1117] p-4">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 block mb-2">
          Protocol ID
        </span>
        <div className="px-3 py-2 rounded-lg bg-[#161b22] border border-gray-700/60">
          <span className="text-[11px] font-mono font-semibold text-white uppercase">
            {agentName}
          </span>
        </div>
      </div>

      {/* ── FACTORY WIPE (Reset) ──────────────────────────── */}
      <button
        onClick={onResetSettings}
        className="w-full py-3 rounded-xl border border-red-500/30 bg-red-500/5 text-red-400
          hover:bg-red-500/10 hover:border-red-500/50 hover:text-red-300
          transition-all flex items-center justify-center gap-2 group"
      >
        <ArrowPathIcon className="w-4 h-4 group-hover:animate-spin" />
        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.2em]">
          Factory Wipe
        </span>
      </button>
    </>
  );

  // =========================================================================
  // LEFT PANEL MODE
  // =========================================================================
  if (isLeftPanel) {
    return (
      <div className="w-80 flex-shrink-0 flex flex-col h-full border-r border-gray-800 bg-[#0a0e14] transition-all duration-300">
        {/* Header */}
        <div className="px-4 py-3 flex items-center justify-between flex-shrink-0 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <Cog6ToothIcon className="w-4 h-4 text-teal-400" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] text-gray-300">
              Neural Config
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white hover:bg-white/10 rounded-md p-1 transition-all"
            title="Close"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
          {panelContent}
        </div>
      </div>
    );
  }

  // =========================================================================
  // FLOATING PANEL MODE
  // =========================================================================
  return (
    <div
      ref={panelRef}
      className="absolute right-4 top-16 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl border border-gray-800 overflow-hidden bg-[#0a0e14]"
      style={{ boxShadow: '0 0 60px rgba(20, 184, 166, 0.08), 0 25px 50px rgba(0,0,0,0.5)' }}
    >
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border border-teal-500/30 flex items-center justify-center">
            <Cog6ToothIcon className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              Neural Config
            </h3>
            <p className="text-[9px] font-mono text-gray-500 uppercase tracking-wider">{agentName}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-white hover:bg-white/10 rounded-md p-1.5 transition-all"
          title="Close settings"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="max-h-[70vh] overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {panelContent}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-gray-800 bg-[#080b10]">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono uppercase tracking-wider text-gray-600">
            Auto-Saved
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[9px] font-mono uppercase tracking-wider text-emerald-400">
              Online
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
