'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import Link from 'next/link';
import {
  Sparkles,
  Check,
  Shield,
  Zap,
  ArrowRight,
  Crown,
  Bot,
  Code2,
  Monitor,
  Layers,
  Cloud,
  Globe,
  Palette,
  Layout,
  Smartphone,
  MousePointerClick,
  Blocks,
  Rocket,
  ChevronDown,
  HelpCircle,
  Hammer,
  ExternalLink,
} from 'lucide-react';

const STUDIO_PLANS = [
  {
    id: 'weekly',
    name: 'Weekly',
    price: 10,
    originalPrice: 20,
    period: '/week',
    description: '7-day full access to Studio',
    savings: null,
    features: [
      'AI-powered canvas app builder',
      'Visual drag-and-drop editor',
      'Real-time live preview',
      'Component library (50+ templates)',
      'Responsive design tools',
      'One-click publish & deploy',
      'Custom domain support',
      'Export project source code',
      'Unlimited projects',
      'No auto-renewal',
    ],
    highlight: false,
    badge: '50% OFF',
    color: 'from-orange-500 to-red-500',
  },
  {
    id: 'monthly',
    name: 'Monthly',
    price: 30,
    originalPrice: 60,
    period: '/month',
    description: '30-day access — save 25% vs weekly',
    savings: 'Save 25% vs weekly',
    features: [
      'AI-powered canvas app builder',
      'Visual drag-and-drop editor',
      'Real-time live preview',
      'Component library (50+ templates)',
      'Responsive design tools',
      'One-click publish & deploy',
      'Custom domain support',
      'Export project source code',
      'Unlimited projects',
      'Priority build queue',
      'No auto-renewal',
    ],
    highlight: true,
    badge: '50% OFF · Most Popular',
    color: 'from-brand-500 to-accent-500',
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: 300,
    originalPrice: 600,
    period: '/year',
    description: '365-day access — just $25/month',
    savings: 'Save 42% vs weekly',
    features: [
      'AI-powered canvas app builder',
      'Visual drag-and-drop editor',
      'Real-time live preview',
      'Component library (50+ templates)',
      'Responsive design tools',
      'One-click publish & deploy',
      'Custom domain support',
      'Export project source code',
      'Unlimited projects',
      'Priority build queue',
      'Early access to new features',
      'No auto-renewal',
    ],
    highlight: false,
    badge: '50% OFF · Best Value',
    color: 'from-emerald-500 to-green-500',
  },
];

const STUDIO_CAPABILITIES = [
  {
    icon: Palette,
    title: 'AI Canvas Builder',
    description:
      'Describe your app idea in plain English and watch Studio generate a complete, functional web application with AI — layout, styling, components, and interactivity.',
  },
  {
    icon: Layout,
    title: 'Visual Drag-and-Drop Editor',
    description:
      'Build pages visually with a powerful canvas editor. Drag components, resize elements, adjust layouts — no coding required for rapid prototyping.',
  },
  {
    icon: Monitor,
    title: 'Real-Time Live Preview',
    description:
      'See every change reflected instantly in a live preview panel. Switch between desktop, tablet, and mobile views to perfect your responsive design.',
  },
  {
    icon: Blocks,
    title: '50+ Component Templates',
    description:
      'Start with pre-built templates: landing pages, dashboards, e-commerce stores, portfolios, admin panels, blogs, and more — fully customizable.',
  },
  {
    icon: Code2,
    title: 'Full Source Code Access',
    description:
      'Every project generates clean, production-ready source code (React, HTML/CSS, Tailwind). Export and download the full codebase at any time.',
  },
  {
    icon: Smartphone,
    title: 'Responsive Design Tools',
    description:
      'Built-in responsive breakpoints ensure your apps look perfect on every screen size. Preview and fine-tune layouts for mobile, tablet, and desktop.',
  },
  {
    icon: Rocket,
    title: 'One-Click Publish & Deploy',
    description:
      'Instantly publish your app to a live URL on build.onelastai.co or connect a custom domain. Zero DevOps knowledge required.',
  },
  {
    icon: Globe,
    title: 'Custom Domain Support',
    description:
      'Connect your own domain to any published project. Full HTTPS with automatic SSL certificates — look professional from day one.',
  },
  {
    icon: MousePointerClick,
    title: 'Interactive Components',
    description:
      'Add forms, modals, navigation, carousels, accordions, tabs, charts, and more — all interactive and ready to use out of the box.',
  },
  {
    icon: Layers,
    title: 'Multi-Page Projects',
    description:
      'Build complete multi-page websites with routing, navigation, and shared layouts. Perfect for landing sites, SaaS apps, and portfolios.',
  },
  {
    icon: Cloud,
    title: 'Cloud Project Storage',
    description:
      'All projects are saved securely in the cloud. Access your work from any device, any browser — everything auto-saves as you build.',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description:
      'All data encrypted in transit (TLS 1.3) and at rest. No auto-renewal billing — one-time purchase for your chosen period. Your code stays yours.',
  },
];

