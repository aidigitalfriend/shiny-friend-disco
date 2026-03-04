#!/usr/bin/env node
/**
 * Create Stripe Products & Prices for all 18 agents
 * 
 * Usage:
 *   STRIPE_SECRET_KEY=sk_test_... node scripts/create-stripe-products.mjs
 * 
 * Creates one-time (payment) prices for:
 *   - Daily:   $1.00
 *   - Weekly:  $5.00
 *   - Monthly: $15.00
 *   - Yearly:  $150.00
 * 
 * Also creates GenCraft Pro with:
 *   - Weekly:  $7.00
 *   - Monthly: $19.00
 *   - Yearly:  $120.00
 * 
 * Outputs env vars ready to paste into .env.local
 */

import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
if (!STRIPE_SECRET_KEY) {
  console.error('ERROR: STRIPE_SECRET_KEY env var is required');
  process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });

// 18 agents + GenCraft Pro
const AGENTS = [
  { slug: 'comedy-king', name: 'Comedy King' },
  { slug: 'drama-queen', name: 'Drama Queen' },
  { slug: 'lazy-pawn', name: 'Lazy Pawn' },
  { slug: 'rook-jokey', name: 'Rook Jokey' },
  { slug: 'emma-emotional', name: 'Emma Emotional' },
  { slug: 'julie-girlfriend', name: 'Julie Girlfriend' },
  { slug: 'mrs-boss', name: 'Mrs Boss' },
  { slug: 'knight-logic', name: 'Knight Logic' },
  { slug: 'tech-wizard', name: 'Tech Wizard' },
  { slug: 'chef-biew', name: 'Chef Biew' },
  { slug: 'fitness-guru', name: 'Fitness Guru' },
  { slug: 'travel-buddy', name: 'Travel Buddy' },
  { slug: 'einstein', name: 'Albert Einstein' },
  { slug: 'chess-player', name: 'Chess Master' },
  { slug: 'professor-astrology', name: 'Professor Astrology' },
  { slug: 'nid-gaming', name: 'Nid Gaming' },
  { slug: 'ben-sega', name: 'Ben Sega' },
  { slug: 'bishop-burger', name: 'Bishop Burger' },
];

const AGENT_PLANS = [
  { plan: 'daily', price: 100, label: 'Daily Access' },         // $1.00 in cents
  { plan: 'weekly', price: 500, label: 'Weekly Access' },       // $5.00
  { plan: 'monthly', price: 1500, label: 'Monthly Access' },    // $15.00
  { plan: 'yearly', price: 15000, label: 'Yearly Access' },     // $150.00
];

const GENCRAFT_PLANS = [
  { plan: 'weekly', price: 700, label: 'Weekly Access' },       // $7.00
  { plan: 'monthly', price: 1900, label: 'Monthly Access' },    // $19.00
  { plan: 'yearly', price: 12000, label: 'Yearly Access' },     // $120.00
];

async function createAgentProducts() {
  const envLines = [];
  let created = 0;

  console.log('🚀 Creating Stripe products & prices for 18 agents + GenCraft Pro\n');

  // Create products for each agent
  for (const agent of AGENTS) {
    console.log(`\n📦 Creating product for ${agent.name} (${agent.slug})...`);

    // Create the product
    const product = await stripe.products.create({
      name: `${agent.name} - AI Agent Access`,
      description: `Access to ${agent.name} AI agent on One Last AI`,
      metadata: {
        agentSlug: agent.slug,
        agentName: agent.name,
        type: 'agent_subscription',
      },
    });

    const envKey = agent.slug.toUpperCase().replace(/-/g, '-');

    // Create prices for each plan
    for (const planDef of AGENT_PLANS) {
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: planDef.price,
        currency: 'usd',
        metadata: {
          agentSlug: agent.slug,
          plan: planDef.plan,
        },
      });

      envLines.push(
        `STRIPE_PRODUCT_${envKey}_${planDef.plan.toUpperCase()}=${product.id}`,
        `STRIPE_PRICE_${envKey}_${planDef.plan.toUpperCase()}=${price.id}`
      );
      created++;
      console.log(`  ✅ ${planDef.plan}: $${(planDef.price / 100).toFixed(2)} → ${price.id}`);
    }
  }

  // GenCraft Pro
  console.log('\n📦 Creating product for GenCraft Pro...');
  const gencraftProduct = await stripe.products.create({
    name: 'GenCraft Pro - Premium AI Capabilities',
    description: 'Premium GenCraft Pro subscription on One Last AI',
    metadata: {
      agentSlug: 'gencraft-pro',
      type: 'gencraft_subscription',
    },
  });

  for (const planDef of GENCRAFT_PLANS) {
    const price = await stripe.prices.create({
      product: gencraftProduct.id,
      unit_amount: planDef.price,
      currency: 'usd',
      metadata: {
        agentSlug: 'gencraft-pro',
        plan: planDef.plan,
      },
    });

    envLines.push(
      `STRIPE_PRODUCT_GENCRAFT-PRO_${planDef.plan.toUpperCase()}=${gencraftProduct.id}`,
      `STRIPE_PRICE_GENCRAFT-PRO_${planDef.plan.toUpperCase()}=${price.id}`
    );
    // Also add legacy format
    envLines.push(
      `STRIPE_PRODUCT_GENCRAFT_PRO=${gencraftProduct.id}`,
      `STRIPE_PRICE_GENCRAFT_PRO_${planDef.plan.toUpperCase()}=${price.id}`
    );
    created++;
    console.log(`  ✅ ${planDef.plan}: $${(planDef.price / 100).toFixed(2)} → ${price.id}`);
  }

  console.log(`\n✨ Created ${created} prices total\n`);
  console.log('═══════════════════════════════════════════════════');
  console.log('  ENVIRONMENT VARIABLES — paste into .env.local');
  console.log('═══════════════════════════════════════════════════\n');
  
  // De-duplicate gencraft entries
  const seen = new Set();
  const uniqueLines = envLines.filter(line => {
    if (seen.has(line)) return false;
    seen.add(line);
    return true;
  });
  
  console.log(uniqueLines.join('\n'));
  console.log('\n═══════════════════════════════════════════════════\n');

  return uniqueLines;
}

createAgentProducts().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
