/**
 * fix-agent-lib-cross-refs.mjs
 *
 * Fixes cross-agent references in personality-integration.js and
 * agent-tools-service.js for all 18 agents:
 *
 * personality-integration.js:
 *   1. Fallback STRICT_AGENT_PROMPTS['comedy-king'] → Object.values(STRICT_AGENT_PROMPTS)[0]
 *   2. validatePersonalityMaintenance: keep only current agent's validation rule
 *   3. agentNames map: slim to only current agent's display name
 *
 * agent-tools-service.js:
 *   4. Default agentId = 'tech-wizard' → agentId = null (in saveContext + recallContext)
 *
 * Run: node scripts/fix-agent-lib-cross-refs.mjs
 */

import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const AGENTS_DIR = path.join(ROOT, 'backend', 'agents');

const AGENTS = [
  'ben-sega', 'bishop-burger', 'chef-biew', 'chess-player',
  'comedy-king', 'drama-queen', 'einstein', 'emma-emotional',
  'fitness-guru', 'julie-girlfriend', 'knight-logic', 'lazy-pawn',
  'mrs-boss', 'nid-gaming', 'professor-astrology', 'rook-jokey',
  'tech-wizard', 'travel-buddy',
];

// Display name map (used to slim the agentNames map per-agent)
const AGENT_DISPLAY_NAMES = {
  'comedy-king': 'Comedy King',
  'drama-queen': 'Drama Queen',
  'lazy-pawn': 'Lazy Pawn',
  'rook-jokey': 'Rook Jokey',
  'emma-emotional': 'Emma Emotional',
  'julie-girlfriend': 'Julie Girlfriend',
  'mrs-boss': 'Mrs. Boss',
  'knight-logic': 'Knight Logic',
  'tech-wizard': 'Tech Wizard',
  'chef-biew': 'Chef Biew',
  'bishop-burger': 'Bishop Burger',
  'professor-astrology': 'Professor Astrology',
  'fitness-guru': 'Fitness Guru',
  'travel-buddy': 'Travel Buddy',
  'einstein': 'Einstein',
  'chess-player': 'Chess Player',
  'ben-sega': 'Ben Sega',
  'nid-gaming': 'Nid Gaming',
};

// Agent-specific validation rules (only include if agent has one)
const AGENT_VALIDATION_RULES = {
  'lazy-pawn': `  if (agentId === 'lazy-pawn' && response.length > 200) {
    warnings.push(\`Lazy Pawn response too long (\${response.length} chars)\`);
    suggestions.push('Keep responses minimal and efficient - under 100 words');
  }`,
  'comedy-king': `  if (agentId === 'comedy-king' && response.length < 80) {
    warnings.push(\`\${agentId} response too short for personality\`);
    suggestions.push('Add more personality and style to match character');
  }`,
  'drama-queen': `  if (agentId === 'drama-queen' && response.length < 80) {
    warnings.push(\`\${agentId} response too short for personality\`);
    suggestions.push('Add more personality and style to match character');
  }`,
};

// ─── Fix personality-integration.js ──────────────────────────────────────────

