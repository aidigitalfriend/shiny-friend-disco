#!/usr/bin/env node
/**
 * Update Stripe per-agent prices for the 18 agents.
 *
 * New pricing (one-time payments, USD cents):
 *   Daily   $5    = 500
 *   Weekly  $7    = 700
 *   Monthly $30   = 3000
 *   Yearly  $300  = 30000
 *
 * Strategy (Stripe prices are immutable):
 *   - For each agent, find the existing product by metadata.agentId + planType
 *     (created by create-stripe-products-new.js). If no product exists for a
 *     plan (e.g. yearly), create one.
 *   - Create a NEW price on that product at the new amount.
 *   - Archive the previous active price (set active=false) so checkout won't
 *     use it.
 *   - Print updated STRIPE_PRICE_*_* lines so the .env files can be updated.
 *
 * Safe to re-run: it only archives prices whose amount differs from the target.
 */

import Stripe from 'stripe';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('❌ STRIPE_SECRET_KEY not set in backend/.env');
  process.exit(1);
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const AGENTS = {
  'julie-girlfriend': 'AI Girlfriend',
  'emma-emotional': 'Emma Emotional',
  'einstein': 'Einstein AI',
  'tech-wizard': 'Tech Wizard',
  'mrs-boss': 'Mrs Boss',
  'comedy-king': 'Comedy King',
  'chess-player': 'Chess Player',
  'fitness-guru': 'Fitness Guru',
  'travel-buddy': 'Travel Buddy',
  'drama-queen': 'Drama Queen',
  'chef-biew': 'Chef Biew',
  'professor-astrology': 'Professor Astrology',
  'nid-gaming': 'Nid Gaming',
  'ben-sega': 'Ben Sega',
  'bishop-burger': 'Bishop Burger',
  'knight-logic': 'Knight Logic',
  'lazy-pawn': 'Lazy Pawn',
  'rook-jokey': 'Rook Jokey',
};

const PLANS = {
  daily:   { amount: 500,   description: '24-hour access',  productSuffix: 'Daily Access' },
  weekly:  { amount: 700,   description: '7-day access',    productSuffix: 'Weekly Access' },
  monthly: { amount: 3000,  description: '30-day access',   productSuffix: 'Monthly Access' },
  yearly:  { amount: 30000, description: '365-day access',  productSuffix: 'Yearly Access' },
};

async function findProduct(agentId, planType) {
  // Look for an existing product with matching metadata
  const search = await stripe.products.search({
    query: `metadata['agentId']:'${agentId}' AND metadata['planType']:'${planType}' AND active:'true'`,
    limit: 1,
  });
  return search.data[0] || null;
}

async function ensureProduct(agentId, agentName, planType) {
  let product = await findProduct(agentId, planType);
  if (product) return product;
  console.log(`  ➕ Creating product: ${agentName} - ${PLANS[planType].productSuffix}`);
  return stripe.products.create({
    name: `${agentName} - ${PLANS[planType].productSuffix}`,
    description: `${PLANS[planType].description} to ${agentName}`,
    metadata: { agentId, planType },
  });
}

async function getActivePrice(productId, targetAmount) {
  const prices = await stripe.prices.list({ product: productId, active: true, limit: 100 });
  // Prefer one already matching target amount
  return {
    matching: prices.data.find(p => p.unit_amount === targetAmount) || null,
    others: prices.data.filter(p => p.unit_amount !== targetAmount),
  };
}

async function syncAgentPlan(agentId, agentName, planType) {
  const target = PLANS[planType].amount;
  const product = await ensureProduct(agentId, agentName, planType);
  const { matching, others } = await getActivePrice(product.id, target);

  let priceId;
  if (matching) {
    priceId = matching.id;
    console.log(`  ✅ ${planType}: already at $${target/100} → ${priceId}`);
  } else {
    const newPrice = await stripe.prices.create({
      product: product.id,
      unit_amount: target,
      currency: 'usd',
      metadata: { agentId, planType },
    });
    priceId = newPrice.id;
    console.log(`  🆕 ${planType}: created $${target/100} → ${priceId}`);
  }

  // Archive other (mismatching) active prices to prevent checkout using old amounts
  for (const old of others) {
    await stripe.prices.update(old.id, { active: false });
    console.log(`     ↳ archived old price ${old.id} ($${(old.unit_amount||0)/100})`);
  }

  return { productId: product.id, priceId };
}

async function main() {
  console.log('🚀 Syncing Stripe per-agent prices to new schedule\n');
  console.log('  Daily $5  | Weekly $7 | Monthly $30 | Yearly $300\n');

  const envLines = [];
  const frontendEnvLines = [];

  for (const [agentId, agentName] of Object.entries(AGENTS)) {
    console.log(`\n🤖 ${agentName} (${agentId})`);
    const envKey = agentId.toUpperCase().replace(/-/g, '_');
    const feKey = agentId.toUpperCase();
    envLines.push(`# ${agentName} (${agentId})`);
    frontendEnvLines.push(`# ${agentName} (${agentId})`);

    for (const planType of Object.keys(PLANS)) {
      try {
        const { productId, priceId } = await syncAgentPlan(agentId, agentName, planType);
        const PT = planType.toUpperCase();
        envLines.push(`STRIPE_PRODUCT_${envKey}_${PT}=${productId}`);
        envLines.push(`STRIPE_PRICE_${envKey}_${PT}=${priceId}`);
        frontendEnvLines.push(`STRIPE_PRODUCT_${feKey}_${PT}=${productId}`);
        frontendEnvLines.push(`STRIPE_PRICE_${feKey}_${PT}=${priceId}`);
      } catch (err) {
        console.error(`  ❌ ${planType}: ${err.message}`);
      }
    }
    envLines.push('');
    frontendEnvLines.push('');
  }

  console.log('\n' + '='.repeat(72));
  console.log('📋 BACKEND .env (underscore form)');
  console.log('='.repeat(72));
  console.log(envLines.join('\n'));

  console.log('\n' + '='.repeat(72));
  console.log('📋 FRONTEND .env.local (hyphen form via uppercase agentId)');
  console.log('='.repeat(72));
  console.log(frontendEnvLines.join('\n'));

  console.log('\n✅ Done. Update backend/.env (or sub-backend .env files used by checkout)');
  console.log('   and restart PM2: pm2 restart all --update-env');
}

main().catch(err => { console.error(err); process.exit(1); });
