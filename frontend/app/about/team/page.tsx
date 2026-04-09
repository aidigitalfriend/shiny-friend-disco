'use client'

import Link from 'next/link'

const countryFlags: Record<string, string> = {
  TH: '🇹🇭',
  UK: '🇬🇧',
  AE: '🇦🇪',
}

export default function TeamPage() {
  const leadership = [
    { name: "Miss Chuttra Dilokkanwong", role: "Owner & Founder", bio: "Visionary leader driving the mission and direction of One Last AI", location: "TH", color: "from-amber-500 to-orange-600" },
    { name: "Shahbaz Chaudhary", role: "Manager", bio: "Operations and strategy leader overseeing platform growth and delivery", location: "TH", color: "from-blue-500 to-indigo-600" },
    { name: "Professor Johnny Benz", role: "Head of Security & Architecture", bio: "Technical architect and security expert shaping platform infrastructure and strategy", location: "UK", color: "from-red-500 to-rose-600" },
  ]

  const team = [
    { name: "Adil Pieter", role: "CTO & Co-founder", bio: "Machine learning expert and former Google AI researcher", location: "AE", color: "from-cyan-500 to-blue-600" },
    { name: "Zara Faisal", role: "VP of Product", bio: "Product leader focused on user experience", location: "AE", color: "from-violet-500 to-purple-600" },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white">
        <div className="container-custom text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Meet Our Team
          </h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto mb-8">
            The people behind One Last AI — united by a shared mission to build human-centric AI.
            {' '}{leadership.length + team.length} team members across 3 countries.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/resources/careers" className="bg-white text-brand-600 hover:bg-gray-100 font-semibold py-3 px-6 rounded-lg transition-colors">
              Join Our Team
            </Link>
            <Link href="/about" className="border-2 border-white text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-white/10 font-semibold py-3 px-6 rounded-lg transition-colors">
              About Us
            </Link>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="relative py-20 overflow-hidden">
        {/* Silver pillar background */}
        <div className="absolute inset-0 flex justify-between opacity-[0.07]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-300 via-white to-gray-300 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Leadership</h2>
            <p className="text-slate-400 text-lg">Guiding vision, strategy, and execution</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {leadership.map((member, idx) => (
              <div key={idx} className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] border border-white/80 overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500 group">
                <div className={`h-1.5 bg-gradient-to-r ${member.color} opacity-80`} />
                {/* Glass shine overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
                <div className="relative p-8 text-center">
                  <div className={`w-20 h-20 mx-auto mb-5 bg-gradient-to-br ${member.color} rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
                    {member.name.split(' ').filter(n => n !== 'Miss' && n !== 'Professor').map(n => n[0]).join('')}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-1">{member.name}</h3>
                  <p className={`font-semibold text-sm mb-3 bg-gradient-to-r ${member.color} bg-clip-text text-transparent`}>{member.role}</p>
                  <div className="flex items-center justify-center gap-1.5 mb-4">
                    <span className="text-lg">{countryFlags[member.location]}</span>
                    <span className="text-xs text-slate-400 font-medium">{member.location}</span>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="relative py-20 overflow-hidden">
        {/* Silver pillar background */}
        <div className="absolute inset-0 flex justify-between opacity-[0.05]">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="h-full w-16 bg-gradient-to-b from-gray-400 via-gray-100 to-gray-400 rounded-full" />
          ))}
        </div>
        <div className="container-custom relative z-10">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-700 mb-3">Core Team</h2>
            <p className="text-slate-400 text-lg">Building the technology that powers the platform</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {team.map((member, idx) => (
              <div key={idx} className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] border border-white/80 overflow-hidden hover:shadow-[0_20px_60px_rgba(0,0,0,0.14)] hover:-translate-y-2 transition-all duration-500 group">
                <div className={`h-1.5 bg-gradient-to-r ${member.color} opacity-80`} />
                <div className="absolute inset-0 bg-gradient-to-br from-white/80 via-white/10 to-transparent pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />
                <div className="relative p-8 text-center">
                  <div className={`w-20 h-20 mx-auto mb-5 bg-gradient-to-br ${member.color} rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-[0_4px_20px_rgba(0,0,0,0.15)] ring-4 ring-white/70`}>
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-1">{member.name}</h3>
                  <p className={`font-semibold text-sm mb-3 bg-gradient-to-r ${member.color} bg-clip-text text-transparent`}>{member.role}</p>
                  <div className="flex items-center justify-center gap-1.5 mb-4">
                    <span className="text-lg">{countryFlags[member.location]}</span>
                    <span className="text-xs text-slate-400 font-medium">{member.location === 'AE' ? 'UAE' : member.location}</span>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-brand-600 to-accent-600">
        <div className="container-custom max-w-3xl text-center text-slate-900 dark:text-white">
          <h2 className="text-3xl font-bold mb-4">We&apos;re Growing</h2>
          <p className="text-lg text-slate-900 dark:text-white/90 mb-8">
            We&apos;re actively hiring talented people to join our mission. Check out our open positions.
          </p>
          <Link
            href="/resources/careers"
            className="inline-flex items-center px-8 py-3 bg-white text-brand-600 font-bold rounded-xl hover:shadow-lg transition-all transform hover:scale-105"
          >
            View Open Positions
          </Link>
        </div>
      </section>
    </div>
  )
}
