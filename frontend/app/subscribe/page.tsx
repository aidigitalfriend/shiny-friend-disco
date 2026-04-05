'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

function SubscriptionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state } = useAuth();
  const agentName = searchParams.get('agent') || 'AI Agent';
  const agentSlug = searchParams.get('slug') || 'agent';
  const intent = searchParams.get('intent'); // Check for cancel intent
  const cancelled = searchParams.get('cancelled'); // Stripe checkout cancelled
  const [checking, setChecking] = useState(true);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    cancelled === 'true' ? 'Payment was cancelled. You can try again when ready.' : null
  );
  const [activeSubscription, setActiveSubscription] = useState<any>(null); // ✅ Track active subscription
  const [cancelling, setCancelling] = useState(false); // ✅ Track cancel operation

  // Check authentication and subscription status on mount
  useEffect(() => {
    const checkAccessAndRedirect = async () => {
      // First check if user is authenticated
      if (!state.isAuthenticated || !state.user) {
        const currentUrl = `/subscribe?agent=${encodeURIComponent(
          agentName
        )}&slug=${agentSlug}`;
        router.push(`/auth/login?redirect=${encodeURIComponent(currentUrl)}`);
        return;
      }

      // Check if user already has subscription for this agent
      try {
        const user = state.user;
        if (user) {
          const response = await fetch('/api/subscriptions/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: user.id,
              email: user.email,
              agentId: agentSlug,
            }),
          });

          const data = await response.json();

          // Check for either hasAccess or hasActiveSubscription (backend response)
          if (
            (data.hasAccess || data.hasActiveSubscription) &&
            data.subscription
          ) {
            // ✅ Store active subscription data instead of redirecting
            // Calculate days remaining if not provided
            const subscription = data.subscription;
            if (!subscription.daysUntilRenewal && subscription.expiryDate) {
              const expiry = new Date(subscription.expiryDate);
              const now = new Date();
              subscription.daysUntilRenewal = Math.max(
                0,
                Math.ceil(
                  (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                )
              );
            }
            setActiveSubscription(subscription);

            // If intent is cancel, auto-trigger the cancel confirmation
            if (intent === 'cancel') {
              // Small delay to ensure state is updated
              setTimeout(() => {
                const cancelButton = document.querySelector(
                  '[data-cancel-button]'
                ) as HTMLButtonElement;
                if (cancelButton) {
                  cancelButton.click();
                }
              }, 500);
            }
          }
        }
      } catch (error) {
        console.error('Error checking subscription:', error);
      }

      setChecking(false);
    };

    checkAccessAndRedirect();
  }, [agentName, agentSlug, router, state.isAuthenticated, state.user, intent]);

  // ✅ Handle subscription cancellation
  const handleCancelSubscription = async () => {
    if (!state.user || !activeSubscription) return;

    if (
      !confirm(
        `Are you sure you want to cancel your ${activeSubscription.plan} subscription to ${agentName}? You will lose access immediately.`
      )
    ) {
      return;
    }

    setCancelling(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          userId: state.user.id,
          agentId: agentSlug,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to cancel subscription');
      }

      // Successfully cancelled
      setActiveSubscription(null);
      alert(
        'Access cancelled successfully. You can purchase again anytime to continue using this agent.'
      );

      // If came from agent management with cancel intent, redirect back
      if (intent === 'cancel') {
        router.push('/dashboard/agent-management');
      }
    } catch (error) {
      console.error('Cancel subscription error:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to cancel access. Please try again.'
      );
    } finally {
      setCancelling(false);
    }
  };

  // Show loading state while checking
  if (checking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-neural-600">Checking access status...</p>
        </div>
      </div>
    );
  }

  const subscriptionPlans = [
    {
      type: 'Daily',
      price: '$1',
      originalPrice: null,
      period: 'per day',
      features: [
        'Full access to ' + agentName,
        'Unlimited conversations',
        'Real-time responses',
        'No auto-renewal',
      ],
      recommended: false,
      billingCycle: 'daily',
    },
    {
      type: 'Weekly',
      price: '$5',
      originalPrice: '$10',
      period: 'per week',
      features: [
        'Full access to ' + agentName,
        'Unlimited conversations',
        'Real-time responses',
        'No auto-renewal',
        'Save 29% vs daily',
      ],
      recommended: true,
      billingCycle: 'weekly',
    },
    {
      type: 'Monthly',
      price: '$15',
      originalPrice: '$30',
      period: 'per month',
      features: [
        'Full access to ' + agentName,
        'Unlimited conversations',
        'Real-time responses',
        'No auto-renewal',
        'Save 39% vs daily',
        'Best value',
      ],
      recommended: false,
      billingCycle: 'monthly',
    },
    {
      type: 'Yearly',
      price: '$150',
      originalPrice: '$300',
      period: 'per year',
      features: [
        'Full access to ' + agentName,
        'Unlimited conversations',
        'Real-time responses',
        'No auto-renewal',
        'Save 17% vs monthly',
        'Best long-term value',
      ],
      recommended: false,
      billingCycle: 'yearly',
    },
  ];

  const handleSubscribe = async (plan: any) => {
    setErrorMessage(null);

    if (!state.isAuthenticated || !state.user) {
      const currentUrl = `/subscribe?agent=${encodeURIComponent(
        agentName
      )}&slug=${agentSlug}`;
      router.push(`/auth/login?redirect=${encodeURIComponent(currentUrl)}`);
      return;
    }

    // ✅ Prevent double-click / multiple simultaneous purchases
    if (processingPlan) {
      return; // Already processing another plan
    }

    setProcessingPlan(plan.billingCycle);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agentSlug,
          agentName,
          plan: plan.billingCycle,
          userId: state.user.id,
          userEmail: state.user.email,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.url) {
        // Check if user already has subscription
        if (data.alreadySubscribed && data.existingSubscription) {
          const expiryDate = new Date(
            data.existingSubscription.expiryDate
          ).toLocaleDateString();
          throw new Error(
            `You already have an active ${data.existingSubscription.plan} subscription. ` +
              `It expires on ${expiryDate} (${
                data.existingSubscription.daysUntilRenewal || 0
              } days remaining).`
          );
        }
        throw new Error(data.error || 'Failed to start checkout session');
      }

      window.location.href = data.url;
    } catch (error) {
      console.error('Stripe checkout error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to start checkout. Please try again.';
      setErrorMessage(message);
      setProcessingPlan(null); // ✅ Reset on error
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-300 dark:bg-white/20 rounded-2xl mb-6">
            <span className="text-4xl">🤖</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white mb-6">
            {agentName}
          </h1>
          <p className="text-xl text-slate-900 dark:text-white/90 mb-8">
            {activeSubscription
              ? `Manage your access to ${agentName}`
              : `Choose a one-time purchase plan for access to ${agentName}`}
          </p>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Notice Banner */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-neural-100">
            <p className="text-neural-600 font-medium text-center">
              ⚠️ One agent per purchase. You can purchase access to multiple
              agents, but each requires a separate purchase. No auto-renewal.
            </p>
          </div>
        </div>

        {/* Error Message */}
        {errorMessage && (
          <div className="max-w-3xl mx-auto mb-8 bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-center shadow-sm">
            {errorMessage}
          </div>
        )}

        {/* ✅ Active Subscription Info */}
        {activeSubscription && (
          <div className="max-w-3xl mx-auto mb-16">
            <div className="bg-white border border-neural-100 rounded-2xl p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-green-600 mb-2">
                    ✅ Active Access
                  </h3>
                  <p className="text-neural-600">
                    You have full access to {agentName}
                  </p>
                </div>
                <div className="text-6xl">🎉</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-brand-50 rounded-xl p-4 border border-neural-100">
                  <p className="text-neural-500 text-sm mb-1">Plan</p>
                  <p className="text-xl font-bold text-neural-800 capitalize">
                    {activeSubscription.plan}
                  </p>
                </div>
                <div className="bg-brand-50 rounded-xl p-4 border border-neural-100">
                  <p className="text-neural-500 text-sm mb-1">Expires On</p>
                  <p className="text-xl font-bold text-neural-800">
                    {new Date(
                      activeSubscription.expiryDate
                    ).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-brand-50 rounded-xl p-4 border border-neural-100">
                  <p className="text-neural-500 text-sm mb-1">Days Remaining</p>
                  <p className="text-xl font-bold text-neural-800">
                    {activeSubscription.daysUntilRenewal || 0}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href={agentSlug === 'gencraft-pro' ? 'https://studio.onelastai.co/' : `https://chat.onelastai.co/agents/${agentSlug}`}
                  className="flex-1 text-center py-3 px-6 bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-700 text-slate-900 dark:text-white font-semibold rounded-xl shadow-sm transition-all"
                >
                  🚀 Start Chatting
                </Link>
                <button
                  onClick={handleCancelSubscription}
                  disabled={cancelling}
                  data-cancel-button
                  className="flex-1 py-3 px-6 bg-red-50 border border-red-200 text-red-600 font-semibold rounded-xl hover:bg-red-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cancelling ? '⏳ Cancelling...' : '❌ Cancel Access'}
                </button>
              </div>

              <p className="text-neural-500 text-sm mt-4 text-center">
                💡 After expiration or cancellation, you can purchase a new plan
                anytime
              </p>
            </div>
          </div>
        )}

        {/* ✅ Pricing Plans (only show if no active subscription) */}
        {!activeSubscription && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto mb-16">
            {subscriptionPlans.map((plan, index) => (
              <div
                key={index}
                className={`bg-white rounded-2xl p-8 relative shadow-sm border-2 transition-all duration-300 ${
                  plan.recommended
                    ? 'border-brand-500 transform scale-105 shadow-lg'
                    : 'border-neural-100 hover:border-brand-300 hover:shadow-lg'
                }`}
              >
                {plan.originalPrice && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-emerald-500 to-green-600 text-slate-900 dark:text-white px-4 py-1 rounded-full text-sm font-bold shadow-sm animate-pulse">
                      🎁 50% OFF
                    </span>
                  </div>
                )}
                {plan.recommended && !plan.originalPrice && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white px-4 py-1 rounded-full text-sm font-bold shadow-sm">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-neural-800 mb-2">
                    {plan.type}
                  </h3>
                  {plan.originalPrice && (
                    <div className="mb-1">
                      <span className="text-lg text-neural-400 line-through">{plan.originalPrice}</span>
                    </div>
                  )}
                  <div className="mb-4">
                    <span className="text-4xl font-bold text-brand-600">
                      {plan.price}
                    </span>
                    <span className="text-neural-500 ml-2">{plan.period}</span>
                  </div>
                  {plan.originalPrice && (
                    <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">
                      50% OFF — Limited Time
                    </span>
                  )}
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <li
                      key={featureIndex}
                      className="flex items-center text-sm text-neural-600"
                    >
                      <span className="text-green-500 mr-3">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan)}
                  disabled={processingPlan !== null}
                  className={`w-full py-3 px-6 rounded-xl font-semibold transition-all ${
                    plan.recommended
                      ? 'bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-700 text-slate-900 dark:text-white shadow-sm'
                      : 'bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-700 hover:to-accent-700 text-slate-900 dark:text-white'
                  } ${
                    processingPlan !== null
                      ? 'opacity-50 cursor-not-allowed'
                      : ''
                  }`}
                >
                  {processingPlan === plan.billingCycle
                    ? '⏳ Processing...'
                    : processingPlan
                      ? 'Processing...'
                      : `Purchase ${plan.type} Access`}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Important Notes */}
        <div className="bg-white rounded-2xl p-8 max-w-4xl mx-auto mb-8 shadow-sm border border-neural-100">
          <h2 className="text-2xl font-bold mb-6 text-center text-neural-800">
            Important Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-brand-50 rounded-xl border border-neural-100">
              <h3 className="font-bold text-brand-600 mb-3">
                🔒 Individual Purchases
              </h3>
              <p className="text-sm text-neural-600">
                Each agent requires its own purchase. You can buy access to
                multiple agents individually, but each purchase is separate. No
                auto-renewal.
              </p>
            </div>
            <div className="p-4 bg-brand-50 rounded-xl border border-neural-100">
              <h3 className="font-bold text-brand-600 mb-3">
                💳 Unified Pricing
              </h3>
              <p className="text-sm text-neural-600">
                All agents use the same simple pricing: <span className="line-through text-neural-400">$10</span> $5/week,
                <span className="line-through text-neural-400"> $30</span> $15/month,
                or <span className="line-through text-neural-400">$300</span> $150/year.
                🎁 50% OFF Welcome Gift! Each purchase is one-time with no recurring charges.
              </p>
            </div>
            <div className="p-4 bg-brand-50 rounded-xl border border-neural-100">
              <h3 className="font-bold text-brand-600 mb-3">
                🔄 Easy Cancellation
              </h3>
              <p className="text-sm text-neural-600">
                Cancel your access anytime. Since there's no auto-renewal,
                you're never charged again. Access expires naturally at the end
                of your chosen period.
              </p>
            </div>
            <div className="p-4 bg-brand-50 rounded-xl border border-neural-100">
              <h3 className="font-bold text-brand-600 mb-3">
                ⚡ Instant Access
              </h3>
              <p className="text-sm text-neural-600">
                Once you purchase, you'll have immediate access to unlimited
                conversations with {agentName} for your chosen period.
              </p>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="text-center">
          <Link
            href="https://onelastai.co/agents"
            className="text-brand-600 hover:text-brand-700 font-medium transition-colors"
          >
            ← Back to All Agents
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <SubscriptionContent />
    </Suspense>
  );
}
