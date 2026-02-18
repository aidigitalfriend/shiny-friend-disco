'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Server,
  Shield,
  Zap,
  Globe,
  Crown,
  Rocket,
  Star,
  HardDrive,
  Activity,
  Wifi,
  Lock,
  Sparkles,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import { useState } from 'react';

// ── Pricing tiers (mirrors backend HOSTING_TIERS — no free plan) ──

const plans = [
  {
    tier: 'starter',
    name: 'Starter',
    description: 'Perfect for individuals and hobby projects. Deploy up to 3 apps with solid bandwidth.',
    price: { monthly: 7, yearly: 60 },
    icon: Rocket,
    gradient: 'from-blue-500 to-blue-600',
    badgeCls: 'bg-blue-100 text-blue-700 border-blue-200',
    popular: false,
    limits: {
      maxApps: 3,
      bandwidth: '1 GB/mo',
      requests: '10,000/mo',
      storage: '500 MB',
    },
    features: [
      '3 app deployments',
      '1 GB bandwidth/mo',
      '10,000 requests/mo',
      '500 MB storage',
      'SSL included',
      'Build priority queue',
      'your-app.apps.onelastai.co subdomain',
    ],
  },
  {
    tier: 'pro',
    name: 'Pro',
    description: 'For professionals and growing teams. Custom domains, priority support, and advanced analytics.',
    price: { monthly: 19, yearly: 168 },
    icon: Crown,
    gradient: 'from-violet-500 to-purple-600',
    badgeCls: 'bg-violet-100 text-violet-700 border-violet-200',
    popular: true,
    limits: {
      maxApps: 10,
      bandwidth: '10 GB/mo',
      requests: '100,000/mo',
      storage: '5 GB',
    },
    features: [
      '10 app deployments',
      '10 GB bandwidth/mo',
      '100,000 requests/mo',
      '5 GB storage',
      'Custom domain support',
      'Priority support',
      'Advanced analytics',
      'SSL included',
    ],
  },
  {
    tier: 'business',
    name: 'Business',
    description: 'For teams and agencies. Massive scale with team collaboration, API access, and webhooks.',
    price: { monthly: 49, yearly: 468 },
    icon: Star,
    gradient: 'from-amber-500 to-orange-600',
    badgeCls: 'bg-amber-100 text-amber-700 border-amber-200',
    popular: false,
    limits: {
      maxApps: 50,
      bandwidth: '100 GB/mo',
      requests: '1M/mo',
      storage: '50 GB',
    },
    features: [
      '50 app deployments',
      '100 GB bandwidth/mo',
      '1M requests/mo',
      '50 GB storage',
      'Custom domain support',
      'Priority support',
      'Team collaboration',
      'API access',
      'Webhooks',
      'SSL included',
    ],
  },
];

const faqs = [
  {
    q: 'Is there a free hosting plan?',
    a: 'No. All hosting plans are paid to ensure reliable uptime, bandwidth, and support for every deployed app. Our Starter plan begins at just $7/month — affordable for anyone shipping real projects.',
  },
  {
    q: 'Can I upgrade or downgrade at any time?',
    a: 'Yes, you can change your plan anytime. When upgrading, you\'re charged the new rate immediately. When downgrading, your current plan stays active until expiry.',
  },
  {
    q: 'What happens if I exceed my limits?',
    a: 'You\'ll receive a warning when you reach 80% of any limit. Once you exceed a limit, new deployments may be paused until you upgrade or the next billing cycle.',
  },
  {
    q: 'Do I need GenCraft Pro to use hosting?',
    a: 'No, hosting plans are separate from GenCraft Pro. GenCraft Pro gives you AI building capabilities, while hosting plans handle deployment and serving. You can build apps with our free Canvas Builder and deploy them with any hosting plan.',
  },
  {
    q: 'What domains do my apps get?',
    a: 'Every app gets an SSL-secured subdomain at your-app.apps.onelastai.co. Pro and Business plans include custom domain support — bring your own domain and we handle DNS and SSL.',
  },
  {
    q: 'How does billing work?',
    a: 'All hosting plans are one-time purchases for the selected period (monthly or yearly). No auto-renewal — your plan expires at the end of the period and you repurchase when ready. Yearly plans save up to 20%.',
  },
  {
    q: 'What frameworks can I deploy?',
    a: 'We support HTML/CSS/JS, React (Vite), Next.js, Vue, Svelte, Astro, Express, and FastAPI out of the box. Your AI-built apps from the Canvas Builder deploy with one click.',
  },
  {
    q: 'Is my app data safe?',
    a: 'Absolutely. All apps are served over HTTPS with TLS 1.2/1.3. Your source code and data are encrypted at rest. We perform regular backups and our infrastructure is monitored 24/7.',
  },
];

// ── Comparison table data ──────────────────────────────────

