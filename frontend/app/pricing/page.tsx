'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import Link from 'next/link';
import {
  Sparkles,
  Check,
  Lock,
  Shield,
  Zap,
  ArrowRight,
  Crown,
  Paintbrush,
  Bot,
} from 'lucide-react';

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
    color: 'from-blue-500 to-cyan-500',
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
    color: 'from-brand-500 to-accent-500',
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
    color: 'from-emerald-500 to-green-500',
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
        setError(
          `You already have an active ${data.existingSubscription?.plan} plan.`
        );
        setLoading(null);
        return;
      }

      if (!data.success || !data.url) {
        setError(data.error || 'Failed to create checkout session');
        setLoading(null);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 mb-6">
            <Paintbrush className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            GenCraft Pro Pricing
          </h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto mb-6">
            Generate full-stack applications from natural language. Powered by
            cutting-edge AI models. Choose your plan and start building today.
          </p>

          {/* Agent Pricing Badge */}
          <Link
            href="/pricing/overview"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/30 rounded-full px-5 py-2.5 transition-all duration-300 group"
          >
            <Bot className="w-4 h-4" />
            <span className="text-sm font-medium">
              Looking for AI Agent subscriptions? View Agent Pricing
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Quick Stats */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-neural-100">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-brand-50 rounded-lg">
                <div className="text-2xl font-bold text-brand-600">3</div>
                <div className="text-xs text-neural-600">Flexible Plans</div>
              </div>
              <div className="text-center p-4 bg-accent-50 rounded-lg">
                <div className="text-2xl font-bold text-accent-600">
                  $10/mo
                </div>
                <div className="text-xs text-neural-600">Starting From</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">47%</div>
                <div className="text-xs text-neural-600">Max Savings</div>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="max-w-md mx-auto mb-8 bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto mb-16">
          {GENCRAFT_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative group bg-white rounded-2xl shadow-sm border transition-all duration-300 hover:shadow-lg ${
                plan.highlight
                  ? 'border-brand-300 shadow-md ring-2 ring-brand-100'
                  : 'border-neural-100 hover:border-brand-200'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span
                    className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-sm ${
                      plan.highlight
                        ? 'bg-gradient-to-r from-brand-500 to-accent-500 text-white'
                        : 'bg-gradient-to-r from-emerald-500 to-green-500 text-white'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
              )}

              <div className="p-6 lg:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${plan.color} flex items-center justify-center group-hover:scale-110 transition-transform`}
                  >
                    {plan.highlight ? (
                      <Crown className="w-5 h-5 text-white" />
                    ) : plan.id === 'yearly' ? (
                      <Sparkles className="w-5 h-5 text-white" />
                    ) : (
                      <Zap className="w-5 h-5 text-white" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-neural-800">
                      {plan.name}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-neural-500 mb-6">
                  {plan.description}
                </p>

                <div className="flex items-baseline gap-1 mb-8">
                  <span className="text-4xl lg:text-5xl font-extrabold text-neural-900">
                    ${plan.price}
                  </span>
                  <span className="text-neural-400 text-lg">{plan.period}</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          plan.highlight
                            ? 'bg-brand-100 text-brand-600'
                            : 'bg-green-100 text-green-600'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </div>
                      <span className="text-sm text-neural-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                {isSubscribed ? (
                  <div className="w-full py-3 rounded-xl bg-green-50 border border-green-200 text-center">
                    <span className="text-green-600 font-semibold text-sm flex items-center justify-center gap-2">
                      <Check className="w-4 h-4" />
                      Active Subscription
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={!!loading}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      plan.highlight
                        ? 'bg-gradient-to-r from-brand-500 to-accent-500 hover:from-brand-600 hover:to-accent-600 text-white shadow-lg shadow-brand-500/25'
                        : 'bg-neural-800 hover:bg-neural-900 text-white'
                    }`}
                  >
                    {loading === plan.id ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg
                          className="animate-spin h-4 w-4"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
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

        {/* Trust Badges */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-neural-100">
            <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-neural-500">
              <span className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-neural-100 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-neural-600" />
                </div>
                Secure payment via Stripe
              </span>
              <span className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-neural-100 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-neural-600" />
                </div>
                No auto-renewal
              </span>
              <span className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-neural-100 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-neural-600" />
                </div>
                Instant access
              </span>
            </div>
            <p className="text-center text-sm text-neural-400 mt-4">
              All plans are one-time purchases. No recurring charges. Access
              expires at the end of your plan period.
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="max-w-4xl mx-auto mt-16">
          <div className="bg-gradient-to-r from-brand-600 to-accent-500 rounded-2xl p-8 md:p-12 text-center text-white">
            <h2 className="text-3xl font-bold mb-4">
              Want AI Agent Subscriptions?
            </h2>
            <p className="text-lg opacity-90 mb-8">
              Explore pricing for all 18 AI agents with unique personalities,
              voice capabilities, and specialized skills.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/pricing/overview"
                className="btn-primary bg-white text-brand-600 hover:bg-neural-50 inline-flex items-center gap-2"
              >
                View Agent Pricing
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/agents"
                className="btn-primary border-2 border-white bg-transparent hover:bg-white hover:text-brand-600 inline-flex items-center gap-2"
              >
                Explore AI Agents
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
