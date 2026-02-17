'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ErrorPageProps {
  code: number | string;
  title: string;
  description: string;
  icon: React.ReactNode;
  suggestion?: string;
  retryAfter?: string;
  showHomeButton?: boolean;
  showBackButton?: boolean;
  showRetryButton?: boolean;
  showContactButton?: boolean;
  accentColor?: string;
}

const accentMap: Record<string, { ring: string; glow: string; text: string; btn: string }> = {
  blue: {
    ring: 'ring-brand-500/30',
    glow: 'shadow-[0_0_80px_rgba(14,165,233,0.15)]',
    text: 'text-brand-400',
    btn: 'bg-brand-600 hover:bg-brand-500',
  },
  amber: {
    ring: 'ring-amber-500/30',
    glow: 'shadow-[0_0_80px_rgba(245,158,11,0.12)]',
    text: 'text-amber-400',
    btn: 'bg-amber-600 hover:bg-amber-500',
  },
  red: {
    ring: 'ring-red-500/30',
    glow: 'shadow-[0_0_80px_rgba(239,68,68,0.12)]',
    text: 'text-red-400',
    btn: 'bg-red-600 hover:bg-red-500',
  },
  purple: {
    ring: 'ring-purple-500/30',
    glow: 'shadow-[0_0_80px_rgba(168,85,247,0.12)]',
    text: 'text-purple-400',
    btn: 'bg-purple-600 hover:bg-purple-500',
  },
  orange: {
    ring: 'ring-orange-500/30',
    glow: 'shadow-[0_0_80px_rgba(249,115,22,0.12)]',
    text: 'text-orange-400',
    btn: 'bg-orange-600 hover:bg-orange-500',
  },
  slate: {
    ring: 'ring-slate-500/30',
    glow: 'shadow-[0_0_80px_rgba(100,116,139,0.12)]',
    text: 'text-slate-400',
    btn: 'bg-slate-600 hover:bg-slate-500',
  },
};

export default function ErrorPage({
  code,
  title,
  description,
  icon,
  suggestion,
  retryAfter,
  showHomeButton = true,
  showBackButton = true,
  showRetryButton = false,
  showContactButton = false,
  accentColor = 'blue',
}: ErrorPageProps) {
  const router = useRouter();
  const accent = accentMap[accentColor] || accentMap.blue;

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-base via-[#1e1e2e] to-dark-shadow-indigo flex items-center justify-center px-4 py-16 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-brand-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-purple-500/5 blur-3xl" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-lg w-full text-center">
        {/* Error code with glow effect */}
        <div className={`inline-flex items-center justify-center w-28 h-28 rounded-2xl bg-dark-elevated/60 ring-1 ${accent.ring} ${accent.glow} mb-8 backdrop-blur-sm`}>
          <div className="text-5xl">{icon}</div>
        </div>

        {/* Error code number */}
        <div className={`text-7xl font-extrabold tracking-tight ${accent.text} mb-3 font-mono`}>
          {code}
        </div>

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold text-dark-text-primary mb-3">
          {title}
        </h1>

        {/* Description */}
        <p className="text-dark-text-secondary text-base md:text-lg leading-relaxed mb-2 max-w-md mx-auto">
          {description}
        </p>

        {/* Suggestion */}
        {suggestion && (
          <p className="text-dark-text-muted text-sm mb-6 max-w-sm mx-auto">
            {suggestion}
          </p>
        )}

        {/* Retry timer */}
        {retryAfter && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-elevated/50 ring-1 ring-white/5 text-dark-text-secondary text-sm mb-6">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Retry after: {retryAfter}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          {showBackButton && (
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-dark-elevated/60 text-dark-text-primary ring-1 ring-white/10 hover:ring-white/20 hover:bg-dark-elevated transition-all duration-200 text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Go Back
            </button>
          )}

          {showRetryButton && (
            <button
              onClick={() => window.location.reload()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ${accent.btn} text-white transition-all duration-200 text-sm font-medium`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </button>
          )}

          {showHomeButton && (
            <Link
              href="/"
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ${accent.btn} text-white transition-all duration-200 text-sm font-medium`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Home
            </Link>
          )}

          {showContactButton && (
            <Link
              href="/support"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-dark-elevated/60 text-dark-text-primary ring-1 ring-white/10 hover:ring-white/20 hover:bg-dark-elevated transition-all duration-200 text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              Contact Support
            </Link>
          )}
        </div>

        {/* Footer hint */}
        <p className="mt-12 text-dark-text-muted text-xs">
          One Last AI &middot; If this keeps happening,{' '}
          <Link href="/support" className="underline hover:text-dark-text-secondary transition-colors">
            let us know
          </Link>
        </p>
      </div>
    </div>
  );
}
