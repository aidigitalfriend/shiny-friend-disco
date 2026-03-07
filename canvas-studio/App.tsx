import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  GeneratedApp,
  GenerationState,
  ChatMessage,
  ModelOption,
  ProgrammingLanguage,
  Template,
  FileNode,
} from './types';
import SandpackPreview from './components/SandpackPreview';
import CodeEditor from './components/CodeEditor';
import FileTree from './components/FileTree';
import ChatBox from './components/ChatBox';
import TemplatesPanel, { LANGUAGES } from './components/TemplatesPanel';
import VoiceInput from './components/VoiceInput';
import ImageToCode from './components/ImageToCode';
import DeployPanel from './components/DeployPanel';
import Overlay from './components/Overlay';
import { useAuth } from './hooks/useAuth';
import canvasAppsService from './services/canvasAppsService';
import { editorBridge, useEditorStore } from './services/editorBridge';
import deploymentService from './services/deploymentService';
import { DeploymentPlatform } from './types';
import {
  Monitor,
  Tablet,
  Smartphone,
  Code,
  Columns,
  Mic,
  Image,
  Rocket,
  Edit,
  Eye,
  MessageSquare,
  FolderTree,
  Clock,
  LayoutTemplate,
  Settings,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Play,
  CheckCircle,
  Hammer,
  FolderOpen,
  Database,
  Activity,
  Bot,
  Film,
  X,
  LogIn,
  CreditCard,
  Loader2,
  UserPlus,
  Paintbrush,
} from 'lucide-react';
import BuildPanel from './components/editor/BuildPanel';
import AssetBrowser from './components/sidebar/AssetBrowser';
import DatabasePanel from './components/sidebar/DatabasePanel';
import MonitoringDashboard from './components/deploy/MonitoringDashboard';
import AgentPanel from './components/sidebar/AgentPanel';
import VideoEditorPanel from './components/video/VideoEditorPanel';
import AnalyticsDrawer from './components/AnalyticsDrawer';

// Preview view mode type (separate from legacy ViewMode)
type PreviewViewMode = 'desktop' | 'tablet' | 'mobile' | 'code' | 'split';

// Left sidebar tab type
type SidebarTab =
  | 'chat'
  | 'files'
  | 'templates'
  | 'history'
  | 'build'
  | 'assets'
  | 'database'
  | 'monitor'
  | 'agent'
  | 'video';

// Hardcoded to Anthropic — backend handles model selection and fallback automatically
const DEFAULT_MODEL: ModelOption = {
  id: 'claude-sonnet-4-20250514',
  name: 'Claude Sonnet',
  provider: 'anthropic',
  description: 'Best quality code generation.',
};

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

type ActivePanel =
  | 'workspace'
  | 'assistant'
  | 'history'
  | 'voice'
  | 'image'
  | 'deploy'
  | 'files'
  | null;
