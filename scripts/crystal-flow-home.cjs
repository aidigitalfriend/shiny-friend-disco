#!/usr/bin/env node
/**
 * Crystal Flow transformation script for home page sections.
 * Converts all 13 inline sections from dark neu-hero theme to Crystal Flow glassmorphism.
 */
const fs = require('fs');
const filePath = '/Users/onelastai/Downloads/shiny-friend-disco/frontend/app/home/page.tsx';

// Backup
fs.copyFileSync(filePath, filePath + '.bak');
let c = fs.readFileSync(filePath, 'utf-8');
const original = c;

const PLACEHOLDER = '___CRYSTAL_FLOW_RIBBONS___';
const crystalFlowBg = `linear-gradient(135deg, #e8e0f0 0%, #d5d0e8 25%, #c8bfdd 50%, #ddd8ec 75%, #eae5f3 100%)`;

// ===== 1. SECTION WRAPPERS: Replace neu-hero + orbs with Crystal Flow =====
c = c.replace(
  /<section className="section-padding neu-hero overflow-hidden relative">\s*<div className="absolute inset-0 opacity-10">\s*<div className="absolute[^>]+><\/div>\s*<div className="absolute[^>]+><\/div>\s*<\/div>/g,
  `<section className="section-padding overflow-hidden relative" style={{ background: '${crystalFlowBg}' }}>\n        ${PLACEHOLDER}`
);
const placeholderCount = (c.match(/___CRYSTAL_FLOW_RIBBONS___/g) || []).length;
console.log(`Step 1: Replaced ${placeholderCount} section wrappers (expected 13)`);

// ===== 2. BADGE PILLS → purple =====
for (const color of ['teal', 'slate', 'orange', 'indigo', 'emerald', 'violet', 'amber', 'cyan', 'rose', 'blue', 'fuchsia']) {
  c = c.replaceAll(`bg-${color}-500/20 rounded-full text-${color}-300`, 'bg-purple-500/20 rounded-full text-purple-600');
}
console.log('Step 2: Badge pills → purple');

// ===== 3. HEADING GRADIENTS → purple/indigo =====
for (const grad of [
  'from-teal-400 to-cyan-400', 'from-slate-400 to-zinc-400', 'from-orange-400 to-amber-400',
  'from-indigo-400 to-purple-400', 'from-emerald-400 to-green-400', 'from-violet-400 to-purple-400',
  'from-amber-400 to-orange-400', 'from-cyan-400 to-teal-400', 'from-rose-400 to-pink-400',
  'from-slate-400 to-gray-400', 'from-blue-400 to-indigo-400', 'from-fuchsia-400 to-purple-400',
]) {
  c = c.replaceAll(grad, 'from-purple-500 to-indigo-500');
}
console.log('Step 3: Heading gradients → purple/indigo');

// ===== 4. HEADING TEXT COLOR =====
c = c.replaceAll(
  'text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight',
  'text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight text-slate-800'
);
console.log('Step 4: Heading text → slate-800');

// ===== 5. PRIMARY BUTTONS → purple gradient (before text-white changes) =====
for (const color of ['teal', 'slate', 'orange', 'indigo', 'emerald', 'violet', 'amber', 'cyan', 'rose', 'blue', 'fuchsia']) {
  c = c.replaceAll(
    `bg-${color}-600 hover:bg-${color}-700 text-white font-semibold`,
    'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold'
  );
  c = c.replaceAll(`hover:shadow-${color}-500/30`, 'hover:shadow-purple-500/30');
}
console.log('Step 5: Primary buttons → purple gradient');

// ===== 6. SECONDARY BUTTONS (must happen before bg-white/10 changes) =====
c = c.replaceAll(
  'border border-white/30 hover:bg-white/10 text-white font-semibold',
  'border border-white/60 bg-white/50 hover:bg-white/70 text-slate-700 font-semibold'
);
console.log('Step 6: Secondary buttons → frosted');

// ===== 7. FLOATING STAT BADGES (before general bg-white/10 changes) =====
c = c.replaceAll('bg-white/10 backdrop-blur-sm', 'bg-white/40 backdrop-blur-xl');
console.log('Step 7: Floating badges → frosted');

// ===== 8. ROADMAP STATUS BADGES (specific, before general color replacements) =====
c = c.replace(
  "'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'",
  "'bg-purple-500/20 text-purple-600' : 'bg-indigo-500/20 text-indigo-600'"
);
console.log('Step 8: Roadmap status badges');

// ===== 9. PRICING HIGHLIGHTED CARD =====
c = c.replaceAll('bg-blue-500/20 border-blue-500/50', 'bg-purple-500/20 border-purple-500/50');
console.log('Step 9: Pricing highlighted card');

// ===== 10. NEWS ICON BG =====
c = c.replaceAll('bg-amber-500/20 rounded-lg', 'bg-purple-500/20 rounded-lg');
console.log('Step 10: News icon bg');

// ===== 11. BODY TEXT COLORS =====
c = c.replaceAll('text-gray-300', 'text-slate-600');
c = c.replaceAll('text-gray-200', 'text-slate-700');
c = c.replaceAll('text-gray-400', 'text-slate-500');
console.log('Step 11: Body text colors → slate');

