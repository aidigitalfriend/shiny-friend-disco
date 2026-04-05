'use client';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import {
  CheckCircle,
  ArrowRight,
  Sparkles,
  LayoutDashboard,
  MessageSquare,
  Headphones,
  Loader2,
  AlertTriangle,
  CreditCard,
  CalendarClock,
  Zap,
} from 'lucide-react';

interface SubscriptionData {
  success: boolean;
  hasAccess?: boolean;
  subscription?: any;
  error?: string;
  message?: string;
}

function SubscriptionSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [agentName, setAgentName] = useState('your AI agent');
  const [agentSlug, setAgentSlug] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<
    'loading' | 'success' | 'error'
  >('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [subscriptionData, setSubscriptionData] =
    useState<SubscriptionData | null>(null);

  useEffect(() => {
    const agent = searchParams.get('agent');
    const slug = searchParams.get('slug');
    const session = searchParams.get('session_id');

    if (agent) {
      setAgentName(agent);
    }
    if (slug) {
      setAgentSlug(slug);
    }
    if (session) {
      setSessionId(session);
    }

    // Start verification if we have a session ID
    if (session) {
      verifyStripeSession(session, slug || undefined);
    } else {
      // No session ID - this might be a direct access or error
      setVerificationStatus('error');
      setErrorMessage(
        'No session ID provided. Please complete the subscription process first.'
      );
    }
  }, [searchParams]);

  const verifyStripeSession = async (sessionId: string, slug?: string) => {
    try {
      console.log('🔍 Verifying Stripe session:', sessionId);

      // Set a timeout for the verification
      const timeout = setTimeout(() => {
        console.error('⏰ Verification timeout');
        setVerificationStatus('error');
        setErrorMessage(
          'Verification timed out. Please check your subscription status in the dashboard.'
        );
      }, 10000); // 10 second timeout

      // Verify the session with Stripe
      const response = await fetch('/api/stripe/verify-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId, slug }),
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error(
          '❌ Session verification failed:',
          response.status,
          errorData
        );

        if (response.status === 404) {
          setErrorMessage(
            'Session not found. This might be an expired or invalid link.'
          );
        } else if (response.status === 400) {
          setErrorMessage(
            errorData.error || 'Invalid session. Please try subscribing again.'
          );
        } else {
          setErrorMessage(
            'Failed to verify subscription. Please contact support.'
          );
        }
        setVerificationStatus('error');
        return;
      }

      const data = await response.json();
      console.log('✅ Session verification successful:', data);

      setSubscriptionData(data);
      setVerificationStatus('success');
    } catch (error) {
      console.error('❌ Verification error:', error);
      setVerificationStatus('error');
      setErrorMessage(
        'Network error during verification. Please check your connection and try again.'
      );
    }
  };

  const handleAgentRedirect = () => {
    if (agentSlug) {
      if (agentSlug === 'gencraft-pro') {
        window.location.href = 'https://studio.onelastai.co/';
      } else if (agentSlug === 'canvas') {
        window.location.href = 'https://build.onelastai.co/';
      } else {
        window.location.href = `https://chat.onelastai.co/agents/${agentSlug}?fresh=1`;
      }
    }
  };

  const isCanvasBuild = agentSlug === 'canvas' || agentSlug === 'canvas-build';
  const isGenCraftExperience = agentSlug === 'gencraft-pro';

  const dashboardHref = isCanvasBuild
    ? '/dashboard/canvas-app'
    : isGenCraftExperience
    ? '/dashboard/apps'
    : '/dashboard';

  // Loading state
  if (verificationStatus === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-brand-500/20">
            <Loader2 className="w-8 h-8 text-slate-900 dark:text-white animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-neural-800 mb-2">
            Verifying your subscription...
          </h2>
          <p className="text-neural-500">This may take a few moments</p>
        </div>
      </div>
    );
  }

  // Error state
  if (verificationStatus === 'error') {
    return (
      <div className="min-h-screen bg-gray-50">
        <section className="section-padding bg-gradient-to-r from-red-600 to-orange-600 text-slate-900 dark:text-white">
          <div className="container-custom text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-300 dark:bg-white/20 mb-6">
              <AlertTriangle className="w-8 h-8 text-slate-900 dark:text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Verification Failed
            </h1>
            <p className="text-xl opacity-90 max-w-2xl mx-auto">
              {errorMessage ||
                'We could not verify your subscription. Please try again or contact support.'}
            </p>
          </div>
        </section>

        <div className="container-custom section-padding">
          <div className="max-w-xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href={dashboardHref}
                className="flex-1 py-3 px-6 rounded-xl font-semibold text-slate-900 dark:text-white bg-gradient-to-r from-brand-600 to-accent-500 hover:from-brand-700 hover:to-accent-600 transition-all text-center shadow-lg shadow-brand-500/20"
              >
                Go to Dashboard
              </Link>
              <Link
                href="/support/contact-us"
                className="flex-1 py-3 px-6 rounded-xl font-semibold border-2 border-neural-200 text-neural-700 hover:border-brand-300 hover:text-brand-600 transition-all text-center"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-slate-300 dark:bg-white/20 mb-6 shadow-lg">
            <CheckCircle className="w-10 h-10 text-slate-900 dark:text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Subscription Confirmed!
          </h1>
          <p className="text-xl opacity-90 max-w-2xl mx-auto">
            You now have full access to{' '}
            <span className="font-bold text-slate-900 dark:text-white">{agentName}</span>
          </p>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Subscription Details Card */}
        {subscriptionData?.subscription && (
          <div className="max-w-2xl mx-auto mb-10">
            <div className="bg-white rounded-2xl shadow-sm border border-neural-100 p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-slate-900 dark:text-white" />
                </div>
                <h3 className="text-lg font-bold text-neural-800">
                  Subscription Details
                </h3>
                <span className="ml-auto px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full capitalize">
                  {subscriptionData.subscription.status}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-brand-50 rounded-xl">
                  <Zap className="w-5 h-5 text-brand-600 mx-auto mb-1" />
                  <div className="text-sm text-neural-500">Plan</div>
                  <div className="font-bold text-neural-800 capitalize">
                    {subscriptionData.subscription.plan}
                  </div>
                </div>
                <div className="text-center p-4 bg-accent-50 rounded-xl">
                  <CreditCard className="w-5 h-5 text-accent-600 mx-auto mb-1" />
                  <div className="text-sm text-neural-500">Price</div>
                  <div className="font-bold text-neural-800">
                    ${subscriptionData.subscription.price}
                  </div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <div className="text-sm text-neural-500">Status</div>
                  <div className="font-bold text-green-600 capitalize">
                    {subscriptionData.subscription.status}
                  </div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-xl">
                  <CalendarClock className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                  <div className="text-sm text-neural-500">Renews</div>
                  <div className="font-bold text-neural-800">
                    {subscriptionData.subscription.daysRemaining ||
                      subscriptionData.subscription.daysUntilRenewal ||
                      0}{' '}
                    days
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* What's Next Card */}
        <div className="max-w-2xl mx-auto mb-10">
          <div className="bg-white rounded-2xl shadow-sm border border-neural-100 p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-neural-800">
                What&apos;s next?
              </h2>
            </div>

            {isCanvasBuild ? (
              <div className="space-y-4">
                {[
                  {
                    icon: Zap,
                    text: 'Start building AI-powered apps instantly with Canvas Build',
                    color: 'from-orange-500 to-red-500',
                  },
                  {
                    icon: MessageSquare,
                    text: 'Use the AI-powered visual canvas builder',
                    color: 'from-blue-500 to-cyan-500',
                  },
                  {
                    icon: LayoutDashboard,
                    text: 'Manage your builds and projects from the Canvas dashboard',
                    color: 'from-purple-500 to-pink-500',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-brand-50 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center shrink-0`}
                    >
                      <item.icon className="w-5 h-5 text-slate-900 dark:text-white" />
                    </div>
                    <span className="text-neural-700 font-medium">
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {[
                  {
                    icon: MessageSquare,
                    text: 'Enjoy unlimited conversations with your subscribed agent',
                    color: 'from-blue-500 to-cyan-500',
                  },
                  {
                    icon: LayoutDashboard,
                    text: 'Manage billing or cancel anytime from your dashboard',
                    color: 'from-purple-500 to-pink-500',
                  },
                  {
                    icon: Headphones,
                    text: 'Need help? Visit the support center for quick assistance',
                    color: 'from-orange-500 to-red-500',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-brand-50 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center shrink-0`}
                    >
                      <item.icon className="w-5 h-5 text-slate-900 dark:text-white" />
                    </div>
                    <span className="text-neural-700 font-medium">
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="max-w-2xl mx-auto">
          <div className="bg-gradient-to-r from-brand-600 to-accent-500 rounded-2xl p-8 text-center text-slate-900 dark:text-white">
            <h2 className="text-2xl font-bold mb-2">Ready to get started?</h2>
            <p className="opacity-90 mb-6">
              Jump right in and start using your subscription.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href={dashboardHref}
                className="inline-flex items-center justify-center gap-2 py-3 px-8 rounded-xl font-semibold bg-white text-brand-600 hover:bg-neural-50 transition-all shadow-lg"
              >
                <LayoutDashboard className="w-5 h-5" />
                Go to Dashboard
              </Link>
              {isCanvasBuild ? (
                <a
                  href="https://build.onelastai.co/"
                  className="inline-flex items-center justify-center gap-2 py-3 px-8 rounded-xl font-semibold border-2 border-white bg-transparent hover:bg-white hover:text-brand-600 transition-all"
                >
                  <Sparkles className="w-5 h-5" />
                  Open Canvas Build
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : isGenCraftExperience ? (
                <a
                  href="https://studio.onelastai.co/"
                  className="inline-flex items-center justify-center gap-2 py-3 px-8 rounded-xl font-semibold border-2 border-white bg-transparent hover:bg-white hover:text-brand-600 transition-all"
                >
                  <Sparkles className="w-5 h-5" />
                  Open GenCraft Pro
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <button
                  onClick={handleAgentRedirect}
                  disabled={!agentSlug}
                  className={`inline-flex items-center justify-center gap-2 py-3 px-8 rounded-xl font-semibold border-2 border-white bg-transparent hover:bg-white hover:text-brand-600 transition-all ${
                    agentSlug ? '' : 'opacity-60 cursor-not-allowed'
                  }`}
                >
                  <MessageSquare className="w-5 h-5" />
                  Open Agent Chat
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {!agentSlug && (
          <p className="text-center text-sm text-neural-500 mt-6">
            We couldn&apos;t detect which agent you subscribed to. Please return
            to the dashboard to continue.
          </p>
        )}
      </div>
    </div>
  );
}

export default function SubscriptionSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-brand-500/20">
              <Loader2 className="w-8 h-8 text-slate-900 dark:text-white animate-spin" />
            </div>
            <h2 className="text-xl font-bold text-neural-800 mb-2">
              Loading subscription details...
            </h2>
            <p className="text-neural-500">Please wait</p>
          </div>
        </div>
      }
    >
      <SubscriptionSuccessContent />
    </Suspense>
  );
}
