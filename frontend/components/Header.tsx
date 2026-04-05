'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalTheme } from '@/contexts/GlobalThemeContext';
import Image from 'next/image';

export default function Header() {
  const { state, logout } = useAuth();
  const pathname = usePathname();
  const { isDark, toggleTheme } = useGlobalTheme();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setMounted(true), []);

  // Auto-close menu on scroll
  useEffect(() => {
    const onScroll = () => {
      if (menuOpen) setMenuOpen(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [menuOpen]);

  // Close on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close on escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hide header on chat root, agent chat pages, and canvas-studio
  if (
    pathname === '/' ||
    (pathname?.startsWith('/agents/') && pathname !== '/agents') ||
    pathname === '/canvas-studio'
  ) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await logout();
      setMenuOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const navigation: Array<{
    name: string;
    href: string;
    external?: boolean;
    icon: string;
  }> = [
    { name: 'Home',         href: '/home', icon: '⌂' },
    { name: 'Agents',       href: 'https://onelastai.co/agents', icon: '◉' },
    { name: 'Tools',        href: '/tools', icon: '⚙' },
    { name: 'Status',       href: '/status', icon: '◈' },
    { name: 'Demo',         href: 'https://demo.onelastai.co', icon: '▶' },
    { name: 'AI Lab',       href: '/lab', icon: '⬡' },
    { name: 'AI Space',     href: 'https://studio.onelastai.co', icon: '◇' },
    { name: 'Canvas',       href: 'https://build.onelastai.co', external: true, icon: '▣' },
    { name: 'Apps',          href: '/apps', icon: '⊞' },
  ];

  const MenuLink = ({ item }: { item: typeof navigation[0] }) => {
    const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
    const className = `group relative flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all duration-300 active:scale-[0.97] overflow-hidden ${
      isActive
        ? 'border-2 border-white text-slate-900 dark:text-white bg-slate-200 dark:bg-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.2)]'
        : 'border border-transparent bg-[#1e2a3a] text-slate-900 dark:text-white/80 hover:bg-[#243044] hover:text-slate-900 dark:hover:text-white hover:shadow-[0_2px_12px_rgba(0,0,0,0.25)]'
    }`;

    const content = (
      <>
        {isActive && <div className="absolute inset-0 bg-slate-100 dark:bg-white/[0.04] rounded-xl" />}
        <span className="text-sm opacity-40">{item.icon}</span>
        <span className="text-sm font-semibold tracking-wide relative">{item.name}</span>
        {item.external && (
          <svg className="w-3 h-3 ml-auto opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
          </svg>
        )}
      </>
    );

    if (item.external || item.href.startsWith('http')) {
      return (
        <a href={item.href} target={item.external ? '_blank' : undefined} rel={item.external ? 'noopener noreferrer' : undefined} className={className} onClick={() => setMenuOpen(false)}>
          {content}
        </a>
      );
    }
    return (
      <Link href={item.href} className={className} onClick={() => setMenuOpen(false)}>
        {content}
      </Link>
    );
  };

  return (
    <>
      {/* ━━━ LOGO BUTTON — Fixed top-left ━━━ */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className={`fixed top-4 left-4 z-[200] w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 group overflow-hidden ${
          menuOpen
            ? 'bg-[#0284c7] border-2 border-white/40 shadow-[0_4px_20px_rgba(0,0,0,0.3)] scale-110'
            : 'bg-[#1e2a3a] border border-slate-300 dark:border-white/10 shadow-lg hover:border-white/20 hover:scale-105'
        }`}
        aria-label="Toggle menu"
      >
        <Image
          src="/images/logos/company-logo.png"
          alt="One Last AI"
          width={28}
          height={28}
          className={`w-7 h-7 object-contain rounded-md transition-all duration-500 ${
            menuOpen ? 'rotate-180 scale-90' : 'group-hover:scale-110'
          }`}
        />
        {!menuOpen && (
          <span className="absolute inset-0 rounded-2xl border border-white/20 animate-[ping_3s_ease-in-out_infinite]" />
        )}
      </button>

      {/* ━━━ FULL-SCREEN MENU ━━━ */}
      <div
        className={`fixed inset-0 z-[190] flex flex-col transition-transform duration-700 ease-[cubic-bezier(0.7,0,0.3,1)] will-change-transform bg-gradient-to-r from-brand-600 to-accent-600 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >

        {/* Close button */}
        <button
          onClick={() => setMenuOpen(false)}
          className="absolute top-5 right-5 z-[200] w-11 h-11 rounded-xl bg-[#1e2a3a] text-slate-900 dark:text-white/80 flex items-center justify-center hover:bg-[#243044] hover:text-slate-900 dark:hover:text-white hover:rotate-90 transition-all duration-500"
          aria-label="Close menu"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Menu content */}
        <div className="flex flex-col items-center justify-center flex-1 relative z-10 px-6">

          {/* Logo + Title — same style as page hero */}
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-[#1e2a3a] flex items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
              <Image src="/images/logos/company-logo.png" alt="Logo" width={40} height={40} className="w-10 h-10 object-contain rounded-lg" />
            </div>
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                One Last AI
              </h2>
              <p className="text-slate-900 dark:text-white/60 text-[11px] font-medium tracking-[0.2em] uppercase mt-0.5">Intelligence Platform</p>
            </div>
          </div>

          {/* Divider */}
          <div className="w-full max-w-lg h-px bg-slate-300 dark:bg-white/20 my-8" />

          {/* Nav Grid — charcoal buttons like "Surprise Me" */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-lg">
            {navigation.map((item) => (
              <MenuLink key={item.name} item={item} />
            ))}
          </div>

          {/* Auth Section */}
          <div className="mt-8 flex flex-col items-center gap-4 w-full max-w-lg">
            <div className="w-full h-px bg-slate-300 dark:bg-white/20" />

            {!state.isLoading && (
              state.isAuthenticated ? (
                <div className="flex gap-3 w-full">
                  <Link
                    href="/dashboard/overview"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white text-[#0284c7] text-sm font-semibold hover:bg-gray-100 transition-all duration-300 active:scale-95 shadow-[0_2px_12px_rgba(0,0,0,0.2)]"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1e2a3a] text-slate-900 dark:text-white/70 text-sm font-semibold hover:text-red-200 hover:bg-[#243044] transition-all duration-300 active:scale-95"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex gap-3 w-full max-w-xs">
                  {/* "Surprise Me" style — dark charcoal */}
                  <Link
                    href="/auth/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 flex items-center justify-center px-5 py-3.5 rounded-xl bg-[#1e2a3a] text-slate-900 dark:text-white/80 text-sm font-semibold hover:bg-[#243044] hover:text-slate-900 dark:hover:text-white transition-all duration-300 active:scale-95"
                  >
                    Sign In
                  </Link>
                  {/* "How It Works" style — white outlined */}
                  <Link
                    href="/auth/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 flex items-center justify-center px-5 py-3.5 rounded-xl border-2 border-white text-slate-900 dark:text-white text-sm font-semibold hover:bg-slate-200 dark:hover:bg-white/10 transition-all duration-300 active:scale-95"
                  >
                    Get Started
                  </Link>
                </div>
              )
            )}
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="mt-6 flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#1e2a3a] text-slate-900 dark:text-white/60 text-xs font-medium tracking-wide hover:bg-[#243044] hover:text-slate-900 dark:hover:text-white/80 transition-all duration-300"
          >
            {mounted && (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  {isDark ? (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                  )}
                </svg>
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </>
            )}
          </button>
        </div>

        {/* Bottom status bar */}
        <div className="bg-gradient-to-r from-brand-600 to-accent-600 border-t border-slate-300 dark:border-white/10 py-3 flex justify-center relative z-10">
          <div className="flex items-center gap-6 text-[10px] text-slate-900 dark:text-white/60 font-medium tracking-widest uppercase">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
              Online
            </div>
            <span className="w-px h-3 bg-slate-300 dark:bg-white/20" />
            <div className="flex items-center gap-1.5">
              <svg className="w-3 h-3 text-slate-900 dark:text-white/80" viewBox="0 0 24 24" fill="currentColor"><path d="M16.309 9.313a1.12 1.12 0 0 0-.962-.085l-2.3.946L15.393.39A.466.466 0 0 0 15 0a.473.473 0 0 0-.42.228L7.6 11.986c-.14.222-.12.5.045.7a.69.69 0 0 0 .596.252l2.715-.372-1.477 5.605a.465.465 0 0 0 .253.529c.076.037.16.056.243.056a.47.47 0 0 0 .324-.126l6.5-6.06c.183-.17.24-.434.146-.67z"/></svg>
              Cloudflare Protected
            </div>
            <span className="w-px h-3 bg-slate-300 dark:bg-white/20" />
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
              Secure
            </div>
            <span className="w-px h-3 bg-slate-300 dark:bg-white/20" />
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
              v2.0
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
