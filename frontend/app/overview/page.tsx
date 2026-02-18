'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  Paintbrush,
  Globe,
  Sparkles,
  Shield,
  Zap,
  CreditCard,
  HelpCircle,
  ChevronDown,
  Server,
} from 'lucide-react';
import { useState } from 'react';

const overviewCards = [
  {
    title: 'Per-Agent Pricing',
    description:
      'Simple, transparent pricing for AI agents. Pay per agent — daily, weekly, or monthly. No auto-renewal, no hidden fees.',
    href: '/overview/per-agent',
    icon: Bot,
    gradient: 'from-blue-500 to-indigo-600',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    stats: [
      { label: 'Starting at', value: '$1/day' },
      { label: 'Agents', value: '18+' },
      { label: 'Savings', value: 'Up to 37%' },
    ],
    features: [
      'Access any single AI agent',
      'Unlimited conversations',
      'Voice interaction support',
      'No auto-renewal',
    ],
  },
  {
    title: 'GenCraft Pro Pricing',
    description:
      'Full-stack app generation powered by cutting-edge AI. Weekly, monthly, or yearly plans for GenCraft Pro IDE.',
    href: '/overview/pricing',
    icon: Paintbrush,
    gradient: 'from-purple-500 to-pink-600',
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
    stats: [
      { label: 'Starting at', value: '$7/week' },
      { label: 'AI Models', value: '8+' },
      { label: 'Savings', value: 'Up to 47%' },
    ],
    features: [
      'AI-powered app generation',
      'Multiple AI models',
      'Live preview & editing',
      'Export & download projects',
    ],
  },
  {
    title: 'Canvas App Hosting',
    description:
      'Deploy and host your AI-built apps on our cloud. Starter, Pro, and Business plans with bandwidth, storage, and custom domains.',
    href: '/overview/apps',
    icon: Server,
    gradient: 'from-orange-500 to-red-600',
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
    stats: [
      { label: 'Starting at', value: '$7/mo' },
      { label: 'Up to', value: '50 Apps' },
      { label: 'Savings', value: 'Up to 20%' },
    ],
    features: [
      'Cloud app deployment',
      'SSL & subdomain included',
      'Custom domain support (Pro+)',
      'Real-time analytics',
    ],
  },
  {
    title: 'Spaces — maula.dev',
    description:
      'Professional AI code editor & IDE at maula.dev. 268 AI tools across 39 categories. Credit-based billing with sandbox execution.',
    href: '/overview/spaces',
    icon: Globe,
    gradient: 'from-emerald-500 to-teal-600',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    stats: [
      { label: 'AI Tools', value: '268' },
      { label: 'Categories', value: '39' },
      { label: 'Providers', value: '9+' },
    ],
    features: [
      'Canvas Studio IDE',
      'Maula Editor (maula.dev)',
      'Sandbox code execution',
      'One-click cloud deploy',
    ],
  },
];

const faqs = [
  {
    q: 'What payment methods do you accept?',
    a: 'We accept all major credit and debit cards (Visa, MasterCard, American Express) via Stripe. All payments are PCI DSS Level 1 compliant — your card details never touch our servers.',
  },
  {
    q: 'Is there a free plan?',
    a: 'No. All plans are paid to ensure quality service for every user. Per-agent access starts at just $1/day, GenCraft Pro at $7/week, and App Hosting at $7/month — affordable, no-commitment entry points.',
  },
  {
    q: 'Is there auto-renewal on any plans?',
    a: 'No. All purchases are one-time. Your access expires at the end of your chosen period and you manually repurchase when you want to continue. No surprise charges.',
  },
  {
    q: 'Can I switch between plans or products?',
    a: 'Yes! Since each purchase is one-time, you can freely switch between per-agent pricing, GenCraft Pro, App Hosting, or Spaces credits at any time. There are no lock-in contracts.',
  },
  {
    q: 'How does Canvas App Hosting work?',
    a: 'After building your app with GenCraft Pro or the AI Canvas Builder, you deploy it to our cloud. Choose a hosting plan (Starter, Pro, or Business) for bandwidth, storage, and request limits. Your app gets an SSL-secured subdomain, and Pro+ plans support custom domains.',
  },
  {
    q: 'Do you offer enterprise or custom plans?',
    a: 'Yes. Contact our sales team at support@onelastai.co for custom enterprise pricing, volume discounts, dedicated support, and SLA guarantees.',
  },
  {
    q: 'What AI models are available?',
    a: 'We support 9+ AI providers including Anthropic (Claude Sonnet 4, Opus 4, Haiku), OpenAI (GPT-4o), Google (Gemini 2.5 Pro/Flash), Mistral, xAI (Grok 3), Groq, Cerebras, HuggingFace, and local models via Ollama.',
  },
  {
    q: 'Is my data safe?',
    a: 'Absolutely. All data is encrypted in transit (TLS 1.2/1.3) and at rest (AES-256). Credentials are encrypted with AES-256-GCM. We do not use your data to train AI models. See our Privacy Policy for full details.',
  },
  {
    q: 'What is the refund policy?',
    a: 'Given the low-cost, no-commitment nature of our pricing (starting at $1/day), all purchases are final and non-refundable. See our Payments & Refunds policy for details.',
  },
  {
    q: 'How does the credit system work on Spaces?',
    a: 'Each AI request on Spaces (maula.dev) consumes credits based on the model used, token count, and tool complexity. You purchase credit packs and use them across all 268 tools. Credits never expire.',
  },
];

