#!/usr/bin/env node
/**
 * Create GenCraft Pro Stripe Product + 4 recurring Prices.
 *
 *  Daily   $10/day    (recurring, interval: day)
 *  Weekly  $15/week   (recurring, interval: week)
 *  Monthly $30/month  (recurring, interval: month)
 *  Yearly  $300/year  (recurring, interval: year)
 *
 * Usage:
 *   STRIPE_SECRET_KEY=sk_test_xxx node scripts/create-gencraft-pro-prices.mjs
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
  { plan: 'daily',   amount: 1000,  interval: 'day',   nickname: 'GenCraft Pro Daily ($10/day)' },
  { plan: 'weekly',  amount: 1500,  interval: 'week',  nickname: 'GenCraft Pro Weekly ($15/week)' },
  { plan: 'monthly', amount: 3000,  interval: 'month', nickname: 'GenCraft Pro Monthly ($30/month)' },
  { plan: 'yearly',  amount: 30000, interval: 'year',  nickname: 'GenCraft Pro Yearly ($300/year)' },
];

(async () => {
  console.log(`\n=== GenCraft Pro pricing setup (Stripe ${MODE} mode) ===\n`);

  const product = await stripe.products.create({
    name: 'GenCraft Pro',
    description: 'AI-powered full-stack app builder — recurring subscription with auto-renewal.',
    metadata: { agentSlug: 'gencraft-pro', type: 'gencraft_subscription', version: 'v2-recurring-2026-05' },
  });
  console.log(`Product: ${product.id}`);

  const out = [];
  out.push(`# === GenCraft Pro (${MODE}) — generated ${new Date().toISOString()} ===`);
  out.push(`STRIPE_PRODUCT_GENCRAFT_PRO=${product.id}`);
  out.push(`STRIPE_PRODUCT_GENCRAFT-PRO=${product.id}`);

  for (const p of PLANS) {
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: p.amount,
      currency: 'usd',
      recurring: { interval: p.interval },
      nickname: p.nickname,
      metadata: { agentSlug: 'gencraft-pro', plan: p.plan },
    });
    console.log(`  ${p.plan.padEnd(8)} $${(p.amount / 100).toFixed(2)}/${p.interval}  →  ${price.id}`);
    const PLAN = p.plan.toUpperCase();
    out.push(`STRIPE_PRODUCT_GENCRAFT-PRO_${PLAN}=${product.id}`);
    out.push(`STRIPE_PRICE_GENCRAFT_PRO_${PLAN}=${price.id}`);
    out.push(`STRIPE_PRICE_GENCRAFT-PRO_${PLAN}=${price.id}`);
  }

  console.log('\n=== ENV LINES ===\n');
  console.log(out.join('\n'));
  console.log('\n=== END ===\n');
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
