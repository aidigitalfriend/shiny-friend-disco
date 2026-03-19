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
          className="w-11 h-11 rounded-xl flex items-center justify-center hover:scale-110 transition-all duration-300"
        >
          <Image
            src="/images/logos/company-logo.png"
            alt="One Last AI"
            width={36}
            height={36}
            className="w-9 h-9 object-contain rounded-lg"
          />
        </Link>
      </div>

      {/* Fixed Menu Icon Buttons — Top Right Corner */}
      <div className="fixed top-3 right-3 z-[80] flex items-center gap-2">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 hover:scale-105 transition-all duration-300 shadow-sm"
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
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 hover:scale-105 transition-all duration-300 shadow-sm"
              title="Dashboard"
            >
              <span className="text-base">📋</span>
            </Link>
          ) : (
            <Link
              href="/auth/signup"
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/15 backdrop-blur-md border border-white/25 hover:bg-white/25 hover:scale-105 transition-all duration-300 shadow-sm"
              title="Sign Up"
            >
              <span className="text-base">✨</span>
            </Link>
          )
        )}

        {/* Menu Toggle Button */}
        <button
          onClick={() => setToolbarOpen(!toolbarOpen)}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 shadow-sm ${
            toolbarOpen
              ? 'bg-white/25 backdrop-blur-md border border-white/30 scale-95'
              : 'bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 hover:scale-105'
          }`}
          aria-label="Toggle navigation menu"
        >
          <svg
            className={`w-[18px] h-[18px] transition-all duration-300 text-white ${
              toolbarOpen ? 'rotate-90' : ''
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
        className={`fixed top-3 left-[56px] right-[148px] h-12 z-[70] transition-all duration-400 ease-in-out ${
          toolbarOpen
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-full rounded-xl bg-gradient-to-r from-[#1a1a2e]/90 via-[#16213e]/90 to-[#0f3460]/90 backdrop-blur-xl border border-white/15 shadow-xl shadow-blue-900/20 flex items-center px-2 gap-1 overflow-x-auto scrollbar-hide">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            const cls = `shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all duration-200 ${
              isActive
                ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/30'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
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
          <div className="shrink-0 w-px h-5 bg-white/15 mx-1" />

          {/* Auth items in toolbar */}
          {!state.isLoading && (
            state.isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="shrink-0 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap text-red-300 hover:text-red-200 hover:bg-red-400/15 transition-all duration-200"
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
