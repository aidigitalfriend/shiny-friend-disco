'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, Observer, CustomWiggle, CustomEase } from '@/lib/gsap';
import { Shield, Lock, Key, Server, FileCheck, Eye, AlertTriangle, CheckCircle, Globe, Building, ChevronRight, Sparkles, Mail, ExternalLink } from 'lucide-react';

const securityFeatures = [
  {
    title: 'Data Encryption',
    description: 'All data is encrypted in transit and at rest using industry-standard AES-256 encryption.',
    icon: Lock,
    gradient: 'from-cyan-500 to-blue-500',
    details: ['End-to-end encryption', 'TLS 1.3 for data in transit', 'AES-256 for data at rest', 'Regular encryption audits'],
  },
  {
    title: 'Access Control',
    description: 'Advanced authentication and authorization mechanisms to protect your accounts.',
    icon: Key,
    gradient: 'from-violet-500 to-purple-500',
    details: ['Multi-factor authentication (MFA)', 'Role-based access control (RBAC)', 'Single Sign-On (SSO)', 'API key management'],
  },
  {
    title: 'Infrastructure Security',
    description: 'Enterprise-grade infrastructure with multiple layers of security protection.',
    icon: Server,
    gradient: 'from-emerald-500 to-teal-500',
    details: ['Cloud-based redundancy', 'DDoS protection', 'Firewall protection', 'Intrusion detection systems'],
  },
  {
    title: 'Compliance & Certifications',
    description: 'We maintain the highest industry standards and certifications.',
    icon: FileCheck,
    gradient: 'from-amber-500 to-orange-500',
    details: ['SOC 2 Type II certified', 'GDPR compliant', 'ISO 27001 certified', 'HIPAA compliant'],
  },
  {
    title: 'Monitoring & Logging',
    description: 'Continuous monitoring and comprehensive logging of all system activities.',
    icon: Eye,
    gradient: 'from-pink-500 to-rose-500',
    details: ['24/7 system monitoring', 'Detailed audit logs', 'Real-time alerts', 'Security incident response'],
  },
  {
    title: 'Vulnerability Management',
    description: 'Proactive identification and remediation of security vulnerabilities.',
    icon: Shield,
    gradient: 'from-indigo-500 to-blue-500',
    details: ['Regular penetration testing', 'Security code reviews', 'Bug bounty program', 'Vulnerability scanning'],
  },
];

const complianceStandards = [
  { name: 'GDPR', description: 'General Data Protection Regulation compliance for EU users', icon: '🇪🇺', gradient: 'from-blue-500 to-indigo-500' },
  { name: 'SOC 2 Type II', description: 'Independently audited security, availability, and confidentiality controls', icon: '📋', gradient: 'from-violet-500 to-purple-500' },
  { name: 'ISO 27001', description: 'International standard for information security management systems', icon: '🌍', gradient: 'from-emerald-500 to-teal-500' },
  { name: 'HIPAA', description: 'Health Insurance Portability and Accountability Act compliance', icon: '🏥', gradient: 'from-pink-500 to-rose-500' },
];

const bestPractices = [
  { title: 'Use Strong Passwords', description: 'Create passwords with at least 12 characters including uppercase, lowercase, numbers, and symbols.', icon: Key, gradient: 'from-cyan-500 to-blue-500' },
  { title: 'Enable MFA', description: 'Always enable multi-factor authentication on your account for an extra layer of security.', icon: Lock, gradient: 'from-violet-500 to-purple-500' },
  { title: 'Keep Software Updated', description: 'Regularly update your browser and operating system to receive the latest security patches.', icon: Server, gradient: 'from-emerald-500 to-teal-500' },
  { title: 'Be Cautious with Links', description: "Don't click suspicious links or download files from untrusted sources.", icon: AlertTriangle, gradient: 'from-amber-500 to-orange-500' },
  { title: 'Review Access Logs', description: 'Regularly review your account access logs and remove any unauthorized sessions.', icon: Eye, gradient: 'from-pink-500 to-rose-500' },
  { title: 'Report Vulnerabilities', description: 'Report any security issues to our security team at security@maula.ai.', icon: Shield, gradient: 'from-indigo-500 to-blue-500' },
];

const faqs = [
  { q: 'Where is my data stored?', a: 'Your data is stored in secure, redundant data centers across multiple geographic locations. All data is encrypted both in transit and at rest.' },
  { q: 'How often do you perform security audits?', a: 'We perform comprehensive security audits quarterly and maintain continuous monitoring. We also engage third-party security firms for penetration testing twice yearly.' },
  { q: 'Can I export my data?', a: 'Yes, you can export your data at any time in standard formats. We support GDPR data portability requirements for all users.' },
  { q: "What happens if there's a data breach?", a: 'In the unlikely event of a breach, we will notify affected users within 24 hours as required by law. We maintain comprehensive incident response procedures.' },
  { q: 'Is my data shared with third parties?', a: 'No, we do not sell or share your personal data with third parties. We only share data with service providers under strict data processing agreements.' },
  { q: 'How do I enable two-factor authentication?', a: 'You can enable 2FA in your account settings. We support authenticator apps and SMS-based verification methods for maximum security.' },
];

