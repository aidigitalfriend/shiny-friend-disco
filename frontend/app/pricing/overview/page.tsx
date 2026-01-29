'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, Observer, CustomWiggle, CustomEase } from '@/lib/gsap';
import { Sparkles, Check, Crown, Zap, Clock, Shield, MessageSquare, ArrowRight, Star, Infinity, Users, Gift } from 'lucide-react';

const pricingTiers = [
  {
    duration: '1 Day',
    price: '$1',
    perDay: '$1.00/day',
    color: 'cyan',
    gradient: 'from-cyan-500 to-blue-500',
    bgGlow: 'bg-cyan-500/20',
    borderHover: 'hover:border-cyan-500/50',
    textColor: 'text-cyan-400',
    popular: false,
    features: [
      '24-hour full access',
      'Unlimited conversations',
      'All agent capabilities',
      'Priority response time',
      'No auto-renewal',
    ],
  },
  {
    duration: '1 Week',
    price: '$5',
    perDay: '$0.71/day',
    color: 'purple',
    gradient: 'from-purple-500 to-pink-500',
    bgGlow: 'bg-purple-500/20',
    borderHover: 'hover:border-purple-500/50',
    textColor: 'text-purple-400',
    popular: true,
    features: [
      '7-day full access',
      'Unlimited conversations',
      'All agent capabilities',
      'Priority response time',
      'No auto-renewal',
      'Save 29%',
    ],
  },
  {
    duration: '1 Month',
    price: '$15',
    perDay: '$0.50/day',
    color: 'emerald',
    gradient: 'from-emerald-500 to-cyan-500',
    bgGlow: 'bg-emerald-500/20',
    borderHover: 'hover:border-emerald-500/50',
    textColor: 'text-emerald-400',
    popular: false,
    features: [
      '30-day full access',
      'Unlimited conversations',
      'All agent capabilities',
      'Priority response time',
      'No auto-renewal',
      'Save 50%',
    ],
  },
];

