'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, Observer, CustomWiggle, CustomEase } from '@/lib/gsap';
import { Newspaper, Zap, TrendingUp, Award, Calendar, ArrowRight, MessageSquare, X, Clock, ChevronRight, Sparkles, Bell } from 'lucide-react';

const categories = [
  { id: 'all', label: 'All News', icon: Newspaper, color: 'cyan' },
  { id: 'product', label: 'Product Updates', icon: Zap, color: 'emerald' },
  { id: 'industry', label: 'Industry News', icon: TrendingUp, color: 'purple' },
  { id: 'awards', label: 'Awards', icon: Award, color: 'amber' }
];

const newsArticles = [
  {
    id: 1,
    title: 'Maula AI Launches New $1/Day Testing Plan',
    description: 'We\'re excited to announce our affordable new testing plan, allowing users to evaluate all features for just $1 per day.',
    category: 'product',
    date: 'October 22, 2025',
    image: '🚀',
    readTime: '3 min read',
    featured: true,
    color: 'emerald'
  },
  {
    id: 2,
    title: 'AI Adoption Reaches All-Time High in Enterprise',
    description: 'A new industry report shows that 78% of enterprises have adopted some form of AI technology.',
    category: 'industry',
    date: 'October 20, 2025',
    image: '📈',
    readTime: '5 min read',
    featured: true,
    color: 'purple'
  },
  {
    id: 3,
    title: 'Maula AI Recognized as Top AI Platform',
    description: 'We\'re thrilled to announce that Maula AI has been recognized by TechCrunch as one of the top 10 emerging AI platforms.',
    category: 'awards',
    date: 'October 18, 2025',
    image: '🏆',
    readTime: '2 min read',
    featured: true,
    color: 'amber'
  },
  {
    id: 4,
    title: 'New Voice Integration Features Now Available',
    description: 'We\'ve rolled out enhanced voice capabilities for all agents, enabling more natural conversations.',
    category: 'product',
    date: 'October 15, 2025',
    image: '🎙️',
    readTime: '4 min read',
    featured: false,
    color: 'cyan'
  },
  {
    id: 5,
    title: 'The Future of Conversational AI in 2026',
    description: 'Industry experts weigh in on what to expect from conversational AI technology in the coming year.',
    category: 'industry',
    date: 'October 12, 2025',
    image: '🔮',
    readTime: '6 min read',
    featured: false,
    color: 'purple'
  },
  {
    id: 6,
    title: 'Canvas Feature: AI-Powered Code Generation',
    description: 'Introducing Canvas - our new AI-powered workspace for code and content generation.',
    category: 'product',
    date: 'October 10, 2025',
    image: '🎨',
    readTime: '4 min read',
    featured: false,
    color: 'emerald'
  }
];