export default function OverviewPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-brand-600 via-indigo-600 to-purple-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/20">
              <Sparkles className="w-4 h-4" />
              Plans &amp; Pricing Overview
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto mb-8">
              From AI agents to full-stack code generation — choose the plan
              that fits your workflow. No hidden fees, no auto-renewal, no
              lock-in.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Shield className="w-4 h-4" /> Secure Stripe Payments
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <CreditCard className="w-4 h-4" /> No Auto-Renewal
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Zap className="w-4 h-4" /> Instant Access
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3 Cards */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Choose Your Product
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Four powerful products, each with its own pricing model. Pick what you need.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {overviewCards.map((card, i) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.15 }}
                  className="group"
                >
                  <Link href={card.href} className="block h-full">
                    <div className="h-full bg-white rounded-2xl border-2 border-gray-100 hover:border-indigo-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
                      {/* Card Header */}
                      <div
                        className={`bg-gradient-to-br ${card.gradient} p-6 text-white`}
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div
                            className={`w-12 h-12 ${card.iconBg} rounded-xl flex items-center justify-center`}
                          >
                            <Icon className={`w-6 h-6 ${card.iconColor}`} />
                          </div>
                          <h3 className="text-2xl font-bold">{card.title}</h3>
                        </div>
                        <p className="text-white/90 text-sm leading-relaxed">
                          {card.description}
                        </p>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-0 border-b border-gray-100">
                        {card.stats.map((stat, j) => (
                          <div
                            key={j}
                            className="text-center p-4 border-r last:border-r-0 border-gray-100"
                          >
                            <p className="text-lg font-bold text-gray-900">
                              {stat.value}
                            </p>
                            <p className="text-xs text-gray-500">{stat.label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Features */}
                      <div className="p-6">
                        <ul className="space-y-3 mb-6">
                          {card.features.map((f, j) => (
                            <li
                              key={j}
                              className="flex items-center gap-3 text-sm text-gray-600"
                            >
                              <svg
                                className="w-5 h-5 text-green-500 flex-shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                              {f}
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center justify-center gap-2 text-indigo-600 font-semibold group-hover:gap-3 transition-all">
                          View Details
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Comparison */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Quick Comparison
            </h2>
            <p className="text-gray-600">
              See how our products differ at a glance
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
                    <Bot className="w-5 h-5 mx-auto mb-1" />
                    Per-Agent
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-purple-600">
                    <Paintbrush className="w-5 h-5 mx-auto mb-1" />
                    GenCraft Pro
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-orange-600">
                    <Server className="w-5 h-5 mx-auto mb-1" />
                    App Hosting
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-emerald-600">
                    <Globe className="w-5 h-5 mx-auto mb-1" />
                    Spaces
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    feature: 'Billing Model',
                    agent: 'Per-agent',
                    gencraft: 'Subscription',
                    hosting: 'Monthly/Yearly',
                    spaces: 'Credits',
                  },
                  {
                    feature: 'Starting Price',
                    agent: '$1/day',
                    gencraft: '$7/week',
                    hosting: '$7/mo',
                    spaces: '$5 pack',
                  },
                  {
                    feature: 'Free Plan',
                    agent: '—',
                    gencraft: '—',
                    hosting: '—',
                    spaces: '—',
                  },
                  {
                    feature: 'AI Chat',
                    agent: '✅',
                    gencraft: '✅',
                    hosting: '—',
                    spaces: '✅',
                  },
                  {
                    feature: 'Code Generation',
                    agent: '—',
                    gencraft: '✅',
                    hosting: '—',
                    spaces: '✅',
                  },
                  {
                    feature: 'Live Preview',
                    agent: '—',
                    gencraft: '✅',
                    hosting: '—',
                    spaces: '✅',
                  },
                  {
                    feature: 'Cloud Deployment',
                    agent: '—',
                    gencraft: '—',
                    hosting: '✅',
                    spaces: '✅',
                  },
                  {
                    feature: 'Custom Domain',
                    agent: '—',
                    gencraft: '—',
                    hosting: 'Pro+',
                    spaces: '—',
                  },
                  {
                    feature: 'SSL Included',
                    agent: '—',
                    gencraft: '—',
                    hosting: '✅',
                    spaces: '✅',
                  },
                  {
                    feature: 'AI Tools',
                    agent: 'Agent-specific',
                    gencraft: 'Code tools',
                    hosting: '—',
                    spaces: '268 tools',
                  },
                  {
                    feature: 'Video Generation',
                    agent: '—',
                    gencraft: '✅',
                    hosting: '—',
                    spaces: '✅',
                  },
                  {
                    feature: 'Sandbox Execution',
                    agent: '—',
                    gencraft: '—',
                    hosting: '—',
                    spaces: '✅',
                  },
                  {
                    feature: 'Voice Interaction',
                    agent: '✅',
                    gencraft: '—',
                    hosting: '—',
                    spaces: '—',
                  },
                  {
                    feature: 'Priority Support',
                    agent: '—',
                    gencraft: '—',
                    hosting: 'Pro+',
                    spaces: '—',
                  },
                ].map((row, i) => (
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
                      {row.agent}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.gencraft}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.hosting}
                    </td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {row.spaces}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-full text-sm font-medium text-indigo-600 mb-4">
              <HelpCircle className="w-4 h-4" />
              Common Questions
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Frequently Asked Questions
            </h2>
            <p className="text-gray-600">
              Everything you need to know about our plans and pricing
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
          <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 rounded-2xl p-10 text-center text-white shadow-2xl">
            <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
            <p className="text-blue-100 text-lg mb-8 max-w-xl mx-auto">
              Choose a product above, or explore our AI agents and tools to find
              the perfect fit for your workflow.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/agents"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-indigo-600 font-semibold rounded-xl hover:bg-gray-100 transition shadow-lg"
              >
                <Bot className="w-5 h-5" />
                Browse Agents
              </Link>
              <Link
                href="/support/contact-us"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition border border-white/20 backdrop-blur-sm"
              >
                Contact Sales
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
