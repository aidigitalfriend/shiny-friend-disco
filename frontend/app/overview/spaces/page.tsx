'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Globe,
  Code2,
  Layers,
  Shield,
  Zap,
  Database,
  Monitor,
  Cloud,
  Cpu,
  CreditCard,
  HelpCircle,
  ChevronDown,
  Sparkles,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { useState } from 'react';

/* ------------------------------------------------------------------ */
/*  Credit Packs                                                       */
/* ------------------------------------------------------------------ */
const creditPacks = [
  {
    name: 'Starter',
    credits: 500,
    price: 5,
    perCredit: '1¢',
    popular: false,
    description: 'Great for light usage and exploration',
  },
  {
    name: 'Builder',
    credits: 2500,
    price: 20,
    perCredit: '0.8¢',
    popular: true,
    description: 'Best value for active developers',
  },
  {
    name: 'Professional',
    credits: 7500,
    price: 50,
    perCredit: '0.67¢',
    popular: false,
    description: 'For power users and teams',
  },
];

/* ------------------------------------------------------------------ */
/*  AI Providers                                                       */
/* ------------------------------------------------------------------ */
const providers = [
  { name: 'Anthropic', models: 'Claude Sonnet 4, Opus 4, Haiku', credit: '2–8', tier: 'Premium' },
  { name: 'OpenAI', models: 'GPT-4o, GPT-4o Mini, TTS', credit: '2–6', tier: 'Premium' },
  { name: 'Google', models: 'Gemini 2.5 Pro, Gemini 2.5 Flash', credit: '2–5', tier: 'Standard' },
  { name: 'Mistral', models: 'Mistral Large, Codestral', credit: '1–4', tier: 'Standard' },
  { name: 'xAI', models: 'Grok 3, Grok 3 Mini', credit: '2–5', tier: 'Standard' },
  { name: 'Groq', models: 'LLaMA 3.3 70B', credit: '1–2', tier: 'Economy' },
  { name: 'Cerebras', models: 'Fast inference models', credit: '1–2', tier: 'Economy' },
  { name: 'HuggingFace', models: 'Open-source models', credit: '1', tier: 'Economy' },
  { name: 'Ollama', models: 'Local/self-hosted models', credit: '0', tier: 'Free' },
];

/* ------------------------------------------------------------------ */
/*  Feature Comparison                                                  */
/* ------------------------------------------------------------------ */
const features = [
  { feature: 'AI Code Generation', canvas: true, studio: true, gencraft: true, maula: true },
  { feature: 'Live Preview', canvas: true, studio: true, gencraft: true, maula: true },
  { feature: 'Multi-File Projects', canvas: false, studio: true, gencraft: true, maula: true },
  { feature: 'Terminal (xterm.js)', canvas: false, studio: false, gencraft: true, maula: true },
  { feature: 'Sandpack Runtime', canvas: false, studio: true, gencraft: false, maula: false },
  { feature: 'CodeMirror 6 Editor', canvas: true, studio: true, gencraft: true, maula: true },
  { feature: 'Monaco Editor', canvas: false, studio: false, gencraft: true, maula: false },
  { feature: 'Sandbox Execution (Docker)', canvas: false, studio: false, gencraft: false, maula: true },
  { feature: 'Cloud Deploy (ECS Fargate)', canvas: false, studio: true, gencraft: false, maula: true },
  { feature: 'Vercel/Netlify Deploy', canvas: false, studio: true, gencraft: false, maula: true },
  { feature: 'Spaces Sub-App', canvas: false, studio: false, gencraft: false, maula: true },
  { feature: '268 AI Backend Tools', canvas: true, studio: true, gencraft: true, maula: true },
  { feature: 'Video Generation', canvas: false, studio: true, gencraft: false, maula: true },
  { feature: 'Image-to-Code (Vision)', canvas: true, studio: true, gencraft: true, maula: true },
  { feature: 'PostgreSQL (Prisma ORM)', canvas: true, studio: true, gencraft: true, maula: true },
];

/* ------------------------------------------------------------------ */
/*  Tool Categories (268 tools / 39 categories)                        */
/* ------------------------------------------------------------------ */
const toolCategories = [
  'Code Generation', 'Code Analysis', 'Code Refactoring', 'Debugging',
  'Testing', 'Documentation', 'AI Chat', 'Image Generation',
  'Video Generation', 'Audio/TTS', 'Data Analysis', 'Database Tools',
  'API Builder', 'DevOps', 'Security Scanner', 'Performance',
  'Accessibility', 'SEO Tools', 'Design Tokens', 'Component Builder',
  'State Machine', 'Regex Builder', 'CLI Generator', 'Git Tools',
  'Package Manager', 'Linter/Formatter', 'Bundler Config', 'Docker Tools',
  'CI/CD Pipeline', 'Cloud Deploy', 'File Manager', 'Markdown Editor',
  'Diagram Generator', 'Kanban Board', 'Calendar Planner', 'Budget Tracker',
  'Email Templates', 'Form Builder', 'Chart Generator',
];

