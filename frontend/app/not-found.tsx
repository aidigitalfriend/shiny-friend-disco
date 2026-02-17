import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] via-[#1e1e2e] to-[#0f0f23] flex items-center justify-center px-4 py-16 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-purple-500/5 blur-3xl" />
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
        <div className="inline-flex items-center justify-center w-28 h-28 rounded-2xl bg-[#333333]/60 ring-1 ring-blue-500/30 shadow-[0_0_80px_rgba(14,165,233,0.15)] mb-8 backdrop-blur-sm">
          <div className="text-5xl">🔍</div>
        </div>

        <div className="text-7xl font-extrabold tracking-tight text-blue-400 mb-3 font-mono">
          404
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-slate-200 mb-3">
          Page Not Found
        </h1>

        <p className="text-slate-400 text-base md:text-lg leading-relaxed mb-2 max-w-md mx-auto">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>

        <p className="text-slate-500 text-sm mb-8 max-w-sm mx-auto">
          Check the URL or head back to familiar ground.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all duration-200 text-sm font-medium"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Back to Home
          </Link>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#333333]/60 text-slate-200 ring-1 ring-white/10 hover:ring-white/20 hover:bg-[#333333] transition-all duration-200 text-sm font-medium"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Contact Support
          </Link>
        </div>

        <p className="mt-12 text-slate-600 text-xs">
          One Last AI &middot; If this keeps happening,{' '}
          <Link href="/support" className="underline hover:text-slate-400 transition-colors">
            let us know
          </Link>
        </p>
      </div>
    </div>
  );
}