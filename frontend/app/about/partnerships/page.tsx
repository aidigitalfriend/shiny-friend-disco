'use client'

import Link from 'next/link'

export default function PartnershipsPage() {
  const technologyPartners = [
    {
      name: "Google Cloud",
      icon: "☁️",
      description: "Infrastructure and AI/ML services",
      details: "Leveraging Google Cloud's powerful infrastructure and AI tools for scalable agent deployment and advanced machine learning capabilities.",
      color: "from-blue-500 to-cyan-600"
    },
    {
      name: "Amazon Web Services",
      icon: "⚙️",
      description: "Cloud computing and storage solutions",
      details: "Using AWS's comprehensive suite of services for reliable hosting, data processing, and enterprise-grade security for One Last AI.",
      color: "from-orange-500 to-amber-600"
    },
    {
      name: "Microsoft Azure",
      icon: "🔷",
      description: "Enterprise cloud and AI services",
      details: "Integrating Azure's enterprise solutions for advanced AI capabilities, compliance, and hybrid cloud support.",
      color: "from-indigo-500 to-blue-600"
    }
  ]

  const integrationPartners = [
    {
      name: "Slack",
      icon: "💬",
      description: "Team communication platform",
      details: "Deploy agents directly in Slack to enhance team productivity, automate workflows, and get instant assistance without leaving your workspace.",
      color: "from-purple-500 to-violet-600"
    },
    {
      name: "Microsoft Teams",
      icon: "👥",
      description: "Enterprise communication hub",
      details: "Integrate One Last AI agents with Teams for seamless collaboration, automated notifications, and enterprise communication workflows.",
      color: "from-blue-500 to-indigo-600"
    },
    {
      name: "Zapier",
      icon: "⚡",
      description: "Automation and workflow platform",
      details: "Connect One Last AI with thousands of apps through Zapier for sophisticated automation workflows and data synchronization.",
      color: "from-amber-500 to-orange-600"
    },
    {
      name: "HubSpot",
      icon: "📊",
      description: "CRM and marketing automation",
      details: "Enhance your CRM with intelligent agents for customer support, lead qualification, and marketing automation workflows.",
      color: "from-rose-500 to-pink-600"
    }
  ]

  const resellerPartners = [
    {
      name: "Accenture",
      icon: "🏢",
      description: "Global technology consulting",
      details: "Helping organizations worldwide implement and optimize AI agent solutions for enterprise transformation.",
      color: "from-emerald-500 to-green-600"
    },
    {
      name: "Deloitte",
      icon: "📈",
      description: "Professional services and consulting",
      details: "Providing strategic guidance and implementation support for enterprises adopting AI and agent technologies.",
      color: "from-blue-500 to-sky-600"
    },
    {
      name: "IBM Consulting",
      icon: "🔧",
      description: "Enterprise technology solutions",
      details: "Delivering comprehensive consulting and integration services for enterprise-scale One Last AI deployments.",
      color: "from-slate-500 to-gray-600"
    }
  ]

  const benefits = [
    { title: "Enterprise Reliability", icon: "🛡️", description: "Backed by industry-leading infrastructure providers ensuring 99.99% uptime and enterprise-grade security.", color: "from-blue-500 to-indigo-600" },
    { title: "Seamless Integrations", icon: "🔌", description: "Connect with tools your teams already use, reducing friction and accelerating adoption across your organization.", color: "from-violet-500 to-purple-600" },
    { title: "Advanced Capabilities", icon: "📈", description: "Access cutting-edge AI and ML capabilities through our technology partnerships with innovation leaders.", color: "from-emerald-500 to-green-600" },
    { title: "Expert Implementation", icon: "🚀", description: "Get support from world-class consulting firms with deep experience implementing enterprise AI solutions.", color: "from-amber-500 to-orange-600" }
  ]

  const stats = [
    { number: "50+", label: "Active Partnerships", color: "from-blue-500 to-indigo-600" },
    { number: "150+", label: "Countries Reached", color: "from-violet-500 to-purple-600" },
    { number: "10K+", label: "Enterprises Supported", color: "from-rose-500 to-pink-600" },
    { number: "99.99%", label: "Uptime SLA", color: "from-emerald-500 to-green-600" }
  ]

  const PartnerCard = ({ partner }: { partner: { name: string; icon: string; description: string; details: string; color: string } }) => (
    <div className="relative glass-card overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500 group">
      <div className={`h-1.5 bg-gradient-to-r ${partner.color} opacity-80`} />
      <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
      <div className="relative p-8">
        <div className={`w-16 h-16 mb-5 bg-gradient-to-br ${partner.color} rounded-2xl flex items-center justify-center text-3xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
          {partner.icon}
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-1">{partner.name}</h3>
        <p className={`font-semibold text-sm mb-3 bg-gradient-to-r ${partner.color} bg-clip-text text-transparent`}>{partner.description}</p>
        <p className="text-slate-500 text-sm leading-relaxed">{partner.details}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Hero Section - Dark Glassmorphism */}
      <section className="relative py-24 md:py-32 overflow-hidden bg-[#0a0a1a] rounded-b-[2rem]">
        <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-amber-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-orange-600/15 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-[30%] left-[20%] w-[300px] h-[300px] bg-rose-500/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="container-custom relative z-10 text-center">
          <div className="max-w-3xl mx-auto bg-white/[0.06] backdrop-blur-xl border border-white/[0.12] rounded-3xl p-10 md:p-14 shadow-[0_8px_60px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/[0.08] border border-white/[0.15] rounded-full text-amber-300 text-xs font-bold uppercase tracking-wider mb-6">
              <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              Strategic Alliances
            </div>
            <h1 className="text-4xl md:text-6xl font-black mb-5 bg-gradient-to-r from-white via-amber-100 to-orange-200 bg-clip-text text-transparent leading-tight">
              Our Partnerships
            </h1>
            <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed">
              Strategic alliances driving innovation in AI. Together with industry leaders, we&apos;re building the future of intelligent automation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/support/contact-us" className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl hover:shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all duration-300 hover:scale-105">
                Become a Partner
              </Link>
              <Link href="/about" className="px-8 py-3.5 bg-white/[0.08] border border-white/[0.2] text-white font-bold rounded-xl hover:bg-white/[0.15] hover:border-white/[0.3] transition-all duration-300 backdrop-blur-sm">
                About Us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Technology Partners */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Technology Partners</h2>
            <p className="text-slate-400 text-lg">World-class infrastructure powering One Last AI</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {technologyPartners.map((partner, idx) => (
              <PartnerCard key={idx} partner={partner} />
            ))}
          </div>
        </div>
      </section>

      {/* Integration Partners */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.05]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-400 via-gray-100 to-gray-400 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Integration Partners</h2>
            <p className="text-slate-400 text-lg">Tools and platforms that enhance your workflow</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {integrationPartners.map((partner, idx) => (
              <PartnerCard key={idx} partner={partner} />
            ))}
          </div>
        </div>
      </section>

      {/* Reseller Partners */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Reseller Partners</h2>
            <p className="text-slate-400 text-lg">Global consulting firms helping enterprises implement solutions</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {resellerPartners.map((partner, idx) => (
              <PartnerCard key={idx} partner={partner} />
            ))}
          </div>
        </div>
      </section>

      {/* Partnership Benefits */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.05]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-400 via-gray-100 to-gray-400 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Partnership Benefits</h2>
            <p className="text-slate-400 text-lg">Why organizations choose to partner with us</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="relative glass-card overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500">
                <div className={`h-1.5 bg-gradient-to-r ${benefit.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="relative p-8">
                  <div className={`w-14 h-14 mb-4 bg-gradient-to-br ${benefit.color} rounded-2xl flex items-center justify-center text-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
                    {benefit.icon}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">{benefit.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partnership Impact Stats */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Partnership Impact</h2>
            <p className="text-slate-400 text-lg">Numbers that demonstrate our reach</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 max-w-5xl mx-auto">
            {stats.map((stat, idx) => (
              <div key={idx} className="relative glass-card overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500">
                <div className={`h-1.5 bg-gradient-to-r ${stat.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="relative p-8 text-center">
                  <div className={`text-4xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent mb-2`}>{stat.number}</div>
                  <p className="text-slate-500 font-medium">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA - Dark Glassmorphism */}
      <section className="relative py-20 overflow-hidden bg-[#0a0a1a] rounded-[2rem] mx-4 mb-8">
        <div className="absolute top-[-30%] right-[10%] w-[400px] h-[400px] bg-amber-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-30%] left-[10%] w-[400px] h-[400px] bg-orange-500/15 rounded-full blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="container-custom max-w-3xl text-center relative z-10">
          <div className="bg-white/[0.06] backdrop-blur-xl border border-white/[0.12] rounded-3xl p-10 md:p-14 shadow-[0_8px_60px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <h2 className="text-3xl md:text-4xl font-black mb-4 bg-gradient-to-r from-white via-amber-100 to-orange-200 bg-clip-text text-transparent">Interested in Partnering?</h2>
            <p className="text-lg text-white/60 mb-8 max-w-xl mx-auto">
              We&apos;re always looking for innovative companies and consulting firms to partner with One Last AI.
            </p>
            <Link
              href="/support/contact-us"
              className="inline-flex items-center px-8 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl hover:shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all duration-300 hover:scale-105"
            >
              Contact Partnership Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