type EditorMode = 'view' | 'edit'; // Toggle between read-only and editable code

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedModel] = useState<ModelOption>(DEFAULT_MODEL);
  const [viewMode, setViewMode] = useState<PreviewViewMode>('desktop');
  const [currentApp, setCurrentApp] = useState<GeneratedApp | null>(null);
  const [history, setHistory] = useState<GeneratedApp[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>('workspace');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('chat');
  const [genState, setGenState] = useState<GenerationState>({
    isGenerating: false,
    error: null,
    progressMessage: '',
  });
  const [chatStreamingText, setChatStreamingText] = useState('');
  const [showOverlay, setShowOverlay] = useState(true);

  // Multi-Agent Orchestration state
  const [multiAgentMode, setMultiAgentMode] = useState(true);
  const [workerStatuses, setWorkerStatuses] = useState<
    Array<{
      worker: string;
      label: string;
      emoji: string;
      status: 'working' | 'done' | 'error' | 'tool';
      task?: string;
      tool?: string;
    }>
  >([]);

  // New state for templates and languages
  const [isTemplatesPanelOpen, setIsTemplatesPanelOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<
    ProgrammingLanguage | 'all'
  >('all');
  const [currentLanguage, setCurrentLanguage] =
    useState<ProgrammingLanguage>('html');

  // New feature modals
  const [showVoiceInput, setShowVoiceInput] = useState(false);
  const [showImageToCode, setShowImageToCode] = useState(false);
  const [showDeployPanel, setShowDeployPanel] = useState(false);

  // Editor Bridge state
  const [editorMode, setEditorMode] = useState<EditorMode>('view');
  const [projectFiles, setProjectFiles] = useState<FileNode[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);

  // Sidebar collapse state
  const [leftToolbarOpen, setLeftToolbarOpen] = useState(false);
  const [rightToolbarOpen, setRightToolbarOpen] = useState(false);
  const [canvasToolbarOpen, setCanvasToolbarOpen] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  // Sidebar discovery animation state
  const [sidebarHighlightIndex, setSidebarHighlightIndex] = useState<
    number | null
  >(null);
  const [hasSeenSidebarAnimation, setHasSeenSidebarAnimation] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  // Auth & Plan — single source of truth via useAuth hook
  const {
    user: authUser,
    plan: activePlan,
    isLoading: isCheckingPlan,
    isReady: isAuthReady,
    showThankYou,
    dismissThankYou,
    clearUser: clearAuthUser,
  } = useAuth();

  // Subscription paywall state
  const [showPricingPaywall, setShowPricingPaywall] = useState(false);

  // Close paywall after successful purchase
  useEffect(() => {
    if (showThankYou) setShowPricingPaywall(false);
  }, [showThankYou]);

  // Analytics drawer state
  const [showAnalytics, setShowAnalytics] = useState(false);
  const sessionStartTimeRef = useRef<number>(Date.now());

  // Auth & plan are handled by useAuth hook above — no inline effect needed

  // Load apps from database
  useEffect(() => {
    const loadApps = async () => {
      setIsLoadingHistory(true);
      try {
        const apps = await canvasAppsService.getApps();
        setHistory(apps);
      } catch (e) {
        console.error('[App] Failed to load apps:', e);
      } finally {
        setIsLoadingHistory(false);
      }
    };
    loadApps();
  }, []);

  // Sync editorBridge with currentApp code
  useEffect(() => {
    if (currentApp?.code) {
      editorBridge.loadFromCode(currentApp.code, currentLanguage);
      setProjectFiles(editorBridge.getProjectTree());
      // Set active file to first file if not set
      if (!activeFilePath) {
        const paths = editorBridge.getAllFilePaths();
        if (paths.length > 0) {
          setActiveFilePath(paths[0]);
        }
      }
    }
  }, [currentApp?.code, currentLanguage]);

  // Listen to editorBridge file changes
  useEffect(() => {
    const handleFileChange = (path: string, content: string) => {
      setProjectFiles(editorBridge.getProjectTree());
      // Sync back to currentApp if in edit mode
      if (editorMode === 'edit' && currentApp) {
        const newCode = editorBridge.toCode();
        setCurrentApp((prev) => (prev ? { ...prev, code: newCode } : null));
      }
    };
    return editorBridge.onFileChange(handleFileChange);
  }, [editorMode, currentApp]);

  // Sidebar discovery animation - runs once on first load
  // Persisted to DB via /api/user/preferences/ui-flags (ZERO localStorage)
  useEffect(() => {
    let cancelled = false;

    const checkAndAnimate = async () => {
      // Check DB for animation flag (guests skip animation)
      let hasSeen = false;
      if (authUser) {
        try {
          const res = await fetch('/api/user/preferences', { credentials: 'include' });
          if (res.ok) {
            const data = await res.json();
            hasSeen = !!data?.data?.uiFlags?.canvas_sidebar_animated;
          }
        } catch { /* API failed — show animation */ }
      }

      if (cancelled) return;
      if (hasSeen) {
        setHasSeenSidebarAnimation(true);
        return;
      }

      // Animation sequence: highlight each sidebar item with delay
      const sidebarItems = ['logo', 'workspace', 'assistant', 'history', 'settings'];
      let currentIndex = 0;

      const animateNext = () => {
        if (cancelled) return;
        if (currentIndex < sidebarItems.length) {
          setSidebarHighlightIndex(currentIndex);
          currentIndex++;
          setTimeout(animateNext, 600);
        } else {
          // Animation complete — persist to DB only (ZERO localStorage)
          setSidebarHighlightIndex(null);
          setHasSeenSidebarAnimation(true);
          if (authUser) {
            fetch('/api/user/preferences/ui-flags', {
              method: 'PUT',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ canvas_sidebar_animated: true }),
            }).catch(() => {});
          }
        }
      };

      // Start animation after a short delay
      setTimeout(() => {
        if (!cancelled) animateNext();
      }, 1000);
    };

    checkAndAnimate();
    return () => { cancelled = true; };
  }, [authUser]);

  // Save app to database
  const saveApp = useCallback(
    async (app: GeneratedApp, isNew: boolean = false) => {
      try {
        if (isNew) {
          const savedApp = await canvasAppsService.saveApp(app);
          if (savedApp) {
            // Update currentApp with server-assigned ID so subsequent
            // updates use the real CUID instead of the temporary timestamp ID.
            setCurrentApp((prev) =>
              prev && prev.id === app.id ? { ...prev, id: savedApp.id } : prev
            );
            setHistory((prev) => [
              savedApp,
              ...prev.filter((a) => a.id !== savedApp.id && a.id !== app.id),
            ]);
          }
        } else {
          const updatedApp = await canvasAppsService.updateApp(app.id, app);
          if (updatedApp) {
            setHistory((prev) =>
              prev.map((a) => (a.id === updatedApp.id ? updatedApp : a))
            );
          }
        }
      } catch (error) {
        console.error('[App] Save error:', error);
      }
    },
    []
  );

  // Legacy saveHistory for compatibility (no longer writes directly to localStorage)
  const saveHistory = useCallback((newHistory: GeneratedApp[]) => {
    setHistory(newHistory);
  }, []);

  const handleGenerate = async (
    instruction: string,
    isInitial: boolean = false
  ) => {
    if (!instruction.trim() || genState.isGenerating) return;

    // Auth gate — if not logged in, redirect to main site login
    if (!authUser) {
      window.location.href = 'https://onelastai.co/auth/login?redirect=https%3A%2F%2Fstudio.onelastai.co';
      return;
    }

    setGenState({
      isGenerating: true,
      error: null,
      progressMessage: `Generating ${LANGUAGES.find((l) => l.id === currentLanguage)?.name || 'code'} with ${selectedModel.name}...`,
      isThinking: selectedModel.isThinking,
    });

    try {
      // Add language context to the prompt
      const languageContext = getLanguagePromptAddition(currentLanguage);
      const enhancedInstruction = languageContext
        ? `[Language: ${currentLanguage.toUpperCase()}] ${languageContext}\n\nUser Request: ${instruction}`
        : instruction;

      // Use /api/canvas/agent-stream for real tool calling
      const response = await fetch('/api/canvas/agent-stream', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: enhancedInstruction,
          provider: selectedModel.provider,
          modelId: selectedModel.id,
          source: 'canvas-studio',
          files: isInitial
            ? []
            : editorBridge.getAllFilePaths().map((p) => {
                const f = editorBridge.getFile(p);
                return {
                  path: p,
                  name: p.split('/').pop() || p,
                  content: f?.content || '',
                  language: f?.language || 'text',
                };
              }),
          history: isInitial
            ? []
            : currentApp?.history?.slice(-10)?.map((m) => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: m.text,
              })) || [],
        }),
      });

      // Handle auth errors
      if (response.status === 401) {
        setGenState({ isGenerating: false, error: null, progressMessage: '' });
        clearAuthUser();
        window.location.href = 'https://onelastai.co/auth/login?redirect=https%3A%2F%2Fstudio.onelastai.co';
        return;
      }
      if (response.status === 403) {
        setGenState({ isGenerating: false, error: null, progressMessage: '' });
        try {
          const errData = await response.clone().json();
          if (errData.code === 'PLAN_REQUIRED') {
            setShowPricingPaywall(true);
            return;
          }
        } catch { /* not JSON */ }
        setShowPricingPaywall(true);
        return;
      }

      // Handle SSE streaming response with tool calling events
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';

      if (reader) {
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const d = line.slice(6);
            if (d === '[DONE]') continue;
            try {
              const event = JSON.parse(d);
              if (event.token) {
                assistantText += event.token;
              }
              if (event.tool_start) {
                setGenState((prev) => ({
                  ...prev,
                  progressMessage: `Running ${event.tool_start.name.replace(/^canvas_/, '').replace(/_/g, ' ')}...`,
                }));
              }
              if (event.files) {
                // Apply files to editor bridge
                for (const f of event.files) {
                  const filePath = f.path.startsWith('/')
                    ? f.path
                    : `/${f.path}`;
                  const exists = editorBridge.getFile(filePath) !== undefined;
                  if (exists) {
                    editorBridge.updateFile(filePath, f.content);
                  } else {
                    editorBridge.createFile(filePath, f.content);
                  }
                }
                setProjectFiles(editorBridge.getProjectTree());
              }
              if (event.error) {
                throw new Error(event.error);
              }
            } catch (e: any) {
              if (e.message && !e.message.includes('JSON')) throw e;
            }
          }
        }
      }

      const code = editorBridge.toCode();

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
          language: currentLanguage,
          provider: selectedModel.provider,
          modelId: selectedModel.id,
        };
        setCurrentApp(newApp);
        // Save new app to database
        saveApp(newApp, true);
      } else if (currentApp) {
        const updatedApp = {
          ...currentApp,
          code,
          history: [...currentApp.history, userMsg, modelMsg],
        };
        setCurrentApp(updatedApp);
        // Update existing app in database
        saveApp(updatedApp, false);
      }

      setGenState({ isGenerating: false, error: null, progressMessage: '' });
      setViewMode('desktop');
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

  // Handle messages from AI Assistant chat - uses /api/canvas/agent-stream
  // with real LLM tool calling for file operations, terminal, build validation
  const handleChatMessage = async (text: string) => {
    if (!text.trim() || genState.isGenerating) return;

    // Auth gate — if not logged in, redirect to main site login
    if (!authUser) {
      window.location.href = 'https://onelastai.co/auth/login?redirect=https%3A%2F%2Fstudio.onelastai.co';
      return;
    }

    setGenState({
      isGenerating: true,
      error: null,
      progressMessage: multiAgentMode ? 'Manager is planning...' : 'Building...',
    });
    setChatStreamingText('');
    setWorkerStatuses([]);

    try {
      // Build files array from editor bridge for tool calling context
      const allPaths = editorBridge.getAllFilePaths();
      const files = allPaths.map((p) => {
        const file = editorBridge.getFile(p);
        return {
          path: p,
          name: p.split('/').pop() || p,
          content: file?.content || '',
          language: file?.language || 'text',
        };
      });

      // Choose endpoint based on multi-agent mode
      const endpoint = multiAgentMode
        ? '/api/canvas/orchestrate-stream'
        : '/api/canvas/agent-stream';

      const requestBody = multiAgentMode
        ? {
            prompt: text,
            source: 'canvas-studio',
            files,
            framework: 'html',
            history:
              currentApp?.history?.slice(-10)?.map((m) => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: m.text,
              })) || [],
          }
        : {
            prompt: text,
            provider: selectedModel.provider,
            modelId: selectedModel.id,
            source: 'canvas-studio',
            files,
            history:
              currentApp?.history?.slice(-10)?.map((m) => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: m.text,
              })) || [],
          };

      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      // Handle auth errors
      if (response.status === 401) {
        setGenState({ isGenerating: false, error: null, progressMessage: '' });
        clearAuthUser();
        window.location.href = 'https://onelastai.co/auth/login?redirect=https%3A%2F%2Fstudio.onelastai.co';
        return;
      }
      if (response.status === 403) {
        setGenState({ isGenerating: false, error: null, progressMessage: '' });
        try {
          const errData = await response.clone().json();
          if (errData.code === 'PLAN_REQUIRED') {
            setShowPricingPaywall(true);
            return;
          }
        } catch { /* not JSON */ }
        setShowPricingPaywall(true);
        return;
      }

      // Handle SSE streaming response — tool calling events
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantText = '';
      let latestFiles: Array<{
        path: string;
        content: string;
        language?: string;
      }> | null = null;

      if (reader) {
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const d = line.slice(6);
            if (d === '[DONE]') continue;
            try {
              const event = JSON.parse(d);

              // ── Manager text (multi-agent mode) ──
              if (event.manager_token) {
                assistantText += event.manager_token;
                setChatStreamingText(assistantText);
              }

              // ── Standard text token (single-agent mode) ──
              if (event.token && !event.worker) {
                assistantText += event.token;
                setChatStreamingText(assistantText);
              }

              // ── Worker status events (multi-agent mode) ──
              if (event.worker_status) {
                const ws = event.worker_status;
                if (ws.type === 'worker_start') {
                  setWorkerStatuses((prev) => [
                    ...prev.filter((w) => w.worker !== ws.worker),
                    {
                      worker: ws.worker,
                      label: ws.label || ws.worker,
                      emoji: ws.emoji || '🔧',
                      status: 'working',
                      task: ws.task,
                    },
                  ]);
                  setGenState((prev) => ({
                    ...prev,
                    progressMessage: `${ws.emoji || '🔧'} ${ws.label || ws.worker} is working...`,
                  }));
                }
                if (ws.type === 'worker_tool') {
                  setWorkerStatuses((prev) =>
                    prev.map((w) =>
                      w.worker === ws.worker
                        ? { ...w, status: 'tool', tool: ws.tool }
                        : w
                    )
                  );
                }
                if (ws.type === 'worker_done') {
                  setWorkerStatuses((prev) =>
                    prev.map((w) =>
                      w.worker === ws.worker
                        ? { ...w, status: 'done' }
                        : w
                    )
                  );
                }
                if (ws.type === 'worker_error') {
                  setWorkerStatuses((prev) =>
                    prev.map((w) =>
                      w.worker === ws.worker
                        ? { ...w, status: 'error' }
                        : w
                    )
                  );
                }
              }

              // ── Tool start (both modes) ──
              if (event.tool_start) {
                const toolLabel = event.tool_start.name.replace(/^canvas_/, '').replace(/_/g, ' ');
                const workerLabel = event.tool_start.worker
                  ? `[${event.tool_start.worker}] `
                  : '';
                setGenState((prev) => ({
                  ...prev,
                  progressMessage: `${workerLabel}Running ${toolLabel}...`,
                }));
              }

              // ── Files updated (both modes) ──
              if (event.files) {
                latestFiles = event.files;
                for (const f of event.files) {
                  const filePath = f.path.startsWith('/')
                    ? f.path
                    : `/${f.path}`;
                  const exists = editorBridge.getFile(filePath) !== undefined;
                  if (exists) {
                    editorBridge.updateFile(filePath, f.content);
                  } else {
                    editorBridge.createFile(filePath, f.content);
                  }
                }
                setProjectFiles(editorBridge.getProjectTree());
              }
              if (event.error) {
                throw new Error(event.error);
              }
            } catch (e: any) {
              if (e.message && !e.message.includes('JSON')) throw e;
            }
          }
        }
      }

      // Build updated code from editor bridge
      const code = editorBridge.toCode();

      const userMsg: ChatMessage = {
        role: 'user',
        text,
        timestamp: Date.now(),
      };
      const modelMsg: ChatMessage = {
        role: 'model',
        text: assistantText || 'Changes applied!',
        timestamp: Date.now(),
      };

      // Update the current app with new code
      if (currentApp) {
        const updatedApp = {
          ...currentApp,
          code,
          history: [...currentApp.history, userMsg, modelMsg],
        };
        setCurrentApp(updatedApp);
        saveApp(updatedApp, false);
      } else {
        const newApp: GeneratedApp = {
          id: Date.now().toString(),
          name: text.substring(0, 30) + '...',
          code,
          prompt: text,
          timestamp: Date.now(),
          history: [userMsg, modelMsg],
          language: currentLanguage,
        };
        setCurrentApp(newApp);
        saveApp(newApp, true);
      }

      setChatStreamingText('');
      setGenState({ isGenerating: false, error: null, progressMessage: '' });
    } catch (err: any) {
      setChatStreamingText('');
      setGenState({
        isGenerating: false,
        error: err.message,
        progressMessage: '',
      });
    }
  };

  // Handle deploy completion callback from DeployPanel
  const handleDeployComplete = (url: string, platform: DeploymentPlatform) => {
    if (currentApp) {
      const deployMsg: ChatMessage = {
        role: 'model',
        text: `🚀 Deployed successfully to ${platform}!\n${url}`,
        timestamp: Date.now(),
      };
      const updatedApp = {
        ...currentApp,
        history: [...currentApp.history, deployMsg],
      };
      setCurrentApp(updatedApp);
      saveApp(updatedApp, false);
    }
  };

  // Handle build error fix request from DeployPanel
  const handleFixBuildError = async (error: string, buildLogs: string[]) => {
    if (!currentApp) return;

    setGenState({
      isGenerating: true,
      error: null,
      progressMessage: 'AI is analyzing and fixing build errors...',
    });

    try {
      const files = useEditorStore.getState().files;
      const fix = await deploymentService.requestBuildFix(
        error,
        buildLogs,
        files
      );

      if (fix && fix.fixedFiles) {
        // Apply all fixes
        for (const [path, content] of Object.entries(fix.fixedFiles)) {
          const filePath = path.startsWith('/') ? path : `/${path}`;
          const exists = editorBridge.getFile(filePath) !== undefined;
          if (exists) {
            editorBridge.updateFile(filePath, content);
          } else {
            editorBridge.createFile(filePath, content);
          }
        }
        setProjectFiles(editorBridge.getProjectTree());

        const newCode = editorBridge.toCode();
        const fixMsg: ChatMessage = {
          role: 'model',
          text: `🔧 ${fix.explanation}`,
          timestamp: Date.now(),
        };
        const updatedApp = {
          ...currentApp,
          code: newCode,
          history: [...currentApp.history, fixMsg],
        };
        setCurrentApp(updatedApp);
        saveApp(updatedApp, false);
      } else {
        throw new Error(
          'AI could not generate a fix. Try deploying again or modifying the code manually.'
        );
      }

      setGenState({ isGenerating: false, error: null, progressMessage: '' });
    } catch (err: any) {
      setGenState({
        isGenerating: false,
        error: err.message,
        progressMessage: '',
      });
    }
  };

  // Handle template selection from templates panel
  const handleUseTemplate = (template: Template) => {
    setPrompt(template.prompt);
    setCurrentLanguage(template.language);
    setIsTemplatesPanelOpen(false);
    setActivePanel('workspace');
  };

  // Get language-specific system prompt addition
  const getLanguagePromptAddition = (lang: ProgrammingLanguage): string => {
    const languagePrompts: Partial<Record<ProgrammingLanguage, string>> = {
      html: 'Generate a complete, self-contained HTML file with embedded CSS and JavaScript. The output should start with <!DOCTYPE html>.',
      javascript:
        'Generate clean, modern JavaScript code with ES6+ syntax. Include comments explaining key parts.',
      typescript:
        'Generate TypeScript code with proper type annotations and interfaces. Include JSDoc comments.',
      python:
        'Generate clean Python 3 code following PEP 8 style guidelines. Include docstrings and type hints.',
      react:
        'Generate a React functional component with hooks. Use TypeScript and Tailwind CSS classes. Export the component.',
      nextjs:
        'Generate Next.js 14 code using App Router with TypeScript. Use Server Components where appropriate.',
      vue: 'Generate a Vue 3 component using Composition API with TypeScript and <script setup> syntax.',
      svelte: 'Generate a Svelte component with TypeScript support.',
      css: 'Generate modern CSS with custom properties, flexbox/grid, and responsive design.',
      tailwind:
        'Generate HTML with Tailwind CSS classes. Use utility-first approach with proper responsive classes.',
      nodejs:
        'Generate Node.js code with ES modules (import/export). Include error handling and async/await.',
      express:
        'Generate Express.js code with proper middleware, routing, and error handling.',
      sql: 'Generate SQL code compatible with PostgreSQL. Include proper constraints and indexes.',
      bash: 'Generate a Bash script with proper shebang, error handling, and comments.',
      json: 'Generate properly formatted JSON with appropriate structure.',
      markdown:
        'Generate well-structured Markdown with proper headings, lists, and formatting.',
      angular:
        'Generate Angular component with TypeScript. Use standalone components and signals where appropriate.',
      sass: 'Generate SCSS/Sass code with proper nesting, variables, and mixins.',
      fastapi:
        'Generate FastAPI code with type hints, Pydantic models, and async endpoints.',
      django:
        'Generate Django code following Django best practices with models, views, and templates.',
      flask:
        'Generate Flask application code with proper blueprints and error handling.',
      java: 'Generate Java code following modern Java conventions with proper OOP patterns.',
      spring:
        'Generate Spring Boot code with annotations, dependency injection, and REST controllers.',
      go: 'Generate Go code following Go idioms with proper error handling and goroutines.',
      rust: 'Generate Rust code with proper ownership, borrowing, and error handling patterns.',
      csharp:
        'Generate C# code with modern .NET conventions, async/await, and LINQ.',
      dotnet:
        'Generate .NET code with proper project structure and dependency injection.',
      php: 'Generate modern PHP 8+ code with type declarations and named arguments.',
      laravel:
        'Generate Laravel code with Eloquent models, controllers, and blade templates.',
      ruby: 'Generate Ruby code following Ruby style conventions and best practices.',
      rails:
        'Generate Ruby on Rails code with proper MVC structure and Active Record.',
      postgresql:
        'Generate PostgreSQL-specific SQL with advanced features like CTEs and window functions.',
      mongodb:
        'Generate MongoDB queries and aggregation pipelines with proper indexing.',
      prisma:
        'Generate Prisma schema and client code with proper relations and types.',
      graphql:
        'Generate GraphQL schema definitions with resolvers and type definitions.',
      reactnative:
        'Generate React Native code with proper native components and navigation.',
      flutter:
        'Generate Flutter/Dart code with proper widget composition and state management.',
      swift:
        'Generate Swift code with proper protocols, optionals, and SwiftUI patterns.',
      kotlin:
        'Generate Kotlin code with coroutines, data classes, and null safety.',
      docker:
        'Generate Dockerfile and docker-compose.yml with proper multi-stage builds.',
      kubernetes:
        'Generate Kubernetes YAML manifests with proper resource definitions.',
      terraform:
        'Generate Terraform HCL code with proper provider configuration and modules.',
      powershell:
        'Generate PowerShell script with proper cmdlets and error handling.',
      yaml: 'Generate properly structured YAML with appropriate indentation.',
      xml: 'Generate well-formed XML with proper namespaces and schema.',
      jupyter:
        'Generate Jupyter notebook cells with proper markdown and code cells.',
      r: 'Generate R code with tidyverse conventions and proper data manipulation.',
      c: 'Generate C code with proper memory management, header files, and standard library usage. Include main() function and comments.',
      cpp: 'Generate modern C++ code (C++17/20) with RAII, smart pointers, STL containers, and proper const-correctness. Include main() function.',
    };
    return languagePrompts[lang] || '';
  };

  // Helper function for sidebar animation classes
  const getSidebarItemClass = (
    index: number,
    baseClass: string,
    activeClass: string,
    inactiveClass: string,
    isActive: boolean
  ) => {
    const isHighlighted =
      sidebarHighlightIndex === index && !hasSeenSidebarAnimation;
    const highlightClass = isHighlighted
      ? 'animate-pulse ring-2 ring-indigo-400 ring-opacity-75 scale-110 bg-indigo-600/30 text-indigo-300'
      : '';
    return `${baseClass} ${isActive ? activeClass : inactiveClass} ${highlightClass}`;
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-gray-300 overflow-hidden">
      <Overlay active={showOverlay} onActivate={() => setShowOverlay(false)} />

      {/* ===== AUTH & PLAN GATE ===== */}
      {/* Shows after overlay dismisses, blocks app until authenticated + plan active */}
      {!showOverlay && !isAuthReady && (
        <div className="fixed inset-0 z-[140] bg-[#080808] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            <p className="text-gray-500 text-sm font-mono tracking-wider">Verifying session...</p>
          </div>
        </div>
      )}

      {!showOverlay && isAuthReady && !authUser && (
        <div className="fixed inset-0 z-[140] bg-[#080808] flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            <div className="bg-[#111] border border-white/[0.08] rounded-2xl p-8 shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 rounded-2xl flex items-center justify-center mb-6 border border-emerald-500/20">
                  <Sparkles className="w-8 h-8 text-emerald-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Sign in to start building</h2>
                <p className="text-gray-400 text-sm mb-8 leading-relaxed">
                  Log in or create a free account to use GenCraft by One Last AI.
                </p>
                <div className="flex flex-col gap-3 w-full">
                  <a
                    href="https://onelastai.co/auth/login?redirect=https%3A%2F%2Fstudio.onelastai.co"
                    className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-white font-semibold text-sm hover:from-emerald-400 hover:to-cyan-400 transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30"
                  >
                    <LogIn className="w-4 h-4" />
                    Log In
                  </a>
                  <a
                    href="https://onelastai.co/auth/signup?redirect=https%3A%2F%2Fstudio.onelastai.co"
                    className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl border border-white/[0.12] text-gray-300 font-semibold text-sm hover:bg-white/[0.05] hover:border-white/[0.2] transition-all"
                  >
                    <UserPlus className="w-4 h-4" />
                    Create Free Account
                  </a>
                </div>
              </div>
            </div>
            <div className="text-center mt-6">
              <a href="https://onelastai.co/" className="text-gray-600 text-xs hover:text-gray-400 transition-colors font-mono tracking-wider">
                &larr; Back to Home
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Plan gate — handled on-demand when user triggers AI features (403 → PricingPaywall) */}
      {/* ===== END AUTH & PLAN GATE ===== */}

      {/* Thank You Toast — shows after successful Stripe checkout */}
      {showThankYou && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="bg-[#1a1a2e] border border-emerald-500/30 rounded-2xl p-5 shadow-2xl shadow-emerald-500/10 max-w-sm">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm mb-1">
                  🎉 Welcome to GenCraft!
                </h3>
                <p className="text-gray-400 text-xs leading-relaxed">
                  Your plan is now active. Start building amazing apps with AI —
                  describe what you want below!
                </p>
              </div>
            </div>
            <div className="mt-3 w-full bg-white/5 rounded-full h-1 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-500 rounded-full animate-[shrink_6s_linear_forwards]"
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* CORNER LOGO BUTTONS — Top-left & Top-right, always visible */}
      {/* ============================================================ */}

      {/* RIGHT CORNER BUTTONS — Sparkle + Settings + Canvas, side by side */}
      <div className="fixed top-2 right-3 z-[80] flex items-center gap-2">
        {/* Sparkle — Opens panel tools toolbar */}
        <button
          onClick={() => {
            const opening = !leftToolbarOpen;
            setLeftToolbarOpen(opening);
            if (!opening) setLeftPanelOpen(false);
            if (opening) {
              setRightToolbarOpen(false);
              setCanvasToolbarOpen(false);
            }
          }}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg ${
            leftToolbarOpen
              ? 'bg-gradient-to-br from-violet-500 to-cyan-500 shadow-violet-500/25 scale-95'
              : 'bg-[#111]/90 backdrop-blur-md border border-white/[0.08] hover:border-violet-500/30 hover:shadow-violet-500/15 hover:scale-105'
          }`}
          title="Panel Tools"
        >
          <Sparkles
            className={`w-6 h-6 transition-all duration-300 ${leftToolbarOpen ? 'text-white rotate-180' : 'text-violet-400'}`}
          />
        </button>

        {/* Settings Gear — Opens settings toolbar */}
        <button
          onClick={() => {
            const opening = !rightToolbarOpen;
            setRightToolbarOpen(opening);
            if (opening) {
              setCanvasToolbarOpen(false);
              setLeftToolbarOpen(false);
              setLeftPanelOpen(false);
            }
          }}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg ${
            rightToolbarOpen
              ? 'bg-gradient-to-br from-cyan-500 to-violet-500 shadow-cyan-500/25 scale-95'
              : 'bg-[#111]/90 backdrop-blur-md border border-white/[0.08] hover:border-cyan-500/30 hover:shadow-cyan-500/15 hover:scale-105'
          }`}
          title="Editor Settings"
        >
          <Settings
            className={`w-6 h-6 transition-all duration-300 ${rightToolbarOpen ? 'text-white rotate-180' : 'text-cyan-400'}`}
          />
        </button>

        {/* Canvas Icon — Opens canvas toolbar */}
        <button
          onClick={() => {
            const opening = !canvasToolbarOpen;
            setCanvasToolbarOpen(opening);
            if (opening) {
              setRightToolbarOpen(false);
              setLeftToolbarOpen(false);
              setLeftPanelOpen(false);
            }
          }}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg ${
            canvasToolbarOpen
              ? 'bg-gradient-to-br from-violet-500 to-pink-500 shadow-violet-500/25 scale-95'
              : 'bg-[#111]/90 backdrop-blur-md border border-white/[0.08] hover:border-violet-500/30 hover:shadow-violet-500/15 hover:scale-105'
          }`}
          title="Canvas Tools"
        >
          <Paintbrush
            className={`w-6 h-6 transition-all duration-300 ${canvasToolbarOpen ? 'text-white rotate-12' : 'text-violet-400'}`}
          />
        </button>
      </div>

      {/* ============================================================ */}
      {/* PANEL TOOLS HEADER BAR — Slides from right to left across the top */}
      {/* ============================================================ */}
      <div
        className={`fixed top-0 left-3 right-[180px] h-14 z-[70] transition-all duration-400 ease-in-out overflow-hidden ${
          leftToolbarOpen
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-full bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-white/[0.06] flex items-center gap-2 px-4 rounded-xl shadow-2xl shadow-black/30 overflow-x-auto scrollbar-hide">
          {/* Brand */}
          <div className="flex items-center gap-2 pr-3 border-r border-white/[0.06] mr-1">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-cyan-500 rounded-md flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-xs font-bold text-white leading-none">
                Canvas
              </h1>
              <p className="text-[9px] text-gray-500">Studio</p>
            </div>
          </div>

          {/* Panel Tab Buttons — horizontal row */}
          {[
            { id: 'chat' as SidebarTab, label: 'Chat', icon: MessageSquare },
            { id: 'files' as SidebarTab, label: 'Files', icon: FolderTree },
            {
              id: 'templates' as SidebarTab,
              label: 'Tmpls',
              icon: LayoutTemplate,
            },
            { id: 'history' as SidebarTab, label: 'History', icon: Clock },
            { id: 'build' as SidebarTab, label: 'Build', icon: Hammer },
            { id: 'assets' as SidebarTab, label: 'Assets', icon: FolderOpen },
            { id: 'database' as SidebarTab, label: 'DB', icon: Database },
            { id: 'monitor' as SidebarTab, label: 'Monitor', icon: Activity },
            { id: 'agent' as SidebarTab, label: 'Agent', icon: Bot },
            { id: 'video' as SidebarTab, label: 'Video', icon: Film },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                if (sidebarTab === tab.id && leftPanelOpen) {
                  setLeftPanelOpen(false);
                } else {
                  setSidebarTab(tab.id);
                  setLeftPanelOpen(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                sidebarTab === tab.id && leftPanelOpen
                  ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/25'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <tab.icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}

          {/* Compact prompt input */}
          <div className="ml-auto flex items-center gap-2 flex-1 max-w-[280px]">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && prompt.trim()) {
                  handleGenerate(prompt, true);
                }
              }}
              placeholder="Describe app..."
              className="flex-1 px-3 py-1.5 text-xs border border-white/[0.08] rounded-lg focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/30 outline-none bg-white/[0.03] text-gray-300 placeholder-gray-600 min-w-0"
            />
            <button
              onClick={() => handleGenerate(prompt, true)}
              disabled={genState.isGenerating || !prompt.trim()}
              className="w-8 h-8 bg-gradient-to-r from-violet-500 to-cyan-500 text-white rounded-lg flex items-center justify-center hover:from-violet-600 hover:to-cyan-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm shrink-0"
              title="Generate"
            >
              <Play className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* RIGHT HEADER BAR — Settings toolbar (slides right to left) */}
      {/* ============================================================ */}
      <div
        className={`fixed top-0 left-3 right-[180px] h-14 z-[70] transition-all duration-400 ease-in-out overflow-hidden ${
          rightToolbarOpen
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-full bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-white/[0.06] flex items-center gap-3 px-4 rounded-xl shadow-2xl shadow-black/30 overflow-x-auto scrollbar-hide">
          {/* Language Selector */}
          <div className="relative group">
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
              <span className="text-sm">
                {LANGUAGES.find((l) => l.id === currentLanguage)?.icon}
              </span>
              <span className="hidden sm:inline">
                {LANGUAGES.find((l) => l.id === currentLanguage)?.name ||
                  'HTML'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
            </button>
            <div className="absolute top-full left-0 mt-1 w-56 bg-[#111] border border-white/[0.08] rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[80] p-1.5 max-h-80 overflow-y-auto">
              <p className="px-3 py-1.5 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                Language
              </p>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => setCurrentLanguage(lang.id)}
                  className={`w-full text-left p-2 rounded-lg hover:bg-violet-500/10 transition-colors flex items-center gap-3 ${currentLanguage === lang.id ? 'bg-violet-500/15 ring-1 ring-violet-500/20' : ''}`}
                >
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center text-white text-xs"
                    style={{ backgroundColor: lang.color }}
                  >
                    {lang.icon}
                  </span>
                  <div>
                    <p className="text-xs font-medium text-gray-200">
                      {lang.name}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {lang.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-white/[0.06]" />

          {/* View Modes */}
          <div className="flex items-center gap-1 bg-white/[0.02] p-1 rounded-lg border border-white/[0.04]">
            <button
              onClick={() => setViewMode('desktop')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === 'desktop' || viewMode === 'tablet' || viewMode === 'mobile' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Preview"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setViewMode('code');
                setEditorMode('edit');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === 'code' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Code"
            >
              <Code className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setViewMode('split');
                setEditorMode('edit');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === 'split' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Split"
            >
              <Columns className="w-4 h-4" />
            </button>
          </div>

          {/* Device Frames */}
          <div className="flex items-center gap-1 bg-white/[0.02] p-1 rounded-lg border border-white/[0.04]">
            <button
              onClick={() => setViewMode('desktop')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'desktop' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Desktop"
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('tablet')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'tablet' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Tablet"
            >
              <Tablet className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('mobile')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'mobile' ? 'bg-violet-500/20 text-violet-300' : 'text-gray-500 hover:text-gray-300'}`}
              title="Mobile"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CANVAS HEADER BAR — Canvas toolbar (slides right to left)   */}
      {/* ============================================================ */}
      <div
        className={`fixed top-0 left-3 right-[180px] h-14 z-[70] transition-all duration-400 ease-in-out overflow-hidden ${
          canvasToolbarOpen
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-full bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-white/[0.06] flex items-center gap-3 px-4 rounded-xl shadow-2xl shadow-black/30 overflow-x-auto scrollbar-hide">
          {/* Canvas label */}
          <div className="flex items-center gap-2 pr-3 border-r border-white/[0.06] mr-1">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-500 to-pink-500 rounded-md flex items-center justify-center">
              <Paintbrush className="w-4 h-4 text-white" />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-xs font-bold text-white leading-none">Canvas</h1>
              <p className="text-[9px] text-gray-500">Tools</p>
            </div>
          </div>

          {/* Voice Input */}
          <button
            onClick={() => setShowVoiceInput(true)}
            className="p-2 rounded-lg text-gray-400 hover:text-violet-300 hover:bg-violet-500/10 transition-all"
            title="Voice Input"
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Image to Code */}
          <button
            onClick={() => setShowImageToCode(true)}
            className="p-2 rounded-lg text-gray-400 hover:text-violet-300 hover:bg-violet-500/10 transition-all"
            title="Image to Code"
          >
            <Image className="w-4 h-4" />
          </button>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Analytics Button */}
          <button
            onClick={() => {
              setShowAnalytics(true);
              setCanvasToolbarOpen(false);
            }}
            className="px-4 py-2 bg-[#111] border border-cyan-500/30 text-cyan-400 text-xs font-bold rounded-lg hover:border-cyan-400/60 hover:text-cyan-300 transition-all active:scale-95 flex items-center gap-2"
            title="Usage Analytics"
          >
            <Activity className="w-4 h-4" />
            ANALYTICS
          </button>

          {/* Intro Button */}
          <button
            onClick={() => setShowOverlay(true)}
            className="px-4 py-2 bg-[#111] border border-emerald-500/30 text-emerald-400 text-xs font-bold rounded-lg hover:border-emerald-400/60 hover:text-emerald-300 transition-all active:scale-95 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            INTRO
          </button>

          {/* Deploy Button */}
          <button
            onClick={() => setShowDeployPanel(true)}
            className="px-4 py-2 bg-gradient-to-r from-violet-500 to-cyan-500 text-white text-xs font-bold rounded-lg hover:from-violet-600 hover:to-cyan-600 transition-all shadow-lg shadow-violet-500/15 active:scale-95 flex items-center gap-2"
          >
            <Rocket className="w-4 h-4" />
            DEPLOY
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MAIN BODY — Full screen with optional side panels */}
      {/* ============================================================ */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANEL — Opens when a tab is selected from left header bar */}
        <aside
          className={`shrink-0 flex flex-col bg-[#0d0d0d]/95 backdrop-blur-xl border-r border-white/[0.06] transition-all duration-300 ease-in-out overflow-hidden ${
            leftPanelOpen ? 'w-[320px]' : 'w-0 border-r-0'
          }`}
        >
          <div className="w-[320px] h-full flex flex-col">
            {/* Panel Header */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] shrink-0">
              <div className="flex items-center gap-2">
                {sidebarTab === 'chat' && (
                  <MessageSquare className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'files' && (
                  <FolderTree className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'templates' && (
                  <LayoutTemplate className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'history' && (
                  <Clock className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'build' && (
                  <Hammer className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'assets' && (
                  <FolderOpen className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'database' && (
                  <Database className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'monitor' && (
                  <Activity className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'agent' && (
                  <Bot className="w-3.5 h-3.5 text-violet-400" />
                )}
                {sidebarTab === 'video' && (
                  <Film className="w-3.5 h-3.5 text-violet-400" />
                )}
                <span className="text-xs font-semibold text-gray-200 capitalize">
                  {sidebarTab === 'database' ? 'Database' : sidebarTab}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setLeftPanelOpen(false)}
                  className="p-1 rounded-md text-gray-500 hover:text-gray-300 hover:bg-white/[0.04] transition-all"
                  title="Close panel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-hidden flex flex-col">
              {sidebarTab === 'chat' && (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  <ChatBox
                    messages={currentApp?.history || []}
                    onSendMessage={(text) => handleChatMessage(text)}
                    isGenerating={genState.isGenerating}
                    streamingText={chatStreamingText}
                    multiAgentMode={multiAgentMode}
                    onToggleMultiAgent={() => setMultiAgentMode((prev) => !prev)}
                    workerStatuses={workerStatuses}
                  />
                </div>
              )}
              {sidebarTab === 'files' && (
                <div className="flex-1 overflow-hidden">
                  <FileTree
                    files={projectFiles}
                    activeFile={activeFilePath}
                    onFileSelect={(path) => {
                      setActiveFilePath(path);
                      setViewMode('code');
                    }}
                    onFileCreate={(path) => {
                      editorBridge.createFile(path, '');
                      setProjectFiles(editorBridge.getProjectTree());
                      setActiveFilePath(path);
                      setViewMode('code');
                    }}
                    onFileDelete={(path) => {
                      editorBridge.deleteFile(path);
                      setProjectFiles(editorBridge.getProjectTree());
                      if (activeFilePath === path) {
                        const paths = editorBridge.getAllFilePaths();
                        setActiveFilePath(paths[0] || null);
                      }
                    }}
                    onFileRename={(oldPath, newPath) => {
                      editorBridge.renameFile(oldPath, newPath);
                      setProjectFiles(editorBridge.getProjectTree());
                      if (activeFilePath === oldPath) {
                        setActiveFilePath(newPath);
                      }
                    }}
                    darkMode={true}
                  />
                </div>
              )}
              {sidebarTab === 'templates' && (
                <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">
                    Quick Start
                  </p>
                  <div className="space-y-1.5 mb-4">
                    {PRESET_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.name}
                        onClick={() => {
                          setPrompt(tpl.prompt);
                          setSidebarTab('chat');
                        }}
                        className="w-full text-left px-3 py-2.5 text-xs text-gray-400 bg-white/[0.03] hover:bg-violet-500/10 hover:text-violet-300 rounded-lg border border-white/[0.06] hover:border-violet-500/20 transition-all flex justify-between items-center group"
                      >
                        <span>{tpl.name}</span>
                        <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setIsTemplatesPanelOpen(true)}
                    className="w-full py-2 text-xs text-violet-400 hover:text-violet-300 border border-violet-500/20 hover:border-violet-500/40 rounded-lg transition-all flex items-center justify-center gap-2"
                  >
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    Browse All Templates
                  </button>
                </div>
              )}
              {sidebarTab === 'history' && (
                <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
                  {isLoadingHistory ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : history.length > 0 ? (
                    <div className="space-y-1.5">
                      {history.map((app) => (
                        <button
                          key={app.id}
                          onClick={() => setCurrentApp(app)}
                          className={`w-full text-left px-3 py-2.5 text-xs rounded-lg transition-all border ${currentApp?.id === app.id ? 'bg-violet-500/15 border-violet-500/30 text-violet-300' : 'bg-white/[0.02] text-gray-400 border-white/[0.06] hover:border-violet-500/20 hover:bg-violet-500/5'}`}
                        >
                          <div className="font-semibold mb-0.5 truncate">
                            {app.name}
                          </div>
                          <div className="text-[10px] opacity-50">
                            {new Date(app.timestamp).toLocaleString()}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500 text-xs">
                      <Clock className="w-8 h-8 mx-auto mb-3 opacity-30" />
                      <p>No history yet</p>
                    </div>
                  )}
                </div>
              )}
              {sidebarTab === 'build' && (
                <div className="flex-1 overflow-hidden">
                  <BuildPanel projectId={currentApp?.id || 'default'} />
                </div>
              )}
              {sidebarTab === 'assets' && (
                <div className="flex-1 overflow-hidden">
                  <AssetBrowser
                    projectId={currentApp?.id || 'default'}
                    onInsertUrl={(url) => {
                      if (activeFilePath) {
                        const file = editorBridge.getFile(activeFilePath);
                        const current = file?.content || '';
                        editorBridge.updateFile(
                          activeFilePath,
                          current + `\n/* Asset: ${url} */\n`
                        );
                      }
                    }}
                  />
                </div>
              )}
              {sidebarTab === 'database' && (
                <div className="flex-1 overflow-hidden">
                  <DatabasePanel projectId={currentApp?.id || 'default'} />
                </div>
              )}
              {sidebarTab === 'monitor' && (
                <div className="flex-1 overflow-hidden">
                  <MonitoringDashboard
                    projectId={currentApp?.id || 'default'}
                  />
                </div>
              )}
              {sidebarTab === 'agent' && (
                <div className="flex-1 overflow-hidden">
                  <AgentPanel projectId={currentApp?.id || 'default'} />
                </div>
              )}
              {sidebarTab === 'video' && (
                <div className="flex-1 overflow-hidden">
                  <VideoEditorPanel />
                </div>
              )}
            </div>

            {/* Panel Footer */}
            <div className="px-3 py-2 border-t border-white/[0.06] text-center shrink-0">
              <span className="text-[9px] text-gray-600">
                GenCraft &middot; Powered by One Last AI
              </span>
            </div>
          </div>
        </aside>

        {/* ============================================================ */}
        {/* CENTER — Full-screen Preview / Code Area */}
        {/* ============================================================ */}
        <main
          className="flex-1 relative overflow-hidden bg-[#0a0a0a] min-w-0"
          onClick={() => {
            if (leftToolbarOpen) setLeftToolbarOpen(false);
            if (rightToolbarOpen) setRightToolbarOpen(false);
          }}
        >
          {genState.isGenerating && (
            <div className="absolute inset-0 z-40 bg-[#0a0a0a]/80 backdrop-blur-md flex flex-col items-center justify-center">
              <div className="w-14 h-14 border-[3px] border-violet-900/30 border-t-violet-400 rounded-full animate-spin mb-6" />
              <p className="text-base font-semibold text-gray-200">
                {genState.progressMessage}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Refining UI components and logic...
              </p>
            </div>
          )}
          <div className="h-full">
            {editorMode === 'edit' &&
            (viewMode === 'code' || viewMode === 'split') ? (
              <div className="h-full flex">
                {viewMode === 'split' && (
                  <div className="w-1/2 border-r border-white/[0.06]">
                    <SandpackPreview
                      code={currentApp?.code || ''}
                      language={
                        ['react', 'nextjs'].includes(currentLanguage)
                          ? 'react'
                          : 'html'
                      }
                      viewMode="desktop"
                      onViewModeChange={setViewMode}
                      onCodeChange={(newCode) => {
                        if (currentApp) {
                          const updatedApp = { ...currentApp, code: newCode };
                          setCurrentApp(updatedApp);
                          saveApp(updatedApp, false);
                        }
                      }}
                    />
                  </div>
                )}
                <div className={viewMode === 'split' ? 'w-1/2' : 'w-full'}>
                  <CodeEditor
                    filePath={activeFilePath || '/index.html'}
                    darkMode={true}
                    onSave={(content) => {
                      if (activeFilePath) {
                        editorBridge.updateFile(activeFilePath, content);
                        const newCode = editorBridge.toCode();
                        if (currentApp) {
                          const updatedApp = { ...currentApp, code: newCode };
                          setCurrentApp(updatedApp);
                          saveApp(updatedApp, false);
                        }
                      }
                    }}
                    onChange={() => {}}
                  />
                </div>
              </div>
            ) : (
              <SandpackPreview
                code={currentApp?.code || ''}
                language={
                  ['react', 'nextjs'].includes(currentLanguage)
                    ? 'react'
                    : 'html'
                }
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onCodeChange={(newCode) => {
                  if (currentApp) {
                    const updatedApp = { ...currentApp, code: newCode };
                    setCurrentApp(updatedApp);
                    saveApp(updatedApp, false);
                  }
                }}
              />
            )}
          </div>
        </main>
      </div>

      {/* Error Toast */}
      {genState.error && (
        <div className="fixed bottom-6 right-6 z-[100] max-w-sm p-4 bg-[#1a1a1a] border border-red-500/20 rounded-xl shadow-2xl flex gap-3 items-start">
          <div className="p-2 bg-red-500/10 text-red-400 rounded-lg shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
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
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-gray-200">Error</h4>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              {genState.error}
            </p>
            <button
              onClick={() => setGenState({ ...genState, error: null })}
              className="text-xs font-semibold text-red-400 hover:text-red-300 mt-2 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Subscription Required Modal */}
      {showPricingPaywall && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="max-w-sm w-full bg-[#111] border border-white/[0.08] rounded-2xl p-8 shadow-2xl text-center">
            <div className="w-14 h-14 mx-auto mb-5 bg-gradient-to-br from-violet-500/20 to-cyan-500/20 rounded-2xl flex items-center justify-center border border-violet-500/20">
              <CreditCard className="w-7 h-7 text-violet-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Subscription Required</h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              You need an active GenCraft plan to use AI features. Choose a plan to get started.
            </p>
            <a
              href="https://onelastai.co/overview/pricing"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white font-semibold text-sm hover:from-violet-400 hover:to-cyan-400 transition-all shadow-lg shadow-violet-500/20"
            >
              View Plans
            </a>
            <button
              onClick={() => setShowPricingPaywall(false)}
              className="mt-3 text-gray-500 text-xs hover:text-gray-300 transition-colors"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}

      {/* Templates Panel */}
      <TemplatesPanel
        isOpen={isTemplatesPanelOpen}
        onClose={() => setIsTemplatesPanelOpen(false)}
        onUseTemplate={handleUseTemplate}
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
      />

      {showVoiceInput && (
        <VoiceInput
          onTranscript={(transcript) => {
            setPrompt(transcript);
            setShowVoiceInput(false);
          }}
          onClose={() => setShowVoiceInput(false)}
        />
      )}

      {showImageToCode && (
        <ImageToCode
          onGenerate={async (code) => {
            const newApp: GeneratedApp = {
              id: Date.now().toString(),
              name: 'From Image',
              code,
              prompt: 'Generated from image upload',
              timestamp: Date.now(),
              history: [
                {
                  role: 'model',
                  text: 'Generated from uploaded image',
                  timestamp: Date.now(),
                },
              ],
              language: currentLanguage,
              provider: selectedModel.provider,
              modelId: selectedModel.id,
            };
            setCurrentApp(newApp);
            saveApp(newApp, true);
            setShowImageToCode(false);
          }}
          onClose={() => setShowImageToCode(false)}
          outputType={
            ['react', 'nextjs'].includes(currentLanguage) ? 'react' : 'html'
          }
        />
      )}

      {showDeployPanel && (
        <DeployPanel
          projectName={currentApp?.name || 'Untitled Project'}
          files={useEditorStore.getState().files}
          onClose={() => setShowDeployPanel(false)}
          onDeployComplete={handleDeployComplete}
          onFixBuildError={handleFixBuildError}
        />
      )}

      {/* Analytics Drawer */}
      <AnalyticsDrawer
        isOpen={showAnalytics}
        onClose={() => setShowAnalytics(false)}
        userId={authUser?.id}
        sessionStartTime={sessionStartTimeRef.current}
        chatMessages={currentApp?.history || []}
        projectId={currentApp?.id}
      />
    </div>
  );
};

export default App;
