import React, { useRef, useEffect } from 'react';
import { ChatMessage, GeneratedApp, GenerationState, ModelOption } from '../types';
import ModelSelector from './ModelSelector';

// ============================================
// CONSTANTS
// ============================================

export const STARTER_PROMPTS = [
  { icon: '🛒', title: 'E-Commerce Store', desc: 'Product grid, cart & checkout', prompt: 'Build a beautiful e-commerce store with product cards, shopping cart sidebar, search bar, category filters, and a checkout form. Use modern design with smooth transitions.' },
  { icon: '📊', title: 'Analytics Dashboard', desc: 'Charts, stats & data tables', prompt: 'Create a dark-themed analytics dashboard with sidebar navigation, 4 metric cards with trends, 3 chart areas (bar, line, pie), recent activity feed, and a data table with pagination.' },
  { icon: '💼', title: 'SaaS Landing Page', desc: 'Hero, pricing & testimonials', prompt: 'Build a modern SaaS landing page with gradient hero section, feature grid with icons, pricing table with 3 tiers, testimonial carousel, FAQ accordion, and footer with newsletter signup.' },
  { icon: '📱', title: 'Social Media App', desc: 'Feed, stories & profiles', prompt: 'Create a social media app with stories bar, post feed with likes/comments, user profiles, messaging sidebar, and a create post modal with image upload.' },
  { icon: '🎮', title: 'Game Interface', desc: 'Interactive mini game', prompt: 'Build an interactive browser game with a canvas-based game area, score counter, lives display, start/pause controls, and a leaderboard sidebar. Make it a simple but fun click/reaction game.' },
  { icon: '📝', title: 'Task Manager', desc: 'Kanban board & calendar', prompt: 'Create a project management tool with Kanban board (drag-feel columns: To Do, In Progress, Done), task cards with labels/assignees, calendar view toggle, and a quick-add task form.' },
];

// ============================================
// TYPES
// ============================================

interface User {
  id: string;
  email: string;
  name?: string;
}

interface ChatPanelProps {
  // Auth
  user: User | null;
  hasValidPlan: boolean;
  authChecked: boolean;
  // App state
  currentApp: GeneratedApp | null;
  genState: GenerationState;
  streamingCode: string;
  // Chat
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  // Model
  models: ModelOption[];
  selectedModel: ModelOption;
  onModelSelect: (model: ModelOption) => void;
  // History
  history: GeneratedApp[];
  showHistory: boolean;
  onToggleHistory: () => void;
  onSelectHistory: (app: GeneratedApp) => void;
  onDeleteHistory: (appId: string) => void;
  // Session
  onNewSession: () => void;
  // Starter prompts
  onStarterClick: (prompt: string) => void;
  // Error dismiss
  onDismissError: () => void;
  // Optional children (e.g. mode toggle button)
  children?: React.ReactNode;
}

// ============================================
// COMPONENT
// ============================================

