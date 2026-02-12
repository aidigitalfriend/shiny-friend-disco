import HeroSectionGSAP from '@/components/HeroSectionGSAP';
import FeatureSection from '@/components/FeatureSection';
import TestimonialSection from '@/components/TestimonialSection';
import CommunityStats from '@/components/CommunityStats';
import NewsletterSection from '@/components/NewsletterSection';
import Link from 'next/link';
import Image from 'next/image';
import AgentShowcaseSection from '@/components/AgentShowcaseSection';
import AIShowcaseSection from '@/components/AIShowcaseSection';
import AgentCardsMarquee from '@/components/AgentCardsMarquee';

// Homepage showcasing the fixed design system
export default function HomePage() {
  // Stats for hero section - Fix #4: Visual Hierarchy
  const heroStats = [
    {
      number: '20+',
      label: 'AI Agents',
      description: 'Specialized personalities',
    },
    {
      number: '99.9%',
      label: 'Uptime',
      description: 'Enterprise reliability',
    },
    {
      number: '10K+',
      label: 'Users',
      description: 'Growing community',
    },
    {
      number: '24/7',
      label: 'Support',
      description: 'Always available',
    },
  ];

  // Platform features - Fix #1: Consistent grid layout
  const platformFeatures = [
    {
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
      title: 'AI-Powered Agents',
      description:
        'Access 18 specialized AI personalities including Einstein, Shakespeare, Tesla, and more. Each agent brings unique expertise to solve your specific challenges.',
      link: {
        text: 'Explore Agents',
        href: '/agents',
      },
    },
    {
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      ),
      title: 'Real-time Analytics',
      description:
        'Monitor your AI interactions with comprehensive dashboards, usage analytics, and performance insights in real-time.',
      link: {
        text: 'View Dashboard',
        href: '/dashboard',
      },
    },
    {
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
      ),
      title: 'Enterprise Security',
      description:
        'Bank-level encryption, SOC 2 compliance, and privacy-first architecture ensure your data stays protected and confidential.',
      link: {
        text: 'Security Details',
        href: '/security',
      },
    },
    {
      icon: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      title: 'Environment Configuration',
      description:
        'Set up API keys and configure multilingual AI services with our comprehensive environment variable guide.',
      link: {
        text: 'Configure Setup',
        href: '/config',
      },
    },
  ];

  return (
    <div className="min-h-screen">
      {/* GSAP Hero Section - Clean, professional animation */}
      <HeroSectionGSAP />

      {/* Agent Cards Marquee - Scrolling Cards */}
      <AgentCardsMarquee />

      {/* ━━━ Section 1: Real-time Analytics ━━━ Dark premium SaaS showcase */}
      <section className="py-24 md:py-32 bg-neural-950 overflow-hidden relative">
        {/* Gradient mesh aurora background */}
        <div className="absolute inset-0">
          <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-brand-600/20 rounded-full filter blur-[120px]"></div>
          <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-accent-600/15 rounded-full filter blur-[100px]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-brand-500/10 rounded-full filter blur-[150px]"></div>
        </div>
        {/* Subtle grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.02)_1px,transparent_1px)] bg-[size:60px_60px]"></div>

        <div className="container-custom relative z-10">
          {/* Centered header */}
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-brand-500/10 backdrop-blur-sm rounded-full text-brand-400 text-sm font-medium mb-6 border border-brand-500/20">
              <span className="w-2 h-2 bg-brand-400 rounded-full animate-pulse"></span>
              Real-time Analytics
            </span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight text-white">
              Monitor Your AI
              <span className="bg-gradient-to-r from-brand-400 via-accent-400 to-brand-300 bg-clip-text text-transparent"> In Real-time</span>
            </h2>
            <p className="text-lg text-neural-400 max-w-2xl mx-auto leading-relaxed">
              Comprehensive dashboards, usage analytics, and performance insights. Track conversations, measure engagement, and optimize your AI interactions.
            </p>
          </div>

          {/* Dashboard showcase with floating elements */}
          <div className="relative max-w-5xl mx-auto">
            {/* Main dashboard image with glow */}
            <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-brand-500/10">
              <div className="absolute inset-0 bg-gradient-to-t from-neural-950/80 via-transparent to-transparent z-10"></div>
              <div className="relative h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/analytics-dashboard.jpeg"
                  alt="Real-time Analytics Dashboard"
                  fill
                  sizes="(max-width: 768px) 100vw, 80vw"
                  className="object-cover"
                />
              </div>
              {/* Glass overlay stats bar */}
              <div className="absolute bottom-0 left-0 right-0 z-20 p-4 md:p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  {[
                    { value: '99.9%', label: 'Uptime', icon: '⚡' },
                    { value: '2.3M', label: 'API Calls', icon: '📊' },
                    { value: '<50ms', label: 'Response', icon: '🚀' },
                    { value: '24/7', label: 'Monitoring', icon: '👁️' },
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-white/5 backdrop-blur-xl rounded-xl p-3 md:p-4 border border-white/10 hover:bg-white/10 transition-all duration-300">
                      <div className="text-xl md:text-2xl mb-1">{stat.icon}</div>
                      <div className="text-xl md:text-2xl font-bold text-white">{stat.value}</div>
                      <div className="text-[10px] md:text-xs text-neural-400 uppercase tracking-wider">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating glass badge - top right */}
            <div className="absolute -top-5 -right-5 bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/10 shadow-xl hidden lg:flex items-center gap-3">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <div>
                <div className="text-sm font-bold text-white">Live</div>
                <div className="text-xs text-neural-400">Real-time Data</div>
              </div>
            </div>

            {/* Floating glass badge - bottom left */}
            <div className="absolute -bottom-5 -left-5 bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/10 shadow-xl hidden lg:flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 flex items-center justify-center">
                <span className="text-lg">📈</span>
              </div>
              <div>
                <div className="text-sm font-bold text-white">+147%</div>
                <div className="text-xs text-neural-400">This Month</div>
              </div>
            </div>
          </div>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-3 mt-14">
            {['Live Tracking', 'Usage Metrics', 'Performance Insights', 'Custom Dashboards', 'Data Export'].map((feature, idx) => (
              <span key={idx} className="px-5 py-2.5 bg-white/5 backdrop-blur-sm rounded-full text-sm text-neural-300 border border-white/10 hover:bg-white/10 hover:text-white transition-all duration-300 cursor-default">
                {feature}
              </span>
            ))}
          </div>

          {/* CTA */}
          <div className="text-center mt-10">
            <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-brand-600 to-accent-600 hover:from-brand-500 hover:to-accent-500 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 group">
              View Dashboard
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ━━━ Section 2: Enterprise Security ━━━ Clean premium trust section */}
      <section className="py-24 md:py-32 bg-white overflow-hidden relative">
        {/* Subtle dot grid pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.03)_1px,transparent_0)] bg-[size:40px_40px]"></div>

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-full text-emerald-600 text-sm font-medium mb-6 border border-emerald-200">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Enterprise Security
              </span>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight text-neural-900">
                Bank-Level
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent"> Protection</span>
              </h2>
              <p className="text-lg text-neural-500 mb-10 leading-relaxed">
                SOC 2 compliance, end-to-end encryption, and privacy-first architecture. Your data stays protected and confidential at all times.
              </p>

              {/* Security certifications bento grid */}
              <div className="grid grid-cols-2 gap-4 mb-10">
                {[
                  { icon: '🔐', title: 'E2E Encryption', desc: 'AES-256 standard' },
                  { icon: '🛡️', title: 'SOC 2 Type II', desc: 'Fully certified' },
                  { icon: '🌐', title: 'GDPR Ready', desc: 'EU compliant' },
                  { icon: '🏥', title: 'HIPAA', desc: 'Healthcare safe' },
                ].map((cert, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-gray-50 border border-neural-100 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/5 transition-all duration-300 group cursor-default">
                    <div className="text-2xl mb-2 group-hover:scale-110 transition-transform duration-300">{cert.icon}</div>
                    <div className="text-sm font-semibold text-neural-800">{cert.title}</div>
                    <div className="text-xs text-neural-500">{cert.desc}</div>
                  </div>
                ))}
              </div>

              <Link href="/security" className="inline-flex items-center gap-2 px-8 py-4 bg-neural-900 hover:bg-neural-800 text-white font-semibold rounded-xl transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 group">
                Security Details
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>

            {/* Right - Security visualization */}
            <div className="relative">
              <div className="relative rounded-3xl overflow-hidden h-[460px] md:h-[520px] bg-gradient-to-br from-neural-900 via-neural-800 to-neural-900 border border-neural-700/50 shadow-2xl">
                {/* Animated glow layers */}
                <div className="absolute inset-0">
                  <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-emerald-500/20 rounded-full filter blur-[80px] animate-pulse"></div>
                  <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-teal-500/15 rounded-full filter blur-[60px] animate-pulse [animation-delay:1s]"></div>
                </div>
                {/* Grid pattern */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.03)_1px,transparent_1px)] bg-[size:30px_30px]"></div>

                {/* Shield center with animated rings */}
                <div className="absolute inset-0 flex items-center justify-center z-10">
                  <div className="relative">
                    <div className="w-32 h-32 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-sm border border-emerald-500/30 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                      </div>
                    </div>
                    {/* Animated ripple rings */}
                    <div className="absolute inset-0 -m-8 rounded-full border border-emerald-500/10 animate-ping [animation-duration:3s]"></div>
                    <div className="absolute inset-0 -m-16 rounded-full border border-emerald-500/5 animate-ping [animation-duration:4s]"></div>
                  </div>
                </div>

                {/* Floating glass badges inside */}
                <div className="absolute top-6 left-6 bg-white/5 backdrop-blur-xl rounded-xl p-3 border border-white/10 z-20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                    <span className="text-xs text-emerald-400 font-medium">All Systems Secure</span>
                  </div>
                </div>
                <div className="absolute bottom-6 right-6 bg-white/5 backdrop-blur-xl rounded-xl p-3 border border-white/10 z-20">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neural-300">Uptime</span>
                    <span className="text-xs text-emerald-400 font-bold">99.99%</span>
                  </div>
                </div>
                <div className="absolute top-6 right-6 bg-white/5 backdrop-blur-xl rounded-xl p-3 border border-white/10 z-20">
                  <span className="text-xs text-neural-300">🔒 256-bit SSL</span>
                </div>
                <div className="absolute bottom-6 left-6 bg-white/5 backdrop-blur-xl rounded-xl p-3 border border-white/10 z-20">
                  <span className="text-xs text-neural-300">🛡️ Zero Breaches</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ Section 3: Environment Config ━━━ Bento grid with code editor */}
      <section className="py-24 md:py-32 bg-gradient-to-b from-gray-50 to-white overflow-hidden relative">
        <div className="container-custom relative z-10">
          {/* Centered header */}
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-violet-50 rounded-full text-violet-600 text-sm font-medium mb-6 border border-violet-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Quick Setup
            </span>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight text-neural-900">
              Configure Your
              <span className="bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent"> AI Stack</span>
            </h2>
            <p className="text-lg text-neural-500 max-w-2xl mx-auto leading-relaxed">
              Set up your AI services in minutes. Multi-provider support, simple API key management, and comprehensive documentation.
            </p>
          </div>

          {/* Bento grid layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {/* Large card - Code editor mockup */}
            <div className="md:col-span-2 bg-neural-900 rounded-2xl overflow-hidden border border-neural-800 shadow-xl hover:shadow-2xl transition-shadow duration-300">
              <div className="flex items-center gap-2 px-4 py-3 bg-neural-800/50 border-b border-neural-700/50">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400/80"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-400/80"></div>
                  <div className="w-3 h-3 rounded-full bg-green-400/80"></div>
                </div>
                <span className="text-xs text-neural-500 ml-2 font-mono">.env.local</span>
              </div>
              <div className="p-6 font-mono text-sm leading-loose">
                <div><span className="text-neural-500"># AI Provider Keys</span></div>
                <div><span className="text-violet-400">OPENAI_API_KEY</span><span className="text-neural-600">=</span><span className="text-emerald-400">sk-...your-key</span></div>
                <div><span className="text-violet-400">ANTHROPIC_API_KEY</span><span className="text-neural-600">=</span><span className="text-emerald-400">sk-ant-...key</span></div>
                <div><span className="text-violet-400">GEMINI_API_KEY</span><span className="text-neural-600">=</span><span className="text-emerald-400">AIza...key</span></div>
                <div className="mt-3"><span className="text-neural-500"># Configuration</span></div>
                <div><span className="text-violet-400">AI_MODEL</span><span className="text-neural-600">=</span><span className="text-amber-400">gpt-4o</span></div>
                <div><span className="text-violet-400">LANGUAGE</span><span className="text-neural-600">=</span><span className="text-amber-400">en</span></div>
              </div>
            </div>

            {/* Steps card - gradient */}
            <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-6 text-white shadow-xl shadow-violet-500/10">
              <h3 className="text-lg font-bold mb-6">3 Easy Steps</h3>
              <div className="space-y-6">
                {[
                  { step: '01', title: 'Add API Keys', desc: 'Enter your provider credentials' },
                  { step: '02', title: 'Choose Model', desc: 'Select your preferred AI' },
                  { step: '03', title: 'Go Live', desc: 'Start building with AI' },
                ].map((s, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="text-2xl font-black text-white/20 leading-none">{s.step}</div>
                    <div>
                      <div className="text-sm font-semibold">{s.title}</div>
                      <div className="text-xs text-white/70">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Supported providers */}
            <div className="bg-white rounded-2xl p-6 border border-neural-100 shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="text-xs text-neural-400 uppercase tracking-wider mb-4 font-medium">Supported Providers</div>
              <div className="grid grid-cols-3 gap-2.5">
                {['OpenAI', 'Claude', 'Gemini', 'Mistral', 'Llama', 'Groq'].map((p, idx) => (
                  <div key={idx} className="text-center py-2.5 px-2 rounded-xl bg-gray-50 border border-neural-100 text-xs font-medium text-neural-600 hover:border-violet-200 hover:text-violet-600 hover:bg-violet-50 transition-all duration-300 cursor-default">
                    {p}
                  </div>
                ))}
              </div>
            </div>

            {/* Feature highlights */}
            <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-neural-100 shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { icon: '🔑', title: 'API Key Vault', desc: 'Secure storage' },
                  { icon: '🌍', title: 'Multi-language', desc: '30+ languages' },
                  { icon: '📚', title: 'Full Docs', desc: 'Step-by-step' },
                  { icon: '⚡', title: 'Hot Reload', desc: 'Instant updates' },
                ].map((f, idx) => (
                  <div key={idx} className="text-center group cursor-default">
                    <div className="text-3xl mb-2 group-hover:scale-110 transition-transform duration-300">{f.icon}</div>
                    <div className="text-sm font-semibold text-neural-800">{f.title}</div>
                    <div className="text-xs text-neural-500">{f.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-12">
            <Link href="/config" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:-translate-y-0.5 group">
              Configure Setup
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* AI Showcase Section - Animated screenshots */}
      <AIShowcaseSection />

      {/* Canvas Builder Section - AI App Generator */}
      <section className="section-padding bg-gradient-to-br from-neural-900 via-indigo-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500 rounded-full filter blur-3xl"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/20 rounded-full text-indigo-300 text-sm font-medium mb-6">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                NEW: Canvas Builder
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Build Apps with
                <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                  {' '}
                  AI-Powered{' '}
                </span>
                Canvas
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Transform your ideas into fully functional web applications in
                seconds. Our Canvas Builder uses advanced AI to generate
                beautiful, responsive HTML applications from simple text
                descriptions.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  'Generate complete web apps from text prompts',
                  'Multiple AI models including Gemini Pro',
                  'Live preview with code export',
                  'Iterative refinement with AI assistant',
                  'Pre-built templates for quick starts',
                ].map((feature, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-3 text-neural-200"
                  >
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-500/30 rounded-full flex items-center justify-center">
                      <svg
                        className="w-4 h-4 text-indigo-400"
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
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/canvas-app"
                  className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-indigo-500/30 group"
                >
                  Launch Canvas Builder
                  <svg
                    className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2 px-8 py-4 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-xl transition-all"
                >
                  View Documentation
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="bg-[#1e1e2e] rounded-2xl shadow-2xl overflow-hidden border border-white/10">
                <div className="flex items-center gap-2 px-4 py-3 bg-[#161622] border-b border-white/5">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <span className="text-xs text-gray-400 ml-2">
                    Canvas Builder
                  </span>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                      <span className="text-indigo-400 text-sm font-mono">
                        Prompt:
                      </span>
                      <span className="text-gray-300 text-sm">
                        &quot;Create a modern SaaS landing page...&quot;
                      </span>
                    </div>
                    <div className="h-px bg-white/10 my-4"></div>
                    <div className="bg-[#252536] rounded-lg p-4 border border-white/5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs text-gray-400">
                          Generated Preview
                        </span>
                        <span className="text-xs text-green-400">
                          ✓ Complete
                        </span>
                      </div>
                      <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-lg h-32 flex items-center justify-center">
                        <span className="text-gray-400 text-sm">
                          Live Preview Area
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-10 w-10 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Data Generator Section - Mirror layout of Canvas */}
      <section className="section-padding bg-gradient-to-br from-emerald-900 via-green-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500 rounded-full filter blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-green-500 rounded-full filter blur-3xl"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Visual/Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative">
                <div className="relative rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
                  <Image
                    src="/images/products/data-generator.jpeg"
                    alt="AI Data Generator"
                    width={600}
                    height={400}
                    className="w-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-xl">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                </div>
              </div>
              {/* Floating stats */}
              <div className="absolute -top-4 -left-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-emerald-400">50+</div>
                <div className="text-xs text-neural-300">Data Templates</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/20 rounded-full text-emerald-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
                AI Data Generator
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Generate Test Data
                <span className="bg-gradient-to-r from-emerald-400 to-green-400 bg-clip-text text-transparent"> in Seconds</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Create realistic test data for your applications instantly. Choose from pre-built templates or customize your own schema with AI assistance.
              </p>
              <ul className="space-y-4 mb-8">
                {['50+ pre-built data templates', 'Custom schema builder', 'Export to JSON, CSV, SQL', 'AI-powered realistic data', 'Batch generation support'].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-neural-200">
                    <span className="flex-shrink-0 w-6 h-6 bg-emerald-500/30 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4">
                <Link href="/tools/data-generator" className="inline-flex items-center gap-2 px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-emerald-500/30 group">
                  Generate Data
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="/docs/data-generator" className="inline-flex items-center gap-2 px-8 py-4 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-xl transition-all">
                  View Documentation
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section - Dark Theme Updated */}
      <TestimonialSection />

      {/* Community Stats Section */}
      <CommunityStats />

      {/* FAQ Section - Image Left, Content Right */}
      <section className="section-padding bg-gradient-to-br from-violet-900 via-purple-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-violet-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500 rounded-full filter blur-3xl animate-pulse"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/10 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/faq-support.jpeg"
                  alt="FAQ & Support"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">❓</span>
              </div>
              {/* Floating badge */}
              <div className="absolute -top-4 -right-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-violet-400">24/7</div>
                <div className="text-xs text-neural-300">Support Ready</div>
              </div>
            </div>
            
            {/* Right - FAQ Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-violet-500/20 rounded-full text-violet-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                FAQ Center
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Frequently Asked
                <span className="bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent"> Questions</span>
              </h2>
              <div className="space-y-6">
                {[
                  { q: 'How do I get started?', a: 'Sign up, choose your AI agents, and start chatting within minutes.' },
                  { q: 'What AI agents are available?', a: '20+ specialized personalities including Einstein, Tech Wizard, and more.' },
                  { q: 'Is my data secure?', a: 'Bank-level encryption, SOC 2 compliance, and privacy-first architecture.' },
                  { q: 'What pricing plans exist?', a: 'Simple per-agent pricing: $1/day, $5/week, or $15/month.' },
                ].map((item, idx) => (
                  <div key={idx} className="border-l-4 border-violet-500 pl-6 hover:border-violet-300 transition-colors">
                    <h3 className="text-lg font-bold mb-2 text-white">{item.q}</h3>
                    <p className="text-neural-300">{item.a}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8">
                <Link href="/support/faqs" className="inline-flex items-center gap-2 px-8 py-4 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-violet-500/30 group">
                  View All FAQs
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* News Section - Content Left, Image Right */}
      <section className="section-padding bg-gradient-to-br from-amber-900 via-orange-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500 rounded-full filter blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500 rounded-full filter blur-3xl"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/20 rounded-full text-amber-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
                Latest Updates
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                News &
                <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent"> Updates</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Stay informed about new features, platform improvements, and exciting announcements from One Last AI.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { date: 'Jan 19, 2026', title: 'New Voice-to-Voice Agent Available', category: 'Feature' },
                  { date: 'Jan 15, 2026', title: 'One Last AI Reaches 10K Active Users', category: 'Milestone' },
                  { date: 'Jan 10, 2026', title: 'Enterprise Security Enhancements', category: 'Security' },
                ].map((news, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10 hover:border-amber-500/50 transition-colors">
                    <div className="flex-shrink-0 w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <span className="text-amber-400 text-lg">📰</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-white">{news.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-amber-400">{news.category}</span>
                        <span className="text-xs text-neural-400">•</span>
                        <span className="text-xs text-neural-400">{news.date}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/resources/news" className="inline-flex items-center gap-2 px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-amber-500/30 group">
                View All News
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/10 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/news-updates.jpeg"
                  alt="Latest News & Updates"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">📢</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-amber-400">Fresh</div>
                <div className="text-xs text-neural-300">Daily Updates</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Integration Partners Section - Image Left, Content Right */}
      <section className="section-padding bg-gradient-to-br from-cyan-900 via-teal-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-teal-500 rounded-full filter blur-3xl animate-pulse"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[450px]">
              <Image
                src="/images/products/integrations.jpeg"
                alt="Integrations & Partnerships"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/10 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-gradient-to-br from-cyan-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">🔗</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-cyan-400">20+</div>
                <div className="text-xs text-neural-300">Integrations</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/20 rounded-full text-cyan-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Integrations
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Connect Your
                <span className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent"> Favorite Tools</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Seamlessly integrate with the tools and platforms you already use. Our API and webhooks make it easy to connect.
              </p>
              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { name: 'Slack', icon: '💬' },
                  { name: 'Teams', icon: '🤖' },
                  { name: 'Zapier', icon: '⚡' },
                  { name: 'Discord', icon: '👾' },
                  { name: 'Twilio', icon: '📞' },
                  { name: 'OpenAI', icon: '🧠' },
                ].map((partner, idx) => (
                  <div key={idx} className="text-center p-4 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-500/50 transition-colors">
                    <div className="text-2xl mb-1">{partner.icon}</div>
                    <p className="font-medium text-sm text-neural-200">{partner.name}</p>
                  </div>
                ))}
              </div>
              <Link href="/about/partnerships" className="inline-flex items-center gap-2 px-8 py-4 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-cyan-500/30 group">
                Explore Integrations
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Roadmap Section - Content Left, Image Right */}
      <section className="section-padding bg-gradient-to-br from-rose-900 via-pink-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500 rounded-full filter blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-pink-500 rounded-full filter blur-3xl"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/20 rounded-full text-rose-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Product Roadmap
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                What's Coming
                <span className="bg-gradient-to-r from-rose-400 to-pink-400 bg-clip-text text-transparent"> Next</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                See what we're building next. Our transparent roadmap keeps you informed about upcoming features.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { quarter: 'Q1 2026', features: ['Multi-language Support', 'Real-time Translation', 'Enterprise SSO'], status: 'In Progress' },
                  { quarter: 'Q2 2026', features: ['AI Agent Marketplace', 'White-label Solution', 'Advanced API'], status: 'Planned' },
                ].map((roadmap, idx) => (
                  <div key={idx} className="p-4 bg-white/5 rounded-xl border border-white/10 hover:border-rose-500/50 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-bold text-white">{roadmap.quarter}</h3>
                      <span className={`text-xs font-medium px-3 py-1 rounded-full ${roadmap.status === 'In Progress' ? 'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'}`}>
                        {roadmap.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {roadmap.features.map((f, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-white/10 rounded text-neural-200">{f}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/community/roadmap" className="inline-flex items-center gap-2 px-8 py-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-rose-500/30 group">
                View Full Roadmap
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/10 overflow-hidden h-[400px] md:h-[450px]">
                <Image
                  src="/images/products/roadmap.jpeg"
                  alt="Product Roadmap"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">🚀</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-rose-400">2026</div>
                <div className="text-xs text-neural-300">Big Plans</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Security Section - Image Left, Content Right */}
      <section className="section-padding bg-gradient-to-br from-slate-900 via-gray-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-slate-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-gray-500 rounded-full filter blur-3xl animate-pulse"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[450px]">
              <Image
                src="/images/products/security-trust.jpeg"
                alt="Enterprise Security"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/10 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-gradient-to-br from-slate-500 to-gray-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">🛡️</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-green-400">100%</div>
                <div className="text-xs text-neural-300">Secure</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-slate-500/20 rounded-full text-slate-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Enterprise Trust
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Security &
                <span className="bg-gradient-to-r from-slate-400 to-gray-400 bg-clip-text text-transparent"> Compliance</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Meet the highest security and compliance standards. Your data is protected with enterprise-grade security.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { badge: '🔒', title: 'SOC 2 Type II', desc: 'Security verified' },
                  { badge: '🌍', title: 'GDPR Compliant', desc: 'EU data protection' },
                  { badge: '🛡️', title: 'ISO 27001', desc: 'Info security' },
                  { badge: '✅', title: 'HIPAA Ready', desc: 'Healthcare ready' },
                ].map((trust, idx) => (
                  <div key={idx} className="text-center p-4 bg-white/5 border border-white/10 rounded-xl hover:border-slate-500/50 transition-colors">
                    <div className="text-2xl mb-1">{trust.badge}</div>
                    <h4 className="font-bold text-sm text-white">{trust.title}</h4>
                    <p className="text-xs text-neural-400">{trust.desc}</p>
                  </div>
                ))}
              </div>
              <Link href="/security" className="inline-flex items-center gap-2 px-8 py-4 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-slate-500/30 group">
                Learn About Security
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Section - Content Left, Image Right */}
      <NewsletterSection />

      {/* Pricing Section - Image Left, Content Right */}
      <section className="section-padding bg-gradient-to-br from-blue-900 via-indigo-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl animate-pulse"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[500px]">
              <Image
                src="/images/products/pricing-plans.jpeg"
                alt="Simple Pricing"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/10 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">💎</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-blue-400">Save</div>
                <div className="text-xs text-neural-300">Up to 37%</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 rounded-full text-blue-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Simple Pricing
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Transparent
                <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent"> Pricing</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Choose the plan that works for you. Simple per-agent pricing with no hidden fees.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { name: 'Daily', price: '$1/day', desc: 'Perfect for trying out' },
                  { name: 'Weekly', price: '$5/week', desc: 'Save 29% - Popular choice', highlight: true },
                  { name: 'Monthly', price: '$15/month', desc: 'Save 37% - Best value' },
                ].map((plan, idx) => (
                  <div key={idx} className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${plan.highlight ? 'bg-blue-500/20 border-blue-500/50' : 'bg-white/5 border-white/10 hover:border-blue-500/50'}`}>
                    <div>
                      <h4 className="font-bold text-white">{plan.name}</h4>
                      <p className="text-sm text-neural-400">{plan.desc}</p>
                    </div>
                    <div className="text-xl font-bold text-blue-400">{plan.price}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <Link href="/pricing/overview" className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-blue-500/30 group">
                  View All Plans
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="/agents" className="inline-flex items-center gap-2 px-8 py-4 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-xl transition-all">
                  Browse Agents
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section - Content Left, Image Right */}
      <section className="section-padding bg-gradient-to-br from-fuchsia-900 via-purple-900 to-neural-800 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-fuchsia-500 rounded-full filter blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500 rounded-full filter blur-3xl"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-fuchsia-500/20 rounded-full text-fuchsia-300 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Why Choose Us
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Why Thousands
                <span className="bg-gradient-to-r from-fuchsia-400 to-purple-400 bg-clip-text text-transparent"> Choose Us</span>
              </h2>
              <p className="text-lg text-neural-300 mb-8 leading-relaxed">
                Industry-leading features, exceptional support, and a platform built for your success.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { icon: '🚀', title: 'Lightning Fast', desc: 'Deploy in minutes' },
                  { icon: '🔒', title: 'Enterprise Security', desc: 'Bank-level encryption' },
                  { icon: '📊', title: 'Real-time Analytics', desc: 'Monitor everything' },
                  { icon: '🌍', title: 'Global Scale', desc: '100+ countries' },
                  { icon: '🤖', title: 'AI Expertise', desc: 'Built by pioneers' },
                  { icon: '💬', title: '24/7 Support', desc: 'Always available' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/10 hover:border-fuchsia-500/50 transition-colors">
                    <div className="text-2xl">{item.icon}</div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{item.title}</h4>
                      <p className="text-xs text-neural-400">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/about" className="inline-flex items-center gap-2 px-8 py-4 bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-fuchsia-500/30 group">
                Learn More About Us
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/10 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/why-choose-us.jpeg"
                  alt="Why Choose One Last AI"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-fuchsia-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">⭐</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hidden lg:block">
                <div className="text-2xl font-bold text-fuchsia-400">10K+</div>
                <div className="text-xs text-neural-300">Happy Users</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Image Left, Content Right */}
      <section className="section-padding bg-gradient-to-br from-neural-900 via-neural-800 to-neural-900 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-brand-500 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-500 rounded-full filter blur-3xl animate-pulse"></div>
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[350px] md:h-[400px]">
              <Image
                src="/images/products/transform-workflow.jpeg"
                alt="Transform Your Workflow"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/10 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-gradient-to-br from-brand-500 to-accent-600 rounded-2xl flex items-center justify-center shadow-xl">
                <span className="text-4xl">✨</span>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Ready to Transform
                <span className="bg-gradient-to-r from-brand-400 to-accent-400 bg-clip-text text-transparent"> Your Workflow?</span>
              </h2>
              <p className="text-xl text-neural-300 mb-8 leading-relaxed">
                Join thousands of professionals who trust our AI platform for their most important work. Start your journey today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-brand-500/30 group">
                  Contact Us
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="/demo" className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-white/30 hover:bg-white/10 text-white font-semibold rounded-xl transition-all">
                  Schedule Demo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
