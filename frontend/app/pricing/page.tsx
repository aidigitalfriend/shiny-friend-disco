'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import Link from 'next/link';

const GENCRAFT_PLANS = [
  {
    id: 'weekly',
    name: 'Weekly',
    price: 7,
    period: '/week',
    description: '7-day access to GenCraft Pro',
    features: [
      'AI-powered app generation',
      'Multiple AI models (Mistral, Anthropic)',
      'Live preview & editing',
      'Export & download projects',
      'Unlimited generations',
    ],
    highlight: false,
    badge: null,
  },
  {
    id: 'monthly',
    name: 'Monthly',
    price: 19,
    period: '/month',
    description: '30-day access to GenCraft Pro',
    features: [
      'Everything in Weekly',
      'Priority AI model access',
      'Advanced code generation',
      'Project history & versions',
      'Unlimited generations',
      'Save 32% vs weekly',
    ],
    highlight: true,
    badge: 'Most Popular',
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: 120,
    period: '/year',
    description: '365-day access to GenCraft Pro',
    features: [
      'Everything in Monthly',
      'Best value — $10/month',
      'Priority support',
      'Early access to new features',
      'Unlimited generations',
      'Save 47% vs weekly',
    ],
    highlight: false,
    badge: 'Best Value',
  },
];

export default function PricingPage() {
  const { state } = useAuth();
  const { hasActiveSubscription } = useSubscriptions();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSubscribed = hasActiveSubscription('gencraft-pro');

  const handleSubscribe = async (plan: string) => {
    if (!state.isAuthenticated || !state.user) {
      window.location.href = '/login?redirect=/pricing';
      return;
    }

    setLoading(plan);
    setError(null);

    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          agentId: 'gencraft-pro',
          agentName: 'GenCraft Pro',
          plan,
          userId: state.user.id,
          userEmail: state.user.email,
        }),
      });

      const data = await res.json();

      if (data.alreadySubscribed) {
        setError(`You already have an active ${data.existingSubscription?.plan} plan.`);
        setLoading(null);
        return;
      }

      if (!data.success || !data.url) {
        setError(data.error || 'Failed to create checkout session');
        setLoading(null);
        return;
      }

      window.location.href = data.url;
    } catch (err) {
      setError('Something went wrong. Please try again.');
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
      {/* Hero */}
      <section className="pt-20 pb-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-4 py-1.5 mb-6">
            <span className="text-purple-400 text-sm font-medium">✨ GenCraft Pro</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">
            Build Apps with{' '}
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              AI Power
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
            Generate full-stack applications from natural language. Powered by cutting-edge AI models.
            Choose your plan and start building today.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20 px-4">
        <div className="max-w-5xl mx-auto">
          {error && (
            <div className="max-w-md mx-auto mb-8 bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {GENCRAFT_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl border backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] ${
                  plan.highlight
                    ? 'bg-gradient-to-b from-purple-500/10 to-pink-500/5 border-purple-500/40 shadow-lg shadow-purple-500/10'
                    : 'bg-gray-800/40 border-gray-700/50 hover:border-gray-600/60'
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span
                      className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                        plan.highlight
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                          : 'bg-emerald-500/90 text-white'
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>
                )}

                <div className="p-6 lg:p-8">
                  <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
                  <p className="text-sm text-gray-400 mb-6">{plan.description}</p>

                  <div className="flex items-baseline gap-1 mb-8">
                    <span className="text-4xl lg:text-5xl font-extrabold text-white">${plan.price}</span>
                    <span className="text-gray-400 text-lg">{plan.period}</span>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <svg
                          className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                            plan.highlight ? 'text-purple-400' : 'text-emerald-400'
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-gray-300 text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {isSubscribed ? (
                    <div className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-center">
                      <span className="text-emerald-400 font-semibold text-sm">✓ Active Subscription</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={!!loading}
                      className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        plan.highlight
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/25'
                          : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                      }`}
                    >
                      {loading === plan.id ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Processing...
                        </span>
                      ) : (
                        `Get ${plan.name} Plan`
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer info */}
          <div className="mt-12 text-center space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Secure payment via Stripe
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                No auto-renewal
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Instant access
              </span>
            </div>
            <p className="text-sm text-gray-600">
              All plans are one-time purchases. No recurring charges. Access expires at the end of your plan period.
            </p>
            <Link
              href="/agents"
              className="inline-block text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              Looking for AI Agent subscriptions? →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}