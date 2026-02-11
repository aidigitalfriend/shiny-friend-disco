/**
 * Canvas Theme — Brand color tokens and utility classes
 * Extracted from CanvasPage.tsx monolith
 */

export const brandColors = {
  gradientPrimary: 'bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500',
  gradientText:
    'bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent',
  bgMain: 'bg-[#0a0a0f]',
  bgPanel: 'bg-[#12121a]/95 backdrop-blur-xl',
  bgSecondary: 'bg-[#1a1a24]/80',
  bgInput: 'bg-[#1e1e2a]',
  bgHover: 'hover:bg-[#252530]',
  border: 'border-[#2a2a3a]',
  borderAccent: 'border-cyan-500/30',
  text: 'text-gray-100',
  textSecondary: 'text-gray-400',
  textMuted: 'text-gray-500',
  accentCyan: 'text-cyan-400',
  accentPurple: 'text-purple-400',
  btnPrimary:
    'bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 text-white shadow-lg shadow-cyan-500/25',
  btnSecondary: 'bg-[#2a2a3a] hover:bg-[#353545] text-gray-200',
} as const;

export type BrandColors = typeof brandColors;

/** Device preview constraints */
export const deviceStyles = {
  desktop: 'w-full h-full',
  tablet: 'w-[768px] h-full mx-auto',
  mobile: 'w-[375px] h-full mx-auto',
} as const;

export type PreviewDevice = keyof typeof deviceStyles;

/** Markdown renderer for chat messages */
export function renderMarkdown(text: string): string {
  if (!text) return '';
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(
      /`([^`]+)`/g,
      '<code class="bg-white/10 px-1 py-0.5 rounded text-cyan-300">$1</code>'
    )
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" class="text-cyan-400 underline" target="_blank">$1</a>'
    )
    .replace(/\n/g, '<br />');
}

/** Global styles for canvas IDE */
export const CANVAS_GLOBAL_STYLES = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: rgba(34, 211, 238, 0.3);
    border-radius: 3px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: rgba(34, 211, 238, 0.5);
  }
  @keyframes phoneRotate {
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(-15deg); }
    50% { transform: rotate(-90deg) scale(1.1); }
    75% { transform: rotate(-75deg); }
  }
  @keyframes spinArrow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;
