'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';

export type GlobalTheme = 'light' | 'dark';

interface GlobalThemeContextType {
  theme: GlobalTheme;
  setTheme: (theme: GlobalTheme) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const GlobalThemeContext = createContext<GlobalThemeContextType | undefined>(
  undefined
);

const STORAGE_KEY = 'onelastai-global-theme';

export function GlobalThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<GlobalTheme>('light');
  const [mounted, setMounted] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'dark' || stored === 'light') {
        setThemeState(stored);
      }
    } catch {
      // localStorage not available (private browsing, etc.)
    }
  }, []);

  // Sync .dark-theme class on <html> whenever global theme changes
  useEffect(() => {
    if (!mounted || typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark-theme');
    } else {
      root.classList.remove('dark-theme');
    }
  }, [theme, mounted]);

  // Set theme and persist to localStorage
  const setTheme = useCallback((newTheme: GlobalTheme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem(STORAGE_KEY, newTheme);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Toggle between light and dark
  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }, [theme, setTheme]);

  const value: GlobalThemeContextType = {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
  };

  return (
    <GlobalThemeContext.Provider value={value}>
      {children}
    </GlobalThemeContext.Provider>
  );
}

// Hook to use global theme
export function useGlobalTheme() {
  const context = useContext(GlobalThemeContext);
  if (context === undefined) {
    // Fallback for components not wrapped in provider
    return {
      theme: 'light' as GlobalTheme,
      setTheme: () => {},
      toggleTheme: () => {},
      isDark: false,
    };
  }
  return context;
}