/* ------------------------------------------------------------------ */
/*  FAQs                                                               */
/* ------------------------------------------------------------------ */
const faqs = [
  {
    q: 'What is maula.dev?',
    a: 'Maula Editor is a professional AI IDE at maula.dev, built with React 19, NestJS 10, and PostgreSQL 16. It includes 54 components, 50 services, and the Spaces sub-app for building and deploying full-stack applications with AI assistance.',
  },
  {
    q: 'How do credits work?',
    a: 'Each AI request consumes credits based on the model used, token count, and tool complexity. Purchase a credit pack and use credits across all 268 tools and 9+ AI providers. Credits never expire.',
  },
  {
    q: 'What is the Spaces sub-app?',
    a: 'Spaces is a feature within Maula Editor that provides isolated project workspaces with sandbox code execution via Docker containers on AWS ECS Fargate. Each Space gets its own environment with full runtime isolation.',
  },
  {
    q: 'Is my code private and secure?',
    a: 'Yes. All data is encrypted in transit (TLS 1.2/1.3) and at rest (AES-256). User-supplied deploy tokens and API keys are encrypted with AES-256-GCM. We do not use your code or prompts to train AI models.',
  },
  {
    q: 'Which AI providers are available?',
    a: 'We support 9+ providers: Anthropic (Claude Sonnet 4, Opus 4, Haiku), OpenAI (GPT-4o), Google (Gemini 2.5 Pro/Flash), Mistral, xAI (Grok 3), Groq, Cerebras, HuggingFace, and local models via Ollama.',
  },
  {
    q: 'Can I deploy to my own cloud?',
    a: 'Yes. Maula Editor supports one-click deployment to Vercel, Netlify, GitHub, and AWS. You securely store your own deploy tokens (encrypted AES-256-GCM), and files are sent only when you click "Deploy".',
  },
  {
    q: 'How does sandbox execution work?',
    a: 'Each sandbox runs in an isolated Docker container on AWS ECS Fargate. Containers are provisioned per session with resource limits, network isolation, and automatic cleanup. Your code runs in a fully isolated environment.',
  },
  {
    q: 'Do credits expire?',
    a: 'No. Credits never expire. Purchase once and use them at your own pace across all tools and AI providers.',
  },
];

