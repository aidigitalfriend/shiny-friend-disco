import Link from 'next/link'

export default function About() {
  const sections = [
    {
      title: "About Us",
      description: "Learn about our mission, vision, and the story behind our AI agent platform.",
      icon: "🏢",
      href: "/about/overview",
      highlights: ["Company Mission", "Our Vision", "Core Values", "Company History"],
      color: "from-blue-500 to-indigo-600"
    },
    {
      title: "Meet the Team",
      description: "Get to know the talented individuals driving innovation in AI technology.",
      icon: "👥",
      href: "/about/team",
      highlights: ["Leadership Team", "Engineering", "Research", "Customer Success"],
      color: "from-violet-500 to-purple-600"
    },
    {
      title: "Partnerships",
      description: "Discover our strategic partnerships and ecosystem of collaborators.",
      icon: "🤝",
      href: "/about/partnerships",
      highlights: ["Technology Partners", "Integration Partners", "Channel Partners", "Academic Research"],
      color: "from-amber-500 to-orange-600"
    }
  ]

  const stats = [
    { number: "50M+", label: "Conversations Processed", color: "from-blue-500 to-indigo-600" },
    { number: "10K+", label: "Active Users", color: "from-violet-500 to-purple-600" },
    { number: "99.9%", label: "Uptime", color: "from-emerald-500 to-green-600" },
    { number: "150+", label: "Countries Served", color: "from-amber-500 to-orange-600" }
  ]

  return (
    <div className="min-h-screen">
      {/* Hero Section - Dark Glassmorphism */}
      <section className="relative py-24 md:py-32 overflow-hidden bg-[#0a0a1a] rounded-b-[2rem]">
        {/* Animated gradient orbs */}
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-[30%] right-[20%] w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="container-custom relative z-10 text-center">
          {/* Glass panel */}
          <div className="max-w-3xl mx-auto bg-white/[0.06] backdrop-blur-xl border border-white/[0.12] rounded-3xl p-10 md:p-14 shadow-[0_8px_60px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/[0.08] border border-white/[0.15] rounded-full text-cyan-300 text-xs font-bold uppercase tracking-wider mb-6">
              <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
              About One Last AI
            </div>
            <h1 className="text-4xl md:text-6xl font-black mb-5 bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent leading-tight">
              About Us
            </h1>
            <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed">
              We&apos;re building the future of AI agents, empowering businesses to automate and scale with intelligent conversational AI.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/about/overview" className="px-8 py-3.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-xl hover:shadow-[0_0_30px_rgba(59,130,246,0.4)] transition-all duration-300 hover:scale-105">
                Our Story
              </Link>
              <Link href="/about/team" className="px-8 py-3.5 bg-white/[0.08] border border-white/[0.2] text-white font-bold rounded-xl hover:bg-white/[0.15] hover:border-white/[0.3] transition-all duration-300 backdrop-blur-sm">
                Meet the Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Statement */}
      <section className="relative py-20 overflow-hidden">
        {/* Silver pillar background */}
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="max-w-3xl mx-auto">
            <div className="relative glass-card overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
              <div className="relative p-8 text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-6">Our Mission</h2>
                <p className="text-lg text-slate-500 leading-relaxed mb-6">
                  To democratize access to advanced AI technology by creating intelligent agents that understand, learn, and adapt to help businesses achieve their goals more efficiently.
                </p>
                <p className="text-slate-500">
                  We believe that AI should be accessible, transparent, and designed to augment human capabilities rather than replace them.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.05]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-400 via-gray-100 to-gray-400 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Our Impact</h2>
            <p className="text-slate-400 text-lg">Numbers that tell our story</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="relative glass-card overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500">
                <div className={`h-1.5 bg-gradient-to-r ${stat.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="relative p-8 text-center">
                  <div className={`text-4xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-2`}>
                    {stat.number}
                  </div>
                  <div className="text-slate-500 font-medium">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Sections */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Explore</h2>
            <p className="text-slate-400 text-lg">Learn more about what makes us tick</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {sections.map((section, index) => (
              <Link key={index} href={section.href} className="relative glass-card overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500 group">
                <div className={`h-1.5 bg-gradient-to-r ${section.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
                <div className="relative p-8">
                  <div className={`w-16 h-16 mb-5 bg-gradient-to-br ${section.color} rounded-2xl flex items-center justify-center text-3xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
                    {section.icon}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-3 group-hover:text-blue-600 transition-colors">
                    {section.title}
                  </h3>
                  <p className="text-slate-500 mb-4 leading-relaxed text-sm">
                    {section.description}
                  </p>
                  <ul className="space-y-2">
                    {section.highlights.map((highlight, highlightIndex) => (
                      <li key={highlightIndex} className="text-sm text-slate-400 flex items-center">
                        <span className={`w-1.5 h-1.5 bg-gradient-to-r ${section.color} rounded-full mr-3`}></span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values CTA - Dark Glassmorphism */}
      <section className="relative py-20 overflow-hidden bg-[#0a0a1a] rounded-[2rem] mx-4 mb-8">
        {/* Glow orbs */}
        <div className="absolute top-[-30%] left-[10%] w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-30%] right-[10%] w-[400px] h-[400px] bg-indigo-500/15 rounded-full blur-[120px]" />
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px]" />
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="container-custom max-w-4xl relative z-10">
          <h2 className="text-3xl md:text-4xl font-black mb-10 text-center bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">Our Core Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: "🎯", title: "Innovation", desc: "Continuously pushing the boundaries of what's possible with AI technology.", color: "from-blue-500 to-cyan-500" },
              { icon: "🛡️", title: "Trust", desc: "Building secure, reliable, and transparent AI solutions you can depend on.", color: "from-indigo-500 to-purple-500" },
              { icon: "🚀", title: "Excellence", desc: "Delivering exceptional experiences that exceed expectations every time.", color: "from-cyan-500 to-emerald-500" }
            ].map((v, i) => (
              <div key={i} className="group bg-white/[0.06] backdrop-blur-xl border border-white/[0.12] rounded-2xl p-8 text-center hover:bg-white/[0.1] hover:border-white/[0.2] hover:-translate-y-2 transition-all duration-500 shadow-[0_4px_30px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]">
                <div className={`w-16 h-16 mx-auto mb-5 bg-gradient-to-br ${v.color} rounded-2xl flex items-center justify-center text-3xl shadow-[0_4px_20px_rgba(0,0,0,0.3)] group-hover:shadow-[0_4px_30px_rgba(59,130,246,0.3)] transition-shadow duration-500`}>
                  {v.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{v.title}</h3>
                <p className="text-white/60 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}