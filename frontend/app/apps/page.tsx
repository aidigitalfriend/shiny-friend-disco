'use client';

import Link from 'next/link';
import {
  Smartphone,
  Monitor,
  Globe,
  Download,
  Apple,
  Chrome,
  ArrowLeft,
  Sparkles,
  Code2,
  Palette,
  MessageSquare,
  ExternalLink,
  CheckCircle,
  Cpu,
  Layers,
} from 'lucide-react';
import { useState } from 'react';

interface AppInfo {
  id: string;
  name: string;
  tagline: string;
  description: string;
  icon: React.ElementType;
  color: string;
  gradient: string;
  webUrl: string;
  features: string[];
  platforms: {
    pwa: boolean;
    android?: string;
    ios?: string;
    mac?: string;
    windows?: string;
    linux?: string;
    microsoft?: string;
  };
}

const apps: AppInfo[] = [
  {
    id: 'onelastai',
    name: 'One Last AI',
    tagline: 'Your AI Dream Team',
    description:
      'The complete AI platform with 18 specialized AI personalities. Chat, create, build, and deploy — all from one app. Includes dashboard, analytics, tools, and community.',
    icon: Sparkles,
    color: 'text-indigo-400',
    gradient: 'from-indigo-500 to-purple-600',
    webUrl: 'https://onelastai.co',
    features: [
      '18 AI Agents with unique personalities',
      'Real-time voice & text chat',
      'Dashboard & analytics',
      'Community features',
      'Dev tools suite',
      'Push notifications',
    ],
    platforms: {
      pwa: true,
      android: '#',
      ios: '#',
      mac: '#',
      windows: '#',
    },
  },
  {
    id: 'canvas-build',
    name: 'AI Canvas Pro',
    tagline: 'AI-Powered App Builder',
    description:
      'Build and deploy full-stack web applications using AI. Visual code editor, real-time preview, component library, and one-click deployment to production.',
    icon: Code2,
    color: 'text-emerald-400',
    gradient: 'from-emerald-500 to-teal-600',
    webUrl: 'https://build.onelastai.co',
    features: [
      'AI code generation from prompts',
      'Visual component builder',
      'Real-time preview',
      'Export & deploy anywhere',
      'Template library',
      'Collaborative editing',
    ],
    platforms: {
      pwa: true,
      android: '#',
      ios: '#',
      mac: '#',
      windows: '#',
    },
  },
  {
    id: 'gencraft',
    name: 'GenCraft',
    tagline: 'AI Design Studio',
    description:
      'AI-powered design and development studio. Create, customize, and deploy beautiful applications with natural language. Sandpack-powered live code preview.',
    icon: Palette,
    color: 'text-violet-400',
    gradient: 'from-violet-500 to-purple-600',
    webUrl: 'https://studio.onelastai.co',
    features: [
      'Natural language app building',
      'Live sandpack preview',
      'AI design assistance',
      'Full-stack generation',
      'Asset management',
      'Version control',
    ],
    platforms: {
      pwa: true,
      android: '#',
      ios: '#',
      mac: '#',
      windows: '#',
    },
  },
];

