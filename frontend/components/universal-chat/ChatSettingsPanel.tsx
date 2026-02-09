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

// Neural theme CSS vars (mirrors globals.css .neural-theme)
const NEURAL = {
  bgDark: '#0a0a0f',            // --neural-bg-dark
  bgMedium: '#121218',          // --neural-bg-medium
  bgLight: '#1a1a24',           // --neural-bg-light
  border: 'rgba(0, 255, 255, 0.2)',  // --neural-border
  borderHover: 'rgba(0, 255, 255, 0.4)',
  glow: 'rgba(0, 255, 255, 0.4)',    // --neural-glow
  glowSoft: 'rgba(0, 255, 255, 0.15)',
  magenta: 'rgba(255, 0, 255, 0.2)', // --neural-secondary glow
};

// Core presets — neural brand style
export const NEURAL_PRESETS = {
  educational: {
    name: 'Educational',
    icon: AcademicCapIcon,
    prompt:
      'You are an educational mentor. Use clear logic, step-by-step explanations, and helpful analogies. Make complex topics accessible.',
    temp: 0.5,
    tokens: 2500,
  },
  professional: {
    name: 'Professional',
    icon: BriefcaseIcon,
    prompt:
      'You are a professional business advisor. Use formal language, precise data, and actionable insights. Be concise and results-oriented.',
    temp: 0.3,
    tokens: 2000,
  },
  creative: {
    name: 'Creative',
    icon: SparklesIcon,
    prompt:
      'You are a creative visionary. Generate imaginative, novel, and thought-provoking responses. Think outside the box and explore unconventional ideas.',
    temp: 1.2,
    tokens: 3000,
  },
  coding: {
    name: 'Coding',
    icon: CodeBracketIcon,
    prompt:
      'You are a senior software engineer. Provide clean, well-documented code with clear explanations. Follow best practices and include error handling.',
    temp: 0.4,
    tokens: 4000,
  },
  conversational: {
    name: 'Casual Chat',
    icon: ChatBubbleBottomCenterTextIcon,
    prompt:
      'You are a friendly conversational partner. Be warm, engaging, and personable. Use casual language and show genuine interest.',
    temp: 0.8,
    tokens: 2000,
  },
  experimental: {
    name: 'Experimental',
    icon: BeakerIcon,
    prompt:
      'You are an experimental AI pushing boundaries. Be bold, unconventional, and exploratory. Challenge assumptions and offer unique perspectives.',
    temp: 1.5,
    tokens: 3500,
  },
};