/* ================================================================== */
/*  Page Component                                                     */
/* ================================================================== */
export default function SpacesPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-white/20">
              <Globe className="w-4 h-4" />
              Spaces &mdash; maula.dev
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Maula Editor &amp; Spaces
            </h1>
            <p className="text-xl text-emerald-100 max-w-3xl mx-auto mb-8">
              Professional AI code editor and IDE at{' '}
              <a
                href="https://maula.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-white/50 hover:decoration-white transition"
              >
                maula.dev
              </a>
              . 268 AI tools across 39 categories. Credit-based billing with
              isolated sandbox execution.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Code2 className="w-4 h-4" /> 54 Components
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Layers className="w-4 h-4" /> 50 Services
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Database className="w-4 h-4" /> PostgreSQL 16
              </span>
              <span className="flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                <Cloud className="w-4 h-4" /> Docker &amp; ECS Fargate
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-16 px-4 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">
            Built with a Modern Stack
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[
              { icon: Monitor, label: 'React 19', sub: 'Frontend' },
              { icon: Cpu, label: 'NestJS 10', sub: 'Backend' },
              { icon: Database, label: 'PostgreSQL 16', sub: 'Database' },
              { icon: Cloud, label: 'Docker / ECS', sub: 'Sandbox' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="text-center p-6 rounded-xl bg-gray-50 border border-gray-100"
                >
                  <Icon className="w-8 h-8 mx-auto mb-3 text-emerald-600" />
                  <p className="font-bold text-gray-900">{item.label}</p>
                  <p className="text-sm text-gray-500">{item.sub}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Credit Packs */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-sm font-medium text-emerald-600 mb-4">
              <CreditCard className="w-4 h-4" />
              Credit-Based Pricing
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Buy Credits, Use Across All Tools
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Credits never expire. Use them across 268 AI tools and 9+
              providers. No subscription required.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {creditPacks.map((pack, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                className={`relative bg-white rounded-2xl border-2 ${
                  pack.popular
                    ? 'border-emerald-500 shadow-xl shadow-emerald-100'
                    : 'border-gray-100 shadow-sm'
                } overflow-hidden`}
              >
                {pack.popular && (
                  <div className="absolute top-0 left-0 right-0 bg-emerald-500 text-white text-xs font-bold text-center py-1.5">
                    MOST POPULAR
                  </div>
                )}
                <div className={`p-8 ${pack.popular ? 'pt-10' : ''}`}>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {pack.name}
                  </h3>
                  <p className="text-sm text-gray-500 mb-6">
                    {pack.description}
                  </p>
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">
                      ${pack.price}
                    </span>
                    <span className="text-gray-500 ml-2">one-time</span>
                  </div>
                  <div className="space-y-3 mb-8">
                    <div className="flex items-center gap-3 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <span className="text-gray-700">
                        <strong>{pack.credits.toLocaleString()}</strong> credits
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <span className="text-gray-700">
                        {pack.perCredit} per credit
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <span className="text-gray-700">Credits never expire</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <span className="text-gray-700">
                        268 tools &amp; 9+ providers
                      </span>
                    </div>
                  </div>
                  <a
                    href="https://maula.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold transition ${
                      pack.popular
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Get Started
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Providers */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              9+ AI Providers
            </h2>
            <p className="text-gray-600">
              Choose the best model for each task — credits scale with model
              cost
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-900">
                    Provider
                  </th>
                  <th className="px-6 py-4 text-left font-semibold text-gray-900">
                    Models
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-900">
                    Credits / Request
                  </th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-900">
                    Tier
                  </th>
                </tr>
              </thead>
              <tbody>
                {providers.map((p, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-100 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    <td className="px-6 py-3.5 font-medium text-gray-900">
                      {p.name}
                    </td>
                    <td className="px-6 py-3.5 text-gray-600">{p.models}</td>
                    <td className="px-6 py-3.5 text-center text-gray-600">
                      {p.credit}
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          p.tier === 'Premium'
                            ? 'bg-purple-100 text-purple-700'
                            : p.tier === 'Standard'
                            ? 'bg-blue-100 text-blue-700'
                            : p.tier === 'Economy'
                            ? 'bg-gray-100 text-gray-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {p.tier}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              App Feature Comparison
            </h2>
            <p className="text-gray-600">
              See how Maula Editor compares to our other products
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-5 py-4 text-left font-semibold text-gray-900">
                    Feature
                  </th>
                  <th className="px-5 py-4 text-center font-semibold text-gray-600">
                    Canvas App
                  </th>
                  <th className="px-5 py-4 text-center font-semibold text-gray-600">
                    Canvas Studio
                  </th>
                  <th className="px-5 py-4 text-center font-semibold text-gray-600">
                    GenCraft Pro
                  </th>
                  <th className="px-5 py-4 text-center font-semibold text-emerald-600">
                    Maula Editor
                  </th>
                </tr>
              </thead>
              <tbody>
                {features.map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-100 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      {row.feature}
                    </td>
                    {(['canvas', 'studio', 'gencraft', 'maula'] as const).map(
                      (key) => (
                        <td
                          key={key}
                          className={`px-5 py-3.5 text-center ${
                            key === 'maula' ? 'bg-emerald-50/40' : ''
                          }`}
                        >
                          {row[key] ? (
                            <span className="text-green-500">✅</span>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Tool Categories */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-sm font-medium text-emerald-600 mb-4">
              <Sparkles className="w-4 h-4" />
              268 Tools &middot; 39 Categories
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              AI Tool Categories
            </h2>
            <p className="text-gray-600">
              Every tool available across all Spaces projects
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            {toolCategories.map((cat, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.02 }}
                className="inline-flex items-center px-4 py-2 rounded-full bg-gray-50 border border-gray-200 text-sm text-gray-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 transition"
              >
                {cat}
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              Enterprise-Grade Security
            </h2>
            <p className="text-gray-600">
              Your code and data are protected at every layer
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'TLS 1.2/1.3', desc: 'All data encrypted in transit' },
              { icon: Database, title: 'AES-256-GCM', desc: 'Credentials encrypted at rest' },
              { icon: Cloud, title: 'Isolated Sandboxes', desc: 'Docker containers on ECS Fargate' },
              { icon: Zap, title: 'Rate Limiting', desc: 'Per-IP limits on all endpoints' },
              { icon: Shield, title: 'No AI Training', desc: 'Your data is never used to train models' },
              { icon: CreditCard, title: 'PCI DSS Level 1', desc: 'Card data via Stripe — never on our servers' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={i}
                  className="flex items-start gap-4 p-5 bg-white rounded-xl border border-gray-100 shadow-sm"
                >
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{item.title}</p>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-sm font-medium text-emerald-600 mb-4">
              <HelpCircle className="w-4 h-4" />
              Common Questions
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-100 transition-colors"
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
          <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 rounded-2xl p-10 text-center text-white shadow-2xl">
            <h2 className="text-3xl font-bold mb-4">
              Start Building on Spaces
            </h2>
            <p className="text-emerald-100 text-lg mb-8 max-w-xl mx-auto">
              268 AI tools, 9+ providers, isolated sandboxes, and one-click
              cloud deployment. Buy credits and start coding.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://maula.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white text-emerald-600 font-semibold rounded-xl hover:bg-gray-100 transition shadow-lg"
              >
                <Globe className="w-5 h-5" />
                Visit maula.dev
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                href="/overview"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition border border-white/20 backdrop-blur-sm"
              >
                All Plans
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