function PlatformBadge({
  icon: Icon,
  label,
  href,
  available,
}: {
  icon: React.ElementType;
  label: string;
  href?: string;
  available: boolean;
}) {
  const content = (
    <div
      className={`flex items-center gap-2 px-4 py-3 rounded-xl border transition-all duration-200 ${
        available
          ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 cursor-pointer'
          : 'bg-white/[0.02] border-white/5 opacity-50 cursor-default'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="text-sm font-medium">{label}</span>
      {available ? (
        <Download className="w-4 h-4 ml-auto text-green-400" />
      ) : (
        <span className="ml-auto text-xs text-gray-500">Soon</span>
      )}
    </div>
  );

  if (available && href && href !== '#') {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }

  return content;
}

function AppCard({ app }: { app: AppInfo }) {
  const [expanded, setExpanded] = useState(false);
  const AppIcon = app.icon;

  return (
    <div className="bg-gradient-to-br from-white/[0.04] to-white/[0.01] border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 transition-all duration-300">
      {/* Header */}
      <div className={`bg-gradient-to-r ${app.gradient} p-6`}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <AppIcon className="w-8 h-8 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">{app.name}</h3>
            <p className="text-white/80 text-sm">{app.tagline}</p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        <p className="text-gray-300 text-sm leading-relaxed">{app.description}</p>

        {/* Features */}
        <div>
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Key Features
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {app.features.map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Open in browser */}
        <a
          href={app.webUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-to-r ${app.gradient} rounded-xl text-white font-semibold hover:opacity-90 transition-opacity`}
        >
          <Globe className="w-5 h-5" />
          Open in Browser
          <ExternalLink className="w-4 h-4" />
        </a>

        {/* Download section */}
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-3"
          >
            <Download className="w-4 h-4" />
            <span>Download & Install Options</span>
            <svg
              className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {expanded && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* PWA Install */}
              <div>
                <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Progressive Web App (Install from Browser)
                </h5>
                <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Chrome className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-300 font-medium">Install as App</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Visit{' '}
                        <a
                          href={app.webUrl}
                          className="text-blue-400 hover:underline"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {app.webUrl.replace('https://', '')}
                        </a>{' '}
                        in Chrome/Edge/Safari → Click the install icon in the address bar or use Menu → &quot;Install
                        App&quot; / &quot;Add to Home Screen&quot;
                      </p>
                    </div>
                    {app.platforms.pwa && (
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full shrink-0">
                        Available
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile */}
              <div>
                <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Mobile
                </h5>
                <div className="grid grid-cols-2 gap-2">
                  <PlatformBadge
                    icon={Smartphone}
                    label="Google Play"
                    href={app.platforms.android}
                    available={!!app.platforms.android && app.platforms.android !== '#'}
                  />
                  <PlatformBadge
                    icon={Apple}
                    label="App Store"
                    href={app.platforms.ios}
                    available={!!app.platforms.ios && app.platforms.ios !== '#'}
                  />
                </div>
              </div>

              {/* Desktop */}
              <div>
                <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Desktop
                </h5>
                <div className="grid grid-cols-2 gap-2">
                  <PlatformBadge
                    icon={Apple}
                    label="macOS (.dmg)"
                    href={app.platforms.mac}
                    available={!!app.platforms.mac && app.platforms.mac !== '#'}
                  />
                  <PlatformBadge
                    icon={Monitor}
                    label="Windows (.exe)"
                    href={app.platforms.windows}
                    available={!!app.platforms.windows && app.platforms.windows !== '#'}
                  />
                  <PlatformBadge
                    icon={Cpu}
                    label="Linux (.AppImage)"
                    href={app.platforms.linux}
                    available={!!app.platforms.linux && app.platforms.linux !== '#'}
                  />
                  <PlatformBadge
                    icon={Layers}
                    label="Microsoft Store"
                    href={app.platforms.microsoft}
                    available={!!app.platforms.microsoft && app.platforms.microsoft !== '#'}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AppsPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      {/* Back nav */}
      <div className="border-b border-white/10 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              href="/"
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Back to One Last AI</span>
            </Link>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <span className="text-sm font-semibold">One Last AI Apps</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-300 text-sm mb-6">
              <Download className="w-4 h-4" />
              Download Our Apps
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold">
              <span className="bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                Get One Last AI
              </span>
              <br />
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                On Every Device
              </span>
            </h1>
            <p className="mt-6 text-lg text-gray-400 max-w-2xl mx-auto">
              Install our apps as native applications on your phone, tablet, or desktop.
              Use them offline, get push notifications, and enjoy a full-screen app experience.
            </p>

            {/* Platform summary */}
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              {[
                { icon: Chrome, label: 'PWA', status: 'Available' },
                { icon: Smartphone, label: 'Android', status: 'Coming Soon' },
                { icon: Apple, label: 'iOS', status: 'Coming Soon' },
                { icon: Monitor, label: 'Desktop', status: 'Coming Soon' },
              ].map((p) => (
                <div
                  key={p.label}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl"
                >
                  <p.icon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-300">{p.label}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      p.status === 'Available'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-yellow-500/10 text-yellow-500'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Apps Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>

        {/* How to Install PWA Section */}
        <div className="mt-20">
          <h2 className="text-2xl font-bold text-center mb-10">
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              How to Install as App (PWA)
            </span>
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Chrome / Edge (Desktop & Android)',
                steps: [
                  'Open the app URL in Chrome or Edge',
                  'Click the install icon (⊕) in the address bar',
                  'Or click Menu (⋮) → "Install App"',
                  'The app will open in its own window',
                ],
                icon: Chrome,
                color: 'from-blue-500 to-cyan-500',
              },
              {
                title: 'Safari (iPhone & iPad)',
                steps: [
                  'Open the app URL in Safari',
                  'Tap the Share button (↑)',
                  'Scroll down and tap "Add to Home Screen"',
                  'Tap "Add" to confirm',
                ],
                icon: Globe,
                color: 'from-sky-500 to-blue-500',
              },
              {
                title: 'Safari (macOS)',
                steps: [
                  'Open the app URL in Safari 17+',
                  'Click File → "Add to Dock"',
                  'Or click the Share button → "Add to Dock"',
                  'The app appears in your Dock',
                ],
                icon: Apple,
                color: 'from-gray-400 to-gray-600',
              },
            ].map((guide) => (
              <div
                key={guide.title}
                className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 hover:border-white/20 transition-colors"
              >
                <div
                  className={`w-12 h-12 bg-gradient-to-br ${guide.color} rounded-xl flex items-center justify-center mb-4`}
                >
                  <guide.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-4">{guide.title}</h3>
                <ol className="space-y-3">
                  {guide.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-white/10 rounded-full flex items-center justify-center text-xs font-bold text-gray-300 shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-sm text-gray-400">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>

        {/* Coming soon notice */}
        <div className="mt-16 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold text-white mb-2">Native Apps Coming Soon</h3>
          <p className="text-gray-400 max-w-2xl mx-auto">
            We&apos;re building native apps for Android (Google Play), iOS (App Store),
            macOS (.dmg), Windows (.exe), and Microsoft Store. In the meantime, install our
            Progressive Web Apps for the best experience — they work offline, send push
            notifications, and feel just like native apps.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              Google Play Store
            </span>
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              Apple App Store
            </span>
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              Microsoft Store
            </span>
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              macOS DMG
            </span>
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              Windows Installer
            </span>
            <span className="text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-gray-400">
              Linux AppImage
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} One Last AI. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
                Terms
              </Link>
              <Link href="/security" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
                Security
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