const comparisonRows = [
  { feature: 'App deployments', starter: '3', pro: '10', business: '50' },
  { feature: 'Bandwidth', starter: '1 GB/mo', pro: '10 GB/mo', business: '100 GB/mo' },
  { feature: 'Requests', starter: '10K/mo', pro: '100K/mo', business: '1M/mo' },
  { feature: 'Storage', starter: '500 MB', pro: '5 GB', business: '50 GB' },
  { feature: 'SSL included', starter: '✅', pro: '✅', business: '✅' },
  { feature: 'Custom domain', starter: '—', pro: '✅', business: '✅' },
  { feature: 'Priority support', starter: '—', pro: '✅', business: '✅' },
  { feature: 'Build priority queue', starter: '✅', pro: '✅', business: '✅' },
  { feature: 'Advanced analytics', starter: '—', pro: '✅', business: '✅' },
  { feature: 'Team collaboration', starter: '—', pro: '—', business: '✅' },
  { feature: 'API access', starter: '—', pro: '—', business: '✅' },
  { feature: 'Webhooks', starter: '—', pro: '—', business: '✅' },
];

export default function AppsOverviewPage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-orange-500 via-red-500 to-rose-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <Link
            href="/overview"
            className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm font-medium mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/20">
              <Server className="w-4 h-4" />
              Canvas App Hosting
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Deploy &amp; Host Your Apps
            </h1>
            <p className="text-xl text-orange-100 max-w-3xl mx-auto mb-8">
              Ship your AI-built apps to our global cloud. SSL, subdomains, and analytics included.
              Starter, Pro, and Business plans — no free tier, no compromises.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Lock className="w-4 h-4" /> SSL on Every App
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Globe className="w-4 h-4" /> Global Cloud
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Zap className="w-4 h-4" /> Instant Deploy
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Shield className="w-4 h-4" /> No Auto-Renewal
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Billing toggle */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Choose Your Hosting Plan
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
              All paid plans. No free tier. Reliable hosting you can count on.
            </p>

            {/* Toggle */}
            <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
              <button
                onClick={() => setBilling('monthly')}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                  billing === 'monthly'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBilling('yearly')}
                className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                  billing === 'yearly'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Yearly
                <span className="ml-1.5 text-xs text-emerald-600 font-bold">
                  Save up to 20%
                </span>
              </button>
            </div>
          </div>

          {/* Plan cards */}
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plans.map((plan, i) => {
              const Icon = plan.icon;
              const price = billing === 'yearly' ? plan.price.yearly : plan.price.monthly;
              const period = billing === 'yearly' ? '/yr' : '/mo';
              const monthlySavings =
                billing === 'yearly'
                  ? Math.round(100 - (plan.price.yearly / (plan.price.monthly * 12)) * 100)
                  : 0;

              return (
                <motion.div
                  key={plan.tier}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={`relative bg-white rounded-2xl border-2 shadow-sm overflow-hidden ${
                    plan.popular
                      ? 'border-violet-300 shadow-violet-100 ring-1 ring-violet-200'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-violet-600 text-white text-xs font-bold rounded-b-lg">
                      Most Popular
                    </div>
                  )}

                  {/* Card header */}
                  <div className={`bg-gradient-to-br ${plan.gradient} p-6 text-white`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">{plan.name}</h3>
                      </div>
                    </div>
                    <p className="text-white/85 text-sm leading-relaxed">
                      {plan.description}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-gray-900">
                        ${price}
                      </span>
                      <span className="text-gray-400 text-sm">{period}</span>
                    </div>
                    {billing === 'yearly' && monthlySavings > 0 && (
                      <p className="text-xs text-emerald-600 font-semibold mt-1">
                        Save {monthlySavings}% vs monthly ($
                        {plan.price.monthly}/mo)
                      </p>
                    )}
                    {billing === 'monthly' && plan.price.yearly > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        or ${plan.price.yearly}/yr (save{' '}
                        {Math.round(
                          100 -
                            (plan.price.yearly / (plan.price.monthly * 12)) *
                              100
                        )}
                        %)
                      </p>
                    )}
                  </div>

                  {/* Limits highlights */}
                  <div className="grid grid-cols-2 gap-0 border-b border-gray-100">
                    <div className="text-center p-3 border-r border-gray-100">
                      <p className="text-lg font-bold text-gray-900">
                        {plan.limits.maxApps}
                      </p>
                      <p className="text-xs text-gray-500">Apps</p>
                    </div>
                    <div className="text-center p-3">
                      <p className="text-lg font-bold text-gray-900">
                        {plan.limits.bandwidth}
                      </p>
                      <p className="text-xs text-gray-500">Bandwidth</p>
                    </div>
                    <div className="text-center p-3 border-r border-t border-gray-100">
                      <p className="text-lg font-bold text-gray-900">
                        {plan.limits.requests}
                      </p>
                      <p className="text-xs text-gray-500">Requests</p>
                    </div>
                    <div className="text-center p-3 border-t border-gray-100">
                      <p className="text-lg font-bold text-gray-900">
                        {plan.limits.storage}
                      </p>
                      <p className="text-xs text-gray-500">Storage</p>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="p-6">
                    <ul className="space-y-2.5 mb-6">
                      {plan.features.map((f, j) => (
                        <li
                          key={j}
                          className="flex items-start gap-2.5 text-sm text-gray-600"
                        >
                          <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>

                    <Link
                      href="/dashboard/apps"
                      className={`block w-full text-center px-4 py-3 text-sm font-semibold rounded-xl transition ${
                        plan.popular
                          ? 'bg-violet-600 text-white hover:bg-violet-700 shadow-lg shadow-violet-200'
                          : 'text-gray-900 border-2 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      Get {plan.name}
                      <ArrowRight className="inline w-4 h-4 ml-2" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Comparison table */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Plan Comparison
            </h2>
            <p className="text-gray-600">
              See exactly what each hosting plan includes
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-900">
                    Feature
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-blue-600">
                    <Rocket className="w-5 h-5 mx-auto mb-1" />
                    Starter
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-violet-600">
                    <Crown className="w-5 h-5 mx-auto mb-1" />
                    Pro
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-amber-600">
                    <Star className="w-5 h-5 mx-auto mb-1" />
                    Business
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-100 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    <td className="px-6 py-3.5 font-medium text-gray-900">
                      {row.feature}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.starter}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.pro}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.business}
                    </td>
                  </tr>
                ))}
                {/* Price row */}
                <tr className="border-t-2 border-gray-200 bg-gray-50">
                  <td className="px-6 py-4 font-bold text-gray-900">
                    Monthly Price
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-blue-600">
                    $7/mo
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-violet-600">
                    $19/mo
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-amber-600">
                    $49/mo
                  </td>
                </tr>
                <tr className="bg-gray-50">
                  <td className="px-6 py-4 font-bold text-gray-900">
                    Yearly Price
                  </td>
                  <td className="px-6 py-4 text-center text-blue-600">
                    $60/yr <span className="text-xs text-emerald-600">(save 29%)</span>
                  </td>
                  <td className="px-6 py-4 text-center text-violet-600">
                    $168/yr <span className="text-xs text-emerald-600">(save 26%)</span>
                  </td>
                  <td className="px-6 py-4 text-center text-amber-600">
                    $468/yr <span className="text-xs text-emerald-600">(save 20%)</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              How It Works
            </h2>
            <p className="text-gray-600">
              From idea to live app in minutes
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              {
                step: '1',
                icon: Sparkles,
                title: 'Build with AI',
                description:
                  'Use our Canvas Builder or GenCraft Pro to create your app with AI assistance.',
              },
              {
                step: '2',
                icon: Server,
                title: 'Choose a Plan',
                description:
                  'Pick Starter, Pro, or Business based on your scale needs. Monthly or yearly billing.',
              },
              {
                step: '3',
                icon: Zap,
                title: 'Deploy Instantly',
                description:
                  'One-click deploy to our global cloud. Your app gets an SSL-secured subdomain.',
              },
              {
                step: '4',
                icon: Activity,
                title: 'Monitor & Scale',
                description:
                  'Track bandwidth, requests, and storage from your dashboard. Upgrade anytime.',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="text-center"
                >
                  <div className="inline-flex items-center justify-center w-14 h-14 bg-orange-100 rounded-2xl mb-4">
                    <Icon className="w-7 h-7 text-orange-600" />
                  </div>
                  <div className="text-xs font-bold text-orange-500 mb-2">
                    Step {item.step}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Frameworks */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Supported Frameworks
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            {[
              'HTML/CSS/JS',
              'React (Vite)',
              'Next.js',
              'Vue',
              'Svelte',
              'Astro',
              'Express',
              'FastAPI',
            ].map((fw) => (
              <span
                key={fw}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium"
              >
                {fw}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-50 rounded-full text-sm font-medium text-orange-600 mb-4">
              <HelpCircle className="w-4 h-4" />
              Common Questions
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Hosting FAQ
            </h2>
            <p className="text-gray-600">
              Everything you need to know about Canvas App Hosting
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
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
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-orange-500 via-red-500 to-rose-600 rounded-2xl p-10 text-center text-white shadow-2xl">
            <h2 className="text-3xl font-bold mb-4">Ready to deploy?</h2>
            <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
              Build your app with AI, pick a hosting plan, and go live in
              minutes. No free tier — just reliable, fast hosting.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/dashboard/apps"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-orange-600 font-semibold rounded-xl hover:bg-gray-100 transition shadow-lg"
              >
                <Server className="w-5 h-5" />
                Go to Apps Dashboard
              </Link>
              <Link
                href="/agents/mrs-boss"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition border border-white/20 backdrop-blur-sm"
              >
                <Sparkles className="w-5 h-5" />
                Build with AI
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
