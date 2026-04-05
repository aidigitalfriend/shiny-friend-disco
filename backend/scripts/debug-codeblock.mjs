import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

const m = await p.$queryRawUnsafe(`
  SELECT content FROM chat_messages
  WHERE role = 'assistant' AND content LIKE '%DOCTYPE%'
  ORDER BY "createdAt" DESC LIMIT 1
`);

const c = m[0].content;

// Simulate protectCodeBlocks exactly as in the frontend
const lines = c.split('\n');
let inFence = false, fenceLen = 0, blockLines = [];
const output = [], blocks = [];

for (const line of lines) {
  if (!inFence) {
    const open = line.match(/^ {0,3}(`{3,})\s*(\w*)\s*$/);
    if (open) {
      inFence = true;
      fenceLen = open[1].length;
      blockLines = [open[2] || ''];
      continue;
    }
    output.push(line);
  } else {
    const close = line.match(/^ {0,3}(`{3,})\s*$/);
    if (close && close[1].length >= fenceLen) {
      inFence = false;
      const lang = blockLines[0];
      const inner = blockLines.slice(1);
      const block = '```' + lang + '\n' + inner.join('\n') + '\n```';
      blocks.push(block);
      output.push(`___CODEBLOCK_${blocks.length - 1}___`);
      blockLines = [];
      continue;
    }
    blockLines.push(line);
  }
}
if (inFence && blockLines.length > 0) {
  console.log('UNCLOSED FENCE at end, blockLines count:', blockLines.length);
  console.log('First blockLine:', JSON.stringify(blockLines[0]));
  console.log('Last 3 blockLines:', blockLines.slice(-3).map(l => JSON.stringify(l)));
}

console.log('\n=== RESULTS ===');
console.log('Total lines:', lines.length);
console.log('Blocks found:', blocks.length);
console.log('Still in fence at end:', inFence);

for (let i = 0; i < blocks.length; i++) {
  const b = blocks[i];
  const blines = b.split('\n');
  console.log(`\nBlock ${i}: ${blines.length} lines, first: ${JSON.stringify(blines[0])}, last: ${JSON.stringify(blines[blines.length - 1])}`);
}

const outputText = output.join('\n');
console.log('\n=== OUTPUT TEXT (non-code parts) ===');
console.log('Length:', outputText.length);
console.log('Has placeholders:', /___CODEBLOCK_\d+___/.test(outputText));
console.log('Has any backtick fences:', /```/.test(outputText));
console.log('Preview:\n', outputText.substring(0, 500));

// Now simulate the FULL pipeline: cleanRoleplayActions + stripRawHTML on the protected text

// cleanRoleplayActions
let cleanedText = outputText
  .replace(/🔧\s*\*{1,2}Using\s+[^*\n]+?\.\.\.\*{1,2}\s*/g, '')
  .replace(/🔧\s*\*{1,2}[^*\n]+?\*{1,2}\s*/g, '')
  .replace(/[✅❌]\s*\*{0,2}[\w_]+\*{0,2}\s*(completed|failed)\s*/g, '')
  .replace(/\n{3,}/g, '\n\n');

const parts2 = cleanedText.split(/(```[\s\S]*?```)/g);
// After protection, this should still be 1 part
console.log('\n=== cleanRoleplayActions regex split on protected text ===');
console.log('Parts:', parts2.length);

// stripRawHTML
const trimmed2 = cleanedText.trim();
const lines2 = trimmed2.split('\n');
let processedText = cleanedText;
if (lines2.length >= 3 && /^```\s*$/.test(lines2[0]) && /^```\s*$/.test(lines2[lines2.length - 1])) {
  console.log('DETECTED whole-response wrapper');
}

const parts3 = processedText.split(/(```[\s\S]*?```)/g);
console.log('\n=== stripRawHTML regex split on protected text ===');
console.log('Parts:', parts3.length);

// Apply HTML stripping to non-code parts
const strippedParts = parts3.map((p3, i) => {
  if (i % 2 === 1) return p3;
  let cleaned = p3.replace(/<script[\s\S]*?<\/script>/gi, '');
  cleaned = cleaned.replace(/<style[\s\S]*?<\/style>/gi, '');
  cleaned = cleaned.replace(/<\/?(div|span|button|table|thead|tbody|tr|td|th|iframe|form|input|select|option|textarea|label|section|article|header|footer|nav|main|aside|figure|figcaption|canvas|video|audio|source|link|meta|img|svg|path|circle|rect|line|polyline|polygon|ellipse|g|defs|use|symbol|clipPath|mask|pattern|linearGradient|radialGradient|stop|text|tspan)(\s[^>]*)?\/?>/gi, '');
  cleaned = cleaned.replace(/<[a-z][a-z0-9]*\s+[^>]*style\s*=\s*["'][^"']*["'][^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/[a-z][a-z0-9]*>/gi, '');
  cleaned = cleaned.replace(/^```\s*$/gm, '');
  cleaned = cleaned.replace(/\n{4,}/g, '\n\n\n');
  return cleaned;
});
const strippedText = strippedParts.join('');

// Restore code blocks
const finalText = strippedText.replace(/___CODEBLOCK_(\d+)___/g, (_, i2) => blocks[parseInt(i2)]);

console.log('\n=== FINAL RESULT (first 800 chars) ===');
console.log(finalText.substring(0, 800));

// Check the boundary between code block and explanation
const fLines = finalText.split('\n');
for (let i = 0; i < fLines.length; i++) {
  if (/^```\s*$/.test(fLines[i]) && i > 0) {
    console.log(`\nClosing fence line ${i}:`);
    console.log(`  prev: ${JSON.stringify(fLines[i-1]?.substring(0, 80))}`);
    console.log(`  fence: ${JSON.stringify(fLines[i])}`);
    console.log(`  next: ${JSON.stringify(fLines[i+1]?.substring(0, 80))}`);
    console.log(`  next+1: ${JSON.stringify(fLines[i+2]?.substring(0, 80))}`);
  }
}

await p.$disconnect();
