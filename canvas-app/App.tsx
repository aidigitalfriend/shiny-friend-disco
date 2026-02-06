import React, { useState, useEffect } from 'react';
import {
  GeneratedApp,
  ViewMode,
  GenerationState,
  ChatMessage,
  ModelOption,
} from './types';
import Preview from './components/Preview';
import CodeView from './components/CodeView';
import ChatBox from './components/ChatBox';
import VideoGenerator from './components/VideoGenerator';
import BuilderMode from './components/BuilderMode';
import ErrorBoundary from './components/ErrorBoundary';

const MODELS: ModelOption[] = [
  // Custom branded AI models
  {
    id: 'claude-sonnet-4',
    name: 'Code Expert Pro',
    provider: 'Maula AI',
    description: 'Best for coding - highly recommended.',
  },
  {
    id: 'gpt-4o',
    name: 'Vision Master',
    provider: 'One Last AI',
    description: 'Most capable multimodal model.',
  },
  {
    id: 'grok-2-latest',
    name: 'Creative Studio',
    provider: 'Designer',
    description: 'Strong reasoning and coding.',
  },
  {
    id: 'codestral-2501',
    name: 'Master Coder',
    provider: 'Code Expert',
    description: 'Specialized for code generation.',
  },
  {
    id: 'llama-3.3-70b',
    name: 'Ultra Fast',
    provider: 'Speed AI',
    description: 'Ultra-fast inference.',
  },
];

const PRESET_TEMPLATES = [
  {
    name: 'SaaS Page',
    prompt:
      'Build a modern SaaS landing page for a CRM tool with features, pricing, and hero.',
  },
  {
    name: 'Analytics',
    prompt:
      'Create a dark-themed analytics dashboard with 3 chart placeholders and a sidebar.',
  },
  {
    name: 'Storefront',
    prompt:
      'Generate an elegant minimal furniture store with a grid of items and cart icon.',
  },
];

