'use client';

import Link from 'next/link';
import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalTheme } from '@/contexts/GlobalThemeContext';
import Image from 'next/image';

export default function Header() {
  const { state, logout } = useAuth();
  const pathname = usePathname();
  const { isDark, toggleTheme } = useGlobalTheme();

  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setMounted(true), []);

  // Ghost navbar: fade out while scrolling, reappear when stopped
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);

      // Only ghost-hide if past the hero area and actually moving
      if (y > 60 && Math.abs(y - lastY) > 2) {
        setVisible(false);
      }
      lastY = y;

      // Clear previous timer
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      // Reappear after scrolling stops
      scrollTimerRef.current = setTimeout(() => setVisible(true), 300);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close on escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hide header on agent chat pages and canvas-studio
  if (
    (pathname?.startsWith('/agents/') && pathname !== '/agents') ||
    pathname === '/canvas-studio'
  ) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await logout();
      setMobileOpen(false);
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
    { name: 'Agents',       href: 'https://onelastai.co/agents', icon: '🤖' },
    { name: 'Tools',        href: '/tools', icon: '🛠' },
    { name: 'Status',       href: '/status', icon: '📊' },
    { name: 'Demo',         href: 'https://demo.onelastai.co', icon: '🎬' },
    { name: 'AI Lab',       href: '/lab', icon: '🧪' },
    { name: 'AI Space',     href: 'https://studio.onelastai.co', icon: '🚀' },
    { name: 'Canvas',       href: 'https://build.onelastai.co', external: true, icon: '🎨' },
    { name: 'AI Interface', href: 'https://maula.onelastai.co', external: true, icon: '✦' },
  ];

  const NavLink = ({ item, idx, mobile = false }: { item: typeof navigation[0]; idx: number; mobile?: boolean }) => {
    const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');

    const className = mobile
      ? `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
          isActive
            ? isDark
              ? 'bg-gradient-to-r from-violet-500/15 to-cyan-500/15 text-white'
              : 'bg-gradient-to-r from-violet-500/10 to-cyan-500/10 text-gray-900'
            : isDark
              ? 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/80'
        }`
      : `relative px-3 py-1.5 text-[13px] font-medium tracking-wide transition-all duration-200 rounded-lg whitespace-nowrap ${
          isActive
            ? isDark ? 'text-white' : 'text-gray-900'
            : isDark
              ? 'text-gray-400 hover:text-white'
              : 'text-gray-500 hover:text-gray-900'
        }`;

    const content = mobile ? (
      <>
        <span className="text-base">{item.icon}</span>
        <span>{item.name}</span>
        {item.external && (
          <svg className="w-3 h-3 ml-auto text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
          </svg>
        )}
      </>
    ) : (
      <>
        {item.name}
        {isActive && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-gradient-to-r from-violet-400 via-cyan-400 to-sky-400" />
        )}
      </>
    );

    const handlers = mobile ? { onClick: () => setMobileOpen(false) } : {
      onMouseEnter: () => setHoveredIdx(idx),
      onMouseLeave: () => setHoveredIdx(null),
    };

    if (item.external) {
      return (
        <a key={item.name} href={item.href} target="_blank" rel="noopener noreferrer" className={className} {...handlers}>
          {content}
        </a>
      );
    }
    return (
      <Link key={item.name} href={item.href} className={className} {...handlers}>
        {content}
      </Link>
    );
  };

  return (
    <>
      {/* ━━━ MAIN NAV BAR ━━━ Centered floating pill with brand gradient accent */}
      <header
        className={`fixed left-1/2 -translate-x-1/2 z-[90] transition-all duration-500 ease-out ${
          scrolled ? 'top-3' : 'top-4'
        } ${
          visible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-3 scale-[0.97] pointer-events-none'
        }`}
        style={{ willChange: 'opacity, transform' }}
      >
        {/* Gradient glow behind navbar */}
        <div className={`absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-violet-500/30 via-cyan-500/20 to-sky-500/30 blur-sm transition-opacity duration-500 ${
          scrolled ? 'opacity-60' : 'opacity-30'
        }`} />

        {/* Thin gradient border on top edge */}
        <div className="absolute top-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-violet-400/50 to-transparent rounded-full" />

        <nav
          className={`relative flex items-center gap-1 px-2 py-1.5 rounded-2xl transition-all duration-500 ${
            isDark
              ? scrolled
                ? 'bg-gray-950/80 backdrop-blur-2xl border border-white/[0.08] shadow-2xl shadow-violet-950/30'
                : 'bg-gray-950/50 backdrop-blur-xl border border-white/[0.06] shadow-lg shadow-purple-950/20'
              : scrolled
                ? 'bg-white/80 backdrop-blur-2xl border border-gray-200/60 shadow-xl shadow-gray-300/30'
                : 'bg-white/60 backdrop-blur-xl border border-gray-200/40 shadow-lg shadow-gray-200/20'
          }`}
        >
          {/* Logo — gradient accent ring */}
          <Link
            href="/"
            className={`relative flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300 mr-1 group overflow-hidden ${
              isDark
                ? 'bg-gradient-to-br from-violet-500/20 via-purple-500/15 to-cyan-500/20 hover:from-violet-500/30 hover:to-cyan-500/30'
                : 'bg-gradient-to-br from-violet-100 via-purple-50 to-cyan-100 hover:from-violet-200 hover:to-cyan-200'
            }`}
          >
            <Image
              src="/images/logos/company-logo.png"
              alt="One Last AI"
              width={28}
              height={28}
              className="w-7 h-7 object-contain rounded-md group-hover:scale-110 transition-transform duration-300"
            />
          </Link>

          {/* Divider — gradient accent */}
          <div className={`w-px h-5 mx-0.5 ${
            isDark
              ? 'bg-gradient-to-b from-transparent via-violet-400/20 to-transparent'
              : 'bg-gradient-to-b from-transparent via-violet-300/30 to-transparent'
          }`} />

          {/* Nav Links — hidden on mobile */}
          <div ref={navRef} className="hidden md:flex items-center gap-0.5 relative">
            {navigation.map((item, idx) => (
              <NavLink key={item.name} item={item} idx={idx} />
            ))}
          </div>

          {/* Divider — gradient accent */}
          <div className={`hidden md:block w-px h-5 mx-0.5 ${
            isDark
              ? 'bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent'
              : 'bg-gradient-to-b from-transparent via-cyan-300/30 to-transparent'
          }`} />

          {/* Auth — inline */}
          <div className="hidden md:flex items-center gap-1">
            {!state.isLoading && (
              state.isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard/overview"
                    className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-all duration-200 ${
                      isDark
                        ? 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 text-[13px] font-medium text-red-400/70 hover:text-red-300 rounded-lg hover:bg-red-500/10 transition-all duration-200"
                  >
                    Logout
                  </button>
                </>
              ) : (
                  <Link
                    href="/auth/signup"
                    className="px-3.5 py-1.5 text-[13px] font-semibold text-white whitespace-nowrap bg-gradient-to-r from-violet-600 via-purple-500 to-cyan-500 rounded-lg hover:shadow-lg hover:shadow-violet-500/25 hover:scale-[1.02] transition-all duration-300"
                  >
                    Sign Up
                  </Link>
              )
            )}
          </div>

          {/* Theme Toggle — branded */}
          <button
            onClick={toggleTheme}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ml-0.5 ${
              isDark
                ? 'text-violet-300/60 hover:text-cyan-300 hover:bg-violet-500/10'
                : 'text-violet-400/60 hover:text-violet-600 hover:bg-violet-50'
            }`}
            title={isDark ? 'Light Mode' : 'Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {mounted && (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                {isDark ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                )}
              </svg>
            )}
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`md:hidden w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
              isDark
                ? 'text-white/60 hover:text-white hover:bg-white/[0.08]'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
            aria-label="Toggle menu"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>
        </nav>
      </header>

      {/* ━━━ MOBILE MENU ━━━ Full-screen overlay */}
      {mobileOpen && (
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 backdrop-blur-sm z-[85] md:hidden ${
              isDark ? 'bg-black/60' : 'bg-gray-900/30'
            }`}
            onClick={() => setMobileOpen(false)}
          />

          {/* Menu panel */}
          <div className="fixed top-20 left-4 right-4 z-[95] md:hidden">
            {/* Gradient glow behind mobile menu */}
            <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-br from-violet-500/20 via-purple-500/10 to-cyan-500/20 blur-sm" />

            <div className={`relative backdrop-blur-2xl border rounded-2xl shadow-2xl p-3 space-y-1 ${
              isDark
                ? 'bg-gray-950/95 border-white/[0.08] shadow-purple-950/30'
                : 'bg-white/95 border-gray-200/60 shadow-gray-300/30'
            }`}>
              {/* Top accent line */}
              <div className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />

              {navigation.map((item, idx) => (
                <NavLink key={item.name} item={item} idx={idx} mobile />
              ))}

              {/* Divider */}
              <div className={`h-px my-2 ${
                isDark ? 'bg-white/[0.06]' : 'bg-gray-200/80'
              }`} />

              {/* Auth in mobile */}
              {!state.isLoading && (
                state.isAuthenticated ? (
                  <>
                    <Link
                      href="/dashboard/overview"
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        isDark
                          ? 'text-gray-400 hover:text-white hover:bg-white/[0.05]'
                          : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span className="text-base">📋</span>
                      <span>Dashboard</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400/80 hover:text-red-300 hover:bg-red-500/10 transition-all"
                    >
                      <span className="text-base">🚪</span>
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <Link
                    href="/auth/signup"
                    className="block text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-purple-500 to-cyan-500 hover:shadow-lg hover:shadow-violet-500/25 transition-all mt-1"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign Up
                  </Link>
                )
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
