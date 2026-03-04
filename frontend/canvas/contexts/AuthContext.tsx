/**
 * Canvas Build Auth Context
 *
 * Provides centralised auth state for the entire Canvas Build app.
 * Authentication works via httpOnly cookies:
 *   - `neural_link_session` — set by main site (onelastai.co) on `.onelastai.co`
 *   - `canvas_studio_session` — set by canvas-backend on `.onelastai.co`
 *   - `auth_token` — backup cookie set by canvas-backend
 *
 * On mount, calls `/api/auth/me` (with credentials: 'include') to verify
 * the session and fetch user info.  If the user is already signed in on
 * the main site, the cross-domain cookie is picked up automatically.
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { fetchWithCredentials } from '../fetchUtil';

// ── Types ───────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role?: string;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  /** Re-check session (e.g. after sign-in redirect) */
  refreshAuth: () => Promise<void>;
  /** Sign out and redirect to main site */
  logout: () => Promise<void>;
}

// ── Context ─────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Provider ────────────────────────────────────────────────────────────────

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const checkSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetchWithCredentials('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email,
            name: data.user.name || data.user.email?.split('@')[0] || 'User',
            avatar: data.user.avatar,
            role: data.user.role,
          });
          setIsAuthenticated(true);
          return;
        }
      }
      // Not authenticated
      setUser(null);
      setIsAuthenticated(false);
    } catch {
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetchWithCredentials('/api/auth/logout', { method: 'POST' });
    } catch {
      /* best-effort */
    }
    setUser(null);
    setIsAuthenticated(false);
    window.location.href = 'https://onelastai.co/';
  }, []);

  // Check session on first mount
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const value: AuthContextValue = {
    user,
    isAuthenticated,
    isLoading,
    refreshAuth: checkSession,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ── Hook ────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return ctx;
}

export default AuthContext;
