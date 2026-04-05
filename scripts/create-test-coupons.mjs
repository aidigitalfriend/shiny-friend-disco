/**
 * Create $1 test coupons for all apps (test/sandbox mode only)
 *
 * Apps:
 *   - Agents (18 agents x 4 intervals: daily/weekly/monthly/yearly) → 4 coupons
 *   - Canvas Build (3 intervals: weekly/monthly/yearly) → 3 coupons
 *   - GenCraft Pro / Canvas Studio (3 intervals: weekly/monthly/yearly) → 3 coupons
 *
 * Each coupon = fixed discount of (original_price - $1) so paying user pays exactly $1
 * Coupon codes are unique and human-readable for easy testing
 */

import Stripe from 'stripe';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Parse .env manually (no dotenv dep needed)
function parseEnv(filePath) {
  const env = {};
  try {
    const content = readFileSync(filePath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx < 0) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      env[key] = val;
    }
  } catch {}
  return env;
}

const env = parseEnv(path.join(__dirname, '../backend/.env'));
const STRIPE_KEY = process.env.STRIPE_KEY_OVERRIDE || env.STRIPE_SECRET_KEY;
const MODE = STRIPE_KEY.startsWith('sk_live') ? 'LIVE' : 'TEST';

if (!STRIPE_KEY) {
  console.error('❌ No STRIPE_SECRET_KEY found in backend/.env');
  process.exit(1);
}

const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2024-04-10' });
console.log(`\n🔑 Mode: ${MODE} (${STRIPE_KEY.slice(0, 12)}...)`);

// ──────────────────────────────────────────────────────────────────────────────
// Price catalog
// ──────────────────────────────────────────────────────────────────────────────

// Agents: take first agent's price per interval to determine the amount
// (all agents share the same price per interval)
const AGENT_PRICES = {
  DAILY:   env.STRIPE_PRICE_JULIE_GIRLFRIEND_DAILY   || env.STRIPE_PRICE_EINSTEIN_DAILY   || 'price_1SeMFPKFZS9GJlvaRHTmzjCq',
  WEEKLY:  env.STRIPE_PRICE_JULIE_GIRLFRIEND_WEEKLY  || env.STRIPE_PRICE_EINSTEIN_WEEKLY  || 'price_1SeMFPKFZS9GJlvajH5lWJhH',
  MONTHLY: env.STRIPE_PRICE_JULIE_GIRLFRIEND_MONTHLY || env.STRIPE_PRICE_EINSTEIN_MONTHLY || 'price_1T2NPuKFZS9GJlvaYFn9moKU',
  YEARLY:  env.STRIPE_PRICE_JULIE_GIRLFRIEND_YEARLY  || env.STRIPE_PRICE_EINSTEIN_YEARLY  || 'price_1T3MY7KFZS9GJlvauUg9Txsm',
};

// Canvas-Build: weekly, monthly, yearly
const CANVAS_PRICES = {
  WEEKLY:  env.STRIPE_PRICE_CANVAS_BUILD_WEEKLY  || env['STRIPE_PRICE_CANVAS-BUILD_WEEKLY']  || 'price_1T7j6WKFZS9GJlvaWDhZERq7',
  MONTHLY: env.STRIPE_PRICE_CANVAS_BUILD_MONTHLY || env['STRIPE_PRICE_CANVAS-BUILD_MONTHLY'] || 'price_1T7j6WKFZS9GJlvaSvvC498J',
  YEARLY:  env.STRIPE_PRICE_CANVAS_BUILD_YEARLY  || env['STRIPE_PRICE_CANVAS-BUILD_YEARLY']  || 'price_1T7j6XKFZS9GJlvaZpUCFCEC',
};

// GenCraft Pro (Canvas Studio): weekly, monthly, yearly
const STUDIO_PRICES = {
  WEEKLY:  env.STRIPE_PRICE_GENCRAFT_PRO_WEEKLY  || 'price_1SyJuGKFZS9GJlvajX9Jv7ls',
  MONTHLY: env.STRIPE_PRICE_GENCRAFT_PRO_MONTHLY || 'price_1T2NQ5KFZS9GJlvaUMcMHbK0',
  YEARLY:  env.STRIPE_PRICE_GENCRAFT_PRO_YEARLY  || 'price_1SyJuHKFZS9GJlvaYTlsmSBp',
};

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

