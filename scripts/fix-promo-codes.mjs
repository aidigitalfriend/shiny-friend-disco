#!/usr/bin/env node
/**
 * Recreate FREE promo codes using percent_off: 100 instead of amount_off
 * This works with both 'payment' and 'subscription' mode checkout sessions
 */
import Stripe from 'stripe';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseEnv(filePath) {
  const env = {};
  try {
    const content = readFileSync(filePath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx < 0) continue;
      env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    }
  } catch {}
  return env;
}

const env = parseEnv(path.join(__dirname, '../backend/universal-chat-backend/.env'));
const STRIPE_KEY = process.env.STRIPE_KEY_OVERRIDE || env.STRIPE_SECRET_KEY;
const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2024-04-10' });
const MODE = STRIPE_KEY.startsWith('sk_live') ? 'LIVE' : 'TEST';

console.log(`\n🔑 Mode: ${MODE}\n`);

const PROMO_CODES = [
  { code: 'FREEAGENTSDAILY', app: 'AGENTS', interval: 'DAILY' },
  { code: 'FREEAGENTSWEEKLY', app: 'AGENTS', interval: 'WEEKLY' },
  { code: 'FREEAGENTSMONTHLY', app: 'AGENTS', interval: 'MONTHLY' },
  { code: 'FREEAGENTSYEARLY', app: 'AGENTS', interval: 'YEARLY' },
  { code: 'FREECANVASBUILDWEEKLY', app: 'CANVAS_BUILD', interval: 'WEEKLY' },
  { code: 'FREECANVASBUILDMONTHLY', app: 'CANVAS_BUILD', interval: 'MONTHLY' },
  { code: 'FREECANVASBUILDYEARLY', app: 'CANVAS_BUILD', interval: 'YEARLY' },
  { code: 'FREESTUDIOWEEKLY', app: 'STUDIO', interval: 'WEEKLY' },
  { code: 'FREESTUDIOMONTHLY', app: 'STUDIO', interval: 'MONTHLY' },
  { code: 'FREESTUDIOYEARLY', app: 'STUDIO', interval: 'YEARLY' },
];

// Step 1: Deactivate old amount_off promo codes
console.log('--- Step 1: Deactivating old promo codes ---\n');
for (const p of PROMO_CODES) {
  const list = await stripe.promotionCodes.list({ code: p.code, limit: 5 });
  for (const promo of list.data) {
    if (promo.active) {
      await stripe.promotionCodes.update(promo.id, { active: false });
      console.log(`⏸️  Deactivated: ${p.code} (${promo.id}) — old coupon: ${promo.coupon.id}`);
    }
  }
}

// Step 2: Create new percent_off coupon (one shared coupon for all)
console.log('\n--- Step 2: Creating percent_off coupon ---\n');
const COUPON_ID = `${MODE}_FREE_100PCT`;
let coupon;
try {
  coupon = await stripe.coupons.retrieve(COUPON_ID);
  console.log(`♻️  Coupon exists: ${COUPON_ID}`);
} catch {
  coupon = await stripe.coupons.create({
    id: COUPON_ID,
    name: `100% Free (${MODE})`,
    percent_off: 100,
    duration: 'forever',
  });
  console.log(`✅ Created coupon: ${COUPON_ID} — 100% off, duration: forever`);
}

// Step 3: Create new promo codes pointing to the percent_off coupon
console.log('\n--- Step 3: Creating new promo codes ---\n');

for (const p of PROMO_CODES) {
  try {
    const promo = await stripe.promotionCodes.create({
      coupon: COUPON_ID,
      code: p.code,
      metadata: { app: p.app, interval: p.interval },
    });
    console.log(`✅ ${p.code} → ${promo.id}`);
  } catch (e) {
    // Code might already exist pointing to new coupon
    if (e.message.includes('already exists')) {
      const list = await stripe.promotionCodes.list({ code: p.code, limit: 5 });
      const active = list.data.find(x => x.active && x.coupon.id === COUPON_ID);
      if (active) {
        console.log(`♻️  ${p.code} already active with correct coupon`);
      } else {
        console.log(`❌ ${p.code}: ${e.message}`);
      }
    } else {
      console.log(`❌ ${p.code}: ${e.message}`);
    }
  }
}

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log(`║  FREE PROMO CODES (percent_off: 100) — ${MODE} MODE`);
console.log('╠══════════════════════════════════════════════════════════════╣');
for (const p of PROMO_CODES) {
  console.log(`║  ${p.code.padEnd(28)} ${p.app.padEnd(14)} ${p.interval}`);
}
console.log('╚══════════════════════════════════════════════════════════════╝');
console.log('\n✅ All promo codes now use percent_off: 100 — works with payment & subscription mode\n');