export default function SecurityPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      CustomWiggle.create('securityWiggle', { wiggles: 5, type: 'uniform' });
      gsap.registerPlugin(ScrollTrigger);

      gsap.set('.hero-badge', { y: -30, opacity: 0 });
      gsap.set('.hero-title span', { y: 80, opacity: 0, rotateX: -45 });
      gsap.set('.hero-subtitle', { y: 40, opacity: 0 });
      gsap.set('.security-card', { y: 60, opacity: 0, scale: 0.95 });
      gsap.set('.compliance-card', { y: 40, opacity: 0 });
      gsap.set('.practice-card', { y: 40, opacity: 0 });
      gsap.set('.faq-card', { x: -30, opacity: 0 });
      gsap.set('.floating-icon', { y: 30, opacity: 0, scale: 0 });
      gsap.set('.gradient-orb', { scale: 0.5, opacity: 0 });

      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.to('.gradient-orb', { scale: 1, opacity: 1, duration: 1.5, stagger: 0.2, ease: 'expo.out' })
        .to('.hero-badge', { y: 0, opacity: 1, duration: 0.6 }, '-=1')
        .to('.hero-title span', { y: 0, opacity: 1, rotateX: 0, duration: 0.8, stagger: 0.08, ease: 'back.out(1.5)' }, '-=0.4')
        .to('.hero-subtitle', { y: 0, opacity: 1, duration: 0.6 }, '-=0.4')
        .to('.floating-icon', { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, '-=0.3');

      ScrollTrigger.batch('.security-card', {
        onEnter: (el) => gsap.to(el, { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(1.5)' }),
        start: 'top 85%',
        once: true,
      });

      ScrollTrigger.batch('.compliance-card', {
        onEnter: (el) => gsap.to(el, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out' }),
        start: 'top 85%',
        once: true,
      });

      ScrollTrigger.batch('.practice-card', {
        onEnter: (el) => gsap.to(el, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out' }),
        start: 'top 85%',
        once: true,
      });

      ScrollTrigger.batch('.faq-card', {
        onEnter: (el) => gsap.to(el, { x: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out' }),
        start: 'top 85%',
        once: true,
      });

      document.querySelectorAll('.floating-icon').forEach((icon, i) => {
        gsap.to(icon, { y: `random(-15, 15)`, x: `random(-10, 10)`, rotation: `random(-10, 10)`, duration: `random(3, 5)`, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i * 0.2 });
      });

      gsap.to('.gradient-orb-1', { x: 80, y: -60, duration: 15, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.gradient-orb-2', { x: -70, y: 80, duration: 18, repeat: -1, yoyo: true, ease: 'sine.inOut' });

      const cards = document.querySelectorAll('.security-card');
      cards.forEach((card) => {
        const glow = card.querySelector('.card-glow');
        card.addEventListener('mouseenter', () => {
          gsap.to(card, { scale: 1.02, y: -5, duration: 0.3, ease: 'back.out(2)' });
          if (glow) gsap.to(glow, { opacity: 1, duration: 0.3 });
        });
        card.addEventListener('mouseleave', () => {
          gsap.to(card, { scale: 1, y: 0, duration: 0.3, ease: 'power2.out' });
          if (glow) gsap.to(glow, { opacity: 0, duration: 0.3 });
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="min-h-screen bg-black text-white overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="gradient-orb gradient-orb-1 absolute top-20 left-1/4 w-[700px] h-[700px] bg-cyan-500/15 rounded-full blur-3xl" />
        <div className="gradient-orb gradient-orb-2 absolute bottom-40 right-1/4 w-[600px] h-[600px] bg-violet-500/15 rounded-full blur-3xl" />
      </div>

      {/* Floating icons */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="floating-icon absolute top-24 left-[10%]">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 backdrop-blur-sm flex items-center justify-center border border-cyan-500/20">
            <Shield className="w-6 h-6 text-cyan-400" />
          </div>
        </div>
        <div className="floating-icon absolute top-40 right-[12%]">
          <div className="w-10 h-10 rounded-lg bg-violet-500/10 backdrop-blur-sm flex items-center justify-center border border-violet-500/20">
            <Lock className="w-5 h-5 text-violet-400" />
          </div>
        </div>
        <div className="floating-icon absolute bottom-48 left-[12%]">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 backdrop-blur-sm flex items-center justify-center border border-emerald-500/20">
            <Key className="w-5 h-5 text-emerald-400" />
          </div>
        </div>
      </div>

      <div className="relative">
        {/* Hero */}
        <section className="pt-32 pb-16 px-6">
          <div className="max-w-5xl mx-auto text-center">
            <div className="hero-badge inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 mb-8">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-cyan-300">Enterprise Security</span>
            </div>

            <h1 className="hero-title text-5xl md:text-7xl font-bold mb-6 leading-tight">
              {'Security First'.split(' ').map((word, i) => (
                <span key={i} className="inline-block mr-4 bg-gradient-to-br from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">{word}</span>
              ))}
            </h1>

            <p className="hero-subtitle text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto">
              Your data security and privacy are our <span className="text-cyan-400">top priorities.</span>
            </p>
          </div>
        </section>

        {/* Security Features */}
        <section className="py-16 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-4">Security Features</h2>
            <p className="text-gray-400 text-center mb-12">Comprehensive security measures protecting your data</p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {securityFeatures.map((feature, i) => (
                <div key={i} className="security-card group relative">
                  <div className={`card-glow absolute inset-0 bg-gradient-to-r ${feature.gradient} rounded-2xl opacity-0 blur-xl transition-opacity`} />
                  <div className="relative h-full p-6 rounded-2xl bg-gradient-to-br from-gray-900/95 to-gray-950 border border-gray-800">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}>
                      <feature.icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                    <p className="text-gray-400 text-sm mb-4">{feature.description}</p>
                    <ul className="space-y-2">
                      {feature.details.map((detail, j) => (
                        <li key={j} className="flex items-center gap-2 text-sm text-gray-500">
                          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Compliance */}
        <section className="py-16 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-4">Compliance Standards</h2>
            <p className="text-gray-400 text-center mb-12">We maintain the highest industry certifications</p>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {complianceStandards.map((standard, i) => (
                <div key={i} className="compliance-card p-6 rounded-2xl bg-gray-900/80 border border-gray-800 hover:border-gray-700 transition-colors text-center">
                  <div className="text-4xl mb-4">{standard.icon}</div>
                  <h3 className="text-lg font-bold text-white mb-2">{standard.name}</h3>
                  <p className="text-gray-500 text-sm">{standard.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Best Practices */}
        <section className="py-16 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-4">Security Best Practices</h2>
            <p className="text-gray-400 text-center mb-12">Tips to keep your account and data secure</p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestPractices.map((practice, i) => (
                <div key={i} className="practice-card p-6 rounded-2xl bg-gray-900/80 border border-gray-800 hover:border-gray-700 transition-colors">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${practice.gradient} flex items-center justify-center mb-4`}>
                    <practice.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{practice.title}</h3>
                  <p className="text-gray-400 text-sm">{practice.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Report Section */}
        <section className="py-16 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="p-8 md:p-12 rounded-2xl bg-gradient-to-br from-cyan-500/10 via-gray-900 to-violet-500/10 border border-gray-800 text-center">
              <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-white mb-4">Report a Security Issue</h2>
              <p className="text-gray-400 mb-8">
                If you discover a security vulnerability, please report it responsibly to our security team.
              </p>
              <div className="p-6 rounded-xl bg-gray-800/50 border border-gray-700 mb-6">
                <p className="text-gray-400 mb-2">Security Email:</p>
                <a href="mailto:security@maula.ai" className="text-xl font-bold text-cyan-400 hover:text-cyan-300 transition-colors flex items-center justify-center gap-2">
                  <Mail className="w-5 h-5" />
                  security@maula.ai
                </a>
              </div>
              <p className="text-sm text-gray-500">
                Please provide detailed information and allow 48 hours for our team to respond.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 px-6">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-4">Security FAQ</h2>
            <p className="text-gray-400 text-center mb-12">Common questions about our security practices</p>

            <div className="space-y-4">
              {faqs.map((faq, i) => (
                <div key={i} className="faq-card p-6 rounded-xl bg-gray-900/80 border border-gray-800 hover:border-gray-700 transition-colors">
                  <h3 className="text-lg font-bold text-white mb-3">{faq.q}</h3>
                  <p className="text-gray-400 text-sm">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="p-8 md:p-12 rounded-2xl bg-gradient-to-br from-gray-900 via-gray-900 to-gray-900 border border-gray-800 text-center">
              <Sparkles className="w-12 h-12 text-violet-400 mx-auto mb-4" />
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Get Started?</h2>
              <p className="text-gray-400 mb-8">Your security is guaranteed. Start using our AI platform with confidence.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white font-bold text-lg hover:shadow-2xl hover:shadow-violet-500/25 transition-all hover:scale-105"
                >
                  Create Account
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Link>
                <Link
                  href="/legal/privacy-policy"
                  className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-gray-800 text-gray-300 font-medium hover:bg-gray-700 hover:text-white transition-all"
                >
                  Privacy Policy
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