export default function NewsPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredArticles = selectedCategory === 'all' 
    ? newsArticles 
    : newsArticles.filter(a => a.category === selectedCategory);

  useEffect(() => {
    if (!containerRef.current) return;

    const ctx = gsap.context(() => {
      CustomWiggle.create('newsWiggle', { wiggles: 5, type: 'uniform' });

      gsap.registerPlugin(ScrollTrigger);

      // Initial states
      gsap.set('.hero-badge', { y: -30, opacity: 0 });
      gsap.set('.hero-title span', { y: 80, opacity: 0, rotateX: -45 });
      gsap.set('.hero-subtitle', { y: 40, opacity: 0 });
      gsap.set('.category-btn', { y: 20, opacity: 0 });
      gsap.set('.news-card', { y: 60, opacity: 0, scale: 0.95 });
      gsap.set('.floating-icon', { y: 30, opacity: 0, scale: 0 });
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
      .to('.floating-icon', {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: 'back.out(2)'
      }, '-=0.3')
      .to('.category-btn', {
        y: 0,
        opacity: 1,
        duration: 0.4,
        stagger: 0.05
      }, '-=0.3')
      .to('.news-card', {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.6,
        stagger: 0.1,
        ease: 'back.out(1.5)'
      }, '-=0.3');

      // Floating icons animation
      document.querySelectorAll('.floating-icon').forEach((icon, i) => {
        gsap.to(icon, {
          y: `random(-15, 15)`,
          x: `random(-10, 10)`,
          rotation: `random(-10, 10)`,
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
      const cards = document.querySelectorAll('.news-card');
      cards.forEach(card => {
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
      {/* Background gradient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="gradient-orb gradient-orb-1 absolute top-20 left-1/4 w-[700px] h-[700px] bg-amber-500/15 rounded-full blur-3xl" />
        <div className="gradient-orb gradient-orb-2 absolute bottom-40 right-1/4 w-[600px] h-[600px] bg-cyan-500/15 rounded-full blur-3xl" />
      </div>

      {/* Floating icons */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="floating-icon absolute top-24 left-[10%]">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 backdrop-blur-sm flex items-center justify-center border border-amber-500/20">
            <Newspaper className="w-6 h-6 text-amber-400" />
          </div>
        </div>
        <div className="floating-icon absolute top-40 right-[12%]">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 backdrop-blur-sm flex items-center justify-center border border-cyan-500/20">
            <Bell className="w-5 h-5 text-cyan-400" />
          </div>
        </div>
        <div className="floating-icon absolute bottom-48 left-[12%]">
          <div className="w-11 h-11 rounded-xl bg-purple-500/10 backdrop-blur-sm flex items-center justify-center border border-purple-500/20">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
        </div>
      </div>

      <div className="relative">
        {/* Hero Section */}
        <section className="pt-32 pb-16 px-6">
          <div className="max-w-5xl mx-auto text-center">
            <div className="hero-badge inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 mb-8">
              <Newspaper className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium text-amber-300">Latest Updates</span>
            </div>

            <h1 className="hero-title text-5xl md:text-7xl font-bold mb-6 leading-tight">
              {'News & Updates'.split(' ').map((word, i) => (
                <span key={i} className="inline-block mr-4 bg-gradient-to-br from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
                  {word}
                </span>
              ))}
            </h1>

            <p className="hero-subtitle text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto">
              Stay informed with the latest product updates, industry news, and
              <span className="text-amber-400"> company announcements.</span>
            </p>
          </div>
        </section>

        {/* Category Filter */}
        <section className="py-8 px-6">
          <div className="max-w-4xl mx-auto flex flex-wrap justify-center gap-3">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`category-btn flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                    : 'bg-gray-800/50 text-gray-400 border border-gray-700 hover:border-gray-600 hover:text-white'
                }`}
              >
                <cat.icon className="w-4 h-4" />
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* Featured Articles */}
        <section className="py-8 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-xl font-bold text-white mb-6">Featured</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {filteredArticles.filter(a => a.featured).map((article) => (
                <div key={article.id} className="news-card group relative">
                  <div className={`card-glow absolute inset-0 bg-${article.color}-500/20 rounded-2xl opacity-0 blur-xl transition-opacity`} />
                  
                  <div className="relative h-full p-6 rounded-2xl bg-gradient-to-br from-gray-900/95 to-gray-950 border border-gray-800">
                    <div className="flex items-start justify-between mb-4">
                      <div className="text-4xl">{article.image}</div>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full bg-${article.color}-500/10 text-${article.color}-400 border border-${article.color}-500/20`}>
                        Featured
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-cyan-300 transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                    
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {article.description}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {article.date}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {article.readTime}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* All Articles */}
        <section className="py-8 px-6">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-xl font-bold text-white mb-6">All Articles</h2>
            <div className="space-y-4">
              {filteredArticles.map((article) => (
                <div key={article.id} className="news-card group relative">
                  <div className="card-glow absolute inset-0 bg-cyan-500/10 rounded-xl opacity-0 blur-xl transition-opacity" />
                  
                  <div className="relative p-5 rounded-xl bg-gradient-to-br from-gray-900/95 to-gray-950 border border-gray-800 flex items-center gap-5">
                    <div className="text-3xl flex-shrink-0">{article.image}</div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-bold text-white mb-1 group-hover:text-cyan-300 transition-colors truncate">
                        {article.title}
                      </h3>
                      <p className="text-gray-400 text-sm truncate">
                        {article.description}
                      </p>
                    </div>
                    
                    <div className="hidden sm:flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {article.date}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {article.readTime}
                      </div>
                    </div>
                    
                    <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all flex-shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Newsletter CTA */}
        <section className="py-20 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="p-8 md:p-12 rounded-2xl bg-gradient-to-br from-amber-500/10 via-gray-900 to-orange-500/10 border border-gray-800 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
                <Bell className="w-8 h-8 text-white" />
              </div>
              
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Never Miss an Update
              </h2>
              
              <p className="text-gray-400 mb-8">
                Subscribe to our newsletter and stay ahead with the latest news and announcements.
              </p>
              
              <Link
                href="/subscribe"
                className="inline-flex items-center px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-lg hover:shadow-2xl hover:shadow-amber-500/25 transition-all hover:scale-105"
              >
                Subscribe Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