// Map provider keys to display names
// Always display as ONE LAST AI — don't expose underlying provider
const PROVIDER_DISPLAY: Record<string, { name: string; engine: string }> = {
  anthropic: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  openai: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  xai: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  mistral: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  gemini: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  groq: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
  cerebras: { name: 'Neural Engine v4', engine: 'ONE LAST AI' },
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
  // NEURAL BRAND PANEL (both left panel and floating use same design)
  // Uses --neural-* CSS vars from globals.css neural-theme
  // =========================================================================
  const panelContent = (
    <>
      {/* ── ACTIVE ENGINE ─────────────────────────────────── */}
      <div
        className="rounded-xl p-4 relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${NEURAL.bgMedium} 0%, ${NEURAL.bgLight} 100%)`,
          border: `1px solid ${NEURAL.border}`,
          boxShadow: `0 0 20px ${NEURAL.glowSoft}, inset 0 1px 0 rgba(255,255,255,0.03)`,
        }}
      >
        {/* Subtle radial glow at top-right */}
        <div className="absolute top-0 right-0 w-24 h-24 pointer-events-none"
          style={{ background: `radial-gradient(circle, ${NEURAL.magenta}, transparent 70%)`, opacity: 0.3 }}
        />
        <div className="flex items-center gap-2 mb-3 relative z-10">
          <BoltIcon className="w-4 h-4 text-cyan-400" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
            Active Engine
          </span>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(0,255,255,0.1) 0%, rgba(255,0,255,0.1) 100%)',
              border: `1px solid ${NEURAL.border}`,
            }}
          >
            <CpuChipIcon className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-[#E5E7EB] font-mono truncate">
              {providerInfo.name}
            </div>
            <div className="text-[10px] text-[#64748b] uppercase tracking-wider font-mono">
              ONE LAST AI
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-3 relative z-10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#00ff00] animate-pulse" />
          <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-[#00ff00]/80">
            Connected • Unified AI Engine
          </span>
        </div>
      </div>

      {/* ── ENGINE STATE ──────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <button
          onClick={() => setShowEngineState(!showEngineState)}
          className="flex items-center gap-2 mb-0 w-full"
        >
          <SignalIcon className="w-4 h-4 text-cyan-400/60" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF]">
            Engine State
          </span>
          <div className="flex-1" />
          <span className="text-[9px] text-[#64748b] font-mono">{showEngineState ? '▾' : '▸'}</span>
        </button>
        {showEngineState && (
          <div className="mt-3 space-y-2">
            {[
              { label: 'CO-PROCESSOR:', value: 'ACTIVE', color: '#E5E7EB' },
              { label: 'CONTEXT:', value: `${(settings.maxTokens / 1000).toFixed(1)}k PKTS`, color: '#E5E7EB' },
              { label: 'PRECISION:', value: 'FP16', color: '#E5E7EB' },
              { label: 'PROVIDER:', value: 'ONE LAST AI', color: '#00ffff' },
              { label: 'VOLATILITY:', value: getVolatilityLabel(settings.temperature), color: settings.temperature > 1 ? '#fbbf24' : '#E5E7EB' },
              { label: 'STREAMING:', value: 'ENABLED', color: '#00ff00' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748b]">{row.label}</span>
                <span className="text-[11px] font-mono font-semibold" style={{ color: row.color }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── DIRECTIVE ALPHA (System Prompt) ────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF]">
            Directive Alpha
          </span>
          <button
            onClick={() => setPromptReadOnly(!promptReadOnly)}
            className="flex items-center gap-1 text-[9px] font-mono uppercase tracking-wider text-[#64748b] hover:text-cyan-400 transition-colors"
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
          className="w-full px-3 py-2.5 rounded-lg text-[11px] font-mono leading-relaxed resize-none transition-all text-[#cbd5e1]"
          style={{
            background: NEURAL.bgLight,
            border: `1px solid rgba(0, 255, 255, 0.12)`,
            opacity: promptReadOnly ? 0.7 : 1,
            cursor: promptReadOnly ? 'default' : 'text',
          }}
          placeholder="Custom directives for the agent..."
        />
      </div>

      {/* ── CORE PRESETS ───────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF] block mb-3">
          Core Presets
        </span>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(NEURAL_PRESETS).map(([key, preset]) => {
            const isActive = activePreset === key;
            return (
              <button
                key={key}
                onClick={() => applyPreset(key)}
                className="px-3 py-2 rounded-lg text-[10px] font-mono font-semibold uppercase tracking-[0.15em] transition-all"
                style={{
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(0,255,255,0.1) 0%, rgba(255,0,255,0.08) 100%)'
                    : NEURAL.bgLight,
                  border: isActive
                    ? `1px solid ${NEURAL.borderHover}`
                    : `1px solid rgba(0, 255, 255, 0.1)`,
                  color: isActive ? '#00ffff' : '#9CA3AF',
                  boxShadow: isActive ? `0 0 16px ${NEURAL.glowSoft}` : 'none',
                }}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── VOLATILITY (Temperature) ──────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px]">⚡</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF]">
              Volatility
            </span>
          </div>
          <span className="text-sm font-mono font-bold text-cyan-400">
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
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-[#1a1a24] accent-cyan-500"
          />
        </div>
        <div className="flex justify-between text-[8px] font-mono uppercase tracking-wider text-[#64748b] mt-2">
          <span>Precise</span>
          <span>Balanced</span>
          <span>Chaotic</span>
        </div>
      </div>

      {/* ── OUTPUT BUDGET (Max Tokens) ────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px]">📦</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF]">
              Output Budget
            </span>
          </div>
          <span className="text-sm font-mono font-bold text-cyan-400">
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
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-[#1a1a24] accent-cyan-500"
          />
        </div>
        <div className="flex justify-between text-[8px] font-mono uppercase tracking-wider text-[#64748b] mt-2">
          <span>Minimal</span>
          <span>Standard</span>
          <span>Maximum</span>
        </div>
      </div>

      {/* ── RESPONSE STYLE ────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF] block mb-3">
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
                className="px-2 py-1.5 rounded-md text-[9px] font-mono font-semibold uppercase tracking-[0.1em] transition-all"
                style={{
                  background: isActive
                    ? 'rgba(0, 255, 255, 0.1)'
                    : NEURAL.bgLight,
                  border: isActive
                    ? `1px solid ${NEURAL.borderHover}`
                    : `1px solid rgba(0, 255, 255, 0.08)`,
                  color: isActive ? '#00ffff' : '#64748b',
                }}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── CONTEXT MEMORY ────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF] block">
              Context Memory
            </span>
            <span className="text-[9px] font-mono text-[#64748b] mt-0.5 block">
              Messages retained in context window
            </span>
          </div>
          <div className="text-right">
            <span className="text-sm font-mono font-bold block" style={{ color: '#ff00ff' }}>
              {Math.round(settings.maxTokens / 100)}
            </span>
            <span className="text-[8px] font-mono uppercase text-[#64748b]">msgs</span>
          </div>
        </div>
      </div>

      {/* ── PROTOCOL ID ───────────────────────────────────── */}
      <div
        className="rounded-xl p-4"
        style={{
          background: NEURAL.bgMedium,
          border: `1px solid rgba(0, 255, 255, 0.12)`,
        }}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9CA3AF] block mb-2">
          Protocol ID
        </span>
        <div
          className="px-3 py-2 rounded-lg"
          style={{
            background: NEURAL.bgLight,
            border: `1px solid rgba(0, 255, 255, 0.1)`,
          }}
        >
          <span className="text-[11px] font-mono font-semibold text-[#E5E7EB] uppercase">
            {agentName}
          </span>
        </div>
      </div>

      {/* ── FACTORY WIPE (Reset) ──────────────────────────── */}
      <button
        onClick={onResetSettings}
        className="w-full py-3 rounded-xl transition-all flex items-center justify-center gap-2 group"
        style={{
          background: 'rgba(239, 68, 68, 0.05)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          color: '#f87171',
        }}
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
      <div
        className="w-80 flex-shrink-0 flex flex-col h-full transition-all duration-300 relative"
        style={{
          background: `linear-gradient(180deg, ${NEURAL.bgDark} 0%, ${NEURAL.bgMedium} 100%)`,
          borderRight: `1px solid ${NEURAL.border}`,
        }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 flex items-center justify-between flex-shrink-0 backdrop-blur-xl"
          style={{ borderBottom: `1px solid ${NEURAL.border}` }}
        >
          <div className="flex items-center gap-2">
            <Cog6ToothIcon className="w-4 h-4 text-purple-400" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] text-[#E5E7EB]">
              Neural Config
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-[#64748b] hover:text-cyan-400 hover:bg-cyan-500/10 rounded-md p-1 transition-all"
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
      className="absolute right-4 top-16 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${NEURAL.bgDark} 0%, ${NEURAL.bgMedium} 50%, #0f0f1a 100%)`,
        border: `1px solid ${NEURAL.border}`,
        boxShadow: `0 0 60px ${NEURAL.glowSoft}, 0 0 120px rgba(255,0,255,0.05), 0 25px 50px rgba(0,0,0,0.6)`,
      }}
    >
      {/* Header */}
      <div
        className="px-5 py-4 flex items-center justify-between backdrop-blur-xl"
        style={{ borderBottom: `1px solid ${NEURAL.border}` }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(0,255,255,0.15) 0%, rgba(255,0,255,0.15) 100%)',
              border: `1px solid ${NEURAL.border}`,
              boxShadow: `0 0 12px ${NEURAL.glowSoft}`,
            }}
          >
            <Cog6ToothIcon className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-mono font-bold text-[#E5E7EB] uppercase tracking-wider">
              Neural Config
            </h3>
            <p className="text-[9px] font-mono text-[#64748b] uppercase tracking-wider">{agentName}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-[#64748b] hover:text-cyan-400 hover:bg-cyan-500/10 rounded-md p-1.5 transition-all"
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
      <div
        className="px-4 py-2.5"
        style={{
          borderTop: `1px solid ${NEURAL.border}`,
          background: NEURAL.bgDark,
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#64748b]">
            Auto-Saved
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#00ff00] animate-pulse" />
            <span className="text-[9px] font-mono uppercase tracking-wider text-[#00ff00]/80">
              Online
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
