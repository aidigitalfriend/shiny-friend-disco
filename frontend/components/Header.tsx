'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalTheme } from '@/contexts/GlobalThemeContext';
import Image from 'next/image';

export default function Header() {
  // Always call hooks in the same order
  const { state, logout } = useAuth();
  const pathname = usePathname();
  const { isDark, toggleTheme } = useGlobalTheme();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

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
    hasDropdown?: boolean;
    external?: boolean;
    items?: Array<{ name: string; href: string }>;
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
    <header className={`shadow-sm border-b sticky top-0 z-50 w-full transition-colors duration-200 ${
      isDark
        ? 'bg-[#111111] border-white/10 shadow-black/20'
        : 'bg-white border-neural-100'
    }`}>
      <div className="container-custom w-full max-w-full overflow-x-hidden">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/logos/company-logo.png"
              alt="One Last AI"
              width={40}
              height={40}
              className="w-10 h-10 object-contain"
            />
            <span className={`text-xl font-bold ${isDark ? 'text-white' : 'text-neural-800'}`}>
              One Last AI
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigation.map((item) => (
              <div
                key={item.name}
                className="relative"
                onMouseEnter={() =>
                  item.hasDropdown && setActiveDropdown(item.name)
                }
                onMouseLeave={() => setActiveDropdown(null)}
              >
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-4 py-2 font-medium transition-colors rounded-lg ${
                      isDark
                        ? 'text-green-400 hover:text-cyan-400 hover:bg-green-900/30'
                        : 'text-green-600 hover:text-cyan-600 hover:bg-green-50'
                    }`}
                  >
                    {item.name}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className={`px-4 py-2 font-medium transition-colors rounded-lg ${
                      isDark
                        ? 'text-gray-300 hover:text-white hover:bg-white/10'
                        : 'text-neural-600 hover:text-brand-600 hover:bg-brand-50'
                    }`}
                  >
                    {item.name}
                    {item.hasDropdown && (
                      <svg
                        className="w-4 h-4 ml-1 inline"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    )}
                  </Link>
                )}

                {/* Dropdown Menu */}
                {item.hasDropdown && activeDropdown === item.name && (
                  <div className={`absolute top-full left-0 mt-1 w-64 rounded-lg shadow-lg border py-2 z-50 ${
                    isDark
                      ? 'bg-[#1a1a1a] border-white/10'
                      : 'bg-white border-neural-100'
                  }`}>
                    {item.items?.map((subItem) => (
                      <Link
                        key={subItem.name}
                        href={subItem.href}
                        className={`block px-4 py-2 transition-colors ${
                          isDark
                            ? 'text-gray-300 hover:text-white hover:bg-white/10'
                            : 'text-neural-600 hover:text-brand-600 hover:bg-brand-50'
                        }`}
                      >
                        {subItem.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Global Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-all duration-200 ${
                isDark
                  ? 'bg-gradient-to-r from-violet-500 to-cyan-500 text-white shadow-sm shadow-violet-500/20 hover:shadow-md'
                  : 'text-neural-500 hover:text-brand-600 hover:bg-brand-50 ring-1 ring-neural-200 hover:ring-brand-300'
              }`}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              )}
            </button>

            {state.isLoading ? (
              // Loading state
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-neural-500">Loading...</span>
              </div>
            ) : state.isAuthenticated ? (
              // Authenticated user navigation
              <>
                <Link href="/dashboard/overview" className="btn-secondary">
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-neural-600 hover:text-red-600 font-medium transition-colors px-3 py-2 rounded-lg hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              // Unauthenticated user navigation
              <>
                <Link href="/auth/signup" className="btn-secondary">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`lg:hidden p-2 ${isDark ? 'text-gray-300 hover:text-white' : 'text-neural-600 hover:text-brand-600'}`}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {isMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className={`lg:hidden py-4 border-t w-full max-w-full overflow-x-hidden ${
            isDark ? 'border-white/10' : 'border-neural-100'
          }`}>
            <div className="space-y-2 w-full">
              {navigation.map((item) => (
                <div key={item.name}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`block px-4 py-2 font-medium transition-colors rounded-lg ${
                        isDark
                          ? 'text-green-400 hover:text-cyan-400 hover:bg-green-900/30'
                          : 'text-green-600 hover:text-cyan-600 hover:bg-green-50'
                      }`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.name}
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className={`block px-4 py-2 font-medium transition-colors rounded-lg ${
                        isDark
                          ? 'text-gray-300 hover:text-white hover:bg-white/10'
                          : 'text-neural-600 hover:text-brand-600 hover:bg-brand-50'
                      }`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.name}
                    </Link>
                  )}
                  {item.hasDropdown && (
                    <div className="ml-4 space-y-1">
                      {item.items?.map((subItem) => (
                        <Link
                          key={subItem.name}
                          href={subItem.href}
                          className="block px-4 py-1 text-sm text-neural-500 hover:text-brand-600 transition-colors"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          {subItem.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-4 space-y-2">
                {/* Mobile Theme Toggle */}
                <button
                  onClick={toggleTheme}
                  className={`flex items-center gap-2 w-full px-4 py-2 rounded-lg font-medium transition-all ${
                    isDark
                      ? 'bg-gradient-to-r from-violet-500 to-cyan-500 text-white'
                      : 'text-neural-600 hover:bg-brand-50 hover:text-brand-600'
                  }`}
                >
                  {isDark ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                    </svg>
                  )}
                  {isDark ? 'Dark Mode' : 'Light Mode'}
                </button>

                {state.isLoading ? (
                  // Loading state for mobile
                  <div className="flex items-center justify-center gap-2 py-4">
                    <div className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-neural-500">Loading...</span>
                  </div>
                ) : state.isAuthenticated ? (
                  // Authenticated mobile navigation
                  <>
                    <Link
                      href="/dashboard"
                      className="block btn-secondary text-center"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Dashboard
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-center px-4 py-2 text-neural-600 hover:text-red-600 font-medium transition-colors rounded-lg hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  // Unauthenticated mobile navigation
                  <>
                    <Link
                      href="/auth/login"
                      className="block text-center px-4 py-2 text-neural-600 hover:text-brand-600 font-medium transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Login
                    </Link>
                    <Link
                      href="/auth/signup"
                      className="block btn-secondary text-center"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Sign Up
                    </Link>
                    <Link
                      href="https://onelastai.co/agents"
                      className="block btn-primary text-center"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Try Agents
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
