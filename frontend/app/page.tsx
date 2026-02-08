'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import UniversalAgentChat from '@/components/UniversalAgentChat';
import { allAgents, getAgentConfig } from './agents/agent-registry';
import Link from 'next/link';
import { useState } from 'react';
import { Lock, Crown, Loader2, MessageCircle, Sparkles } from 'lucide-react';

export default function HomePage() {
  const { state: authState } = useAuth();
  const { subscriptions, loading: subsLoading } = useSubscriptions();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const isLoading = authState.isLoading || subsLoading;

  // Find user's active subscribed agents
  const activeSubscriptions = (subscriptions || []).filter(
    (sub: any) => sub.status === 'active' && new Date(sub.expiryDate) > new Date()
  );
  const subscribedAgentIds = activeSubscriptions.map((sub: any) => sub.agentId);

  // Pick which agent to show: user-selected > first subscribed > einstein default
  const agentId = selectedAgentId || subscribedAgentIds[0] || 'einstein';
  const agentConfig = getAgentConfig(agentId);

  // ─── Loading State ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neural-900 to-neural-800 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-brand-400 animate-spin mx-auto mb-4" />
          <p className="text-neural-300">Loading...</p>
        </div>
      </div>
    );
  }

  // ─── Not Logged In ─────────────────────────────────────────────────────────
  if (!authState.isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neural-900 via-neural-800 to-neural-900 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-neural-800/60 backdrop-blur-sm rounded-2xl p-8 border border-neural-700 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-brand-500 to-accent-500 rounded-full mb-5">
            <MessageCircle className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-xl font-bold text-white mb-2">Welcome to One Last AI</h1>
          <p className="text-neural-400 text-sm mb-6">
            Sign in to chat with our AI agents
          </p>

          <div className="flex flex-col gap-3">
            <Link
              href="/auth/login"
              className="w-full px-5 py-3 bg-gradient-to-r from-brand-500 to-accent-500 rounded-xl font-semibold text-white hover:shadow-lg hover:shadow-brand-500/30 transition-all text-sm"
            >
              Log In
            </Link>
            <Link
              href="/auth/signup"
              className="w-full px-5 py-3 border border-neural-600 rounded-xl font-medium text-neural-300 hover:bg-neural-700/50 transition-all text-sm"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Logged In, No Active Plan ─────────────────────────────────────────────
  if (subscribedAgentIds.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neural-900 via-neural-800 to-neural-900 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-neural-800/60 backdrop-blur-sm rounded-2xl p-8 border border-neural-700 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mb-5">
            <Crown className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-xl font-bold text-white mb-2">Get Started</h1>
          <p className="text-neural-400 text-sm mb-6">
            Choose an AI agent and subscribe to start chatting
          </p>

          <div className="flex flex-col gap-3">
            <Link
              href="/agents"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-xl font-semibold text-black hover:shadow-lg hover:shadow-yellow-500/30 transition-all text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Browse Agents &amp; Plans
            </Link>
            <Link
              href="/pricing/overview"
              className="w-full px-5 py-3 border border-neural-600 rounded-xl font-medium text-neural-300 hover:bg-neural-700/50 transition-all text-sm"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Logged In + Has Active Plan → Agent Chat ──────────────────────────────
  if (!agentConfig) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neural-900 to-neural-800 flex items-center justify-center">
        <p className="text-neural-400">Agent not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neural-900 to-neural-800">
      {/* Agent switcher — only if user has multiple subscriptions */}
      {subscribedAgentIds.length > 1 && (
        <div className="flex items-center gap-2 px-4 py-2 bg-neural-900/80 border-b border-neural-700/50 overflow-x-auto">
          {subscribedAgentIds.map((id: string) => {
            const a = allAgents.find((ag) => ag.id === id);
            if (!a) return null;
            const isActive = id === agentId;
            return (
              <button
                key={id}
                onClick={() => setSelectedAgentId(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40'
                    : 'text-neural-400 hover:text-neural-200 hover:bg-neural-700/50'
                }`}
              >
                <span>{a.icon}</span>
                <span>{a.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <UniversalAgentChat agent={agentConfig} />
    </div>
  );
}