// Entertaining loading content
const LOADING_QUOTES = [
  { text: "The best error message is the one that never shows up.", author: "Thomas Fuchs" },
  { text: "First, solve the problem. Then, write the code.", author: "John Johnson" },
  { text: "Code is like humor. When you have to explain it, it's bad.", author: "Cory House" },
  { text: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
  { text: "Make it work, make it right, make it fast.", author: "Kent Beck" },
  { text: "Talk is cheap. Show me the code.", author: "Linus Torvalds" },
];

const LOADING_JOKES = [
  "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
  "There are only 10 types of people: those who understand binary and those who don't 🤓",
  "A SQL query walks into a bar, walks up to two tables and asks... 'Can I join you?' 🍺",
  "Why do Java developers wear glasses? Because they can't C#! 👓",
  "!false — It's funny because it's true 😄",
  "Why do programmers hate nature? It has too many bugs! 🌳",
  "I would tell you a UDP joke, but you might not get it 📡",
  "There's no place like 127.0.0.1 🏠",
];

const LOADING_FUN_FACTS = [
  "The first computer bug was an actual moth stuck in a Harvard computer in 1947! 🦋",
  "JavaScript was created in just 10 days by Brendan Eich in 1995! ⚡",
  "There are over 700 programming languages in existence! 🗣️",
  "Git was created by Linus Torvalds in just 2 weeks! 🚀",
  "Python was named after Monty Python, not the snake! 🐍",
  "The Apollo 11 guidance computer had less power than your calculator! 🚀",
];

const LOADING_TIPS = [
  "Pro tip: Use semantic HTML for better accessibility and SEO! 🎯",
  "Did you know? CSS Grid and Flexbox can be used together for powerful layouts! 💪",
  "Tip: Always optimize images for web to improve load times! 🖼️",
  "Remember: Mobile-first design leads to better responsive experiences! 📱",
  "Pro tip: Use CSS variables for consistent theming! 🎨",
];

const LOADING_ENCOURAGEMENTS = [
  "Your app is going to be amazing! ✨",
  "Great ideas take shape one line at a time! 🌟",
  "Building something awesome for you... 🛠️",
  "Your creativity + AI = Magic! 🪄",
  "Crafting pixel-perfect experiences... 💎",
  "The AI is working its magic... 🔮",
];

type ActivePanel = 'workspace' | 'assistant' | 'history' | 'video' | 'builder' | null;

interface User {
  id: string;
  email: string;
  name?: string;
}

// Custom hook for rotating loading content
const useLoadingContent = (isGenerating: boolean) => {
  const [contentIndex, setContentIndex] = useState(0);
  const [contentType, setContentType] = useState<'quote' | 'joke' | 'fact' | 'tip' | 'encouragement'>('encouragement');
  
  useEffect(() => {
    if (!isGenerating) return;
    
    const contentTypes: ('quote' | 'joke' | 'fact' | 'tip' | 'encouragement')[] = ['quote', 'joke', 'fact', 'tip', 'encouragement'];
    setContentType(contentTypes[Math.floor(Math.random() * contentTypes.length)]);
    setContentIndex(0);
    
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setContentType(contentTypes[Math.floor(Math.random() * contentTypes.length)]);
        setContentIndex(0);
      } else {
        setContentIndex(prev => prev + 1);
      }
    }, 5000);
    
    return () => clearInterval(interval);
  }, [isGenerating]);
  
  const getContent = () => {
    switch (contentType) {
      case 'quote':
        const quote = LOADING_QUOTES[contentIndex % LOADING_QUOTES.length];
        return { type: 'quote' as const, text: quote.text, author: quote.author };
      case 'joke':
        return { type: 'joke' as const, text: LOADING_JOKES[contentIndex % LOADING_JOKES.length] };
      case 'fact':
        return { type: 'fact' as const, text: LOADING_FUN_FACTS[contentIndex % LOADING_FUN_FACTS.length] };
      case 'tip':
        return { type: 'tip' as const, text: LOADING_TIPS[contentIndex % LOADING_TIPS.length] };
      case 'encouragement':
        return { type: 'encouragement' as const, text: LOADING_ENCOURAGEMENTS[contentIndex % LOADING_ENCOURAGEMENTS.length] };
    }
  };
  
  return getContent();
};

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState<ModelOption>(MODELS[0]);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.PREVIEW);
  const [currentApp, setCurrentApp] = useState<GeneratedApp | null>(null);
  const [history, setHistory] = useState<GeneratedApp[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>('workspace');
  const [genState, setGenState] = useState<GenerationState>({
    isGenerating: false,
    error: null,
    progressMessage: '',
  });
  
  // Entertaining loading content hook
  const loadingContent = useLoadingContent(genState.isGenerating);
  
  // User authentication and subscription
  const [user, setUser] = useState<User | null>(null);
  const [hasValidPlan, setHasValidPlan] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState(false);
  
  // Sidebar discovery animation state
  const [sidebarHighlightIndex, setSidebarHighlightIndex] = useState<number | null>(null);
  const [hasSeenSidebarAnimation, setHasSeenSidebarAnimation] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('gencraft_v4_history');
    if (saved)
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {}
  }, []);

  // Check authentication on load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          // Fetch user's subscriptions to check for weekly/monthly plan
          const subsRes = await fetch(`/api/subscriptions/user/${data.user.id}?status=active`, { credentials: 'include' });
          const subsData = await subsRes.json();
          if (subsData.success && subsData.subscriptions) {
            // Check if user has any active weekly or monthly subscription
            const hasWeeklyOrMonthly = subsData.subscriptions.some(
              (sub: any) => sub.plan === 'weekly' || sub.plan === 'monthly'
            );
            setHasValidPlan(hasWeeklyOrMonthly);
          }
        }
      } catch (err) {
        console.log('[Canvas] Not authenticated');
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, []);

  // Sidebar discovery animation - runs once on first load
  useEffect(() => {
    // Check if user has already seen the animation
    const hasSeen = localStorage.getItem('gencraft_sidebar_animated');
    if (hasSeen) {
      setHasSeenSidebarAnimation(true);
      return;
    }

    // Animation sequence: highlight each sidebar item with delay
    const sidebarItems = ['logo', 'workspace', 'assistant', 'history', 'settings'];
    let currentIndex = 0;
    
    const animateNext = () => {
      if (currentIndex < sidebarItems.length) {
        setSidebarHighlightIndex(currentIndex);
        currentIndex++;
        setTimeout(animateNext, 600);
      } else {
        // Animation complete
        setSidebarHighlightIndex(null);
        setHasSeenSidebarAnimation(true);
        localStorage.setItem('gencraft_sidebar_animated', 'true');
      }
    };

    // Start animation after a short delay
    const startTimer = setTimeout(() => {
      animateNext();
    }, 1000);

    return () => clearTimeout(startTimer);
  }, []);

  const saveHistory = (newHistory: GeneratedApp[]) => {
    setHistory(newHistory);
    localStorage.setItem('gencraft_v4_history', JSON.stringify(newHistory));
  };

  const handleGenerate = async (
    instruction: string,
    isInitial: boolean = false
  ) => {
    if (!instruction.trim() || genState.isGenerating) return;

    // Check if user is logged in
    if (!user) {
      setGenState({
        isGenerating: false,
        error: '🔐 Please log in to use Canvas. Click here to login: ' + 'https://onelastai.co/auth/login?redirect=' + encodeURIComponent(window.location.href),
        progressMessage: '',
      });
      return;
    }

    // Check for weekly/monthly subscription
    if (!hasValidPlan) {
      setGenState({
        isGenerating: false,
        error: '⭐ Canvas requires a Weekly or Monthly subscription. Daily plans do not include Canvas access. Please upgrade your plan at https://onelastai.co/pricing',
        progressMessage: '',
      });
      return;
    }

    setGenState({
      isGenerating: true,
      error: null,
      progressMessage: `Generating with ${selectedModel.name}...`,
      isThinking: selectedModel.isThinking,
    });

    try {
      // Call the backend API instead of direct SDK
      const response = await fetch('/api/canvas/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: instruction,
          provider: selectedModel.provider,
          modelId: selectedModel.id,
          isThinking: selectedModel.isThinking || false,
          currentCode: isInitial ? undefined : currentApp?.code,
          history: isInitial ? [] : currentApp?.history,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate application');
      }

      const code = data.code;

      const userMsg: ChatMessage = {
        role: 'user',
        text: instruction,
        timestamp: Date.now(),
      };
      const modelMsg: ChatMessage = {
        role: 'model',
        text: isInitial ? 'Application built!' : 'Changes applied.',
        timestamp: Date.now(),
      };

      if (isInitial) {
        const newApp: GeneratedApp = {
          id: Date.now().toString(),
          name: instruction.substring(0, 30) + '...',
          code,
          prompt: instruction,
          timestamp: Date.now(),
          history: [modelMsg],
        };
        setCurrentApp(newApp);
        saveHistory([newApp, ...history].slice(0, 10));
      } else if (currentApp) {
        const updatedApp = {
          ...currentApp,
          code,
          history: [...currentApp.history, userMsg, modelMsg],
        };
        setCurrentApp(updatedApp);
        saveHistory(
          history.map((a) => (a.id === updatedApp.id ? updatedApp : a))
        );
      }

      setGenState({ isGenerating: false, error: null, progressMessage: '' });
      setViewMode(ViewMode.PREVIEW);
    } catch (err: any) {
      setGenState({
        isGenerating: false,
        error: err.message,
        progressMessage: '',
      });
    }
  };

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel(activePanel === panel ? null : panel);
  };

  // Helper function for sidebar animation classes
  const getSidebarItemClass = (index: number, baseClass: string, activeClass: string, inactiveClass: string, isActive: boolean) => {
    const isHighlighted = sidebarHighlightIndex === index && !hasSeenSidebarAnimation;
    const highlightClass = isHighlighted 
      ? 'animate-pulse ring-2 ring-indigo-400 ring-opacity-75 scale-110 bg-indigo-600/30 text-indigo-300' 
      : '';
    return `${baseClass} ${isActive ? activeClass : inactiveClass} ${highlightClass}`;
  };

  return (
    <ErrorBoundary>
    <div className="flex h-screen bg-white text-gray-900">
      {/* CSS for sidebar discovery animation */}
      <style>{`
        @keyframes sidebar-glow {
          0%, 100% { box-shadow: 0 0 5px rgba(99, 102, 241, 0.3); }
          50% { box-shadow: 0 0 20px rgba(99, 102, 241, 0.8), 0 0 30px rgba(99, 102, 241, 0.4); }
        }
        .sidebar-highlight {
          animation: sidebar-glow 0.6s ease-in-out;
        }
      `}</style>
      
      {/* 1. Left Vertical Nav Bar (Narrow) */}
      <nav className="w-16 bg-[#1e1e2e] flex flex-col items-center py-6 gap-6 shrink-0 z-[60]">
        <div className={`w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white mb-4 shadow-lg shadow-indigo-900/20 transition-all duration-300 ${
          sidebarHighlightIndex === 0 && !hasSeenSidebarAnimation ? 'scale-125 ring-2 ring-white ring-opacity-50 animate-pulse' : ''
        }`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </div>

        <button
          onClick={() => togglePanel('workspace')}
          className={getSidebarItemClass(
            1,
            'p-3 rounded-xl transition-all duration-300',
            'bg-indigo-600/20 text-indigo-400',
            'text-gray-400 hover:text-white hover:bg-white/5',
            activePanel === 'workspace'
          )}
          title="Workspace"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16m-7 6h7"
            />
          </svg>
        </button>

        <button
          onClick={() => togglePanel('assistant')}
          className={getSidebarItemClass(
            2,
            'p-3 rounded-xl transition-all duration-300',
            'bg-indigo-600/20 text-indigo-400',
            'text-gray-400 hover:text-white hover:bg-white/5',
            activePanel === 'assistant'
          )}
          title="AI Assistant"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        </button>

        <button
          onClick={() => togglePanel('history')}
          className={getSidebarItemClass(
            3,
            'p-3 rounded-xl transition-all duration-300',
            'bg-indigo-600/20 text-indigo-400',
            'text-gray-400 hover:text-white hover:bg-white/5',
            activePanel === 'history'
          )}
          title="History"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </button>

        {/* Video Generator Button */}
        <button
          onClick={() => togglePanel('video')}
          className={getSidebarItemClass(
            4,
            'p-3 rounded-xl transition-all duration-300',
            'bg-purple-600/20 text-purple-400',
            'text-gray-400 hover:text-white hover:bg-white/5',
            activePanel === 'video'
          )}
          title="AI Video Studio"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
        </button>

        {/* App Builder Button */}
        <button
          onClick={() => togglePanel('builder')}
          className={getSidebarItemClass(
            5,
            'p-3 rounded-xl transition-all duration-300',
            'bg-green-600/20 text-green-400',
            'text-gray-400 hover:text-white hover:bg-white/5',
            activePanel === 'builder'
          )}
          title="App Builder (Multi-page)"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </button>

        <div className="mt-auto flex flex-col gap-6">
          <div className="w-2 h-2 rounded-full bg-green-500 mx-auto animate-pulse shadow-sm shadow-green-500/50"></div>
          <button className={getSidebarItemClass(
            6,
            'p-3 transition-all duration-300',
            'text-indigo-400',
            'text-gray-500 hover:text-white',
            false
          )}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </button>
        </div>
      </nav>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Navbar */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-gray-100 bg-white/80 backdrop-blur-md z-40">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-bold tracking-tight">
              GenCraft <span className="text-indigo-600">Pro</span>
            </h1>

            {/* Model Selector */}
            <div className="relative group">
              <button className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold hover:border-indigo-300 transition-colors">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                {selectedModel.name}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3 w-3 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-100 rounded-2xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 p-2">
                <p className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  Select Model
                </p>
                {MODELS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedModel(m)}
                    className={`w-full text-left p-3 rounded-xl hover:bg-gray-50 transition-colors ${
                      selectedModel.id === m.id
                        ? 'bg-indigo-50 ring-1 ring-indigo-200'
                        : ''
                    }`}
                  >
                    <p className="text-xs font-bold text-gray-800">
                      {m.name}{' '}
                      {m.isThinking && (
                        <span className="ml-1 text-[10px] bg-indigo-100 text-indigo-700 px-1 rounded">
                          THINKING
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {m.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-gray-100 p-0.5 rounded-xl border border-gray-200/50">
              <button
                onClick={() => setViewMode(ViewMode.PREVIEW)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  viewMode === ViewMode.PREVIEW
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                PREVIEW
              </button>
              <button
                onClick={() => setViewMode(ViewMode.CODE)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  viewMode === ViewMode.CODE
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                CODE
              </button>
            </div>
            <button className="px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 hover:shadow-indigo-200 active:scale-95">
              DEPLOY
            </button>
          </div>
        </header>

        {/* Workspace Content (Preview/Code) */}
        <main className="flex-1 relative flex">
          <div className="flex-1 relative overflow-hidden bg-gray-50/30">
            {genState.isGenerating && (
              <div className="absolute inset-0 z-40 bg-white/90 backdrop-blur-md flex flex-col items-center justify-center animate-fade-in">
                {/* Main loading container */}
                <div className="max-w-lg w-full px-8 text-center">
                  {/* Animated icon with glow */}
                  <div className="relative mb-8">
                    <div className="w-20 h-20 mx-auto relative">
                      <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-indigo-400"></div>
                      <div className="absolute inset-0 border-4 border-indigo-200/30 border-t-indigo-600 rounded-full animate-spin"></div>
                      <div className="absolute inset-2 border-4 border-purple-200/30 border-b-purple-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl animate-bounce">🌟</span>
                      </div>
                    </div>
                  </div>

                  {/* Status header */}
                  <p className="text-xl font-bold text-gray-800 tracking-tight mb-1">
                    {genState.progressMessage || 'Building your application...'}
                  </p>
                  <p className="text-sm text-gray-500 mb-6">
                    Using {selectedModel.name} • {selectedModel.provider}
                  </p>

                  {/* Entertaining content card */}
                  <div className="rounded-2xl p-6 mb-6 bg-gray-50 border border-gray-100 transition-all duration-500">
                    {/* Content type badge */}
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full ${
                        loadingContent.type === 'quote' ? 'bg-blue-100 text-blue-600' :
                        loadingContent.type === 'joke' ? 'bg-yellow-100 text-yellow-600' :
                        loadingContent.type === 'fact' ? 'bg-green-100 text-green-600' :
                        loadingContent.type === 'tip' ? 'bg-purple-100 text-purple-600' :
                        'bg-pink-100 text-pink-600'
                      }`}>
                        {loadingContent.type === 'quote' ? '💬 Quote' :
                         loadingContent.type === 'joke' ? '😄 Dev Humor' :
                         loadingContent.type === 'fact' ? '🧠 Fun Fact' :
                         loadingContent.type === 'tip' ? '💡 Pro Tip' :
                         '✨ Building Magic'}
                      </span>
                    </div>
                    
                    {/* Content text */}
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {loadingContent.type === 'quote' ? `"${loadingContent.text}"` : loadingContent.text}
                    </p>
                    
                    {/* Author for quotes */}
                    {loadingContent.type === 'quote' && 'author' in loadingContent && (
                      <p className="text-xs text-gray-400 mt-2">
                        — {loadingContent.author}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div className="h-full">
              {viewMode === ViewMode.PREVIEW ? (
                <Preview code={currentApp?.code || ''} />
              ) : (
                <CodeView code={currentApp?.code || ''} />
              )}
            </div>
          </div>

          {/* 3. Right Toggleable Panels (Drawer-style) */}
          <div
            className={`h-full border-l border-gray-100 bg-white transition-all duration-300 ease-in-out flex shrink-0 overflow-hidden shadow-2xl ${
              activePanel ? 'w-80' : 'w-0 border-l-0 opacity-0'
            }`}
          >
            <div className="w-80 flex flex-col h-full">
              {activePanel === 'workspace' && (
                <div className="flex-1 flex flex-col p-6 overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Workspace
                    </h3>
                    <button
                      onClick={() => setActivePanel(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                  <div className="mb-6">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2">
                      New App Concept
                    </label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ex: Landing page for a SaaS..."
                      className="w-full p-4 text-xs border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50/50 min-h-[160px] resize-none transition-all"
                    />
                    <button
                      onClick={() => handleGenerate(prompt, true)}
                      disabled={genState.isGenerating || !prompt.trim()}
                      className="w-full mt-3 py-3 bg-indigo-600 text-white text-xs font-bold rounded-2xl hover:bg-indigo-700 disabled:bg-indigo-300 flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-100"
                    >
                      {genState.isGenerating ? 'BUILDING...' : 'GENERATE APP'}
                    </button>
                  </div>
                  <div>
                    <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                      Starter Templates
                    </h3>
                    <div className="space-y-2">
                      {PRESET_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.name}
                          onClick={() => setPrompt(tpl.prompt)}
                          className="w-full text-left px-4 py-3 text-xs text-gray-700 bg-gray-50 hover:bg-white hover:text-indigo-600 rounded-xl border border-transparent hover:border-gray-200 transition-all flex justify-between items-center group"
                        >
                          {tpl.name}
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activePanel === 'assistant' && (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                      AI Assistant
                    </h3>
                    <button
                      onClick={() => setActivePanel(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                  <ChatBox
                    messages={currentApp?.history || []}
                    onSendMessage={(text) => handleGenerate(text, false)}
                    isGenerating={genState.isGenerating}
                  />
                </div>
              )}

              {activePanel === 'history' && (
                <div className="flex-1 flex flex-col p-6 overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                      History
                    </h3>
                    <button
                      onClick={() => setActivePanel(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                  {history.length > 0 ? (
                    <div className="space-y-2">
                      {history.map((app) => (
                        <button
                          key={app.id}
                          onClick={() => setCurrentApp(app)}
                          className={`w-full text-left px-4 py-3 text-xs rounded-xl transition-all truncate border ${
                            currentApp?.id === app.id
                              ? 'bg-indigo-50 border-indigo-100 text-indigo-700 shadow-sm'
                              : 'bg-white text-gray-600 border-gray-100 hover:border-gray-200'
                          }`}
                        >
                          <div className="font-bold mb-1 truncate">
                            {app.name}
                          </div>
                          <div className="text-[10px] opacity-60">
                            {new Date(app.timestamp).toLocaleString()}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-400 italic text-xs">
                      No project history yet.
                    </div>
                  )}
                </div>
              )}

              {/* Video Generator Panel */}
              {activePanel === 'video' && (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  <VideoGenerator
                    isAuthenticated={!!user}
                    hasValidPlan={hasValidPlan}
                  />
                </div>
              )}

              {/* App Builder Panel (Multi-page) */}
              {activePanel === 'builder' && (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  <BuilderMode
                    user={user || undefined}
                    onBack={() => setActivePanel('workspace')}
                    onPreview={(code) => {
                      // Create a temporary app for preview
                      setCurrentApp({
                        id: 'builder-preview',
                        name: 'Builder Preview',
                        code,
                        prompt: '',
                        timestamp: Date.now(),
                        history: [],
                      });
                      setViewMode(ViewMode.PREVIEW);
                      setActivePanel('workspace');
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {genState.error && (
        <div className="fixed bottom-6 right-6 z-[100] max-w-sm p-4 bg-white border border-red-100 rounded-3xl shadow-2xl flex gap-4 items-start border-l-4 border-l-red-500 animate-slide-up">
          <div className="p-2 bg-red-50 text-red-500 rounded-xl">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-gray-800">
              Generation Error
            </h4>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
              {genState.error}
            </p>
            <div className="mt-3 flex gap-4">
              <button
                onClick={() => setGenState({ ...genState, error: null })}
                className="text-xs font-bold text-red-600 hover:text-red-700 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Server status in bottom left */}
      <div className="fixed bottom-4 left-20 z-40">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white/50 backdrop-blur-sm rounded-full border border-gray-100 shadow-sm">
          <div
            className={`w-2 h-2 rounded-full ${
              genState.isGenerating
                ? 'bg-indigo-500 animate-pulse'
                : 'bg-green-500'
            }`}
          ></div>
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
            Active Server: AWS EC2 Ubuntu
          </span>
        </div>
      </div>
    </div>
    </ErrorBoundary>
  );
};

export default App;