const STUDIO_FAQS = [
  {
    q: 'What is Studio (build.onelastai.co)?',
    a: 'Studio is our AI-powered visual web app builder. Describe what you want to build in plain English, and Studio generates a complete functional web app with layout, components, styling, and interactivity. You can also use the visual drag-and-drop editor to refine your project.',
  },
  {
    q: 'How is Studio different from GenCraft Pro?',
    a: 'GenCraft Pro is a code-first AI IDE for developers — you write prompts and get raw code. Studio is a visual-first builder for everyone — you describe your app and get a live, publishable website. Studio includes a canvas editor, one-click publish, custom domains, and component templates. Think of GenCraft Pro as "AI writes code for developers" and Studio as "AI builds apps for everyone."',
  },
  {
    q: 'What can I build with Studio?',
    a: 'Anything web-based: landing pages, portfolios, business websites, SaaS dashboards, admin panels, e-commerce storefronts, blogs, documentation sites, internal tools, event pages, and more. Studio generates production-ready apps you can publish instantly.',
  },
  {
    q: 'Can I export and download my project source code?',
    a: 'Yes! Every project generates clean React/HTML/CSS/Tailwind source code. You can export the full codebase, download it as a ZIP, and host it anywhere — Vercel, Netlify, your own server, etc.',
  },
  {
    q: 'Is there auto-renewal on Studio plans?',
    a: 'No. All Studio purchases are one-time. Your access expires at the end of your chosen period (7 days, 30 days, or 365 days) and you manually repurchase when you want to continue. No surprise charges.',
  },
  {
    q: 'Do my published apps stay live after my plan expires?',
    a: 'Yes, any apps you\'ve published to build.onelastai.co remain live even after your plan expires. You just won\'t be able to create new projects or edit existing ones until you renew.',
  },
  {
    q: 'How does the 50% OFF promotion work?',
    a: 'All plans currently include a 50% Welcome Gift discount. The prices shown ($10/week, $30/month, $300/year) are already the discounted prices — the original prices are $20, $60, and $600 respectively.',
  },
  {
    q: 'Can I use my own custom domain?',
    a: 'Yes! Connect any domain you own to your published Studio project. We provide automatic HTTPS/SSL certificates. Simply add a CNAME record pointing to our servers and your app will be live on your domain.',
  },
];

