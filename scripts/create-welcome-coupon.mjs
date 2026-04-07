/**
 * Create the WELCOME1DAY coupon + promotion code in Stripe
 *
 * - 100% off any Agent Daily plan
 * - One-time use per customer (first_time_transaction restriction)
 * - Works in both TEST and LIVE mode depending on the key
 *
 * Usage:
 *   node scripts/create-welcome-coupon.mjs
 *   STRIPE_KEY_OVERRIDE=sk_live_xxx node scripts/create-welcome-coupon.mjs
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
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      env[key] = val;
    }
  } catch {}
  return env;
}

const env = parseEnv(path.join(__dirname, '../backend/universal-chat-backend/.env'));
const STRIPE_KEY = process.env.STRIPE_KEY_OVERRIDE || env.STRIPE_SECRET_KEY;

if (!STRIPE_KEY) {
  console.error('❌ No STRIPE_SECRET_KEY found');
  process.exit(1);
}

const MODE = STRIPE_KEY.startsWith('sk_live') ? 'LIVE' : 'TEST';
const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2024-04-10' });

console.log(`\n🔑 Mode: ${MODE} (${STRIPE_KEY.slice(0, 12)}...)\n`);

// ─── Step 1: Create or retrieve the coupon ──────────────────────────────────

const COUPON_ID = `WELCOME1DAY_${MODE}`;
const PROMO_CODE = 'WELCOME1DAY';

let coupon;
try {
  coupon = await stripe.coupons.retrieve(COUPON_ID);
  console.log(`♻️  Coupon already exists: ${COUPON_ID} — ${coupon.name}`);
} catch {
  coupon = await stripe.coupons.create({
    id: COUPON_ID,
    name: 'Welcome 1-Day Free Agent Access',
    percent_off: 100,
    duration: 'once',
    metadata: {
      purpose: 'signup_welcome',
      applies_to: 'agent_daily_plans',
      mode: MODE,
    },
  });
  console.log(`✅ Created coupon: ${COUPON_ID} — 100% off, once`);
}

// ─── Step 2: Create or retrieve the promotion code ──────────────────────────

let promo;
const existing = await stripe.promotionCodes.list({ code: PROMO_CODE, limit: 1 });
if (existing.data.length > 0) {
  promo = existing.data[0];
  console.log(`♻️  Promo code already exists: ${PROMO_CODE} (${promo.id})`);
  console.log(`   Active: ${promo.active}, Coupon: ${promo.coupon.id}`);
} else {
  promo = await stripe.promotionCodes.create({
    coupon: COUPON_ID,
    code: PROMO_CODE,
    restrictions: {
      first_time_transaction: true,
    },
    metadata: {
      purpose: 'signup_welcome_gift',
    },
  });
  console.log(`✅ Created promo code: ${PROMO_CODE} (${promo.id})`);
  console.log(`   Restrictions: first_time_transaction=true`);
}

// ─── Summary ────────────────────────────────────────────────────────────────

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log(`║  WELCOME1DAY COUPON — ${MODE} MODE`);
console.log('╠══════════════════════════════════════════════════════════════╣');
console.log(`║  Coupon ID:    ${COUPON_ID}`);
console.log(`║  Promo Code:   ${PROMO_CODE}`);
console.log(`║  Discount:     100% off`);
console.log(`║  Duration:     once (single use per customer)`);
console.log(`║  Restriction:  first_time_transaction only`);
console.log(`║  Applies:      All checkout sessions with allow_promotion_codes`);
console.log('╚══════════════════════════════════════════════════════════════╝');
console.log(`\n✅ Users who sign up will see WELCOME1DAY in their welcome email.`);
console.log(`   They can enter it at Stripe checkout for 100% off any Daily agent plan.\n`);
