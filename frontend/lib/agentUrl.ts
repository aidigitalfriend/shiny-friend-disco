/**
 * Centralized URL helper for navigating to an agent / app's runtime surface.
 *
 * Each universal-chat agent has its own subdomain ({slug}.onelastai.co).
 * GenCraft Pro lives on studio.onelastai.co and Canvas on build.onelastai.co.
 *
 * NEVER use the legacy `https://chat.onelastai.co/agents/{slug}` URL pattern —
 * it is deprecated and no longer routed in production.
 */
export function getAgentChatUrl(
  slug: string | null | undefined,
  opts?: { session?: string; fresh?: boolean }
): string {
  if (!slug) return 'https://onelastai.co';

  let base: string;
  if (slug === 'gencraft-pro') {
    base = 'https://studio.onelastai.co/';
  } else if (slug === 'canvas' || slug === 'canvas-build') {
    base = 'https://build.onelastai.co/';
  } else {
    base = `https://${slug}.onelastai.co/`;
  }

  const params = new URLSearchParams();
  if (opts?.session) params.set('session', opts.session);
  if (opts?.fresh) params.set('fresh', '1');
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
