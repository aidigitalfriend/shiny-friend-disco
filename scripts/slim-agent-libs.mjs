/**
 * slim-agent-libs.mjs
 *
 * One-time script: reduces each agent's agent-strict-prompts.js and
 * agent-tool-mapping.js to contain ONLY that agent's own data.
 *
 * Run: node scripts/slim-agent-libs.mjs
 */

import { readFileSync, writeFileSync } from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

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

// ─── Load master data from any agent (all identical) ────────────────────────
const masterPromptsPath = path.join(AGENTS_DIR, 'ben-sega', 'lib', 'agent-strict-prompts.js');
const masterToolsPath   = path.join(AGENTS_DIR, 'ben-sega', 'lib', 'agent-tool-mapping.js');

// Dynamic import (ESM)
const { STRICT_AGENT_PROMPTS, AGENT_TEMPERATURES } = await import(masterPromptsPath);
const { getToolsForAgent, getAgentToolCount }      = await import(masterToolsPath + '?v=' + Date.now());

// Also import tool mapping raw to get CORE_TOOLS + AGENT_EXTRA_TOOLS
const masterToolsSrc = readFileSync(masterToolsPath, 'utf8');

// Extract CORE_TOOLS array text from source
const coreToolsMatch = masterToolsSrc.match(/const CORE_TOOLS = \[([^\]]+)\];/s);
if (!coreToolsMatch) throw new Error('Cannot find CORE_TOOLS in agent-tool-mapping.js');
const coreToolsText = coreToolsMatch[0];

// Extract per-agent AGENT_EXTRA_TOOLS entries from source using the imported data
// (more reliable than regex on source)

// ─── Generate per-agent agent-strict-prompts.js ──────────────────────────────
function buildStrictPromptsFile(agentId) {
  const prompt = STRICT_AGENT_PROMPTS[agentId];
  if (!prompt) throw new Error(`No prompt found for agent: ${agentId}`);
  const temp = AGENT_TEMPERATURES[agentId] ?? 0.8;

  // Serialize the prompt string safely: use JSON.stringify to escape special chars
  const promptJson = JSON.stringify(prompt);

  return `// Agent-specific prompts for: ${agentId}
// This file contains ONLY this agent's own prompt and temperature.
// (Slimmed from the shared registry — do not add other agents' data here.)

const STRICT_AGENT_PROMPTS = {
  '${agentId}': ${promptJson},
};

const AGENT_TEMPERATURES = {
  '${agentId}': ${temp},
};

const agent_strict_prompts_default = STRICT_AGENT_PROMPTS;
export {
  AGENT_TEMPERATURES,
  STRICT_AGENT_PROMPTS,
  agent_strict_prompts_default as default,
};
`;
}

// ─── Generate per-agent agent-tool-mapping.js ────────────────────────────────

// We need CORE_TOOLS and per-agent AGENT_EXTRA_TOOLS values.
// Re-import AGENT_EXTRA_TOOLS from a eval-safe way: parse from source.
// Use a simple regex to extract each agent's tool array.

function extractAgentTools(agentId) {
  // Match `'agentId': [\n ...things... \n  ],` in AGENT_EXTRA_TOOLS
  // Grab the array text
  const pattern = new RegExp(
    `'${agentId.replace(/-/g, '\\-')}':\\s*\\[([^\\]]*?)\\]`,
    's'
  );
  const match = masterToolsSrc.match(pattern);
  if (!match) return null; // agent not in extra tools
  return match[1].trim(); // inner array content as string
}

// Extract the utility functions (getToolsForAgent, getAgentToolCount, _buildToolSet, _agentToolSets)
// Keep them but they only need the single agent's entry
const helperFunctionsMatch = masterToolsSrc.match(
  /\/\/ Pre-computed tool sets per agent \(built once at startup\)([\s\S]*)$/
);
const helperFunctions = helperFunctionsMatch ? helperFunctionsMatch[0] : '';

function buildToolMappingFile(agentId) {
  const extraToolsContent = extractAgentTools(agentId);
  const extraToolsBlock = extraToolsContent !== null
    ? `  '${agentId}': [\n    ${extraToolsContent}\n  ],`
    : `  // '${agentId}' uses only CORE_TOOLS`;

  return `// ═══════════════════════════════════════════════════════════════════════════════
// AGENT TOOL MAPPING — ${agentId}
// This file contains ONLY this agent's own tool set.
// (Slimmed from the shared registry — do not add other agents' data here.)
// ═══════════════════════════════════════════════════════════════════════════════

// Tools every agent needs regardless of specialty
${coreToolsText}

// This agent's extra tools (added on top of CORE_TOOLS)
const AGENT_EXTRA_TOOLS = {
${extraToolsBlock}
};

${helperFunctions}`;
}

// ─── Write files ──────────────────────────────────────────────────────────────
let ok = 0;
let fail = 0;

for (const agentId of AGENTS) {
  try {
    const promptsFile  = path.join(AGENTS_DIR, agentId, 'lib', 'agent-strict-prompts.js');
    const toolsFile    = path.join(AGENTS_DIR, agentId, 'lib', 'agent-tool-mapping.js');

    writeFileSync(promptsFile, buildStrictPromptsFile(agentId), 'utf8');
    writeFileSync(toolsFile, buildToolMappingFile(agentId), 'utf8');

    console.log(`✅ ${agentId}`);
    ok++;
  } catch (err) {
    console.error(`❌ ${agentId}: ${err.message}`);
    fail++;
  }
}

console.log(`\nDone: ${ok} ok, ${fail} failed`);
