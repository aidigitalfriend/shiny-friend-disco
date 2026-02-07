/**
 * TEMPLATE GALLERY
 * Modal overlay showing starter templates for quick project creation
 * Uses APP_PRESETS from generation types + custom templates
 */

import React, { useState, useCallback } from 'react';

// ============================================
// TEMPLATE DATA
// ============================================

export interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  prompt: string;
  framework: string;
  pages: string[];
  features: string[];
  icon: string;
  gradient: string;
  category: 'landing' | 'ecommerce' | 'dashboard' | 'blog' | 'portfolio' | 'saas';
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'saas-landing',
    name: 'SaaS Landing Page',
    description: 'Modern SaaS product landing page with features, pricing, and CTA sections',
    prompt: 'Build a modern SaaS landing page with hero section, features grid, pricing table with 3 tiers, testimonials, and footer. Use a professional color scheme with gradients and smooth animations.',
    framework: 'vite-react',
    pages: ['Home', 'Pricing', 'About'],
    features: ['Responsive', 'Animations', 'Dark mode'],
    icon: '🚀',
    gradient: 'from-violet-600 to-indigo-600',
    category: 'saas',
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce Store',
    description: 'Complete online store with product listings, cart, and checkout',
    prompt: 'Create an e-commerce store with product grid, product detail pages, shopping cart, and checkout flow. Include search, filters, and responsive product cards with prices.',
    framework: 'vite-react',
    pages: ['Home', 'Products', 'Product Detail', 'Cart', 'Checkout'],
    features: ['Product Grid', 'Cart', 'Filters', 'Responsive'],
    icon: '🛒',
    gradient: 'from-emerald-600 to-teal-600',
    category: 'ecommerce',
  },
  {
    id: 'dashboard',
    name: 'Analytics Dashboard',
    description: 'Data visualization dashboard with charts, metrics, and tables',
    prompt: 'Build an analytics dashboard with sidebar navigation, stat cards (revenue, users, orders, growth), line chart, bar chart, data tables, and notification panel. Use a dark theme.',
    framework: 'vite-react',
    pages: ['Dashboard', 'Analytics', 'Reports', 'Settings'],
    features: ['Charts', 'Data Tables', 'Dark Theme', 'Sidebar Nav'],
    icon: '📊',
    gradient: 'from-blue-600 to-cyan-600',
    category: 'dashboard',
  },
  {
    id: 'portfolio',
    name: 'Portfolio Website',
    description: 'Creative portfolio with projects showcase, skills, and contact',
    prompt: 'Create a creative portfolio website with animated hero, about section, projects gallery with hover effects, skills/tech stack, timeline, and contact form. Add subtle scroll animations.',
    framework: 'vite-react',
    pages: ['Home', 'Projects', 'About', 'Contact'],
    features: ['Animations', 'Gallery', 'Contact Form', 'Responsive'],
    icon: '🎨',
    gradient: 'from-pink-600 to-rose-600',
    category: 'portfolio',
  },
  {
    id: 'blog',
    name: 'Blog Platform',
    description: 'Full-featured blog with posts, categories, and author pages',
    prompt: 'Build a blog platform with featured post hero, post cards grid (title, excerpt, date, author, tag), category filter, search bar, pagination, and individual post pages with markdown-style content.',
    framework: 'vite-react',
    pages: ['Home', 'Posts', 'Post Detail', 'Categories', 'About'],
    features: ['Post Grid', 'Search', 'Categories', 'Pagination'],
    icon: '📝',
    gradient: 'from-amber-600 to-orange-600',
    category: 'blog',
  },
  {
    id: 'agency',
    name: 'Agency Website',
    description: 'Digital agency site with services, case studies, and team',
    prompt: 'Create a digital agency website with video hero section, services grid, case studies/portfolio, team section, client logos, testimonials, and contact form. Professional and modern design.',
    framework: 'vite-react',
    pages: ['Home', 'Services', 'Case Studies', 'Team', 'Contact'],
    features: ['Video Hero', 'Case Studies', 'Team Grid', 'Responsive'],
    icon: '🏢',
    gradient: 'from-purple-600 to-fuchsia-600',
    category: 'saas',
  },
  {
    id: 'restaurant',
    name: 'Restaurant / Food',
    description: 'Restaurant website with menu, reservations, and gallery',
    prompt: 'Build a restaurant website with hero image, about section, menu with categories and prices, photo gallery, reservation form, location map, and operating hours. Warm, appetizing design.',
    framework: 'vite-react',
    pages: ['Home', 'Menu', 'Reservations', 'Gallery', 'Contact'],
    features: ['Menu', 'Reservations', 'Gallery', 'Location Map'],
    icon: '🍕',
    gradient: 'from-red-600 to-orange-600',
    category: 'landing',
  },
  {
    id: 'fitness',
    name: 'Fitness / Gym',
    description: 'Fitness studio with class schedules, trainers, and pricing',
    prompt: 'Create a fitness studio website with energetic hero, class schedule grid, trainer profiles, membership pricing plans, success stories, and a free trial signup form. Bold, dynamic design.',
    framework: 'vite-react',
    pages: ['Home', 'Classes', 'Trainers', 'Pricing', 'Contact'],
    features: ['Schedule', 'Trainer Profiles', 'Pricing', 'Signup Form'],
    icon: '💪',
    gradient: 'from-lime-600 to-green-600',
    category: 'landing',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'All Templates', icon: '✨' },
  { id: 'saas', label: 'SaaS', icon: '🚀' },
  { id: 'ecommerce', label: 'E-Commerce', icon: '🛒' },
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'portfolio', label: 'Portfolio', icon: '🎨' },
  { id: 'blog', label: 'Blog', icon: '📝' },
  { id: 'landing', label: 'Landing Page', icon: '🌐' },
];