function fixPersonalityIntegration(agentId, src) {
  let out = src;

  // Fix 1: Replace 'comedy-king' fallback with Object.values() fallback
  out = out.replace(
    `const basePrompt = STRICT_AGENT_PROMPTS[agentId] || STRICT_AGENT_PROMPTS['comedy-king'];`,
    `const basePrompt = STRICT_AGENT_PROMPTS[agentId] || Object.values(STRICT_AGENT_PROMPTS)[0];`
  );

  // Fix 2: Replace the entire validatePersonalityMaintenance function body's
  // agent-specific conditions block with only this agent's rule (or nothing)
  const OLD_AGENT_CONDITIONS = `  if (agentId === 'lazy-pawn' && response.length > 200) {
    warnings.push(\`Lazy Pawn response too long (\${response.length} chars)\`);
    suggestions.push('Keep responses minimal and efficient - under 100 words');
  }
  if (
    (agentId === 'comedy-king' || agentId === 'drama-queen') &&
    response.length < 80
  ) {
    warnings.push(\`\${agentId} response too short for personality\`);
    suggestions.push('Add more personality and style to match character');
  }`;

  const newRule = AGENT_VALIDATION_RULES[agentId] || '';
  out = out.replace(OLD_AGENT_CONDITIONS, newRule);

  // Fix 3: Slim the agentNames map to only this agent's entry
  // Replace the entire agentNames object literal
  const displayName = AGENT_DISPLAY_NAMES[agentId] || agentId;
  const OLD_AGENT_NAMES = `  const agentNames = {
    'comedy-king': 'Comedy King',
    'drama-queen': 'Drama Queen',
    'lazy-pawn': 'Lazy Pawn',
    'rook-jokey': 'Rook Jokey',
    'emma-emotional': 'Emma Emotional',
    'julie-girlfriend': 'Julie Girlfriend',
    'mrs-boss': 'Mrs. Boss',
    'knight-logic': 'Knight Logic',
    'tech-wizard': 'Tech Wizard',
    'chef-biew': 'Chef Biew',
    'bishop-burger': 'Bishop Burger',
    'professor-astrology': 'Professor Astrology',
    'fitness-guru': 'Fitness Guru',
    'travel-buddy': 'Travel Buddy',
    einstein: 'Einstein',
    'chess-player': 'Chess Player',
    'ben-sega': 'Ben Sega',
    'nid-gaming': 'Nid Gaming',
    random: 'Random',
  };`;

  const NEW_AGENT_NAMES = `  const agentNames = {
    '${agentId}': '${displayName}',
  };`;

  out = out.replace(OLD_AGENT_NAMES, NEW_AGENT_NAMES);

  return out;
}

// ─── Fix agent-tools-service.js ──────────────────────────────────────────────

function fixAgentToolsService(src) {
  let out = src;

  // Fix 4a: saveContext default agentId = 'tech-wizard' → null
  out = out.replace(
    `export async function saveContext(key, value, userId = 'default', agentId = 'tech-wizard') {`,
    `export async function saveContext(key, value, userId = 'default', agentId = null) {`
  );
  out = out.replace(
    `      agentId: agentId || 'tech-wizard',`,
    `      agentId: agentId || null,`
  );

  // Fix 4b: recallContext default agentId = 'tech-wizard' → null
  out = out.replace(
    `export async function recallContext(key, userId = 'default', agentId = 'tech-wizard') {`,
    `export async function recallContext(key, userId = 'default', agentId = null) {`
  );
  // There might be multiple occurrences of 'tech-wizard' fallback inside recallContext
  // Replace the specific pattern in recallContext
  out = out.replace(
    `        agentId: agentId || 'tech-wizard',`,
    `        agentId: agentId || null,`
  );

  return out;
}

// ─── Process all agents ───────────────────────────────────────────────────────

let ok = 0;
let fail = 0;

for (const agentId of AGENTS) {
  try {
    const piPath   = path.join(AGENTS_DIR, agentId, 'lib', 'personality-integration.js');
    const atsPath  = path.join(AGENTS_DIR, agentId, 'lib', 'agent-tools-service.js');

    // Fix personality-integration.js
    const piSrc = readFileSync(piPath, 'utf8');
    const piFixed = fixPersonalityIntegration(agentId, piSrc);
    if (piFixed === piSrc) {
      console.warn(`  ⚠️  personality-integration.js unchanged for ${agentId} — check manually`);
    } else {
      writeFileSync(piPath, piFixed, 'utf8');
    }

    // Fix agent-tools-service.js
    const atsSrc = readFileSync(atsPath, 'utf8');
    const atsFixed = fixAgentToolsService(atsSrc);
    if (atsFixed === atsSrc) {
      console.warn(`  ⚠️  agent-tools-service.js unchanged for ${agentId} — 'tech-wizard' default not found`);
    } else {
      writeFileSync(atsPath, atsFixed, 'utf8');
    }

    console.log(`✅ ${agentId}`);
    ok++;
  } catch (err) {
    console.error(`❌ ${agentId}: ${err.message}`);
    fail++;
  }
}

console.log(`\nDone: ${ok} ok, ${fail} failed`);
