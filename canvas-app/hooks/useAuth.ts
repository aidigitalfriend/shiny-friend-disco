/**
 * useAuth — Authentication + Plan management hook
 * Handles session verification, plan checks, and Stripe checkout
 */
import { useState, useEffect, useCallback } from 'react';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
}

export interface PlanInfo {
  id: string;
  plan: string;
  status: string;
  expiryDate: string;
  daysRemaining: number;
  isExpired: boolean;
}

interface UseAuthReturn {
  user: AuthUser | null;
  plan: PlanInfo | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasPlan: boolean;
  error: string | null;
  login: (redirect?: string) => void;
  signup: (redirect?: string) => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  checkPlan: () => Promise<void>;
  startCheckout: (planType: 'weekly' | 'monthly' | 'yearly') => Promise<void>;
  verifyPurchase: (sessionId: string) => Promise<boolean>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', {
        credentials: 'include',
      });
      if (!res.ok) { setUser(null); return; }
      const data = await res.json();
      if (data.success && data.user) {
        setUser({ id: data.user.id, email: data.user.email, name: data.user.name, avatar: data.user.avatar });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const checkPlan = useCallback(async () => {
    if (!user) { setPlan(null); return; }
    try {
      const res = await fetch(`/api/agent/subscriptions/user/${user.id}?status=active`, { credentials: 'include' });
      const data = await res.json();
      if (data.success && data.subscriptions) {
        const canvasSub = data.subscriptions.find((s: any) =>
          s.agentId === 'canvas-studio' || s.plan === 'weekly' || s.plan === 'monthly' || s.plan === 'yearly'
        );
        if (canvasSub) {
          const expiryDate = canvasSub.expiryDate ? new Date(canvasSub.expiryDate) : null;
          const daysRemaining = expiryDate ? Math.max(0, Math.ceil((expiryDate.getTime() - Date.now()) / 86400000)) : 999;
          setPlan({
            id: canvasSub.id,
            plan: canvasSub.plan || 'monthly',
            status: canvasSub.status || 'active',
            expiryDate: expiryDate?.toISOString() || '',
            daysRemaining,
            isExpired: expiryDate ? expiryDate.getTime() < Date.now() : false,
          });
        } else {
          setPlan(null);
        }
      } else {
        setPlan(null);
      }
    } catch {
      setPlan(null);
    }
  }, [user]);

  const login = useCallback((redirect = '/canvas-app') => {
    window.location.href = `/auth/login?redirect=${encodeURIComponent(redirect)}`;
  }, []);

  const signup = useCallback((redirect = '/canvas-app') => {
    window.location.href = `/auth/signup?redirect=${encodeURIComponent(redirect)}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } finally {
      setUser(null);
      setPlan(null);
    }
  }, []);

  const startCheckout = useCallback(async (planType: 'weekly' | 'monthly' | 'yearly') => {
    if (!user) { setError('Please sign in first'); return; }
    try {
      const res = await fetch('/api/agent/subscriptions/subscribe', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: 'canvas-studio',
          plan: planType,
          userId: user.id,
          email: user.email,
          successUrl: `${window.location.origin}/canvas-app/?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/canvas-app/`,
        }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setError(data.error || 'Checkout failed');
    } catch {
      setError('Failed to start checkout');
    }
  }, [user]);

  const verifyPurchase = useCallback(async (sessionId: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const res = await fetch('/api/agent/subscriptions/verify-session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, userId: user.id }),
      });
      const data = await res.json();
      if (data.success) { await checkPlan(); return true; }
      return false;
    } catch {
      return false;
    }
  }, [user, checkPlan]);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      await checkAuth();
      setIsLoading(false);
    })();
  }, [checkAuth]);

  useEffect(() => { if (user) checkPlan(); }, [user, checkPlan]);

  return {
    user,
    plan,
    isLoading,
    isAuthenticated: !!user,
    hasPlan: !!plan && !plan.isExpired,
    error,
    login,
    signup,
    logout,
    checkAuth,
    checkPlan,
    startCheckout,
    verifyPurchase,
  };
}