export default function PricingOverviewPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      CustomWiggle.create('tierWiggle', { wiggles: 6, type: 'uniform' });

      // Register ScrollTrigger
      gsap.registerPlugin(ScrollTrigger);

      // Initial states
      gsap.set('.hero-badge', { y: -30, opacity: 0 });
      gsap.set('.hero-title span', { y: 80, opacity: 0, rotateX: -45 });
      gsap.set('.hero-subtitle', { y: 40, opacity: 0 });
      gsap.set('.pricing-card', { y: 80, opacity: 0, scale: 0.9 });
      gsap.set('.comparison-row', { x: -50, opacity: 0 });
      gsap.set('.faq-item', { y: 40, opacity: 0 });
      gsap.set('.floating-element', { y: 30, opacity: 0, scale: 0 });
      gsap.set('.gradient-orb', { scale: 0.5, opacity: 0 });

      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

      tl.to('.gradient-orb', {
        scale: 1,
        opacity: 1,
        duration: 1.5,
        stagger: 0.2,
        ease: 'expo.out'
      })
      .to('.hero-badge', {
        y: 0,
        opacity: 1,
        duration: 0.6
      }, '-=1')
      .to('.hero-title span', {
        y: 0,
        opacity: 1,
        rotateX: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: 'back.out(1.5)'
      }, '-=0.4')
      .to('.hero-subtitle', {
        y: 0,
        opacity: 1,
        duration: 0.6
      }, '-=0.4')
      .to('.floating-element', {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: 'back.out(2)'
      }, '-=0.3')
      .to('.pricing-card', {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.8,
        stagger: 0.15,
        ease: 'back.out(1.5)'
      }, '-=0.4');

      // ScrollTrigger for comparison section
      ScrollTrigger.batch('.comparison-row', {
        onEnter: (elements) => {
          gsap.to(elements, {
            x: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.1,
            ease: 'power3.out'
          });
        },
        start: 'top 85%',
        once: true
      });

      // ScrollTrigger for FAQ section
      ScrollTrigger.batch('.faq-item', {
        onEnter: (elements) => {
          gsap.to(elements, {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.1,
            ease: 'power3.out'
          });
        },
        start: 'top 85%',
        once: true
      });

      // Floating elements animation
      document.querySelectorAll('.floating-element').forEach((el, i) => {
        gsap.to(el, {
          y: `random(-15, 15)`,
          x: `random(-10, 10)`,
          rotation: `random(-8, 8)`,
          duration: `random(3, 5)`,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.2
        });
      });

      // Gradient orbs animation
      gsap.to('.gradient-orb-1', {
        x: 80,
        y: -60,
        duration: 15,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      gsap.to('.gradient-orb-2', {
        x: -70,
        y: 80,
        duration: 18,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      // Card hover effects
      const cards = document.querySelectorAll('.pricing-card');
      cards.forEach(card => {
        const glow = card.querySelector('.card-glow');
        card.addEventListener('mouseenter', () => {
          gsap.to(card, {
            scale: 1.03,
            y: -15,
            duration: 0.4,
            ease: 'back.out(2)'
          });
          if (glow) {
            gsap.to(glow, { opacity: 1, duration: 0.3 });
          }
        });
        card.addEventListener('mouseleave', () => {
          gsap.to(card, {
            scale: 1,
            y: 0,
            duration: 0.4,
            ease: 'power2.out'
          });
          if (glow) {
            gsap.to(glow, { opacity: 0, duration: 0.3 });
          }
        });
      });

      // Popular badge pulse
      gsap.to('.popular-badge', {
        scale: 1.05,
        duration: 1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="min-h-screen bg-black text-white overflow-hidden">
      {/* Background gradient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="gradient-orb gradient-orb-1 absolute top-20 left-1/4 w-[700px] h-[700px] bg-purple-500/15 rounded-full blur-3xl" />
        <div className="gradient-orb gradient-orb-2 absolute bottom-40 right-1/4 w-[600px] h-[600px] bg-cyan-500/15 rounded-full blur-3xl" />
      </div>

      {/* Floating elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="floating-element absolute top-24 left-[8%]">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 backdrop-blur-sm flex items-center justify-center border border-purple-500/20">
            <Crown className="w-6 h-6 text-purple-400" />
          </div>
        </div>
        <div className="floating-element absolute top-40 right-[12%]">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 backdrop-blur-sm flex items-center justify-center border border-cyan-500/20">
            <Star className="w-5 h-5 text-cyan-400" />
          </div>
        </div>
        <div className="floating-element absolute bottom-48 left-[12%]">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 backdrop-blur-sm flex items-center justify-center border border-emerald-500/20">
            <Zap className="w-5 h-5 text-emerald-400" />
          </div>
        </div>
      </div>

      <div className="relative">
        {/* Hero Section */}
        <section className="pt-32 pb-16 px-6">
          <div className="max-w-5xl mx-auto text-center">
            <div className="hero-badge inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/30 mb-8">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-medium text-purple-300">All Plans Include Full Access</span>
            </div>

            <h1 className="hero-title text-5xl md:text-7xl font-bold mb-6 leading-tight">
              {'Pricing Overview'.split(' ').map((word, i) => (
                <span key={i} className="inline-block mr-4 bg-gradient-to-br from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
                  {word}
                </span>
              ))}
            </h1>

            <p className="hero-subtitle text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto">
              Simple per-agent pricing with no hidden fees. Choose your access duration and
              <span className="text-purple-400"> start chatting instantly.</span>
            </p>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="py-16 px-6">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
            {pricingTiers.map((tier, index) => (
              <div key={index} className={`pricing-card relative group ${tier.popular ? 'md:-mt-4 md:mb-4' : ''}`}>
                {tier.popular && (
                  <div className="popular-badge absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                    <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-bold flex items-center gap-1.5 shadow-lg shadow-purple-500/30">
                      <Star className="w-4 h-4" />
                      Most Popular
                    </div>
                  </div>
                )}
                
                <div className={`card-glow absolute inset-0 ${tier.bgGlow} rounded-2xl opacity-0 blur-xl transition-opacity`} />
                
                <div className={`relative h-full p-8 rounded-2xl bg-gradient-to-br from-gray-900/95 to-gray-950 border ${tier.popular ? 'border-purple-500/50' : 'border-gray-800'} ${tier.borderHover} transition-colors`}>
                  {/* Header */}
                  <div className="mb-6">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${tier.gradient} flex items-center justify-center mb-4`}>
                      <Clock className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white">{tier.duration}</h3>
                    <p className={`text-sm ${tier.textColor}`}>{tier.perDay}</p>
                  </div>

                  {/* Price */}
                  <div className="mb-8">
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-bold text-white">{tier.price}</span>
                      <span className="text-gray-500">/{tier.duration.toLowerCase()}</span>
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-4 mb-8">
                    {tier.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${tier.gradient} flex items-center justify-center flex-shrink-0`}>
                          <Check className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-gray-300 text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <Link
                    href="/agents"
                    className={`block w-full py-4 rounded-xl text-center font-bold transition-all ${
                      tier.popular
                        ? `bg-gradient-to-r ${tier.gradient} text-white hover:shadow-lg hover:shadow-purple-500/25`
                        : 'bg-gray-800 text-white hover:bg-gray-700'
                    }`}
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* What's Included */}
        <section className="py-20 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-12">
              Every Plan Includes
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: MessageSquare, title: 'Unlimited Chats', desc: 'No message limits' },
                { icon: Zap, title: 'Fast Responses', desc: 'Priority processing' },
                { icon: Shield, title: 'Secure & Private', desc: 'End-to-end encrypted' },
                { icon: Gift, title: 'No Subscriptions', desc: 'Pay as you go' },
              ].map((item, i) => (
                <div key={i} className="comparison-row p-6 rounded-xl bg-gray-900/50 border border-gray-800 text-center">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                    <item.icon className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h4 className="font-bold text-white mb-1">{item.title}</h4>
                  <p className="text-gray-500 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 px-6">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white text-center mb-12">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {[
                {
                  q: 'Is there a subscription or auto-renewal?',
                  a: 'No! We believe in transparent, simple pricing. You purchase access for a specific duration and it ends when the time is up. No hidden charges, no auto-renewals.',
                },
                {
                  q: 'Can I use an agent across multiple devices?',
                  a: 'Yes! Your access is tied to your account, not your device. Log in from any device and continue your conversations.',
                },
                {
                  q: 'What happens when my access expires?',
                  a: 'Your chat history is preserved, but you won\'t be able to send new messages until you purchase more access. Simply buy more time when you\'re ready.',
                },
                {
                  q: 'Can I upgrade my plan mid-duration?',
                  a: 'Currently, each purchase is separate. You can buy additional access at any time, and the durations will stack.',
                },
              ].map((faq, i) => (
                <div key={i} className="faq-item p-6 rounded-xl bg-gray-900/50 border border-gray-800">
                  <h4 className="font-bold text-white mb-2">{faq.q}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Start?
            </h2>
            <p className="text-gray-400 mb-8">
              Browse our collection of AI agents and find your perfect match.
            </p>
            <Link
              href="/agents"
              className="inline-flex items-center px-8 py-4 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 text-white font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/25 transition-all hover:scale-105"
            >
              Browse All Agents
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
