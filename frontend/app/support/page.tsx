'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap, ScrollTrigger, SplitText, TextPlugin, Flip, Draggable, MotionPathPlugin, CustomWiggle, CustomEase, ScrollToPlugin, Observer } from '@/lib/gsap';

export default function SupportPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const [animationsReady, setAnimationsReady] = useState(false);

  const supportOptions = [
    {
      title: 'Help Center',
      description: 'Browse our comprehensive knowledge base and documentation',
      icon: '📚',
      href: '/support/help-center',
      color: 'from-blue-500 to-cyan-500',
      features: ['Documentation', 'Tutorials', 'Guides']
    },
    {
      title: 'FAQs',
      description: 'Find answers to frequently asked questions',
      icon: '❓',
      href: '/support/faqs',
      color: 'from-purple-500 to-pink-500',
      features: ['Common Questions', 'Quick Answers', 'Troubleshooting']
    },
    {
      title: 'Live Support',
      description: 'Chat with our AI assistant Luna for real-time help',
      icon: '💬',
      href: '/support/live-support',
      color: 'from-green-500 to-emerald-500',
      features: ['24/7 Available', 'Instant Response', 'AI Powered']
    },
    {
      title: 'Create Ticket',
      description: 'Submit a detailed support ticket for complex issues',
      icon: '🎫',
      href: '/support/create-ticket',
      color: 'from-orange-500 to-red-500',
      features: ['Priority Support', 'Issue Tracking', 'Human Response']
    },
    {
      title: 'Contact Us',
      description: 'Send us a direct message for general inquiries',
      icon: '📧',
      href: '/support/contact-us',
      color: 'from-indigo-500 to-violet-500',
      features: ['Email Support', 'Direct Contact', 'Fast Response']
    },
    {
      title: 'Book Consultation',
      description: 'Schedule a one-on-one call with our experts',
      icon: '📅',
      href: '/support/book-consultation',
      color: 'from-teal-500 to-cyan-500',
      features: ['Expert Advice', 'Personalized', '30-min Sessions']
    }
  ];

  const stats = [
    { value: 99, suffix: '%', label: 'Satisfaction Rate' },
    { value: 2, suffix: 'hrs', label: 'Avg Response Time' },
    { value: 24, suffix: '/7', label: 'Live Support' },
    { value: 50, suffix: 'K+', label: 'Issues Resolved' }
  ];

  useEffect(() => {
    setAnimationsReady(true);
  }, []);

  useEffect(() => {
    if (!animationsReady || !containerRef.current) return;

    const ctx = gsap.context(() => {
      // Register custom wiggles
      CustomWiggle.create('supportWiggle', { wiggles: 6, type: 'uniform' });
      CustomEase.create('supportBounce', 'M0,0 C0.34,1.56 0.64,1 1,1');

      // Hero gradient orbs with morphing
      gsap.set('.hero-orb', { scale: 0, opacity: 0 });
      gsap.to('.hero-orb', {
        scale: 1,
        opacity: 0.4,
        duration: 2,
        ease: 'elastic.out(1, 0.5)',
        stagger: 0.3
      });

      // Continuous orb morphing
      gsap.to('.hero-orb', {
        borderRadius: '60% 40% 70% 30% / 40% 60% 30% 70%',
        duration: 8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 1
      });

      // Floating particles with Physics2D-like motion
      const particles = document.querySelectorAll('.support-particle');
      particles.forEach((particle, i) => {
        gsap.set(particle, {
          x: Math.random() * window.innerWidth,
          y: Math.random() * 400,
          scale: Math.random() * 0.5 + 0.5
        });
        
        gsap.to(particle, {
          y: `-=${Math.random() * 100 + 50}`,
          x: `+=${Math.sin(i) * 50}`,
          duration: Math.random() * 3 + 2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.1
        });

        gsap.to(particle, {
          rotation: 360,
          duration: Math.random() * 10 + 5,
          repeat: -1,
          ease: 'none'
        });
      });

      // Title animation with SplitText
      if (titleRef.current) {
        const titleSplit = new SplitText(titleRef.current, { type: 'chars, words' });
        gsap.from(titleSplit.chars, {
          opacity: 0,
          y: 80,
          rotationX: -90,
          transformOrigin: '50% 50% -50',
          duration: 1,
          ease: 'back.out(1.7)',
          stagger: {
            each: 0.03,
            from: 'center'
          }
        });
      }

      // Subtitle with TextPlugin typewriter
      if (subtitleRef.current) {
        const text = subtitleRef.current.textContent || '';
        subtitleRef.current.textContent = '';
        gsap.to(subtitleRef.current, {
          duration: 2,
          text: { value: text, delimiter: '' },
          ease: 'none',
          delay: 0.8
        });
      }

      // Support icon floating in hero with MotionPath
      const supportIconPath = [
        { x: 0, y: 0 },
        { x: 50, y: -30 },
        { x: 100, y: 10 },
        { x: 50, y: 40 },
        { x: 0, y: 0 }
      ];

      gsap.to('.floating-support-icon', {
        motionPath: {
          path: supportIconPath,
          curviness: 1.5
        },
        duration: 6,
        repeat: -1,
        ease: 'none'
      });

      // Stats counter animation
      gsap.utils.toArray('.stat-counter').forEach((stat: any) => {
        const target = parseInt(stat.dataset.target);
        gsap.from(stat, {
          textContent: 0,
          duration: 2,
          ease: 'power2.out',
          snap: { textContent: 1 },
          scrollTrigger: {
            trigger: stat,
            start: 'top 80%'
          },
          onUpdate: function() {
            stat.textContent = Math.ceil(parseFloat(stat.textContent));
          }
        });
      });

      // Support cards with 3D flip entrance
      gsap.utils.toArray('.support-card').forEach((card: any, i) => {
        gsap.from(card, {
          opacity: 0,
          rotationY: 90,
          scale: 0.8,
          transformPerspective: 1000,
          transformOrigin: 'center center',
          duration: 0.8,
          ease: 'back.out(1.7)',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%'
          },
          delay: i * 0.1
        });

        // Icon wiggle on hover
        const icon = card.querySelector('.card-icon');
        card.addEventListener('mouseenter', () => {
          gsap.to(icon, {
            rotation: 15,
            scale: 1.2,
            duration: 0.3,
            ease: 'supportWiggle'
          });
          gsap.to(card, {
            y: -10,
            boxShadow: '0 20px 40px rgba(139, 92, 246, 0.3)',
            duration: 0.3
          });
        });

        card.addEventListener('mouseleave', () => {
          gsap.to(icon, {
            rotation: 0,
            scale: 1,
            duration: 0.3
          });
          gsap.to(card, {
            y: 0,
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            duration: 0.3
          });
        });

        // Feature tags stagger
        const features = card.querySelectorAll('.feature-tag');
        gsap.from(features, {
          opacity: 0,
          x: -20,
          duration: 0.4,
          stagger: 0.1,
          scrollTrigger: {
            trigger: card,
            start: 'top 80%'
          },
          delay: 0.5 + i * 0.1
        });
      });

      // Magnetic CTA button
      const ctaButton = document.querySelector('.magnetic-cta') as HTMLElement;
      if (ctaButton) {
        const handleMouseMove = (e: Event) => {
          const mouseEvent = e as MouseEvent;
          const rect = ctaButton.getBoundingClientRect();
          const x = mouseEvent.clientX - rect.left - rect.width / 2;
          const y = mouseEvent.clientY - rect.top - rect.height / 2;
          
          gsap.to(ctaButton, {
            x: x * 0.3,
            y: y * 0.3,
            duration: 0.3
          });
        };

        const handleMouseLeave = () => {
          gsap.to(ctaButton, {
            x: 0,
            y: 0,
            duration: 0.5,
            ease: 'elastic.out(1, 0.3)'
          });
        };

        ctaButton.addEventListener('mousemove', handleMouseMove);
        ctaButton.addEventListener('mouseleave', handleMouseLeave);
      }

      // Pulsing help ring animation
      gsap.to('.help-ring', {
        scale: 1.5,
        opacity: 0,
        duration: 2,
        repeat: -1,
        stagger: 0.5,
        ease: 'power2.out'
      });

      // Section headers with Observer
      Observer.create({
        target: '.section-header',
        type: 'scroll',
        onUp: (self) => {
          gsap.to(self.target, {
            x: 10,
            duration: 0.3
          });
        },
        onDown: (self) => {
          gsap.to(self.target, {
            x: 0,
            duration: 0.3
          });
        }
      });

      // Grid lines animation
      gsap.to('.grid-line', {
        opacity: 0.1,
        duration: 2,
        stagger: 0.1,
        repeat: -1,
        yoyo: true
      });

    }, containerRef);

    return () => ctx.revert();
  }, [animationsReady]);

  return (
    <div ref={containerRef} className="min-h-screen bg-gradient-to-br from-[#0a0a0f] via-[#13131a] to-[#0d0d12] text-white overflow-hidden">
      {/* Floating Particles */}
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="support-particle fixed w-2 h-2 rounded-full pointer-events-none z-0"
          style={{
            background: `radial-gradient(circle, ${['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'][i % 4]}, transparent)`
          }}
        />
      ))}

      {/* Grid Background */}
      <div className="fixed inset-0 z-0 opacity-5">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="grid-line absolute h-px bg-gradient-to-r from-transparent via-violet-500 to-transparent"
            style={{ top: `${(i + 1) * 10}%`, width: '100%' }}
          />
        ))}
      </div>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-[70vh] flex items-center justify-center py-24 px-4">
        {/* Gradient Orbs */}
        <div className="hero-orb absolute top-20 left-1/4 w-96 h-96 bg-gradient-to-br from-violet-600/30 to-purple-600/30 rounded-full blur-3xl" />
        <div className="hero-orb absolute bottom-20 right-1/4 w-80 h-80 bg-gradient-to-br from-cyan-600/30 to-blue-600/30 rounded-full blur-3xl" />
        <div className="hero-orb absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-br from-emerald-600/20 to-teal-600/20 rounded-full blur-3xl" />

        {/* Floating Support Icon */}
        <div className="floating-support-icon absolute top-32 right-20 text-6xl opacity-60">
          🎧
        </div>

        {/* Help Rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="help-ring absolute w-32 h-32 rounded-full border-2 border-violet-500/30" />
          <div className="help-ring absolute w-32 h-32 rounded-full border-2 border-cyan-500/30 delay-500" />
          <div className="help-ring absolute w-32 h-32 rounded-full border-2 border-emerald-500/30 delay-1000" />
        </div>

        <div className="relative z-10 text-center max-w-4xl mx-auto">
          <h1 ref={titleRef} className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-white via-violet-200 to-cyan-200 bg-clip-text text-transparent">
            Support Center
          </h1>
          <p ref={subtitleRef} className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Get help, contact support, book consultations, and find answers to all your questions.
          </p>

          <Link href="/support/help-center" className="magnetic-cta inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-violet-600 to-purple-600 rounded-xl text-lg font-semibold hover:from-violet-500 hover:to-purple-500 transition-all shadow-lg shadow-violet-500/25">
            <span>Get Support</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <div key={i} className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
                <div className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400">
                  <span className="stat-counter" data-target={stat.value}>{stat.value}</span>
                  <span>{stat.suffix}</span>
                </div>
                <p className="text-gray-400 mt-2">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Support Options Grid */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="section-header text-3xl md:text-4xl font-bold text-center mb-12 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300">
            How Can We Help You?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {supportOptions.map((option, i) => (
              <Link
                key={i}
                href={option.href}
                className="support-card group block p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-violet-500/50 transition-all"
              >
                <div className={`card-icon w-16 h-16 rounded-2xl bg-gradient-to-br ${option.color} flex items-center justify-center text-3xl mb-4`}>
                  {option.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-violet-300 transition-colors">
                  {option.title}
                </h3>
                <p className="text-gray-400 mb-4">{option.description}</p>
                <div className="flex flex-wrap gap-2">
                  {option.features.map((feature, fi) => (
                    <span key={fi} className="feature-tag px-3 py-1 text-xs bg-white/10 rounded-full text-gray-300">
                      {feature}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Support Banner */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative p-8 bg-gradient-to-r from-red-900/20 to-orange-900/20 rounded-2xl border border-red-500/30 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-orange-500/5" />
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center text-3xl animate-pulse">
                  🚨
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Need Urgent Help?</h3>
                  <p className="text-gray-400">For critical issues, use our priority support channel</p>
                </div>
              </div>
              <Link
                href="/support/create-ticket?priority=critical"
                className="px-6 py-3 bg-red-500 hover:bg-red-600 rounded-xl font-semibold transition-colors whitespace-nowrap"
              >
                Create Urgent Ticket
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
