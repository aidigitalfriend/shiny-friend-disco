#!/usr/bin/env node
/**
 * Create Canvas Build (Canvas Studio) Stripe Product + 4 recurring Prices.
 *
 *  Daily   $10/day    (recurring, interval: day)
 *  Weekly  $20/week   (recurring, interval: week)
 *  Monthly $50/month  (recurring, interval: month)
 *  Yearly  $500/year  (recurring, interval: year)
 *
 * Usage:
 *   STRIPE_SECRET_KEY=sk_test_xxx node scripts/create-canvas-build-prices.mjs
 *
 * Prints env-var lines for both legacy underscore and hyphenated keys so they
 * can be appended/replaced in `backend/.env` and
 * `backend/universal-chat-backend/.env`.
 */

import Stripe from 'stripe';

const KEY = process.env.STRIPE_SECRET_KEY;
if (!KEY) {
  console.error('ERROR: STRIPE_SECRET_KEY is required');
  process.exit(1);
}
const stripe = new Stripe(KEY, { apiVersion: '2024-11-20.acacia' });

const MODE = KEY.startsWith('sk_live_') ? 'LIVE' : 'TEST';

const PLANS = [
  { plan: 'daily',   amount: 1000,  interval: 'day',   nickname: 'Canvas Build Daily ($10/day)' },
  { plan: 'weekly',  amount: 2000,  interval: 'week',  nickname: 'Canvas Build Weekly ($20/week)' },
  { plan: 'monthly', amount: 5000,  interval: 'month', nickname: 'Canvas Build Monthly ($50/month)' },
  { plan: 'yearly',  amount: 50000, interval: 'year',  nickname: 'Canvas Build Yearly ($500/year)' },
];

(async () => {
  console.log(`\n=== Canvas Build pricing setup (Stripe ${MODE} mode) ===\n`);

  const product = await stripe.products.create({
    name: 'Canvas Build',
    description: 'AI-powered visual canvas builder with multi-agent orchestration — recurring subscription with auto-renewal.',
    metadata: { agentSlug: 'canvas-build', type: 'canvas_studio_subscription', version: 'v2-recurring-2026-05' },
  });
  console.log(`Product: ${product.id}`);

  const out = [];
  out.push(`# === Canvas Build (${MODE}) — generated ${new Date().toISOString()} ===`);
  out.push(`STRIPE_PRODUCT_CANVAS_BUILD=${product.id}`);
  out.push(`STRIPE_PRODUCT_CANVAS-BUILD=${product.id}`);

  for (const p of PLANS) {
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: p.amount,
      currency: 'usd',
      recurring: { interval: p.interval },
      nickname: p.nickname,
      metadata: { agentSlug: 'canvas-build', plan: p.plan },
    });
    console.log(`  ${p.plan.padEnd(8)} $${(p.amount / 100).toFixed(2)}/${p.interval}  →  ${price.id}`);
    const PLAN = p.plan.toUpperCase();
    out.push(`STRIPE_PRODUCT_CANVAS-BUILD_${PLAN}=${product.id}`);
    out.push(`STRIPE_PRICE_CANVAS_BUILD_${PLAN}=${price.id}`);
    out.push(`STRIPE_PRICE_CANVAS-BUILD_${PLAN}=${price.id}`);
  }

  console.log('\n=== ENV LINES ===\n');
  console.log(out.join('\n'));
  console.log('\n=== END ===\n');
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
