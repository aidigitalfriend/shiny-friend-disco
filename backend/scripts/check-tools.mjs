import { readFileSync } from 'fs';

const content = readFileSync(new URL('../lib/agent-tools-service.js', import.meta.url), 'utf8');

// Extract tool names from TOOL_DEFINITIONS
const nameRegex = /^\s+name:\s*'([^']+)'/gm;
const defNames = new Set();
let m;
while ((m = nameRegex.exec(content)) !== null) {
  defNames.add(m[1]);
}
console.log('Total TOOL_DEFINITIONS:', defNames.size);

// Extract case names from executeTool switch
const caseRegex = /case '([^']+)':/g;
const cases = new Set();
while ((m = caseRegex.exec(content)) !== null) {
  cases.add(m[1]);
}
console.log('Total switch cases:', cases.size);

const noCases = [...defNames].filter(n => !cases.has(n));
console.log('Defs WITHOUT case:', noCases.length > 0 ? noCases.join(', ') : 'NONE');

const noDefs = [...cases].filter(n => !defNames.has(n));
console.log('Cases WITHOUT def:', noDefs.length > 0 ? noDefs.join(', ') : 'NONE');

// Extract exported function names
const exportRegex = /^export\s+(?:async\s+)?function\s+(\w+)/gm;
const exportedFns = new Set();
while ((m = exportRegex.exec(content)) !== null) {
  exportedFns.add(m[1]);
}
console.log('Total exported functions:', exportedFns.size);

// Check all handler functions referenced in switch exist as exports
const handlerRegex = /return\s+(?:await\s+)?(\w+)\s*\(/gm;
const handlers = new Set();
while ((m = handlerRegex.exec(content)) !== null) {
  if (m[1] !== 'res' && m[1] !== 'prisma' && m[1] !== 'fetch') {
    handlers.add(m[1]);
  }
}

process.exit(0);
