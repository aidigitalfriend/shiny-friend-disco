import HeroSectionGSAP from '@/components/HeroSectionGSAP';
import TestimonialSection from '@/components/TestimonialSection';
import CommunityStats from '@/components/CommunityStats';
import NewsletterSection from '@/components/NewsletterSection';
import Link from 'next/link';
import Image from 'next/image';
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



  return (
    <div className="min-h-screen">
      {/* GSAP Hero Section - Clean, professional animation */}
      <HeroSectionGSAP />

      {/* Agent Cards Marquee - Scrolling Cards */}
      <AgentCardsMarquee />

      {/* Real-time Analytics Section - Image Left */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[450px]">
                <Image
                  src="/images/products/analytics-dashboard.jpeg"
                  alt="Real-time Analytics"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">📊</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">Live</div>
                <div className="text-xs text-slate-600">Real-time Data</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Real-time Analytics
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Monitor Your AI
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> In Real-time</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Comprehensive dashboards, usage analytics, and performance insights. Track conversations, measure engagement, and optimize your AI interactions.
              </p>
              <ul className="space-y-4 mb-8">
                {['Live conversation tracking', 'Usage & engagement metrics', 'Performance insights', 'Custom reporting dashboards', 'Export data anytime'].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-slate-700">
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/30 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                View Dashboard
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Security Section - Image Right */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Enterprise Security
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Bank-Level
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Protection</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                SOC 2 compliance, end-to-end encryption, and privacy-first architecture. Your data stays protected and confidential at all times.
              </p>
              <ul className="space-y-4 mb-8">
                {['End-to-end encryption', 'SOC 2 Type II certified', 'GDPR & HIPAA compliant', 'Privacy-first architecture', 'Regular security audits'].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-slate-700">
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/30 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/security" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                Security Details
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[450px]">
                <Image
                  src="/images/products/integrations.jpeg"
                  alt="Enterprise Security - Security Settings & 2FA"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">🔒</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-green-600">100%</div>
                <div className="text-xs text-slate-600">Secure</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Environment Configuration Section - Image Left */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[450px]">
                <Image
                  src="/images/showcase/agent-chat.jpg"
                  alt="Neural Config - AI Environment Setup"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">⚙️</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">Easy</div>
                <div className="text-xs text-slate-600">Setup</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Environment Setup
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Configure Your
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> AI Services</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Set up API keys and configure multilingual AI services with our comprehensive environment variable guide. Quick setup, powerful results.
              </p>
              <ul className="space-y-4 mb-8">
                {['Simple API key setup', 'Multi-provider support', 'Environment variables guide', 'Multilingual AI services', 'Detailed documentation'].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-slate-700">
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/30 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/config" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                Configure Setup
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* AI Showcase Section - Animated screenshots */}
      <AIShowcaseSection />

      {/* Canvas Builder Section - AI App Generator */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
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
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Build Apps with
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent">
                  {' '}
                  AI-Powered{' '}
                </span>
                Canvas
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Transform your ideas into fully functional web applications in
                seconds. Our Canvas Builder uses advanced AI to generate
                beautiful, responsive HTML applications from simple text
                descriptions.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  'Generate complete web apps from text prompts',
                  'Advanced AI-powered code generation',
                  'Live preview with code export',
                  'Iterative refinement with AI assistant',
                  'Pre-built templates for quick starts',
                ].map((feature, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-3 text-slate-700"
                  >
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/30 rounded-full flex items-center justify-center">
                      <svg
                        className="w-4 h-4 text-purple-500"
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
                  href="https://studio.onelastai.co"
                  className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group"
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
                  className="inline-flex items-center gap-2 px-8 py-4 border border-white/60 bg-white/50 hover:bg-white/70 text-slate-700 font-semibold rounded-xl transition-all"
                >
                  View Documentation
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="bg-white/30 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden border border-white/50">
                <div className="flex items-center gap-2 px-4 py-3 bg-white/20 backdrop-blur-sm border-b border-white/40">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <span className="text-xs text-slate-500 ml-2">
                    Canvas Builder
                  </span>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                      <span className="text-purple-500 text-sm font-mono">
                        Prompt:
                      </span>
                      <span className="text-slate-600 text-sm">
                        &quot;Create a modern SaaS landing page...&quot;
                      </span>
                    </div>
                    <div className="h-px bg-purple-200/50 my-4"></div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 border border-white/40">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs text-slate-500">
                          Generated Preview
                        </span>
                        <span className="text-xs text-green-600">
                          ✓ Complete
                        </span>
                      </div>
                      <div className="bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-lg h-32 flex items-center justify-center">
                        <span className="text-slate-500 text-sm">
                          Live Preview Area
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-10 w-10 text-purple-600"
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
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Visual/Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative">
                <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden">
                  <Image
                    src="/images/products/data-generator.jpeg"
                    alt="AI Data Generator"
                    width={600}
                    height={400}
                    className="w-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                </div>
              </div>
              {/* Floating stats */}
              <div className="absolute -top-4 -left-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">50+</div>
                <div className="text-xs text-slate-600">Data Templates</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
                AI Data Generator
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Generate Test Data
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> in Seconds</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Create realistic test data for your applications instantly. Choose from pre-built templates or customize your own schema with AI assistance.
              </p>
              <ul className="space-y-4 mb-8">
                {['50+ pre-built data templates', 'Custom schema builder', 'Export to JSON, CSV, SQL', 'AI-powered realistic data', 'Batch generation support'].map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3 text-slate-700">
                    <span className="flex-shrink-0 w-6 h-6 bg-purple-500/30 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4">
                <Link href="/tools/data-generator" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                  Generate Data
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="/docs/data-generator" className="inline-flex items-center gap-2 px-8 py-4 border border-white/60 bg-white/50 hover:bg-white/70 text-slate-700 font-semibold rounded-xl transition-all">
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
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/news-updates.jpeg"
                  alt="AI Agent Support & Monitoring"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">❓</span>
              </div>
              {/* Floating badge */}
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">24/7</div>
                <div className="text-xs text-slate-600">Support Ready</div>
              </div>
            </div>
            
            {/* Right - FAQ Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                FAQ Center
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Frequently Asked
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Questions</span>
              </h2>
              <div className="space-y-6">
                {[
                  { q: 'How do I get started?', a: 'Sign up, choose your AI agents, and start chatting within minutes.' },
                  { q: 'What AI agents are available?', a: '20+ specialized personalities including Einstein, Tech Wizard, and more.' },
                  { q: 'Is my data secure?', a: 'Bank-level encryption, SOC 2 compliance, and privacy-first architecture.' },
                  { q: 'What pricing plans exist?', a: 'Simple per-agent pricing: $5/day, $7/week, $30/month, or $300/year per agent — one-time purchase, no auto-renewal.' },
                ].map((item, idx) => (
                  <div key={idx} className="border-l-4 border-purple-400 pl-6 hover:border-purple-600 transition-colors">
                    <h3 className="text-lg font-bold mb-2 text-slate-800">{item.q}</h3>
                    <p className="text-slate-600">{item.a}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8">
                <Link href="/support/faqs" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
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
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
                Latest Updates
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                News &
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Updates</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Stay informed about new features, platform improvements, and exciting announcements from One Last AI.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { date: 'Jan 19, 2026', title: 'New Voice-to-Voice Agent Available', category: 'Feature' },
                  { date: 'Jan 15, 2026', title: 'One Last AI Reaches 10K Active Users', category: 'Milestone' },
                  { date: 'Jan 10, 2026', title: 'Enterprise Security Enhancements', category: 'Security' },
                ].map((news, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 bg-white/30 backdrop-blur-xl rounded-xl border border-white/50 hover:border-purple-400/60 transition-colors">
                    <div className="flex-shrink-0 w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                      <span className="text-purple-500 text-lg">📰</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800">{news.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-purple-500">{news.category}</span>
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs text-slate-500">{news.date}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/resources/news" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                View All News
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/roadmap.jpeg"
                  alt="Latest News & Activity Updates"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">📢</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">Fresh</div>
                <div className="text-xs text-slate-600">Daily Updates</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Integration Partners Section - Image Left, Content Right */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[450px]">
              <Image
                src="/images/products/environment-config.jpeg"
                alt="API Integrations & Partner Monitoring"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/50 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">🔗</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">20+</div>
                <div className="text-xs text-slate-600">Integrations</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Integrations
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Connect Your
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Favorite Tools</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Seamlessly integrate with the tools and platforms you already use. Our API and webhooks make it easy to connect.
              </p>
              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { name: 'Slack', icon: '💬' },
                  { name: 'Teams', icon: '🤖' },
                  { name: 'Zapier', icon: '⚡' },
                  { name: 'Discord', icon: '👾' },
                  { name: 'Twilio', icon: '📞' },
                  { name: 'AI Engine', icon: '🧠' },
                ].map((partner, idx) => (
                  <div key={idx} className="text-center p-4 rounded-xl bg-white/30 backdrop-blur-xl border border-white/50 hover:border-purple-400/60 transition-colors">
                    <div className="text-2xl mb-1">{partner.icon}</div>
                    <p className="font-medium text-sm text-slate-700">{partner.name}</p>
                  </div>
                ))}
              </div>
              <Link href="/about/partnerships" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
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
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Product Roadmap
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                What's Coming
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Next</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                See what we're building next. Our transparent roadmap keeps you informed about upcoming features.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { quarter: 'Q1 2026', features: ['Multi-language Support', 'Real-time Translation', 'Enterprise SSO'], status: 'In Progress' },
                  { quarter: 'Q2 2026', features: ['AI Agent Marketplace', 'White-label Solution', 'Advanced API'], status: 'Planned' },
                ].map((roadmap, idx) => (
                  <div key={idx} className="p-4 bg-white/30 backdrop-blur-xl rounded-xl border border-white/50 hover:border-purple-400/60 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-bold text-slate-800">{roadmap.quarter}</h3>
                      <span className={`text-xs font-medium px-3 py-1 rounded-full ${roadmap.status === 'In Progress' ? 'bg-purple-500/20 text-purple-600' : 'bg-indigo-500/20 text-indigo-600'}`}>
                        {roadmap.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {roadmap.features.map((f, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-white/40 rounded text-slate-700">{f}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/community/roadmap" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                View Full Roadmap
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[450px]">
                <Image
                  src="/images/products/why-choose-us.jpeg"
                  alt="Feature Roadmap & Usage Trends"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">🚀</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">2026</div>
                <div className="text-xs text-slate-600">Big Plans</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Security Section - Image Left, Content Right */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[450px]">
              <Image
                src="/images/products/enterprise-security.jpeg"
                alt="Trust & Security Analytics"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/50 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">🛡️</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-green-600">100%</div>
                <div className="text-xs text-slate-600">Secure</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Enterprise Trust
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Security &
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Compliance</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Meet the highest security and compliance standards. Your data is protected with enterprise-grade security.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { badge: '🔒', title: 'SOC 2 Type II', desc: 'Security verified' },
                  { badge: '🌍', title: 'GDPR Compliant', desc: 'EU data protection' },
                  { badge: '🛡️', title: 'ISO 27001', desc: 'Info security' },
                  { badge: '✅', title: 'HIPAA Ready', desc: 'Healthcare ready' },
                ].map((trust, idx) => (
                  <div key={idx} className="text-center p-4 bg-white/30 backdrop-blur-xl border border-white/50 rounded-xl hover:border-purple-400/60 transition-colors">
                    <div className="text-2xl mb-1">{trust.badge}</div>
                    <h4 className="font-bold text-sm text-slate-800">{trust.title}</h4>
                    <p className="text-xs text-slate-500">{trust.desc}</p>
                  </div>
                ))}
              </div>
              <Link href="/security" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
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
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[400px] md:h-[500px]">
              <Image
                src="/images/products/newsletter.jpeg"
                alt="Agent Pricing Plans"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/50 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">💎</span>
              </div>
              <div className="absolute -top-4 -right-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">Save</div>
                <div className="text-xs text-slate-600">Up to 37%</div>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Simple Pricing
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Transparent
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Pricing</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                Choose the plan that works for you. Simple per-agent pricing with no hidden fees.
              </p>
              <div className="space-y-4 mb-8">
                {[
                  { name: 'Daily', price: '$5/day', desc: 'Perfect for trying out' },
                  { name: 'Weekly', price: '$7/week', desc: 'Save 80% vs daily', highlight: true },
                  { name: 'Monthly', price: '$30/month', desc: 'Save 80% vs daily' },
                  { name: 'Yearly', price: '$300/year', desc: 'Save 84% vs daily' },
                ].map((plan, idx) => (
                  <div key={idx} className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${plan.highlight ? 'bg-purple-500/20 border-purple-500/50' : 'bg-white/30 backdrop-blur-xl border-white/50 hover:border-purple-400/60'}`}>
                    <div>
                      <h4 className="font-bold text-slate-800">{plan.name}</h4>
                      <p className="text-sm text-slate-500">{plan.desc}</p>
                    </div>
                    <div className="text-right">
                      {'originalPrice' in plan && plan.originalPrice && (
                        <div className="text-sm text-gray-500 line-through">{plan.originalPrice}</div>
                      )}
                      <div className="text-xl font-bold text-purple-500">{plan.price}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4">
                <Link href="/overview" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                  View All Plans
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="https://onelastai.co/agents" className="inline-flex items-center gap-2 px-8 py-4 border border-white/60 bg-white/50 hover:bg-white/70 text-slate-700 font-semibold rounded-xl transition-all">
                  Browse Agents
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section - Content Left, Image Right */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Content */}
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-full text-purple-600 text-sm font-medium mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Why Choose Us
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Why Thousands
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Choose Us</span>
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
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
                  <div key={idx} className="flex items-center gap-3 p-3 bg-white/30 backdrop-blur-xl rounded-xl border border-white/50 hover:border-purple-400/60 transition-colors">
                    <div className="text-2xl">{item.icon}</div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link href="/about" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                Learn More About Us
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
            
            {/* Right - Image */}
            <div className="relative">
              <div className="relative rounded-2xl shadow-2xl border border-white/50 overflow-hidden h-[400px] md:h-[500px]">
                <Image
                  src="/images/products/pricing-plans.jpeg"
                  alt="Platform Analytics & Performance"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">⭐</span>
              </div>
              <div className="absolute -top-4 -left-4 bg-white/40 backdrop-blur-xl rounded-xl p-4 border border-white/50 hidden lg:block">
                <div className="text-2xl font-bold text-purple-500">10K+</div>
                <div className="text-xs text-slate-600">Happy Users</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Image Left, Content Right */}
      <section className="section-padding overflow-hidden relative" style={{ background: 'linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)' }}>
        {/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>
        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left - Image */}
            <div className="relative h-[350px] md:h-[400px]">
              <Image
                src="/images/showcase/canvas-preview.jpg"
                alt="AI Canvas - Build Amazing Apps"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="rounded-2xl shadow-2xl border border-white/50 object-cover"
              />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50">
                <span className="text-4xl">✨</span>
              </div>
            </div>
            
            {/* Right - Content */}
            <div>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800">
                Ready to Transform
                <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent"> Your Workflow?</span>
              </h2>
              <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                Join thousands of professionals who trust our AI platform for their most important work. Start your journey today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-purple-500/30 group">
                  Contact Us
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link href="/demo" className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-white/60 bg-white/50 hover:bg-white/70 text-slate-700 font-semibold rounded-xl transition-all">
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
