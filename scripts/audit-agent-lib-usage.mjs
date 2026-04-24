/**
 * audit-agent-lib-usage.mjs
 * 
 * For each of the 18 agents, scan all non-lib JS files for imports from lib/.
 * Report which lib files are USED vs UNUSED per agent.
 * 
 * Run: node scripts/audit-agent-lib-usage.mjs
 */

import { readFileSync, readdirSync, statSync } from 'fs';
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

// Recursively get all .js files under a directory, excluding lib/ and node_modules
function getJsFiles(dir, excludeDirs = ['lib', 'node_modules']) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (excludeDirs.includes(entry)) continue;
    const fullPath = path.join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      files.push(...getJsFiles(fullPath, excludeDirs));
    } else if (entry.endsWith('.js') || entry.endsWith('.mjs')) {
      files.push(fullPath);
    }
  }
  return files;
}

// Extract lib file names imported in a JS file
function getLibImports(filePath) {
  const src = readFileSync(filePath, 'utf8');
  const used = new Set();
  // Match: from '../lib/foo.js' or from './lib/foo.js' or from '../../lib/foo.js'
  const matches = src.matchAll(/from\s+['"](?:\.\.\/)*lib\/([^'"]+)['"]/g);
  for (const m of matches) {
    // strip .js extension for comparison
    used.add(m[1].replace(/\.js$/, ''));
  }
  return used;
}

const summary = {};

for (const agentId of AGENTS) {
  const agentDir = path.join(AGENTS_DIR, agentId);
  const libDir   = path.join(agentDir, 'lib');

  // All lib files (stem only)
  const libFiles = readdirSync(libDir)
    .filter(f => f.endsWith('.js'))
    .map(f => f.replace(/\.js$/, ''));

  // All non-lib JS files in the agent
  const srcFiles = getJsFiles(agentDir);

  // Collect all lib imports from all source files
  const usedLibFiles = new Set();
  for (const f of srcFiles) {
    for (const imp of getLibImports(f)) {
      usedLibFiles.add(imp);
    }
  }

  // Also: some lib files import other lib files — include transitive used ones
  // (e.g. personality-integration imports agent-strict-prompts)
  // We do a second pass on used lib files themselves
  let changed = true;
  while (changed) {
    changed = false;
    for (const libStem of [...usedLibFiles]) {
      const libFilePath = path.join(libDir, libStem + '.js');
      try {
        for (const imp of getLibImports(libFilePath)) {
          if (!usedLibFiles.has(imp)) {
            usedLibFiles.add(imp);
            changed = true;
          }
        }
      } catch {}
    }
  }

  const unused = libFiles.filter(f => !usedLibFiles.has(f));
  summary[agentId] = { used: [...usedLibFiles].sort(), unused: unused.sort(), total: libFiles.length };
}

// Print report
console.log('\n=== AGENT LIB USAGE AUDIT ===\n');
for (const [agentId, data] of Object.entries(summary)) {
  if (data.unused.length === 0) {
    console.log(`✅ ${agentId}: all ${data.total} files used`);
  } else {
    console.log(`❌ ${agentId}: ${data.unused.length} UNUSED → ${data.unused.join(', ')}`);
  }
}

// Aggregate: files unused across ALL agents
const allUnused = {};
for (const [agentId, data] of Object.entries(summary)) {
  for (const f of data.unused) {
    allUnused[f] = (allUnused[f] || 0) + 1;
  }
}

console.log('\n=== UNUSED FILES ACROSS ALL 18 AGENTS ===');
const sorted = Object.entries(allUnused).sort((a, b) => b[1] - a[1]);
for (const [file, count] of sorted) {
  console.log(`  ${file}.js → unused in ${count}/18 agents`);
}

// Print full list of files to delete
console.log('\n=== FILES TO DELETE ===');
for (const [agentId, data] of Object.entries(summary)) {
  for (const f of data.unused) {
    console.log(`backend/agents/${agentId}/lib/${f}.js`);
  }
}
