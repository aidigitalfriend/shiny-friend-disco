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
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white">
        <div className="container-custom text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            About Us
          </h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto mb-8">
            We&apos;re building the future of AI agents, empowering businesses to automate and scale with intelligent conversational AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/about/overview" className="bg-white text-brand-600 hover:bg-gray-100 font-semibold py-3 px-6 rounded-lg transition-colors">
              Our Story
            </Link>
            <Link href="/about/team" className="border-2 border-white text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-white/10 font-semibold py-3 px-6 rounded-lg transition-colors">
              Meet the Team
            </Link>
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
            <div className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] border border-white/80 overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-brand-600 to-accent-600 opacity-80" />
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
              <div key={index} className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] border border-white/80 overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500">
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
              <Link key={index} href={section.href} className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] border border-white/80 overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500 group">
                <div className={`h-1.5 bg-gradient-to-r ${section.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
                <div className="relative p-8">
                  <div className={`w-16 h-16 mb-5 bg-gradient-to-br ${section.color} rounded-2xl flex items-center justify-center text-3xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
                    {section.icon}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-3 group-hover:text-brand-600 transition-colors">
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

      {/* Core Values CTA */}
      <section className="py-16 bg-gradient-to-r from-brand-600 to-accent-600">
        <div className="container-custom max-w-4xl">
          <h2 className="text-3xl font-bold mb-8 text-center text-slate-900 dark:text-white">Our Core Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-slate-900 dark:text-white">
            <div className="text-center">
              <div className="text-3xl mb-4">🎯</div>
              <h3 className="text-xl font-bold mb-3">Innovation</h3>
              <p className="opacity-90">
                Continuously pushing the boundaries of what&apos;s possible with AI technology.
              </p>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-4">🛡️</div>
              <h3 className="text-xl font-bold mb-3">Trust</h3>
              <p className="opacity-90">
                Building secure, reliable, and transparent AI solutions you can depend on.
              </p>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-4">🚀</div>
              <h3 className="text-xl font-bold mb-3">Excellence</h3>
              <p className="opacity-90">
                Delivering exceptional experiences that exceed expectations every time.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}