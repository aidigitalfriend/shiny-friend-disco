#!/usr/bin/env node
// Adds advanced tool deps to all 18 agent package.json files
import fs from 'fs';
import path from 'path';

const NEW_DEPS = {
  '@anthropic-ai/sdk': '^0.71.2',
  '@ffprobe-installer/ffprobe': '^2.1.2',
  '@google/generative-ai': '^0.24.1',
  'adm-zip': '^0.5.16',
  archiver: '^7.0.1',
  'fluent-ffmpeg': '^2.1.3',
};

const AGENTS_DIR = path.resolve('backend/agents');
const agents = fs.readdirSync(AGENTS_DIR).filter((d) => {
  const p = path.join(AGENTS_DIR, d);
  return fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'package.json'));
});

for (const agent of agents) {
  const pkgPath = path.join(AGENTS_DIR, agent, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  pkg.dependencies = pkg.dependencies || {};
  let added = 0;
  for (const [name, ver] of Object.entries(NEW_DEPS)) {
    if (!pkg.dependencies[name]) {
      pkg.dependencies[name] = ver;
      added++;
    }
  }
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  console.log(`${agent}: +${added} deps`);
}
console.log(`\nUpdated ${agents.length} agents.`);
