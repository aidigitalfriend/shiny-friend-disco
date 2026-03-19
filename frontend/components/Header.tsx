'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalTheme } from '@/contexts/GlobalThemeContext';
import Image from 'next/image';

export default function Header() {
  const { state, logout } = useAuth();
  const pathname = usePathname();
  const { isDark, toggleTheme } = useGlobalTheme();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Close menu on scroll
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleScroll = () => setIsMenuOpen(false);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMenuOpen]);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Hide header on agent chat pages and canvas-studio
  if (
    (pathname?.startsWith('/agents/') &&
      pathname !== '/agents') ||
    pathname === '/canvas-studio'
  ) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await logout();
      setIsMenuOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const navigation: Array<{
    name: string;
    href: string;
    icon: string;
    external?: boolean;
  }> = [
    { name: 'Agents', href: 'https://onelastai.co/agents', icon: '🤖' },
    { name: 'Tools', href: '/tools', icon: '🛠️' },
    { name: 'Status', href: '/status', icon: '📊' },
    { name: 'Demo', href: 'https://demo.onelastai.co', icon: '🎮' },
    { name: 'AI Lab', href: '/lab', icon: '🧪' },
    { name: 'AI Space', href: 'https://studio.onelastai.co', icon: '🚀' },
    { name: 'Canvas', href: 'https://build.onelastai.co', icon: '🎨', external: true },
    { name: 'AI Interface', href: 'https://maula.onelastai.co', icon: '⚡', external: true },
  ];

  return (
    <>
      {/* Navbar — logo left, menu icon right */}
      <header className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
        isDark
          ? 'bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/[0.06]'
          : 'bg-white/90 backdrop-blur-xl border-b border-neural-100 shadow-sm'
      }`}>
        <div className="w-full px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Left — Logo */}
            <Link href="/" className="flex items-center gap-2.5 group">
              <Image
                src="/images/logos/company-logo.png"
                alt="One Last AI"
                width={36}
                height={36}
                className="w-9 h-9 object-contain transition-transform duration-200 group-hover:scale-110"
              />
              <span className={`text-lg font-bold tracking-tight transition-colors ${
                isDark ? 'text-white group-hover:text-cyan-400' : 'text-neural-800 group-hover:text-brand-600'
              }`}>
                One Last AI
              </span>
            </Link>

            {/* Right — Menu Icon */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-300 ${
                isMenuOpen
                  ? isDark
                    ? 'bg-gradient-to-br from-violet-500/20 to-cyan-500/20 ring-1 ring-violet-500/40'
                    : 'bg-brand-50 ring-1 ring-brand-300'
                  : isDark
                    ? 'hover:bg-white/10'
                    : 'hover:bg-neural-100'
              }`}
              aria-label="Toggle navigation menu"
            >
              {/* Animated hamburger → X */}
              <div className="w-5 h-4 flex flex-col justify-between relative">
                <span className={`block h-[2px] rounded-full transition-all duration-300 origin-center ${
                  isMenuOpen ? 'rotate-45 translate-y-[7px]' : ''
                } ${isDark ? 'bg-white' : 'bg-neural-700'}`} />
                <span className={`block h-[2px] rounded-full transition-all duration-300 ${
                  isMenuOpen ? 'opacity-0 scale-x-0' : 'opacity-100'
                } ${isDark ? 'bg-cyan-400' : 'bg-brand-500'}`} />
                <span className={`block h-[2px] rounded-full transition-all duration-300 origin-center ${
                  isMenuOpen ? '-rotate-45 -translate-y-[7px]' : ''
                } ${isDark ? 'bg-white' : 'bg-neural-700'}`} />
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-300 ${
          isMenuOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        } ${isDark ? 'bg-black/60' : 'bg-black/30'} backdrop-blur-sm`}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Slide-in Menu Panel — right to left */}
      <div
        ref={menuRef}
        className={`fixed top-0 right-0 z-50 h-full w-[320px] max-w-[85vw] transform transition-transform duration-300 ease-out ${
          isMenuOpen ? 'translate-x-0' : 'translate-x-full'
        } ${isDark
          ? 'bg-[#0d0d0d] border-l border-white/[0.08] shadow-2xl shadow-black/50'
          : 'bg-white border-l border-neural-100 shadow-2xl'
        }`}
      >
        {/* Panel Header */}
        <div className={`flex items-center justify-between px-5 h-14 border-b ${
          isDark ? 'border-white/[0.06]' : 'border-neural-100'
        }`}>
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-2"
          >
            <Image
              src="/images/logos/company-logo.png"
              alt="One Last AI"
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
            />
            <span className={`text-sm font-semibold ${isDark ? 'text-white/70' : 'text-neural-500'}`}>
              Menu
            </span>
          </Link>
          <button
            onClick={() => setIsMenuOpen(false)}
            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${
              isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-neural-100 text-neural-500'
            }`}
            aria-label="Close menu"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Links */}
        <div className="overflow-y-auto h-[calc(100%-56px)] px-3 py-4">
          <nav className="space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
              const linkClasses = `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ${
                isActive
                  ? isDark
                    ? 'bg-gradient-to-r from-violet-500/15 to-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20'
                    : 'bg-brand-50 text-brand-600 ring-1 ring-brand-200'
                  : isDark
                    ? 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                    : 'text-neural-600 hover:text-neural-900 hover:bg-neural-50'
              }`;

              return item.external ? (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClasses}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.name}</span>
                  <svg className="w-3.5 h-3.5 ml-auto opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                  </svg>
                </a>
              ) : (
                <Link
                  key={item.name}
                  href={item.href}
                  className={linkClasses}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Divider */}
          <div className={`my-4 border-t ${isDark ? 'border-white/[0.06]' : 'border-neural-100'}`} />

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ${
              isDark
                ? 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                : 'text-neural-600 hover:text-neural-900 hover:bg-neural-50'
            }`}
          >
            <span className="text-lg">{isDark ? '🌙' : '☀️'}</span>
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            <div className={`ml-auto w-9 h-5 rounded-full relative transition-colors ${
              isDark ? 'bg-violet-500/30' : 'bg-neural-200'
            }`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full transition-all duration-200 ${
                isDark ? 'left-[18px] bg-violet-400' : 'left-0.5 bg-white shadow-sm'
              }`} />
            </div>
          </button>

          {/* Divider */}
          <div className={`my-4 border-t ${isDark ? 'border-white/[0.06]' : 'border-neural-100'}`} />

          {/* Auth Section */}
          <div className="space-y-2">
            {state.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-6">
                <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                <span className={`text-sm ${isDark ? 'text-gray-500' : 'text-neural-500'}`}>Loading...</span>
              </div>
            ) : state.isAuthenticated ? (
              <>
                <Link
                  href="/dashboard/overview"
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ${
                    isDark
                      ? 'bg-gradient-to-r from-violet-500/20 to-cyan-500/15 text-white ring-1 ring-violet-500/20 hover:ring-violet-500/40'
                      : 'bg-brand-50 text-brand-600 ring-1 ring-brand-200 hover:ring-brand-300'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="text-lg">📋</span>
                  <span>Dashboard</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ${
                    isDark
                      ? 'text-red-400/80 hover:text-red-400 hover:bg-red-500/10'
                      : 'text-red-500 hover:text-red-600 hover:bg-red-50'
                  }`}
                >
                  <span className="text-lg">🚪</span>
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ${
                    isDark
                      ? 'text-gray-300 hover:text-white hover:bg-white/[0.06]'
                      : 'text-neural-600 hover:text-neural-900 hover:bg-neural-50'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="text-lg">🔑</span>
                  <span>Login</span>
                </Link>
                <Link
                  href="/auth/signup"
                  className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[15px] font-semibold transition-all duration-200 ${
                    isDark
                      ? 'bg-gradient-to-r from-violet-500 to-cyan-500 text-white shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40'
                      : 'bg-brand-600 text-white shadow-lg shadow-brand-500/20 hover:bg-brand-700'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Sign Up
                </Link>
                <Link
                  href="https://onelastai.co/agents"
                  className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[15px] font-medium transition-all duration-200 ring-1 ${
                    isDark
                      ? 'text-cyan-400 ring-cyan-500/30 hover:bg-cyan-500/10'
                      : 'text-brand-600 ring-brand-200 hover:bg-brand-50'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Try Agents →
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
