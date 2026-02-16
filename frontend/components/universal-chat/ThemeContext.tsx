'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';

export type ChatTheme = 'default' | 'neural';

interface ThemeContextType {
  theme: ChatTheme;
  setTheme: (theme: ChatTheme) => void;
  toggleTheme: () => ChatTheme;
  isNeural: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  agentId: string;
}

export function ThemeProvider({ children, agentId }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ChatTheme>('default');

  // Load theme from localStorage on mount, then from DB
  const themeLoadedRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Instant load from localStorage
    const savedTheme = localStorage.getItem(
      `chat-theme-${agentId}`
    ) as ChatTheme;
    if (savedTheme) {
      setThemeState(savedTheme);
    } else {
      setThemeState('default');
    }

    // Load from DB (overrides localStorage if available)
    if (!themeLoadedRef.current) {
      themeLoadedRef.current = true;
      (async () => {
        try {
          const res = await fetch('/api/user/preferences', { credentials: 'include' });
          if (res.ok) {
            const json = await res.json();
            if (json.success && json.data?.agentThemes?.[agentId]) {
              const dbTheme = json.data.agentThemes[agentId] as ChatTheme;
              setThemeState(dbTheme);
              try { localStorage.setItem(`chat-theme-${agentId}`, dbTheme); } catch {}
            }
          }
        } catch {
          // Fallback to localStorage (already loaded above)
        }
      })();
    }
  }, [agentId]);

  // Sync dark-theme class on <html> whenever theme changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'neural') {
      root.classList.add('dark-theme');
    } else {
      root.classList.remove('dark-theme');
    }
  }, [theme]);

  // Update theme and persist to localStorage + DB
  const setTheme = useCallback(
    (newTheme: ChatTheme) => {
      setThemeState(newTheme);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`chat-theme-${agentId}`, newTheme);
        // Save to DB (fire and forget)
        fetch(`/api/user/preferences/agent-theme/${encodeURIComponent(agentId)}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme: newTheme }),
        }).catch(() => {});
      }
    },
    [agentId]
  );

  // Toggle between themes
  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'default' ? 'neural' : 'default';
    setTheme(newTheme);
    return newTheme;
  }, [theme, setTheme]);

  const value = {
    theme,
    setTheme,
    toggleTheme,
    isNeural: theme === 'neural',
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

// Hook to use theme context
export function useChatTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    // Fallback for components not wrapped in provider (backward compatibility)
    return {
      theme: 'default' as ChatTheme,
      setTheme: () => {},
      toggleTheme: () => 'default' as ChatTheme,
      isNeural: false,
    };
  }
  return context;
}
