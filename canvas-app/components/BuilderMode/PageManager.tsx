/**
 * PAGE MANAGER
 * Sidebar panel for managing multi-page projects
 * Add, edit, delete pages with AI generation support
 */

import React, { useState, useCallback } from 'react';
import { PageDefinition } from '../../types/project';

// ============================================
// PAGE TEMPLATES
// ============================================

export interface PageTemplateItem {
  id: string;
  name: string;
  route: string;
  icon: string;
  description: string;
  prompt: string;
}

export const PAGE_TEMPLATES: PageTemplateItem[] = [
  {
    id: 'home',
    name: 'Home',
    route: '/',
    icon: '🏠',
    description: 'Landing page with hero, features, and CTA',
    prompt: 'Create a home/landing page with a hero section, feature highlights, social proof, and a call-to-action section. Use modern design with gradients.',
  },
  {
    id: 'about',
    name: 'About',
    route: '/about',
    icon: '👤',
    description: 'About page with team & mission',
    prompt: 'Create an about page with a mission statement, team members grid with photos, company timeline, and values section.',
  },
  {
    id: 'contact',
    name: 'Contact',
    route: '/contact',
    icon: '✉️',
    description: 'Contact form with map & details',
    prompt: 'Create a contact page with a working contact form (name, email, subject, message), office address, phone/email info, and an embedded map placeholder.',
  },
  {
    id: 'pricing',
    name: 'Pricing',
    route: '/pricing',
    icon: '💰',
    description: 'Pricing table with tiers & features',
    prompt: 'Create a pricing page with 3 tiers (Basic, Pro, Enterprise), feature comparison table, toggle for monthly/yearly billing, and FAQ section.',
  },
  {
    id: 'products',
    name: 'Products',
    route: '/products',
    icon: '🛍️',
    description: 'Product listing with grid & filters',
    prompt: 'Create a products page with a filterable product grid, category sidebar, sort options, and product cards with images, prices, and add-to-cart buttons.',
  },
  {
    id: 'blog',
    name: 'Blog',
    route: '/blog',
    icon: '📝',
    description: 'Blog listing with posts & categories',
    prompt: 'Create a blog page with featured post hero, post cards grid (title, excerpt, date, author, tag), category filter, and pagination.',
  },
  {
    id: 'auth',
    name: 'Login / Signup',
    route: '/login',
    icon: '🔐',
    description: 'Authentication page with login & signup',
    prompt: 'Create an authentication page with tabs for login and signup forms. Include email/password fields, social login buttons (Google, GitHub), forgot password link, and form validation.',
  },
  {
    id: 'dashboard',
    name: 'Dashboard',
    route: '/dashboard',
    icon: '📊',
    description: 'Dashboard with stats & charts',
    prompt: 'Create a dashboard page with stat cards (revenue, users, orders, growth), line chart, bar chart, recent activity table, and notification panel.',
  },
  {
    id: 'settings',
    name: 'Settings',
    route: '/settings',
    icon: '⚙️',
    description: 'Settings page with profile & preferences',
    prompt: 'Create a settings page with sections for profile editing (avatar, name, email), notification preferences, theme toggle, and account management (change password, delete account).',
  },
  {
    id: 'faq',
    name: 'FAQ',
    route: '/faq',
    icon: '❓',
    description: 'FAQ with accordion sections',
    prompt: 'Create an FAQ page with categorized accordion-style questions and answers, search bar, and a "Still need help?" contact section at the bottom.',
  },
];

// ============================================
// PROPS
// ============================================

interface PageManagerProps {
  pages: PageDefinition[];
  onAddPage: (page: Omit<PageDefinition, 'id'>) => PageDefinition;
  onDeletePage: (pageId: string) => void;
  onUpdatePage: (pageId: string, updates: Partial<PageDefinition>) => void;
  onGeneratePage: (pageName: string, route: string, prompt: string) => void;
  isGenerating: boolean;
  activePage?: string;
  onSelectPage?: (pageId: string) => void;
}

// ============================================
// COMPONENT
// ============================================

