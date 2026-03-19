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

  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Close toolbar on scroll
  useEffect(() => {
    if (!toolbarOpen) return;
    const handleScroll = () => setToolbarOpen(false);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [toolbarOpen]);

  // Close toolbar on route change
  useEffect(() => {
    setToolbarOpen(false);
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
      setToolbarOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const navigation: Array<{
    name: string;
    href: string;
    external?: boolean;
  }> = [
    { name: 'Agents', href: 'https://onelastai.co/agents' },
    { name: 'Tools', href: '/tools' },
    { name: 'Status', href: '/status' },
    { name: 'Demo', href: 'https://demo.onelastai.co' },
    { name: 'AI Lab', href: '/lab' },
    { name: 'AI Space', href: 'https://studio.onelastai.co' },
    { name: 'Canvas', href: 'https://build.onelastai.co', external: true },
    { name: 'AI Interface', href: 'https://maula.onelastai.co', external: true },
  ];

  return (
    <>
      {/* Fixed Logo — Top Left Corner */}
      <div className="fixed top-3 left-3 z-[80]">
        <Link
          href="/"
          className="w-12 h-12 rounded-xl flex items-center justify-center bg-[#111]/90 backdrop-blur-md border border-white/[0.08] shadow-lg shadow-black/20 hover:scale-105 transition-all duration-300 group"
        >
          <Image
            src="/images/logos/company-logo.png"
            alt="One Last AI"
            width={28}
            height={28}
            className="w-7 h-7 object-contain rounded-md"
          />
        </Link>
      </div>

      {/* Fixed Menu Icon Buttons — Top Right Corner */}
      <div className="fixed top-3 right-3 z-[80] flex items-center gap-2">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
            isDark
              ? 'bg-[#111]/90 backdrop-blur-md border border-white/[0.08] hover:scale-105 shadow-lg shadow-black/20'
              : 'bg-white/90 backdrop-blur-md border border-neural-200 hover:scale-105 shadow-lg'
          }`}
          title={isDark ? 'Light Mode' : 'Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <span className="text-base">{isDark ? '🌙' : '☀️'}</span>
        </button>

        {/* Dashboard / Sign Up */}
        {!state.isLoading && (
          state.isAuthenticated ? (
            <Link
              href="/dashboard/overview"
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#111]/90 backdrop-blur-md border border-white/[0.08] hover:scale-105 transition-all duration-300 shadow-lg shadow-black/20"
              title="Dashboard"
            >
              <span className="text-base">📋</span>
            </Link>
          ) : (
            <Link
              href="/auth/signup"
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br from-violet-500 to-cyan-500 hover:scale-105 transition-all duration-300 shadow-lg shadow-violet-500/25"
              title="Sign Up"
            >
              <span className="text-base">✨</span>
            </Link>
          )
        )}

        {/* Menu Toggle Button */}
        <button
          onClick={() => setToolbarOpen(!toolbarOpen)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg ${
            toolbarOpen
              ? 'bg-gradient-to-br from-violet-500 to-cyan-500 shadow-violet-500/25 scale-95'
              : 'bg-[#111]/90 backdrop-blur-md border border-white/[0.08] shadow-black/20 hover:scale-105'
          }`}
          aria-label="Toggle navigation menu"
        >
          <svg
            className={`w-[18px] h-[18px] transition-all duration-300 ${
              toolbarOpen ? 'text-white rotate-180' : isDark ? 'text-cyan-400' : 'text-violet-500'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            {toolbarOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            )}
          </svg>
        </button>
      </div>

      {/* Toolbar Drawer — slides right-to-left across the top */}
      <div
        className={`fixed top-3 left-[68px] right-[180px] h-12 z-[70] transition-all duration-400 ease-in-out ${
          toolbarOpen
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-full rounded-xl bg-[#111]/90 backdrop-blur-xl border border-white/[0.08] shadow-2xl shadow-black/30 flex items-center px-2 gap-1 overflow-x-auto scrollbar-hide">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            const cls = `shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-all duration-200 ${
              isActive
                ? 'bg-gradient-to-r from-violet-500/20 to-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/20'
                : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
            }`;

            return item.external ? (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cls}
                onClick={() => setToolbarOpen(false)}
              >
                {item.name}
              </a>
            ) : (
              <Link
                key={item.name}
                href={item.href}
                className={cls}
                onClick={() => setToolbarOpen(false)}
              >
                {item.name}
              </Link>
            );
          })}

          {/* Separator */}
          <div className="shrink-0 w-px h-5 bg-white/[0.08] mx-1" />

          {/* Auth items in toolbar */}
          {!state.isLoading && (
            state.isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap text-red-400/80 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
              >
                Logout
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all duration-200"
                onClick={() => setToolbarOpen(false)}
              >
                Login
              </Link>
            )
          )}
        </div>
      </div>
    </>
  );
}