// ============================================
// PROPS
// ============================================

interface TemplateGalleryProps {
  onSelect: (template: TemplatePreset) => void;
  onClose: () => void;
  isLoading?: boolean;
}

// ============================================
// COMPONENT
// ============================================

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelect,
  onClose,
  isLoading = false,
}) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filteredTemplates = activeCategory === 'all'
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === activeCategory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-[#0f0f19] border border-white/[0.08] rounded-2xl shadow-2xl shadow-violet-500/10 flex flex-col overflow-hidden">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <div>
            <h2 className="text-xl font-bold text-white">Template Gallery</h2>
            <p className="text-sm text-gray-500 mt-0.5">Choose a starter template to build from</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Category Filter ── */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/[0.04] overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/30'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
              }`}
            >
              <span>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {/* ── Template Grid ── */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((template) => (
              <button
                key={template.id}
                onClick={() => onSelect(template)}
                disabled={isLoading}
                onMouseEnter={() => setHoveredId(template.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="group relative flex flex-col text-left bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden hover:border-violet-500/30 hover:bg-white/[0.04] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {/* Preview gradient header */}
                <div className={`h-28 bg-gradient-to-br ${template.gradient} flex items-center justify-center relative overflow-hidden`}>
                  <span className="text-4xl filter drop-shadow-lg">{template.icon}</span>
                  {/* Overlay on hover */}
                  <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${
                    hoveredId === template.id ? 'opacity-100' : 'opacity-0'
                  }`}>
                    <span className="px-4 py-2 bg-white/90 text-gray-900 text-sm font-semibold rounded-lg shadow-lg">
                      {isLoading ? 'Creating...' : 'Use Template →'}
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-sm font-semibold text-white group-hover:text-violet-300 transition-colors">
                    {template.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2 flex-1">
                    {template.description}
                  </p>

                  {/* Pages & Features */}
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <svg className="w-3 h-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <span className="text-[10px] text-gray-500">
                        {template.pages.length} pages: {template.pages.join(', ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {template.features.map((feat) => (
                        <span
                          key={feat}
                          className="px-1.5 py-0.5 text-[10px] bg-white/[0.04] text-gray-500 rounded-md border border-white/[0.04]"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {filteredTemplates.length === 0 && (
            <div className="flex items-center justify-center py-12">
              <p className="text-gray-600 text-sm">No templates in this category yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplateGallery;
