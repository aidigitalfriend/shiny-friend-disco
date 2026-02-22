'use client';

import { useEffect } from 'react';

/**
 * Intercepts fetch() calls so that /api/... gets prefixed with basePath.
 * This runs only on the client after hydration, avoiding hydration mismatches.
 */
export function FetchInterceptor() {
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        input = '/ai-studio-demo' + input;
      }
      return originalFetch.call(this, input, init);
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
