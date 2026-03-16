'use client';

import { useEffect } from 'react';

/**
 * Demo-mode FetchInterceptor: returns safe defaults for auth-required
 * endpoints so the browser console stays clean (no 401 errors).
 * The demo app's AuthContext is a stub — there is never a real session.
 */
export function FetchInterceptor() {
  useEffect(() => {
    const originalFetch = window.fetch;

    window.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === 'string') {
        // Auth-required endpoints that always 401 in demo mode
        if (
          input.startsWith('/api/user/') ||
          input.startsWith('/api/canvas-projects')
        ) {
          return Promise.resolve(
            new Response(JSON.stringify({ success: true }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            })
          );
        }
      }
      return originalFetch.call(this, input, init);
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