export default function StudioPricingPage() {
  const { state } = useAuth();
  const { hasActiveSubscription } = useSubscriptions();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const isSubscribed = hasActiveSubscription('canvas-build');

  const handleSubscribe = async (plan: string) => {
    if (!state.isAuthenticated || !state.user) {
      window.location.href = '/auth/login?redirect=/overview/studio';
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
          agentId: 'canvas-build',
          agentName: 'Studio — AI App Builder',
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
      <section className="section-padding bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 mb-6">
            <Hammer className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Studio — AI App Builder
          </h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto mb-4">
            Build, preview, and publish full-stack web applications with AI.
            Describe your idea, get a live app. Visual canvas editor, 50+ templates,
            one-click deploy, custom domains.
          </p>
          <p className="text-lg text-orange-100 mb-6">
            Available at{' '}
            <a
              href="https://build.onelastai.co"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold hover:text-white inline-flex items-center gap-1"
            >
              build.onelastai.co <ExternalLink className="w-4 h-4" />
            </a>
          </p>

          {/* Back to plans */}
          <Link
            href="/overview"
            className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/30 rounded-full px-5 py-2.5 transition-all duration-300 group"
          >
            <Bot className="w-4 h-4" />
            <span className="text-sm font-medium">
              View All Plans &amp; Pricing Overview
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Quick Stats */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-neural-100">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">3</div>
                <div className="text-xs text-neural-600">Flexible Plans</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">
                  <span className="text-sm line-through text-neural-400">$20/wk</span>{' '}$10/wk
                </div>
                <div className="text-xs text-neural-600">Starting From</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">50%</div>
                <div className="text-xs text-neural-600">Welcome Discount</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">50+</div>
                <div className="text-xs text-neural-600">Templates</div>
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
          {STUDIO_PLANS.map((plan) => (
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
                      plan.badge.includes('50% OFF')
                        ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white animate-pulse'
                        : plan.highlight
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

                {plan.originalPrice && (
                  <div className="mb-1">
                    <span className="text-lg text-neural-400 line-through">${plan.originalPrice}</span>
                  </div>
                )}
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl lg:text-5xl font-extrabold text-neural-900">
                    ${plan.price}
                  </span>
                  <span className="text-neural-400 text-lg">{plan.period}</span>
                </div>
                {plan.originalPrice && (
                  <span className="inline-block bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full mb-2">
                    🎁 50% OFF
                  </span>
                )}
                {plan.savings && (
                  <p className="text-sm text-green-600 font-medium mb-6">
                    {plan.savings}
                  </p>
                )}
                {!plan.savings && <div className="mb-6" />}

                {/* Key highlights */}
                <div className="space-y-2.5 mb-8">
                  {[
                    'AI canvas app builder',
                    'Visual drag-and-drop editor',
                    'Live preview & responsive',
                    '50+ component templates',
                    'One-click publish & deploy',
                    'Custom domain support',
                    'No auto-renewal',
                  ].map((feature, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                          plan.highlight
                            ? 'bg-brand-100 text-brand-600'
                            : 'bg-green-100 text-green-600'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </div>
                      <span className="text-sm text-neural-600">{feature}</span>
                    </div>
                  ))}
                </div>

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
                        ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-lg shadow-orange-500/25'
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

        {/* Plan Comparison Table */}
        <div className="max-w-5xl mx-auto mb-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Plan Comparison
            </h2>
            <p className="text-gray-600">
              All plans include full Studio features — pick the duration that works for you
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-2xl border border-neural-100 shadow-sm overflow-hidden">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-900">Feature</th>
                  <th className="px-6 py-4 text-center font-semibold text-orange-600">Weekly</th>
                  <th className="px-6 py-4 text-center font-semibold text-brand-600">Monthly</th>
                  <th className="px-6 py-4 text-center font-semibold text-emerald-600">Yearly</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: 'Price', weekly: '$10', monthly: '$30', yearly: '$300' },
                  { feature: 'Original Price', weekly: '$20', monthly: '$60', yearly: '$600' },
                  { feature: 'Per-Month Cost', weekly: '~$40/mo', monthly: '$30/mo', yearly: '$25/mo' },
                  { feature: 'Savings vs Weekly', weekly: '—', monthly: '25%', yearly: '42%' },
                  { feature: 'AI App Generation', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Canvas Editor', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Live Preview', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: '50+ Templates', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'One-Click Publish', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Custom Domains', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Source Code Export', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Unlimited Projects', weekly: '✅', monthly: '✅', yearly: '✅' },
                  { feature: 'Priority Build Queue', weekly: '—', monthly: '✅', yearly: '✅' },
                  { feature: 'Early Access Features', weekly: '—', monthly: '—', yearly: '✅' },
                ].map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                  >
                    <td className="px-6 py-3.5 font-medium text-gray-900">{row.feature}</td>
                    <td className="px-6 py-3.5 text-center text-gray-600">{row.weekly}</td>
                    <td className="px-6 py-3.5 text-center text-gray-600">{row.monthly}</td>
                    <td className="px-6 py-3.5 text-center text-gray-600">{row.yearly}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* What You Can Build */}
        <div className="max-w-6xl mx-auto mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Everything You Get with Studio
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              A complete AI-powered platform for building, previewing, and publishing web applications — no coding required.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {STUDIO_CAPABILITIES.map((cap, i) => {
              const Icon = cap.icon;
              return (
                <div
                  key={i}
                  className="bg-white rounded-xl p-6 border border-neural-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-orange-600" />
                  </div>
                  <h3 className="font-semibold text-neural-800 mb-2">{cap.title}</h3>
                  <p className="text-sm text-neural-600 leading-relaxed">{cap.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              How Studio Works
            </h2>
            <p className="text-gray-600">
              From idea to live app in minutes
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '1',
                title: 'Describe Your App',
                description: 'Tell Studio what you want to build in plain English. "Build me a portfolio site with a dark theme and project gallery."',
                color: 'bg-orange-500',
              },
              {
                step: '2',
                title: 'AI Generates It',
                description: 'Studio\'s AI creates the complete app — layout, components, styling, interactivity — in seconds.',
                color: 'bg-red-500',
              },
              {
                step: '3',
                title: 'Customize & Edit',
                description: 'Use the visual canvas editor to refine. Drag components, adjust colors, edit text. Or ask AI to make changes.',
                color: 'bg-pink-500',
              },
              {
                step: '4',
                title: 'Publish Instantly',
                description: 'One click to go live on build.onelastai.co or your custom domain. Share the link with the world.',
                color: 'bg-purple-500',
              },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className={`w-12 h-12 ${item.color} rounded-full flex items-center justify-center text-white font-bold text-lg mx-auto mb-4`}>
                  {item.step}
                </div>
                <h3 className="font-semibold text-neural-800 mb-2">{item.title}</h3>
                <p className="text-sm text-neural-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQs */}
        <div className="max-w-3xl mx-auto mb-16">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-50 rounded-full text-sm font-medium text-orange-600 mb-4">
              <HelpCircle className="w-4 h-4" />
              Common Questions
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Studio FAQ
            </h2>
            <p className="text-gray-600">
              Everything you need to know about Studio pricing and features
            </p>
          </div>

          <div className="space-y-3">
            {STUDIO_FAQS.map((faq, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="font-semibold text-gray-900 pr-4">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
                      openFaq === i ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5">
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-orange-600 via-red-600 to-pink-600 rounded-2xl p-10 text-center text-white shadow-2xl">
            <h2 className="text-3xl font-bold mb-4">Ready to build your app?</h2>
            <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
              Start creating with Studio today — describe your app idea and watch it come to life in seconds.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://build.onelastai.co"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-orange-600 font-semibold rounded-xl hover:bg-gray-100 transition shadow-lg"
              >
                <Rocket className="w-5 h-5" />
                Open Studio
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                href="/overview"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition border border-white/20 backdrop-blur-sm"
              >
                View All Plans
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