const ChatPanel: React.FC<ChatPanelProps> = ({
  user,
  hasValidPlan,
  authChecked,
  currentApp,
  genState,
  streamingCode,
  chatInput,
  onChatInputChange,
  onSubmit,
  onKeyDown,
  models,
  selectedModel,
  onModelSelect,
  history,
  showHistory,
  onToggleHistory,
  onSelectHistory,
  onDeleteHistory,
  onNewSession,
  onStarterClick,
  onDismissError,
  children,
}) => {
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const hasApp = currentApp && currentApp.code;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentApp?.history, genState.isGenerating]);

  return (
    <div className="w-[420px] shrink-0 flex flex-col bg-[#0f0f19] border-r border-white/[0.06]">
      {/* ===== Header ===== */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          {/* Exit to main site */}
          <a
            href="https://onelastai.co"
            className="p-1.5 text-gray-500 hover:text-white hover:bg-white/[0.06] rounded-lg transition-all"
            title="Back to One Last AI"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-violet-500/25">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight">
              GenCraft <span className="text-violet-400">Pro</span>
            </h1>
            <p className="text-[10px] text-gray-500">AI App Builder</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {/* New Session */}
          {user && hasValidPlan && (
            <button
              onClick={onNewSession}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-all"
              title="New session"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </button>
          )}
          {/* History */}
          <button
            onClick={onToggleHistory}
            className={`p-2 rounded-lg transition-all ${
              showHistory
                ? 'bg-violet-500/15 text-violet-400'
                : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
            }`}
            title="History"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          {/* External link */}
          <a
            href="https://onelastai.co"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-all"
            title="Open onelastai.co"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          {user && (
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-[10px] font-bold ml-1">
              {(user.name || user.email)?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
        </div>
      </div>

      {/* ===== Model Selector ===== */}
      {authChecked && user && hasValidPlan && (
        <ModelSelector models={models} selected={selectedModel} onSelect={onModelSelect} />
      )}

      {/* ===== Main Chat Area ===== */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/* History Overlay */}
        {showHistory && (
          <HistoryOverlay
            history={history}
            currentAppId={currentApp?.id}
            onSelect={onSelectHistory}
            onDelete={onDeleteHistory}
            onClose={onToggleHistory}
          />
        )}

        {/* Auth Gate: Login Required */}
        {!showHistory && authChecked && !user && <LoginGate />}

        {/* Auth Gate: Plan Required */}
        {!showHistory && authChecked && user && !hasValidPlan && !hasApp && !genState.isGenerating && (
          <PlanGate user={user} />
        )}

        {/* Welcome Screen */}
        {!showHistory && authChecked && user && hasValidPlan && !hasApp && !genState.isGenerating && (
          <WelcomeScreen onStarterClick={onStarterClick} inputRef={inputRef} />
        )}

        {/* Loading auth */}
        {!showHistory && !authChecked && <AuthLoading />}

        {/* Chat Messages */}
        {!showHistory && (hasApp || genState.isGenerating) && (
          <ChatMessages
            messages={currentApp?.history || []}
            genState={genState}
            streamingCode={streamingCode}
            chatEndRef={chatEndRef}
          />
        )}
      </div>

      {/* ===== Chat Input ===== */}
      {authChecked && user && hasValidPlan && (
        <ChatInput
          chatInput={chatInput}
          onChange={onChatInputChange}
          onSubmit={onSubmit}
          onKeyDown={onKeyDown}
          isGenerating={genState.isGenerating}
          hasApp={!!hasApp}
          error={genState.error}
          onDismissError={onDismissError}
          inputRef={inputRef}
        />
      )}

      {/* Extra actions (e.g. builder mode toggle) */}
      {children && (
        <div className="px-3 pb-3">
          {children}
        </div>
      )}
    </div>
  );
};

// ============================================
// SUB-COMPONENTS
// ============================================

const HistoryOverlay: React.FC<{
  history: GeneratedApp[];
  currentAppId?: string;
  onSelect: (app: GeneratedApp) => void;
  onDelete?: (appId: string) => void;
  onClose: () => void;
}> = ({ history, currentAppId, onSelect, onDelete, onClose }) => (
  <div className="p-4 space-y-1">
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Recent Projects</h3>
      <button onClick={onClose} className="text-gray-500 hover:text-gray-300 p-1">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
    {history.length > 0 ? (
      history.map((app) => (
        <div
          key={app.id}
          className={`group flex items-center gap-1 rounded-lg transition-all border ${
            currentAppId === app.id
              ? 'bg-violet-500/10 border-violet-500/20'
              : 'border-transparent hover:bg-white/[0.04]'
          }`}
        >
          <button
            onClick={() => onSelect(app)}
            className={`flex-1 text-left px-3 py-3 ${
              currentAppId === app.id ? 'text-violet-300' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <div className="text-xs font-medium truncate">{app.name}</div>
            <div className="text-[10px] opacity-50 mt-0.5">
              {new Date(app.timestamp).toLocaleDateString()} &middot; {app.history.length} messages
            </div>
          </button>
          {onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(app.id); }}
              className="p-1.5 mr-1 rounded-md text-gray-600 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-red-500/10 transition-all"
              title="Delete project"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      ))
    ) : (
      <p className="text-center py-8 text-xs text-gray-600">No projects yet. Start building!</p>
    )}
  </div>
);

const LoginGate: React.FC = () => (
  <div className="flex-1 flex items-center justify-center p-6">
    <div className="w-full max-w-sm text-center space-y-6">
      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 rounded-3xl border border-violet-500/10 mx-auto">
        <svg className="w-10 h-10 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-100 mb-2">Sign in to start building</h2>
        <p className="text-sm text-gray-500 leading-relaxed max-w-[300px] mx-auto">
          Create a free account to use GenCraft AI App Builder. Build full-stack apps with AI in seconds.
        </p>
      </div>
      <div className="space-y-2.5 pt-2">
        <a
          href="https://onelastai.co/auth/login"
          className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-violet-500/20"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
          Log In
        </a>
        <a
          href="https://onelastai.co/auth/signup"
          className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-white/[0.06] hover:bg-white/[0.1] text-gray-300 text-sm font-medium rounded-xl border border-white/[0.08] transition-all"
        >
          Create Free Account
        </a>
      </div>
      <div className="flex items-center justify-center gap-4 pt-4 text-[10px] text-gray-600">
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          Free to sign up
        </span>
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          AI-powered
        </span>
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Secure
        </span>
      </div>
    </div>
  </div>
);

const PlanGate: React.FC<{ user: { name?: string; email: string } }> = ({ user }) => (
  <div className="flex-1 flex items-center justify-center p-6">
    <div className="w-full max-w-sm text-center space-y-6">
      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-3xl border border-amber-500/10 mx-auto">
        <svg className="w-10 h-10 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-100 mb-2">Upgrade to build apps</h2>
        <p className="text-sm text-gray-500 leading-relaxed max-w-[300px] mx-auto">
          Hi {user.name || user.email}! You need a Weekly or Monthly plan to generate apps with GenCraft.
        </p>
      </div>
      <div className="space-y-2.5 pt-2">
        <a
          href="https://onelastai.co/pricing"
          className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-amber-500/20"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          View Plans & Pricing
        </a>
      </div>
      <div className="grid grid-cols-3 gap-3 pt-4">
        <div className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.04]">
          <p className="text-lg mb-1">🚀</p>
          <p className="text-[10px] text-gray-400 font-medium">Unlimited Builds</p>
        </div>
        <div className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.04]">
          <p className="text-lg mb-1">🌐</p>
          <p className="text-[10px] text-gray-400 font-medium">Deploy & Share</p>
        </div>
        <div className="bg-white/[0.03] rounded-xl p-3 border border-white/[0.04]">
          <p className="text-lg mb-1">🤖</p>
          <p className="text-[10px] text-gray-400 font-medium">5 AI Models</p>
        </div>
      </div>
    </div>
  </div>
);

const QUICK_TEMPLATES = [
  { name: 'Landing Page', icon: '🌐', prompt: 'Build a modern SaaS landing page with hero section, features grid, pricing cards, testimonials, and a call-to-action footer. Use a clean dark theme with gradients.' },
  { name: 'Dashboard', icon: '📊', prompt: 'Build an admin dashboard with sidebar navigation, stats cards showing revenue/users/orders, a line chart area, recent activity table, and a notification bell. Dark theme.' },
  { name: 'Portfolio', icon: '🎨', prompt: 'Build a creative portfolio website with a hero intro, project gallery with hover effects, about section, skills progress bars, and a contact form. Minimalist design.' },
  { name: 'E-Commerce', icon: '🛒', prompt: 'Build a product listing page with a search bar, filter sidebar, product cards with images/price/rating, a shopping cart drawer, and responsive grid layout.' },
  { name: 'Blog', icon: '📝', prompt: 'Build a blog homepage with a featured post hero, article cards with thumbnails and read time, category tags, newsletter signup, and a clean typography-focused design.' },
  { name: 'Chat App', icon: '💬', prompt: 'Build a messaging app UI with a contacts sidebar, chat window with message bubbles, typing indicator, message input with emoji button, and online status dots.' },
];

const WelcomeScreen: React.FC<{
  onStarterClick: (prompt: string) => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}> = ({ onStarterClick, inputRef }) => (
  <div className="p-5 space-y-6">
    <div className="text-center pt-6 pb-2">
      <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 rounded-2xl mb-4 border border-violet-500/10">
        <svg className="w-7 h-7 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
        </svg>
      </div>
      <h2 className="text-lg font-bold text-gray-100 mb-1">What do you want to build?</h2>
      <p className="text-xs text-gray-500 leading-relaxed max-w-[280px] mx-auto">
        Describe your app idea and I'll build it for you. You can iterate with follow-up messages.
      </p>
    </div>

    {/* Quick Templates */}
    <div className="space-y-2">
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-1">Templates</p>
      <div className="grid grid-cols-3 gap-1.5">
        {QUICK_TEMPLATES.map((t) => (
          <button
            key={t.name}
            onClick={() => { onStarterClick(t.prompt); inputRef.current?.focus(); }}
            className="flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.04] hover:border-violet-500/20 transition-all group"
          >
            <span className="text-lg">{t.icon}</span>
            <span className="text-[10px] font-medium text-gray-400 group-hover:text-gray-200 transition-colors">{t.name}</span>
          </button>
        ))}
      </div>
    </div>

    <div className="space-y-1.5">
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-1">Or try one of these</p>
      {STARTER_PROMPTS.map((s) => (
        <button
          key={s.title}
          onClick={() => { onStarterClick(s.prompt); inputRef.current?.focus(); }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.04] hover:border-violet-500/20 transition-all group"
        >
          <span className="text-lg shrink-0">{s.icon}</span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-300 group-hover:text-gray-100 transition-colors">{s.title}</p>
            <p className="text-[10px] text-gray-600">{s.desc}</p>
          </div>
          <svg className="w-3.5 h-3.5 text-gray-700 group-hover:text-violet-400 shrink-0 ml-auto transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      ))}
    </div>
  </div>
);

const AuthLoading: React.FC = () => (
  <div className="flex-1 flex items-center justify-center p-6">
    <div className="text-center space-y-3">
      <svg className="w-6 h-6 animate-spin text-violet-400 mx-auto" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <p className="text-xs text-gray-500">Loading...</p>
    </div>
  </div>
);

const ChatMessages: React.FC<{
  messages: ChatMessage[];
  genState: GenerationState;
  streamingCode: string;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
}> = ({ messages, genState, streamingCode, chatEndRef }) => (
  <div className="p-4 space-y-4">
    {messages.map((msg, i) => (
      <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : ''}`}>
        {msg.role === 'model' && (
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-violet-500/20">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
          </div>
        )}
        <div
          className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
            msg.role === 'user'
              ? 'bg-violet-600 text-white rounded-br-md'
              : 'bg-white/[0.05] text-gray-300 rounded-bl-md border border-white/[0.06]'
          }`}
        >
          {msg.text}
        </div>
      </div>
    ))}

    {/* Generating indicator */}
    {genState.isGenerating && (
      <div className="flex gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 animate-pulse shadow-sm shadow-violet-500/20">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
        </div>
        <div className="bg-white/[0.05] border border-white/[0.06] rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%]">
          <div className="flex items-center gap-2 text-violet-400 text-xs font-medium mb-2">
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            {genState.progressMessage || 'Building...'}
          </div>
          {streamingCode && (
            <div className="relative mt-1 max-h-20 overflow-hidden rounded-lg bg-black/30 p-2">
              <pre className="text-[10px] text-gray-500 font-mono whitespace-pre-wrap leading-tight">
                {streamingCode.slice(-300)}
              </pre>
              <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-black/30" />
            </div>
          )}
        </div>
      </div>
    )}

    <div ref={chatEndRef} />
  </div>
);

const ChatInput: React.FC<{
  chatInput: string;
  onChange: (value: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  isGenerating: boolean;
  hasApp: boolean;
  error: string | null;
  onDismissError: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}> = ({ chatInput, onChange, onSubmit, onKeyDown, isGenerating, hasApp, error, onDismissError, inputRef }) => (
  <div className="p-3 border-t border-white/[0.06]">
    {error && error !== '__LOGIN_REQUIRED__' && error !== '__PLAN_REQUIRED__' && (
      <div className="mb-2 px-3 py-2 bg-red-500/10 border border-red-500/15 rounded-xl flex items-start gap-2">
        <svg className="w-4 h-4 text-red-400 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
        <p className="text-xs text-red-300 flex-1">{error}</p>
        <button onClick={onDismissError} className="text-red-500 hover:text-red-300 shrink-0">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    )}
    <form onSubmit={onSubmit} className="relative">
      <textarea
        ref={inputRef}
        value={chatInput}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={isGenerating}
        placeholder={hasApp ? 'Ask me to change anything...' : 'Describe the app you want to build...'}
        rows={2}
        className="w-full px-4 py-3 pr-12 text-sm bg-white/[0.04] border border-white/[0.08] rounded-2xl text-gray-200 placeholder-gray-600 outline-none focus:border-violet-500/40 focus:ring-1 focus:ring-violet-500/20 resize-none transition-all disabled:opacity-40"
      />
      <button
        type="submit"
        disabled={isGenerating || !chatInput.trim()}
        className="absolute right-2.5 bottom-2.5 p-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl disabled:opacity-30 disabled:hover:bg-violet-600 transition-all shadow-lg shadow-violet-500/20 active:scale-95"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
        </svg>
      </button>
    </form>
    <p className="text-[10px] text-gray-700 mt-1.5 text-center">
      Enter to send &middot; Shift+Enter for new line
    </p>
  </div>
);

export default ChatPanel;