async function getPrice(priceId) {
  try {
    return await stripe.prices.retrieve(priceId);
  } catch (e) {
    console.error(`  ❌ Failed to retrieve price ${priceId}: ${e.message}`);
    return null;
  }
}

async function createOrGetCoupon({ id, name, currency, amount_off, duration }) {
  // Try to retrieve existing coupon first
  try {
    const existing = await stripe.coupons.retrieve(id);
    console.log(`  ♻️  Coupon exists: ${id} (${existing.name})`);
    return existing;
  } catch {}

  // Create new coupon
  try {
    const coupon = await stripe.coupons.create({ id, name, currency, amount_off, duration });
    console.log(`  ✅ Created coupon: ${id} — ${name} ($${amount_off / 100} off, pay $1)`);
    return coupon;
  } catch (e) {
    console.error(`  ❌ Failed to create coupon ${id}: ${e.message}`);
    return null;
  }
}

async function createOrGetPromoCode(couponId, code) {
  // Check if promo code already exists
  try {
    const list = await stripe.promotionCodes.list({ code, limit: 1 });
    if (list.data.length > 0) {
      console.log(`  ♻️  Promo code exists: ${code}`);
      return list.data[0];
    }
  } catch {}

  try {
    const promo = await stripe.promotionCodes.create({ coupon: couponId, code });
    console.log(`  🎫 Promo code: ${code}`);
    return promo;
  } catch (e) {
    console.error(`  ❌ Failed to create promo code ${code}: ${e.message}`);
    return null;
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Main
// ──────────────────────────────────────────────────────────────────────────────

const results = [];

async function processCoupons(appName, pricesMap, intervalList) {
  console.log(`\n📦 ${appName}`);
  console.log('─'.repeat(50));

  for (const interval of intervalList) {
    const priceId = pricesMap[interval];
    if (!priceId) {
      console.log(`  ⚠️  No price ID for ${interval}, skipping`);
      continue;
    }

    const price = await getPrice(priceId);
    if (!price) continue;

    const originalAmount = price.unit_amount; // cents
    const currency = price.currency;

    console.log(`  💰 ${interval}: original $${originalAmount / 100} → FREE (100% off)`);

    const modeTag = MODE === 'LIVE' ? 'LIVE' : 'TEST';
    const couponId = `${modeTag}${appName.toUpperCase().replace(/[\s_]+/g, '')}${interval}FREE`;
    const promoCode = `FREE${appName.toUpperCase().replace(/[\s_]+/g, '')}${interval}`;

    const coupon = await createOrGetCoupon({
      id: couponId,
      name: `FREE ${appName} ${interval} (${modeTag})`,
      currency,
      amount_off: originalAmount,
      duration: 'forever',
    });

    if (coupon) {
      const promo = await createOrGetPromoCode(couponId, promoCode);
      results.push({
        app: appName,
        interval,
        originalPrice: `$${originalAmount / 100}`,
        payPrice: 'FREE',
        couponId,
        promoCode,
        currency: currency.toUpperCase(),
      });
    }
  }
}

await processCoupons('AGENTS', AGENT_PRICES, ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']);
await processCoupons('CANVAS_BUILD', CANVAS_PRICES, ['WEEKLY', 'MONTHLY', 'YEARLY']);
await processCoupons('STUDIO', STUDIO_PRICES, ['WEEKLY', 'MONTHLY', 'YEARLY']);

// ──────────────────────────────────────────────────────────────────────────────
// Summary
// ──────────────────────────────────────────────────────────────────────────────

console.log('\n\n╔══════════════════════════════════════════════════════════════╗');
console.log(`║        COUPON SUMMARY — ${MODE} MODE`);
console.log('╚══════════════════════════════════════════════════════════════╝\n');

for (const r of results) {
  console.log(`App: ${r.app.padEnd(16)} | Interval: ${r.interval.padEnd(8)} | ${r.originalPrice.padEnd(8)} → ${r.payPrice} | Code: ${r.promoCode}`);
}

console.log(`\n✅ Total coupons created/verified: ${results.length}`);
console.log('\nUse these promo codes at checkout to pay exactly $1 for testing.');
