#!/usr/bin/env node
/**
 * Create Stripe Products & Prices for Canvas Build
 * Weekly: $10, Monthly: $30, Yearly: $300
 */
import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
if (!STRIPE_SECRET_KEY) {
  console.error('ERROR: STRIPE_SECRET_KEY env var is required');
  process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });

const PLANS = [
  { plan: 'weekly', price: 1000 },   // $10.00
  { plan: 'monthly', price: 3000 },  // $30.00
  { plan: 'yearly', price: 30000 },  // $300.00
];

async function main() {
  console.log('Creating Canvas Build product...');
  const product = await stripe.products.create({
    name: 'Canvas Build - Multi-Agent AI Builder',
    description: 'Access to Canvas Build multi-agent AI builder on One Last AI',
    metadata: {
      agentSlug: 'canvas-build',
      type: 'canvas_build_subscription',
    },
  });
  console.log('Product ID:', product.id);

  const envLines = [];
  for (const p of PLANS) {
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: p.price,
      currency: 'usd',
      metadata: { agentSlug: 'canvas-build', plan: p.plan },
    });
    envLines.push(`STRIPE_PRODUCT_CANVAS-BUILD_${p.plan.toUpperCase()}=${product.id}`);
    envLines.push(`STRIPE_PRICE_CANVAS-BUILD_${p.plan.toUpperCase()}=${price.id}`);
    console.log(`  ✅ ${p.plan}: $${(p.price / 100).toFixed(2)} → ${price.id}`);
  }

  console.log('\n# Canvas Build env vars:');
  console.log(envLines.join('\n'));
}

main().catch(e => { console.error(e); process.exit(1); });
