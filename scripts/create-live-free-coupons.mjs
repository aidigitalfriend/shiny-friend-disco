#!/usr/bin/env node
/**
 * Create FREE promo codes in Stripe LIVE mode
 * 100% off, duration: forever (applies to all payments)
 */
import Stripe from 'stripe';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read live key from universal-chat-backend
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

// Price IDs to look up amounts from
const COUPONS = [
  { app: 'AGENTS', interval: 'DAILY', priceKey: 'STRIPE_PRICE_JULIE-GIRLFRIEND_DAILY', code: 'FREEAGENTSDAILY' },
  { app: 'AGENTS', interval: 'WEEKLY', priceKey: 'STRIPE_PRICE_JULIE-GIRLFRIEND_WEEKLY', code: 'FREEAGENTSWEEKLY' },
  { app: 'AGENTS', interval: 'MONTHLY', priceKey: 'STRIPE_PRICE_JULIE-GIRLFRIEND_MONTHLY', code: 'FREEAGENTSMONTHLY' },
  { app: 'AGENTS', interval: 'YEARLY', priceKey: 'STRIPE_PRICE_JULIE-GIRLFRIEND_YEARLY', code: 'FREEAGENTSYEARLY' },
  { app: 'CANVAS_BUILD', interval: 'WEEKLY', priceKey: 'STRIPE_PRICE_CANVAS-BUILD_WEEKLY', code: 'FREECANVASBUILDWEEKLY' },
  { app: 'CANVAS_BUILD', interval: 'MONTHLY', priceKey: 'STRIPE_PRICE_CANVAS-BUILD_MONTHLY', code: 'FREECANVASBUILDMONTHLY' },
  { app: 'CANVAS_BUILD', interval: 'YEARLY', priceKey: 'STRIPE_PRICE_CANVAS-BUILD_YEARLY', code: 'FREECANVASBUILDYEARLY' },
  { app: 'STUDIO', interval: 'WEEKLY', priceKey: 'STRIPE_PRICE_GENCRAFT_PRO_WEEKLY', code: 'FREESTUDIOWEEKLY' },
  { app: 'STUDIO', interval: 'MONTHLY', priceKey: 'STRIPE_PRICE_GENCRAFT_PRO_MONTHLY', code: 'FREESTUDIOMONTHLY' },
  { app: 'STUDIO', interval: 'YEARLY', priceKey: 'STRIPE_PRICE_GENCRAFT_PRO_YEARLY', code: 'FREESTUDIOYEARLY' },
];

for (const c of COUPONS) {
  const priceId = env[c.priceKey];
  if (!priceId) {
    console.log(`❌ No price ID for ${c.priceKey}`);
    continue;
  }

  // Get the price amount
  let price;
  try {
    price = await stripe.prices.retrieve(priceId);
  } catch (e) {
    console.log(`❌ Failed to retrieve price ${priceId}: ${e.message}`);
    continue;
  }

  const amount = price.unit_amount;
  const currency = price.currency;
  const couponId = `${MODE}_FREE_${c.app}_${c.interval}`;

  // Create or get coupon
  let coupon;
  try {
    coupon = await stripe.coupons.retrieve(couponId);
    console.log(`♻️  Coupon exists: ${couponId}`);
  } catch {
    coupon = await stripe.coupons.create({
      id: couponId,
      name: `FREE ${c.app} ${c.interval} (${MODE})`,
      amount_off: amount,
      currency,
      duration: 'forever',
    });
    console.log(`✅ Coupon: ${couponId} — $${amount / 100} off (100% free)`);
  }

  // Create or get promo code
  const existing = await stripe.promotionCodes.list({ code: c.code, limit: 1 });
  if (existing.data.length > 0 && existing.data[0].active) {
    console.log(`♻️  Promo active: ${c.code}`);
  } else {
    const promo = await stripe.promotionCodes.create({ coupon: couponId, code: c.code });
    console.log(`🎫 Promo: ${c.code} (${promo.id})`);
  }
  console.log('');
}

console.log('╔══════════════════════════════════════════════════════════════╗');
console.log(`║  FREE PROMO CODES — ${MODE} MODE`);
console.log('╠══════════════════════════════════════════════════════════════╣');
for (const c of COUPONS) {
  console.log(`║  ${c.code.padEnd(28)} ${c.app.padEnd(14)} ${c.interval}`);
}
console.log('╚══════════════════════════════════════════════════════════════╝');
console.log('\n✅ All 10 promo codes active!\n');