export const PageManager: React.FC<PageManagerProps> = ({
  pages,
  onAddPage,
  onDeletePage,
  onUpdatePage,
  onGeneratePage,
  isGenerating,
  activePage,
  onSelectPage,
}) => {
  const [showTemplates, setShowTemplates] = useState(false);
  const [editingPage, setEditingPage] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRoute, setEditRoute] = useState('');
  const [customName, setCustomName] = useState('');
  const [customRoute, setCustomRoute] = useState('');
  const [showCustom, setShowCustom] = useState(false);

  // ── Add page from template ──
  const handleAddFromTemplate = useCallback((template: PageTemplateItem) => {
    // Check if route already exists
    if (pages.some(p => p.route === template.route)) {
      alert(`A page with route "${template.route}" already exists`);
      return;
    }

    const pageName = template.name;
    const filePath = `src/pages/${template.id === 'home' ? 'index' : template.id}.tsx`;

    // Add the page definition
    onAddPage({
      name: pageName,
      route: template.route,
      filePath,
      title: pageName,
      description: template.description,
      components: [],
      hasI18n: false,
      isDynamic: false,
    });

    // Trigger AI generation for the page
    onGeneratePage(pageName, template.route, template.prompt);
    setShowTemplates(false);
  }, [pages, onAddPage, onGeneratePage]);

  // ── Add custom page ──
  const handleAddCustom = useCallback(() => {
    if (!customName.trim()) return;

    const route = customRoute.trim() || `/${customName.toLowerCase().replace(/\s+/g, '-')}`;
    const slug = customName.toLowerCase().replace(/\s+/g, '-');
    const filePath = `src/pages/${slug}.tsx`;

    if (pages.some(p => p.route === route)) {
      alert(`A page with route "${route}" already exists`);
      return;
    }

    onAddPage({
      name: customName.trim(),
      route,
      filePath,
      title: customName.trim(),
      description: '',
      components: [],
      hasI18n: false,
      isDynamic: false,
    });

    onGeneratePage(
      customName.trim(),
      route,
      `Create a ${customName.trim()} page that matches the existing project's design system and styling.`
    );

    setCustomName('');
    setCustomRoute('');
    setShowCustom(false);
    setShowTemplates(false);
  }, [customName, customRoute, pages, onAddPage, onGeneratePage]);

  // ── Edit page ──
  const startEdit = useCallback((page: PageDefinition) => {
    setEditingPage(page.id);
    setEditName(page.name);
    setEditRoute(page.route);
  }, []);

  const confirmEdit = useCallback(() => {
    if (editingPage && editName.trim()) {
      onUpdatePage(editingPage, {
        name: editName.trim(),
        route: editRoute.trim() || editName.toLowerCase().replace(/\s+/g, '-'),
        title: editName.trim(),
      });
      setEditingPage(null);
    }
  }, [editingPage, editName, editRoute, onUpdatePage]);

  // ── Delete page ──
  const handleDelete = useCallback((pageId: string, pageName: string) => {
    if (confirm(`Delete page "${pageName}"? This will remove the page and its route.`)) {
      onDeletePage(pageId);
    }
  }, [onDeletePage]);

  return (
    <div className="border-t border-white/[0.06]">
      {/* ── Section Header ── */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pages</span>
          <span className="text-xs text-gray-600">({pages.length})</span>
        </div>
        <button
          onClick={() => setShowTemplates(!showTemplates)}
          className="p-1 text-gray-500 hover:text-violet-400 hover:bg-white/[0.04] rounded transition-colors"
          title="Add page"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* ── Page List ── */}
      <div className="px-1">
        {pages.length === 0 ? (
          <div className="px-3 py-4 text-center">
            <p className="text-xs text-gray-600 mb-2">No pages yet</p>
            <button
              onClick={() => setShowTemplates(true)}
              className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
            >
              + Add your first page
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {pages.map((page) => (
              <div
                key={page.id}
                className={`group flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                  activePage === page.id
                    ? 'bg-violet-500/10 text-violet-300'
                    : 'text-gray-400 hover:bg-white/[0.04] hover:text-gray-300'
                }`}
                onClick={() => onSelectPage?.(page.id)}
              >
                {editingPage === page.id ? (
                  <div className="flex-1 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') confirmEdit();
                        if (e.key === 'Escape') setEditingPage(null);
                      }}
                      className="flex-1 px-1.5 py-0.5 text-xs bg-white/[0.06] border border-violet-500/30 rounded text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-500/40"
                      autoFocus
                    />
                    <button onClick={confirmEdit} className="p-0.5 text-emerald-400 hover:text-emerald-300">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-xs">{getPageIcon(page)}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium truncate block">{page.name}</span>
                      <span className="text-[10px] text-gray-600 truncate block">{page.route}</span>
                    </div>
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        onClick={(e) => { e.stopPropagation(); startEdit(page); }}
                        className="p-0.5 text-gray-600 hover:text-gray-300 transition-colors"
                        title="Edit page"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(page.id, page.name); }}
                        className="p-0.5 text-gray-600 hover:text-red-400 transition-colors"
                        title="Delete page"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Add Page Panel (template picker) ── */}
      {showTemplates && (
        <div className="mx-2 mt-2 mb-2 bg-white/[0.02] border border-white/[0.06] rounded-lg overflow-hidden">
          <div className="px-3 py-2 border-b border-white/[0.04] flex items-center justify-between">
            <span className="text-xs font-medium text-gray-300">Add Page</span>
            <button
              onClick={() => setShowTemplates(false)}
              className="p-0.5 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {PAGE_TEMPLATES.filter(t => !pages.some(p => p.route === t.route)).map((template) => (
              <button
                key={template.id}
                onClick={() => handleAddFromTemplate(template)}
                disabled={isGenerating}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-left rounded-md hover:bg-white/[0.06] transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <span className="text-sm">{template.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-gray-300 group-hover:text-white">{template.name}</p>
                  <p className="text-[10px] text-gray-600 truncate">{template.description}</p>
                </div>
                <span className="text-[10px] text-gray-600 font-mono">{template.route}</span>
              </button>
            ))}
          </div>

          {/* Custom page option */}
          <div className="border-t border-white/[0.04] p-2">
            {showCustom ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Page name (e.g. Terms)"
                  className="w-full px-2.5 py-1.5 text-xs bg-white/[0.04] border border-white/[0.08] rounded-md text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-violet-500/40"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddCustom();
                    if (e.key === 'Escape') setShowCustom(false);
                  }}
                />
                <input
                  type="text"
                  value={customRoute}
                  onChange={(e) => setCustomRoute(e.target.value)}
                  placeholder={`Route (auto: /${customName.toLowerCase().replace(/\s+/g, '-') || '...'})`}
                  className="w-full px-2.5 py-1.5 text-xs bg-white/[0.04] border border-white/[0.08] rounded-md text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-violet-500/40 font-mono"
                />
                <div className="flex gap-1.5">
                  <button
                    onClick={handleAddCustom}
                    disabled={!customName.trim() || isGenerating}
                    className="flex-1 px-2 py-1.5 text-xs font-medium bg-violet-600/80 text-white rounded-md hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isGenerating ? 'Generating...' : 'Add & Generate'}
                  </button>
                  <button
                    onClick={() => { setShowCustom(false); setCustomName(''); setCustomRoute(''); }}
                    className="px-2 py-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowCustom(true)}
                className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-500 hover:text-violet-400 hover:bg-white/[0.04] rounded-md transition-colors"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Custom Page
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ── Helper: get icon for page based on route ──
function getPageIcon(page: PageDefinition): string {
  const template = PAGE_TEMPLATES.find(t => t.route === page.route);
  if (template) return template.icon;
  
  const route = page.route.toLowerCase();
  if (route === '/') return '🏠';
  if (route.includes('about')) return '👤';
  if (route.includes('contact')) return '✉️';
  if (route.includes('pric')) return '💰';
  if (route.includes('product')) return '🛍️';
  if (route.includes('blog') || route.includes('post')) return '📝';
  if (route.includes('login') || route.includes('auth') || route.includes('sign')) return '🔐';
  if (route.includes('dash')) return '📊';
  if (route.includes('setting')) return '⚙️';
  if (route.includes('faq') || route.includes('help')) return '❓';
  return '📄';
}

export default PageManager;
