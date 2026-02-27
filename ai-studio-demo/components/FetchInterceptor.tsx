'use client';

/**
 * FetchInterceptor — no-op now that basePath has been removed.
 * The app lives on its own subdomain (demo.onelastai.co) so
 * /api/... calls resolve correctly without any prefix.
 */
export function FetchInterceptor() {
  return null;
}
