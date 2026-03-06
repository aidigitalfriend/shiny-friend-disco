import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchWithCredentials } from '../fetchUtil';

export interface PlanInfo {
  plan: string;
  expiryDate: string | null;
  daysRemaining: number;
}

export function usePlan() {
  const { user, isAuthenticated } = useAuth();
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [isChecked, setIsChecked] = useState(false);

  const checkPlan = useCallback(async () => {
    if (!user) {
      setPlan(null);
      setIsChecked(true);
      return;
    }
    try {
      const res = await fetchWithCredentials(
        `/api/agent/subscriptions/check/${user.id}/canvas-build`
      );
      const data = await res.json();
      if (data.hasActiveSubscription && data.subscription) {
        setPlan({
          plan: data.subscription.plan || 'monthly',
          expiryDate: data.subscription.expiryDate || null,
          daysRemaining: data.subscription.daysRemaining ?? 0,
        });
      } else {
        setPlan(null);
      }
    } catch {
      setPlan(null);
    } finally {
      setIsChecked(true);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      checkPlan();
    } else {
      setPlan(null);
      setIsChecked(true);
    }
  }, [isAuthenticated, checkPlan]);

  const startCheckout = useCallback(
    async (planType: 'weekly' | 'monthly' | 'yearly') => {
      if (!user) {
        window.location.href = `https://onelastai.co/auth/login?redirect=${encodeURIComponent(window.location.href)}`;
        return;
      }
      try {
        const appName = 'AI Canvas Pro';
        const appSlug = 'canvas-build';
        const res = await fetchWithCredentials('/api/agent/subscriptions/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId: 'canvas-build',
            plan: planType,
            userId: user.id,
            email: user.email,
            successUrl: `https://onelastai.co/subscription-success?session_id={CHECKOUT_SESSION_ID}&agent=${encodeURIComponent(appName)}&slug=${appSlug}`,
            cancelUrl: `${window.location.origin}/`,
          }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
        }
      } catch {
        // Checkout failed silently
      }
    },
    [user]
  );

  return {
    plan,
    hasPlan: !!plan,
    isChecked,
    checkPlan,
    startCheckout,
  };
}