// ===== 12. CONTENT text-white → text-slate-800 (close-tag pattern) =====
// Matches className ending with text-white"> but NOT text-white followed by more classes (buttons)
c = c.replace(/text-white">/g, 'text-slate-800">');
console.log('Step 12: Content text-white → slate-800');

// ===== 13. CHECKMARK CIRCLES → purple =====
for (const color of ['teal', 'emerald', 'indigo', 'slate', 'orange', 'violet', 'amber', 'cyan', 'rose', 'blue', 'fuchsia']) {
  c = c.replaceAll(`bg-${color}-500/30 rounded-full`, 'bg-purple-500/30 rounded-full');
}
console.log('Step 13: Checkmark circles → purple');

// ===== 14. COLORED text-{color}-400 → purple-500 =====
for (const color of ['teal', 'emerald', 'indigo', 'slate', 'orange', 'violet', 'amber', 'cyan', 'rose', 'blue', 'fuchsia', 'pink', 'zinc']) {
  c = c.replaceAll(`text-${color}-400`, 'text-purple-500');
}
// Keep green for semantic "complete" indicator but darken for light bg
c = c.replaceAll('text-green-400', 'text-green-600');
console.log('Step 14: Icon/stat colors → purple');

// ===== 15. CARDS → frosted glass =====
// Use regex negative lookahead to prevent bg-white/5 matching within bg-white/50
c = c.replace(/bg-white\/5(?!\d)/g, 'bg-white/30 backdrop-blur-xl');
// Roadmap feature tags
c = c.replaceAll('bg-white/10 rounded', 'bg-white/40 rounded');
// Canvas divider
c = c.replace('h-px bg-white/10', 'h-px bg-purple-200/50');
console.log('Step 15: Cards → frosted glass');

// ===== 16. BORDERS (order matters: /5 before /10 to avoid cascading substring match) =====
c = c.replace(/border-white\/5(?!\d)/g, 'border-white/40');
c = c.replace(/border-white\/10(?!\d)/g, 'border-white/50');
c = c.replaceAll('border border-white/20', 'border border-white/50');
console.log('Step 16: Borders → higher opacity');

// ===== 17. HOVER BORDERS → purple =====
for (const color of ['teal', 'slate', 'orange', 'indigo', 'emerald', 'violet', 'amber', 'cyan', 'rose', 'blue', 'fuchsia']) {
  c = c.replaceAll(`hover:border-${color}-500/50`, 'hover:border-purple-400/60');
  c = c.replaceAll(`hover:border-${color}-300`, 'hover:border-purple-600');
}
console.log('Step 17: Hover borders → purple');

// ===== 18. NEU-ICON → glass floating icon =====
c = c.replaceAll(
  'neu-icon shadow-xl',
  'bg-white/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-xl border border-white/50'
);
console.log('Step 18: neu-icon → glass icon');

// ===== 19. FAQ left border =====
c = c.replaceAll('border-violet-500 pl-6', 'border-purple-400 pl-6');
console.log('Step 19: FAQ border → purple');

// ===== 20. CANVAS CODE MOCKUP SPECIAL =====
c = c.replace('bg-slate-100[#1e1e2e]', 'bg-white/30 backdrop-blur-xl');
c = c.replace('bg-[#161622]', 'bg-white/20 backdrop-blur-sm');
c = c.replace('bg-[#252536]', 'bg-white/20 backdrop-blur-sm');
c = c.replace('bg-indigo-500 rounded-full animate-pulse', 'bg-purple-500 rounded-full animate-pulse');
c = c.replace('from-indigo-500/20 to-purple-500/20', 'from-purple-500/20 to-indigo-500/20');
// Canvas SVG icon color (white won't show on glass bg)
c = c.replace('h-10 w-10 text-white', 'h-10 w-10 text-purple-600');
console.log('Step 20: Canvas code mockup → glass');

// ===== FINAL: Replace placeholder with glass ribbons =====
const glassRibbons = `{/* Glass ribbons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-96 h-24 bg-white/20 rounded-3xl rotate-12 backdrop-blur-sm border border-white/40" />
          <div className="absolute top-1/3 -right-16 w-80 h-20 bg-white/15 rounded-3xl -rotate-6 backdrop-blur-sm border border-white/30" />
          <div className="absolute bottom-20 left-1/4 w-72 h-16 bg-white/10 rounded-3xl rotate-3 backdrop-blur-sm border border-white/25" />
          <div className="absolute -bottom-10 right-1/3 w-64 h-14 bg-white/20 rounded-3xl -rotate-12 backdrop-blur-sm border border-white/35" />
          <div className="absolute top-1/2 left-10 w-48 h-12 bg-white/10 rounded-3xl rotate-45 backdrop-blur-sm border border-white/20" />
          {/* Chrome sweep */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-white/5" />
        </div>`;

c = c.replaceAll(PLACEHOLDER, glassRibbons);

// ===== VERIFICATION =====
if (c.includes(PLACEHOLDER)) {
  console.error('ERROR: Placeholder not fully replaced!');
  process.exit(1);
}
if (c.includes('neu-hero')) {
  console.error('WARNING: neu-hero still present in file');
}
if (c.includes('neu-icon')) {
  console.error('WARNING: neu-icon still present in file');
}

// Check for remaining dark-theme indicators
const darkPatterns = ['text-gray-300', 'text-gray-200', 'text-gray-400'];
for (const p of darkPatterns) {
  if (c.includes(p)) {
    console.warn(`NOTE: ${p} still present (may be in external component refs)`);
  }
}

fs.writeFileSync(filePath, c, 'utf-8');
console.log(`\nCrystal Flow transformation complete!`);
console.log(`File size: ${original.length} → ${c.length} chars`);
